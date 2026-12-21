import type { jsPDF } from "jspdf";
import { site } from "@/data/site";
import type { BizEdgeItem, BizEdgeList, BizEdgeUnit } from "@/lib/server/business";

export type EdgeListDraft = Omit<BizEdgeList, "id" | "customerId" | "orderId">;

const ROWS_PER_COLUMN = 35;
const ROWS_PER_PAGE = ROWS_PER_COLUMN * 2;

export function formatMeasure(n: number | null): string {
  return n === null ? "" : String(n).replace(".", ",");
}

/** Toplam parça adedi ve gereken bant uzunluğu (metre). Eksik ölçülü satırlar banda katılmaz. */
export function edgeTotals(items: BizEdgeItem[], unit: BizEdgeUnit) {
  let pieces = 0;
  let length = 0;
  let incomplete = 0;
  for (const it of items) {
    pieces += it.adet ?? 0;
    if (it.boy === null || it.en === null || it.adet === null) {
      incomplete += 1;
      continue;
    }
    const [boy1, en1, boy2, en2] = it.bant;
    length += it.adet * (it.boy * (Number(boy1) + Number(boy2)) + it.en * (Number(en1) + Number(en2)));
  }
  return { pieces, meters: length / (unit === "mm" ? 1000 : 100), incomplete };
}

export function formatMeters(m: number): string {
  return `${m.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m`;
}

