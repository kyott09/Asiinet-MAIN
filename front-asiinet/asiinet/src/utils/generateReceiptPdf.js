import { getTaskServiceDetailEntries } from "../../../../shared/taskServiceDetails.js";
import { getTaskServiceAddressEntries } from "../../../../shared/taskServiceAddress.js";
import { formatTaskVisit } from "../../../../shared/taskVisitSlots.js";

const COLORS = {
  orange: [246, 92, 23],
  ink: [48, 40, 36],
  muted: [105, 99, 94],
  line: [222, 226, 221],
  surface: [248, 248, 246],
};

function formatReceiptDate(value) {
  if (!value) return "No registrada";
  if (typeof value === "string") {
    const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnly) {
      const [, year, month, day] = dateOnly;
      return new Date(Number(year), Number(month) - 1, Number(day))
        .toLocaleDateString("es-AR", { day: "2-digit", month: "long", year: "numeric" });
    }
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export async function generateReceiptPdf(task, savePdf) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  const labelWidth = 48;
  const valueX = margin + labelWidth;
  const valueWidth = contentWidth - labelWidth;
  const contentBottom = pageHeight - 23;
  let y = 18;

  doc.setProperties({
    title: `Comprobante de solicitud ${task.id ?? ""} | Asiinet`,
    subject: "Comprobante de solicitud de servicio",
    author: "Asiinet",
  });

  function addPage() {
    doc.addPage();
    doc.setFillColor(...COLORS.orange);
    doc.rect(0, 0, pageWidth, 3, "F");
    y = 18;
  }

  function ensureSpace(height) {
    if (y + height > contentBottom) addPage();
  }

  function drawSection(title) {
    ensureSpace(13);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...COLORS.ink);
    doc.text(title, margin, y);
    doc.setDrawColor(...COLORS.orange);
    doc.setLineWidth(0.7);
    doc.line(margin, y + 2, margin + 13, y + 2);
    y += 8;
  }

  function drawRow(label, value) {
    const text = String(value || "No informado");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    const lines = doc.splitTextToSize(text, valueWidth);
    const rowHeight = Math.max(9, lines.length * 5 + 3);
    ensureSpace(rowHeight);

    doc.setFontSize(9);
    doc.setTextColor(...COLORS.muted);
    doc.text(label, margin, y + 4.5);
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.ink);
    doc.text(lines, valueX, y + 4.5);
    doc.setDrawColor(...COLORS.line);
    doc.setLineWidth(0.25);
    doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);
    y += rowHeight;
  }

  function drawParagraph(text) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.ink);
    const lines = doc.splitTextToSize(String(text || "Sin descripción registrada."), contentWidth - 8);

    lines.forEach((line) => {
      ensureSpace(6);
      doc.text(line, margin + 4, y + 4.5);
      y += 5.5;
    });
    y += 2;
  }

  doc.setFillColor(...COLORS.orange);
  doc.rect(0, 0, pageWidth, 4, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...COLORS.ink);
  const titleLines = doc.splitTextToSize(
    "ASIINET - Comprobante de Solicitud de Servicio",
    contentWidth,
  );
  doc.text(titleLines, margin, y);
  y += titleLines.length * 7 + 1;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.muted);
  doc.text("Servicios de conectividad y soporte", margin, y);
  const issuedAt = new Date().toLocaleString("es-AR", {
    dateStyle: "long",
    timeStyle: "short",
  });
  doc.text(`Emitido: ${issuedAt}`, pageWidth - margin, y, { align: "right" });
  y += 5;

  doc.setDrawColor(...COLORS.orange);
  doc.setLineWidth(1);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  doc.setFillColor(...COLORS.surface);
  doc.roundedRect(margin, y, contentWidth, 16, 1.5, 1.5, "F");
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.muted);
  doc.text("N.º DE SOLICITUD", margin + 5, y + 6);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(...COLORS.ink);
  doc.text(String(task.id ?? "servicio"), margin + 5, y + 12.5);
  y += 22;

  drawSection("Datos principales");
  drawRow("Estado actual", task.status || "Sin estado");
  drawRow("Prioridad", task.priority || "Sin prioridad");
  drawRow("Fecha de creación", formatReceiptDate(task.createdAt));
  drawRow("Visita coordinada", formatTaskVisit(task.visitDate, task.visitTimeSlot));
  drawRow("Cliente solicitante", task.client || "No informado");
  drawRow("Empleado / técnico asignado", task.employee || "Sin asignar");

  drawSection("Descripción del servicio solicitado");
  drawParagraph(task.description);

  drawSection("Dirección del servicio");
  const address = getTaskServiceAddressEntries(task.serviceAddress);
  if (address.length === 0) {
    drawRow("Dirección", "No se registró una dirección.");
  } else {
    address.forEach(({ label, value }) => drawRow(label, value));
  }

  drawSection("Desglose / detalles específicos");
  const details = getTaskServiceDetailEntries(task.service, task.serviceDetails);
  if (details.length === 0) {
    drawRow("Detalles", "No se registraron detalles específicos.");
  } else {
    details.forEach(({ label, value }) => drawRow(label, value));
  }

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...COLORS.line);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 17, pageWidth - margin, pageHeight - 17);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text(
      "Documento generado automáticamente por el sistema de gestión Asiinet",
      margin,
      pageHeight - 11,
    );
    doc.text(`${page} / ${pageCount}`, pageWidth - margin, pageHeight - 11, { align: "right" });
  }

  const fileName = `comprobante-solicitud-${task.id || "servicio"}.pdf`;
  if (savePdf) {
    savePdf(doc, fileName);
  } else {
    doc.save(fileName);
  }
}
