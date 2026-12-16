import { useEffect, useRef, useState } from "react";
import { getTaskServiceDetailEntries } from "../../../../../../shared/taskServiceDetails.js";
import { getTaskServiceAddressEntries } from "../../../../../../shared/taskServiceAddress.js";
import { generateReceiptPdf } from "../../../utils/generateReceiptPdf.js";
import "./TaskDetailsModal.css";

function TaskDetailsModal({ task, isClient, onClose }) {
  const dialogRef = useRef(null);
  const [receiptError, setReceiptError] = useState("");
  const serviceDetails = getTaskServiceDetailEntries(task.service, task.serviceDetails);
  const serviceAddress = getTaskServiceAddressEntries(task.serviceAddress);

  async function handleReceiptDownload() {
    setReceiptError("");
    try {
      await generateReceiptPdf(task);
    } catch {
      setReceiptError("No se pudo generar el PDF. Intentá nuevamente.");
    }
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return undefined;

    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      className="task-details-modal"
      ref={dialogRef}
      aria-labelledby="task-details-title"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="task-details-modal__layout">
        <header className="task-details-modal__header">
          <div className="task-details-modal__heading">
            <p className="task-details-modal__number">
              Solicitud n.º {task.number ?? task.id}
            </p>
            <h2 id="task-details-title">{task.service || "Detalle de tarea"}</h2>
          </div>
          <button
            className="task-details-modal__icon-button"
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalles"
            autoFocus
          >
            <i className="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </header>

        <div className="task-details-modal__body">
          {receiptError && <p className="task-details-modal__receipt-error" role="alert">{receiptError}</p>}
          <section className="task-details-modal__section" aria-labelledby="task-service-address-title">
            <h3 id="task-service-address-title">Dirección del servicio</h3>
            {serviceAddress.length > 0 ? (
              <dl className="task-details-modal__service-details">
                {serviceAddress.map((entry) => (
                  <div key={entry.label}>
                    <dt>{entry.label}</dt>
                    <dd>{entry.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="task-details-modal__empty">
                Esta solicitud no tiene una dirección registrada.
              </p>
            )}
          </section>
          <section className="task-details-modal__section" aria-labelledby="task-service-details-title">
            <h3 id="task-service-details-title">Desglose específico del servicio</h3>
            {serviceDetails.length > 0 ? (
              <dl className="task-details-modal__service-details">
                {serviceDetails.map((entry) => (
                  <div key={entry.label}>
                    <dt>{entry.label}</dt>
                    <dd>{entry.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="task-details-modal__empty">
                Esta solicitud no tiene especificaciones adicionales registradas.
              </p>
            )}
          </section>
        </div>

        <footer className="task-details-modal__footer">
          {isClient && (
            <button
              className="task-details-modal__download-button"
              type="button"
              onClick={handleReceiptDownload}
            >
              <i className="fa-solid fa-file-arrow-down" aria-hidden="true"></i>
              Descargar comprobante
            </button>
          )}
          <button className="task-details-modal__close-button" type="button" onClick={onClose}>
            Cerrar
          </button>
        </footer>
      </div>
    </dialog>
  );
}

export default TaskDetailsModal;
