import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AccountActions from "../components/dashboard/AccountActions";
import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import { calendarService } from "../services/calendarService";
import "./CalendarLogs.css";

const ACTION_LABELS = {
  CREACION: "Creación",
  EDICION: "Edición",
  ELIMINACION: "Eliminación",
};

function formatCreatedAt(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";

  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatEventDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return "Fecha no disponible";
  }

  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function CalendarLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    calendarService
      .getLogs()
      .then((payload) => {
        if (!Array.isArray(payload?.logs)) {
          throw new Error("La respuesta del servidor no contiene un registro válido.");
        }
        if (active) setLogs(payload.logs);
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(
            error.message || "No se pudo cargar el registro de actividad."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />

      <main className="dashboard-content calendar-logs-page" id="main-content">
        <AccountActions />

        <header className="calendar-logs-header">
          <div>
            <h1>Registro de actividad</h1>
            <p>Historial de cambios realizados en los eventos del calendario.</p>
          </div>
          <Link className="calendar-logs-back" to="/calendario">
            <span aria-hidden="true">←</span> Volver al calendario
          </Link>
        </header>

        {errorMessage && (
          <div className="calendar-logs-alert" role="alert">
            {errorMessage}
          </div>
        )}

        <div className="calendar-logs-table-wrap">
          <table className="calendar-logs-table">
            <thead>
              <tr>
                <th scope="col">Fecha y hora del registro</th>
                <th scope="col">Usuario</th>
                <th scope="col">Acción</th>
                <th scope="col">Evento afectado</th>
                <th scope="col">Fecha del evento</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="calendar-logs-message">
                    Cargando registro…
                  </td>
                </tr>
              ) : errorMessage ? null : logs.length === 0 ? (
                <tr>
                  <td colSpan="5" className="calendar-logs-message">
                    Todavía no hay acciones registradas.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="calendar-logs-date">
                      {formatCreatedAt(log.createdAt)}
                    </td>
                    <td>{log.usuarioNombre}</td>
                    <td>
                      <span
                        className={`calendar-log-badge calendar-log-${String(
                          log.accion
                        ).toLowerCase()}`}
                      >
                        {ACTION_LABELS[log.accion] || log.accion}
                      </span>
                    </td>
                    <td className="calendar-logs-event">
                      <strong>{log.eventoTitulo}</strong>
                      {log.detalles && <small>{log.detalles}</small>}
                    </td>
                    <td>
                      {formatEventDate(log.fechaEvento)}
                      {log.horarioEvento && (
                        <small className="calendar-logs-event-time">
                          {log.horarioEvento}
                        </small>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

export default CalendarLogs;
