import { strToU8, zipSync } from "fflate";
import PDFDocument from "pdfkit";

type ReportColumn = { name: string; label: string };

function xmlEscape(value: unknown) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function excelColumn(index: number) {
  let value = index + 1;
  let label = "";
  while (value > 0) {
    const remainder = (value - 1) % 26;
    label = String.fromCharCode(65 + remainder) + label;
    value = Math.floor((value - 1) / 26);
  }
  return label;
}

export function createXlsxBytes(title: string, columns: ReportColumn[], records: Array<Record<string, unknown>>) {
  if (columns.length === 0) throw new Error("An Excel report requires at least one column");
  const sheetName = title.replace(/[\[\]*?:/\\]/g, " ").trim().slice(0, 31) || "Report";
  const rows = [columns.map((column) => column.label), ...records.map((record) => columns.map((column) => record[column.name] ?? ""))];
  const sheetRows = rows.map((row, rowIndex) => {
    const cells = row.map((value, columnIndex) => {
      const reference = `${excelColumn(columnIndex)}${rowIndex + 1}`;
      if (typeof value === "number" && Number.isFinite(value)) return `<c r="${reference}"><v>${value}</v></c>`;
      if (typeof value === "boolean") return `<c r="${reference}" t="b"><v>${value ? 1 : 0}</v></c>`;
      return `<c r="${reference}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
    }).join("");
    return `<row r="${rowIndex + 1}">${cells}</row>`;
  }).join("");
  const widths = columns.map((column, index) => {
    const width = Math.min(36, Math.max(14, column.label.length + 4));
    return `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`;
  }).join("");
  const lastColumn = excelColumn(columns.length - 1);
  const worksheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths}</cols><sheetData>${sheetRows}</sheetData><autoFilter ref="A1:${lastColumn}${rows.length}"/></worksheet>`;
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xmlEscape(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  return zipSync({
    "[Content_Types].xml": strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'),
    "_rels/.rels": strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
    "xl/workbook.xml": strToU8(workbook),
    "xl/_rels/workbook.xml.rels": strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'),
    "xl/worksheets/sheet1.xml": strToU8(worksheet),
  }, { level: 6 });
}

export async function createPdfBytes(title: string, columns: ReportColumn[], records: Array<Record<string, unknown>>) {
  if (columns.length === 0) throw new Error("A PDF report requires at least one column");
  const document = new PDFDocument({ size: "A4", layout: "landscape", margins: { top: 36, bottom: 36, left: 36, right: 36 } });
  const chunks: Buffer[] = [];
  const finished = new Promise<Buffer>((resolve, reject) => {
    document.on("data", (chunk: Buffer) => chunks.push(chunk));
    document.on("end", () => resolve(Buffer.concat(chunks)));
    document.on("error", reject);
  });

  const left = 36;
  const right = document.page.width - 36;
  const pageBottom = document.page.height - 36;
  const columnWidth = (right - left) / columns.length;
  const rowHeight = 26;
  let y = 36;
  const drawHeader = () => {
    document.font("Helvetica-Bold").fontSize(8).fillColor("#173454");
    columns.forEach((column, index) => {
      const x = left + index * columnWidth;
      document.rect(x, y, columnWidth, rowHeight).fillAndStroke("#e8eef5", "#cbd5e1");
      document.fillColor("#173454").text(column.label, x + 4, y + 8, { width: columnWidth - 8, height: 12, ellipsis: true });
    });
    y += rowHeight;
  };

  document.font("Helvetica-Bold").fontSize(16).fillColor("#10213d").text(title, left, y);
  y += 26;
  document.font("Helvetica").fontSize(8).fillColor("#64748b").text(`${records.length} baris · dibuat ${new Date().toLocaleString("id-ID")}`, left, y);
  y += 18;
  drawHeader();

  records.forEach((record, rowIndex) => {
    if (y + rowHeight > pageBottom) {
      document.addPage();
      y = 36;
      drawHeader();
    }
    columns.forEach((column, index) => {
      const x = left + index * columnWidth;
      const background = rowIndex % 2 === 0 ? "#ffffff" : "#f8fafc";
      document.rect(x, y, columnWidth, rowHeight).fillAndStroke(background, "#e2e8f0");
      document.font("Helvetica").fontSize(7).fillColor("#334155")
        .text(String(record[column.name] ?? "-"), x + 4, y + 8, { width: columnWidth - 8, height: 12, ellipsis: true });
    });
    y += rowHeight;
  });

  document.end();
  return finished;
}