async function fetchBase64(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("PDF için gerekli dosyalar yüklenemedi.");
  const bytes = new Uint8Array(await res.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

/** Sığmayan metni "…" ile kısaltır. */
function fit(doc: jsPDF, text: string, maxWidth: number): string {
  if (doc.getTextWidth(text) <= maxWidth) return text;
  let t = text;
  while (t && doc.getTextWidth(`${t}…`) > maxWidth) t = t.slice(0, -1);
  return `${t}…`;
}

export async function buildEdgeListPdf(list: EdgeListDraft): Promise<jsPDF> {
  const [{ jsPDF }, medium, bold, logo] = await Promise.all([
    import("jspdf"),
    fetchBase64("/fonts/PlusJakartaSans_500Medium.ttf"),
    fetchBase64("/fonts/PlusJakartaSans_700Bold.ttf"),
    fetchBase64("/images/logo-header.png"),
  ]);

  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  doc.addFileToVFS("pjs-medium.ttf", medium);
  doc.addFont("pjs-medium.ttf", "PJS", "normal");
  doc.addFileToVFS("pjs-bold.ttf", bold);
  doc.addFont("pjs-bold.ttf", "PJS", "bold");
  doc.setProperties({ title: `Kenar Bantlama - ${list.customerName || "Boş Form"}` });

  const pageCount = Math.max(1, Math.ceil(list.items.length / ROWS_PER_PAGE));
  for (let page = 0; page < pageCount; page++) {
    if (page > 0) doc.addPage();
    drawPage(doc, list, page, pageCount, logo);
  }
  return doc;
}

function drawPage(doc: jsPDF, list: EdgeListDraft, page: number, pageCount: number, logo: string) {
  const left = 10;
  const right = 200;

  // Antet
  const logoProps = doc.getImageProperties(`data:image/png;base64,${logo}`);
  const logoWidth = 48;
  doc.addImage(
    `data:image/png;base64,${logo}`,
    "PNG",
    left,
    10,
    logoWidth,
    (logoWidth * logoProps.height) / logoProps.width,
    "logo",
  );
  doc.setTextColor(20).setFont("PJS", "bold").setFontSize(12);
  doc.text("KENAR BANTLAMA LİSTESİ", right, 13.5, { align: "right" });
  doc.setFont("PJS", "normal").setFontSize(8.5);
  doc.text(`Tel: ${site.phone}`, right, 18.5, { align: "right" });
  doc.text(site.addressLines.join(", "), right, 22.8, { align: "right" });
  doc.setDrawColor(40).setLineWidth(0.4).line(left, 27, right, 27);

  // Bilgi alanları
  const field = (label: string, value: string, x: number, y: number, x2: number) => {
    doc.setFont("PJS", "bold").setFontSize(9.5).text(label, x, y);
    const start = x + doc.getTextWidth(label) + 2;
    doc.setLineWidth(0.2).setLineDashPattern([0.4, 0.8], 0).line(start, y + 1, x2, y + 1);
    doc.setLineDashPattern([], 0);
    doc.setFont("PJS", "normal");
    if (value) doc.text(fit(doc, value, x2 - start - 1), start + 1, y);
  };
  const date = list.listDate ? list.listDate.split("-").reverse().join(".") : "";
  field("Müşterinin Adı Soyadı:", list.customerName, left, 34, 146);
  field("Tarih:", date, 150, 34, right);
  field("PVC Rengi:", list.pvcColor ?? "", left, 41, 103);
  field("PVC Kalınlığı:", list.pvcThickness ?? "", 107, 41, right);
  if (list.notes) field("Açıklama:", list.notes, left, 48, right);

  // Tablolar
  const widths = [8, 23, 19, 15, 7, 7, 7, 7];
  const tableWidth = 93;
  const top = 57;
  const headHeight = 6;
  const rowHeight = 6.2;
  const bottom = top + headHeight + ROWS_PER_COLUMN * rowHeight;

  [left, right - tableWidth].forEach((x0, column) => {
    const edges = widths.reduce((acc, w) => [...acc, acc[acc.length - 1] + w], [x0]);
    const center = (c: number) => (edges[c] + edges[c + 1]) / 2;

    doc.setTextColor(20).setFont("PJS", "bold").setFontSize(8);
    doc.text(`GENEL ÖZELLİKLER (${list.unit})`, (edges[1] + edges[4]) / 2, top - 2, { align: "center" });
    doc.text("BANTLAMA", (edges[4] + edges[8]) / 2, top - 2, { align: "center" });

    doc.setFillColor(35, 35, 35).rect(x0, top, tableWidth, headHeight, "F");
    doc.setTextColor(255);
    ["No", "Boy", "En", "Adet", "Boy", "En", "Boy", "En"].forEach((h, c) =>
      doc.text(h, center(c), top + 4.1, { align: "center" }),
    );

    doc.setTextColor(20).setDrawColor(70).setLineWidth(0.2);
    for (let r = 0; r < ROWS_PER_COLUMN; r++) {
      const index = page * ROWS_PER_PAGE + column * ROWS_PER_COLUMN + r;
      const item = list.items[index];
      const y = top + headHeight + r * rowHeight;
      const base = y + 4.3;

      doc.setFont("PJS", "bold").setFontSize(8);
      doc.text(String(index + 1).padStart(2, "0"), center(0), base, { align: "center" });
      doc.setFont("PJS", "normal").setFontSize(9.5);
      if (item) {
        [item.boy, item.en, item.adet].forEach((v, c) =>
          doc.text(formatMeasure(v), center(c + 1), base, { align: "center" }),
        );
      }
      for (let b = 0; b < 4; b++) {
        const size = 4;
        const bx = center(4 + b) - size / 2;
        const by = y + (rowHeight - size) / 2;
        doc.rect(bx, by, size, size);
        if (item?.bant[b]) {
          doc.setLineWidth(0.6);
          doc.line(bx + 0.8, by + 2.1, bx + 1.7, by + 3.1);
          doc.line(bx + 1.7, by + 3.1, bx + 3.3, by + 0.9);
          doc.setLineWidth(0.2);
        }
      }
      doc.line(x0, y + rowHeight, x0 + tableWidth, y + rowHeight);
    }
    edges.forEach((x) => doc.line(x, top + headHeight, x, bottom));
  });

  // Alt bilgi
  doc.setFont("PJS", "bold").setFontSize(9);
  if (list.items.length > 0) {
    const t = edgeTotals(list.items, list.unit);
    doc.text(`Toplam parça: ${t.pieces}     Toplam bant: ${formatMeters(t.meters)}`, left, bottom + 6);
  }
  if (pageCount > 1) doc.text(`Sayfa ${page + 1} / ${pageCount}`, right, bottom + 6, { align: "right" });
}

export function edgeListFileName(list: EdgeListDraft): string {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
  const slug = list.customerName
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşü]/g, (c) => map[c])
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug ? `kenar-bantlama-${slug}-${list.listDate}.pdf` : "kenar-bantlama-bos-form.pdf";
}
