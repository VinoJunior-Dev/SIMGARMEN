import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/lib/erp/access";
import { isValidReportDate, reportDefinitions } from "@/lib/erp/report-config";
import { createPdfBytes, createXlsxBytes } from "@/lib/erp/report-export";

export const runtime = "nodejs";

function csvCell(value: unknown) {
  let text = value === null || value === undefined ? "" : String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

function createXlsx(type: string, title: string, columns: Array<{ name: string; label: string }>, records: Array<Record<string, unknown>>) {
  const output = createXlsxBytes(title, columns, records);
  return new NextResponse(output, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="simgarmen-${type}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}

async function createPdf(type: string, title: string, columns: Array<{ name: string; label: string }>, records: Array<Record<string, unknown>>) {
  const output = await createPdfBytes(title, columns, records);
  return new NextResponse(Uint8Array.from(output), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="simgarmen-${type}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ type: string }> },
) {
  const { type } = await params;
  const definition = reportDefinitions[type];
  if (!definition) return NextResponse.json({ error: "Jenis laporan tidak ditemukan." }, { status: 404 });

  const url = new URL(request.url);
  const format = url.searchParams.get("format") ?? "csv";
  if (!["csv", "xlsx", "pdf"].includes(format)) {
    return NextResponse.json({ error: "Format ekspor harus csv, xlsx, atau pdf." }, { status: 400 });
  }
  const startDate = url.searchParams.get("start_date") ?? "";
  const endDate = url.searchParams.get("end_date") ?? "";
  if ((startDate && !isValidReportDate(startDate)) || (endDate && !isValidReportDate(endDate)) || (startDate && endDate && startDate > endDate)) {
    return NextResponse.json({ error: "Rentang tanggal tidak valid." }, { status: 400 });
  }

  try {
    const { supabase } = await requireModuleAccess(definition.permission, "read");
    let query = supabase
      .from(definition.table)
      .select(definition.columns.map((column) => column.name).join(","));
    if (definition.dateColumn && startDate) query = query.gte(definition.dateColumn, startDate);
    if (definition.dateColumn && endDate && definition.timestampColumn) {
      const exclusiveEnd = new Date(`${endDate}T00:00:00.000Z`);
      exclusiveEnd.setUTCDate(exclusiveEnd.getUTCDate() + 1);
      query = query.lt(definition.dateColumn, exclusiveEnd.toISOString());
    } else if (definition.dateColumn && endDate) {
      query = query.lte(definition.dateColumn, endDate);
    }
    if (definition.hasDeletedAt !== false) query = query.is("deleted_at", null);
    const { data, error } = await query.order(definition.orderColumn ?? definition.dateColumn ?? "name", { ascending: definition.ascending ?? false }).limit(5000).returns<Array<Record<string, unknown>>>();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const records = data ?? [];
    if (format === "xlsx") return createXlsx(type, definition.title, definition.columns, records);
    if (format === "pdf") return createPdf(type, definition.title, definition.columns, records);
    const csv = [
      definition.columns.map((column) => csvCell(column.label)).join(","),
      ...records.map((record) => definition.columns.map((column) => csvCell(record[column.name])).join(",")),
    ].join("\r\n");
    return new NextResponse(`\uFEFF${csv}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="simgarmen-${type}.csv"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("Sesi pengguna")) {
      return NextResponse.json({ error: "Sesi pengguna tidak ditemukan atau sudah berakhir." }, { status: 401 });
    }
    if (error instanceof Error && error.message.includes("tidak memiliki izin")) {
      return NextResponse.json({ error: "Akun tidak memiliki izin untuk laporan ini." }, { status: 403 });
    }
    throw error;
  }
}
