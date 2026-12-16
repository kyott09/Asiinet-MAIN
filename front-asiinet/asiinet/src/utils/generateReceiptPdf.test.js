import assert from "node:assert/strict";
import test from "node:test";
import { generateReceiptPdf } from "./generateReceiptPdf.js";

test("genera y descarga un PDF con el nombre de la solicitud", async () => {
  let downloadedFileName;
  let pdfContent;

  const captureDownload = (doc, fileName) => {
    downloadedFileName = fileName;
    pdfContent = doc.output("arraybuffer");
  };

  await generateReceiptPdf({
    id: 42,
    status: "Vista",
    priority: "Baja",
    createdAt: "2026-10-31",
    visitDate: "2026-11-02",
    visitTimeSlot: "manana",
    client: "Lucía Pérez",
    employee: "Sin asignar",
    service: "Instalación",
    description: "Instalación de conectividad.",
    serviceDetails: {
      equipment: [{ type: "modem", quantity: 1 }],
      speed: "300",
    },
    serviceAddress: {
      tipoDomicilio: "casa",
      calle: "San Martín",
      numeroCasa: "140",
      informacionExtra: "Portón azul",
    },
  }, captureDownload);

  assert.equal(downloadedFileName, "comprobante-solicitud-42.pdf");
  assert.equal(new TextDecoder().decode(new Uint8Array(pdfContent)).startsWith("%PDF-"), true);
  assert.match(new TextDecoder().decode(new Uint8Array(pdfContent)), /San Mart/);
});

test("usa el nombre genérico si la solicitud no tiene id", async () => {
  let downloadedFileName;
  const captureDownload = (_doc, fileName) => {
    downloadedFileName = fileName;
  };

  await generateReceiptPdf({
    service: "Servicio técnico",
    description: "Revisar la conexión",
    serviceDetails: null,
  }, captureDownload);

  assert.equal(downloadedFileName, "comprobante-solicitud-servicio.pdf");
});
