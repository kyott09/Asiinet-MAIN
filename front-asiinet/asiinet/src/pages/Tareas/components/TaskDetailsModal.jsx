import { useEffect, useRef } from "react";
import { getTaskServiceDetailEntries } from "../../../../../../shared/taskServiceDetails.js";
import "./TaskDetailsModal.css";

function TaskDetailsModal({ task, onClose }) {
  const dialogRef = useRef(null);
  const serviceDetails = getTaskServiceDetailEntries(task.service, task.serviceDetails);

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
          <button className="task-details-modal__close-button" type="button" onClick={onClose}>
            Cerrar
          </button>
        </footer>
      </div>
    </dialog>
  );
}

export default TaskDetailsModal;
