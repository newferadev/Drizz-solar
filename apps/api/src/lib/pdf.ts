import PDFDocument from "pdfkit";
import type { Response } from "express";

const forest = "#0C3B2E";
const lime = "#C7F45B";
const paper = "#F7F5EE";
const line = "#E3E1D8";
const ink = "#151A16";
const muted = "#5E665F";

const money = (value: number | string) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(Number(value));

const date = (value: Date | string) =>
  new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric" }).format(new Date(value));

export interface DocumentData {
  kind: "Quotation" | "Invoice" | "Receipt";
  number: string;
  issued: Date | string;
  validUntil?: Date | string | null;
  business: { name: string; email: string; phone: string; address: string };
  billTo: { name: string; email?: string | null; phone?: string | null; address?: string | null };
  items: Array<{ description: string; quantity: number; unitPrice: number; total: number; category?: string | null }>;
  subtotal: number;
  discount?: number;
  tax?: number;
  total: number;
  amountPaid?: number;
  status: string;
  notes?: string | null;
  terms?: string | null;
}

export function streamDocument(res: Response, data: DocumentData, filename: string) {
  const doc = new PDFDocument({ size: "A4", margin: 48, info: { Title: `${data.kind} ${data.number}`, Author: data.business.name } });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
  doc.pipe(res);

  doc.rect(0, 0, doc.page.width, 158).fill(forest);
  doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(22).text(data.business.name, 48, 44);
  doc.font("Helvetica").fontSize(9).fillColor(lime).text("SOLAR ENERGY · INSTALLATION · SERVICE", 48, 73, { characterSpacing: 1.4 });
  doc.fillColor("#D7E3DC").fontSize(9).text(data.business.address, 48, 100);
  doc.text(`${data.business.phone}  ·  ${data.business.email}`, 48, 115);

  doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(26).text(data.kind.toUpperCase(), 48, 188);
  doc.font("Helvetica").fontSize(10).fillColor(muted).text(data.number, 48, 219);
  doc.font("Helvetica-Bold").fontSize(9).fillColor(forest).text("STATUS", 430, 188, { width: 120, align: "right" });
  doc.font("Helvetica").fontSize(10).fillColor(ink).text(data.status.replaceAll("_", " "), 430, 203, { width: 120, align: "right" });
  doc.font("Helvetica").fontSize(9).fillColor(muted).text(`Issued ${date(data.issued)}`, 430, 221, { width: 120, align: "right" });
  if (data.validUntil) doc.text(`Valid until ${date(data.validUntil)}`, 430, 235, { width: 120, align: "right" });

  doc.roundedRect(48, 264, 499, 88, 8).fill(paper).stroke(line);
  doc.fillColor(muted).font("Helvetica-Bold").fontSize(8).text("PREPARED FOR", 64, 280);
  doc.fillColor(ink).fontSize(12).text(data.billTo.name, 64, 294);
  doc.font("Helvetica").fontSize(9).fillColor(muted);
  if (data.billTo.email) doc.text(data.billTo.email, 64, 312);
  if (data.billTo.phone) doc.text(data.billTo.phone, 64, 326);
  if (data.billTo.address) doc.text(data.billTo.address, 300, 294, { width: 230 });

  const tableTop = 382;
  doc.rect(48, tableTop, 499, 26).fill(forest);
  doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(8);
  doc.text("DESCRIPTION", 60, tableTop + 9);
  doc.text("QTY", 360, tableTop + 9, { width: 40, align: "right" });
  doc.text("UNIT PRICE", 410, tableTop + 9, { width: 60, align: "right" });
  doc.text("TOTAL", 480, tableTop + 9, { width: 55, align: "right" });

  let y = tableTop + 34;
  doc.font("Helvetica").fontSize(9);
  for (const item of data.items) {
    if (y > 660) {
      doc.addPage();
      y = 60;
    }
    const rowHeight = 30;
    if (data.items.indexOf(item) % 2 === 0) doc.rect(48, y - 8, 499, rowHeight).fill("#FBFAF6");
    doc.fillColor(ink).font("Helvetica-Bold").text(item.description, 60, y, { width: 280 });
    doc.font("Helvetica").fillColor(muted).fontSize(8).text(item.category ?? "", 60, y + 12, { width: 260 });
    doc.font("Helvetica").fillColor(ink).fontSize(9);
    doc.text(String(item.quantity), 360, y, { width: 40, align: "right" });
    doc.text(money(item.unitPrice), 410, y, { width: 60, align: "right" });
    doc.text(money(item.total), 470, y, { width: 65, align: "right" });
    y += rowHeight;
    doc.moveTo(48, y - 8).lineTo(547, y - 8).strokeColor(line).lineWidth(0.5).stroke();
  }

  const totalsX = 350;
  y += 8;
  const totalRow = (label: string, value: string, bold = false, accent = false) => {
    doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(bold ? 10 : 9);
    doc.fillColor(accent ? forest : muted).text(label, totalsX, y, { width: 100 });
    doc.fillColor(accent ? forest : ink).text(value, 450, y, { width: 85, align: "right" });
    y += 18;
  };
  totalRow("Subtotal", money(data.subtotal));
  if (data.discount) totalRow("Discount", `−${money(data.discount)}`);
  if (data.tax) totalRow("Tax", money(data.tax));
  y += 3;
  doc.moveTo(totalsX, y).lineTo(535, y).strokeColor(line).stroke();
  y += 8;
  totalRow(data.kind === "Receipt" ? "Amount paid" : "Total", money(data.total), true, true);
  if (data.amountPaid !== undefined) totalRow("Paid to date", money(data.amountPaid));
  if (data.amountPaid !== undefined) totalRow("Balance", money(data.total - data.amountPaid), true);

  y += 22;
  if (data.terms) {
    doc.fillColor(forest).font("Helvetica-Bold").fontSize(8).text("PAYMENT TERMS", 48, y);
    doc.fillColor(muted).font("Helvetica").fontSize(9).text(data.terms, 48, y + 14, { width: 270, lineGap: 2 });
  }
  if (data.notes) {
    doc.fillColor(forest).font("Helvetica-Bold").fontSize(8).text("NOTES", 330, y);
    doc.fillColor(muted).font("Helvetica").fontSize(9).text(data.notes, 330, y + 14, { width: 220, lineGap: 2 });
  }

  doc.fillColor(muted).font("Helvetica").fontSize(8).text(
    "This document was generated by Drizz Solar's business platform. Quotations are estimates until confirmed by a technical site assessment.",
    48,
    760,
    { width: 499, align: "center" },
  );
  doc.end();
}
