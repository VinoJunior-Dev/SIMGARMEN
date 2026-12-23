"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModuleAccess } from "@/lib/erp/access";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ErpActionState } from "@/lib/erp/actions";

const bucketName = "documents";
const allowedMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];
const maxFileSize = 10 * 1024 * 1024;

export async function uploadErpDocument(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  let uploadedPath: string | null = null;
  let metadataSaved = false;
  try {
    const { supabase, profile } = await requireModuleAccess("documents", "create");
    const input = z.object({
      title: z.string().trim().min(2, "Judul dokumen minimal 2 karakter"),
      document_type: z.string().trim().min(2, "Jenis dokumen wajib diisi"),
    }).safeParse({
      title: formData.get("title"),
      document_type: formData.get("document_type"),
    });
    if (!input.success) throw new Error(input.error.issues.map((issue) => issue.message).join(". "));
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) throw new Error("Pilih file yang akan diunggah");
    if (file.size > maxFileSize) throw new Error("Ukuran file maksimal 10 MB");
    if (!allowedMimeTypes.includes(file.type)) throw new Error("Format file harus PDF, JPG, PNG, WEBP, DOCX, atau XLSX");

    const admin = createAdminClient();
    const { data: buckets, error: bucketsError } = await admin.storage.listBuckets();
    if (bucketsError) throw new Error(`Gagal memeriksa penyimpanan: ${bucketsError.message}`);
    if (!buckets.some((bucket) => bucket.name === bucketName)) {
      const { error: bucketError } = await admin.storage.createBucket(bucketName, {
        public: false,
        fileSizeLimit: maxFileSize,
        allowedMimeTypes,
      });
      if (bucketError) throw new Error(`Gagal menyiapkan bucket dokumen: ${bucketError.message}`);
    }

    const safeName = file.name.replace(/[^\w.-]/g, "_");
    uploadedPath = `${profile.company_id}/${randomUUID()}-${safeName}`;
    const { error: uploadError } = await admin.storage
      .from(bucketName)
      .upload(uploadedPath, Buffer.from(await file.arrayBuffer()), {
        contentType: file.type,
        upsert: false,
      });
    if (uploadError) throw new Error(`Upload gagal: ${uploadError.message}`);

    const { error: documentError } = await supabase.rpc("create_document_version", {
      target_title: input.data.title,
      target_document_type: input.data.document_type,
      target_storage_path: uploadedPath,
    });
    if (documentError) throw new Error(`File berhasil diunggah tetapi metadata gagal disimpan: ${documentError.message}`);
    metadataSaved = true;

    revalidatePath("/documents");
    return { success: "Versi dokumen berhasil diunggah." };
  } catch (error) {
    if (uploadedPath && !metadataSaved) {
      const admin = createAdminClient();
      const { error: cleanupError } = await admin.storage.from(bucketName).remove([uploadedPath]);
      if (cleanupError) {
        return { error: `${error instanceof Error ? error.message : "Upload dokumen gagal"}; file sementara tidak berhasil dibersihkan: ${cleanupError.message}` };
      }
    }
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}

export async function getErpDocumentUrl(documentId: string): Promise<{ url?: string; error?: string }> {
  try {
    const id = z.string().uuid().parse(documentId);
    const { supabase } = await requireModuleAccess("documents", "read");
    const { data: document, error: documentError } = await supabase
      .from("documents")
      .select("storage_path")
      .eq("id", id)
      .is("deleted_at", null)
      .single();
    if (documentError) throw new Error(documentError.message);
    const admin = createAdminClient();
    const { data, error } = await admin.storage.from(bucketName).createSignedUrl(document.storage_path, 60);
    if (error) throw new Error(error.message);
    return { url: data.signedUrl };
  } catch (error) {
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}
