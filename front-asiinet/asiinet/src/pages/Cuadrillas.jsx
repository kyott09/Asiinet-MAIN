import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AccountActions from "../components/dashboard/AccountActions";
import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import { cuadrillaService } from "../services/cuadrillaService";
import "./Cuadrillas.css";

const EMPTY_FORM = {
  nombre: "",
  descripcion: "",
  activa: true,
  empleadoIds: [],
};

function Cuadrillas() {
  const dialogRef = useRef(null);
  const nameInputRef = useRef(null);
  const [cuadrillas, setCuadrillas] = useState([]);
  const [empleados, setEmpleados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCuadrilla, setSelectedCuadrilla] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const fetchData = useCallback(async () => {
    const [cuadrillasResponse, usersResponse] = await Promise.all([
      cuadrillaService.getAll(),
      cuadrillaService.getAssignableUsers(),
    ]);
    if (!Array.isArray(cuadrillasResponse.cuadrillas)) {
      throw new Error("El servidor no devolvió un listado válido de cuadrillas.");
    }
    if (!Array.isArray(usersResponse.employees)) {
      throw new Error("El servidor no devolvió un listado válido de operadores.");
    }
    return {
      cuadrillas: cuadrillasResponse.cuadrillas,
      empleados: usersResponse.employees,
    };
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await fetchData();
      setCuadrillas(data.cuadrillas);
      setEmpleados(data.empleados);
    } catch (error) {
      setLoadError(error.message || "No se pudieron cargar las cuadrillas.");
    } finally {
      setLoading(false);
    }
  }, [fetchData]);

  useEffect(() => {
    let active = true;
    fetchData()
      .then((data) => {
        if (!active) return;
        setCuadrillas(data.cuadrillas);
        setEmpleados(data.empleados);
      })
      .catch((error) => {
        if (active) setLoadError(error.message || "No se pudieron cargar las cuadrillas.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchData]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (dialogOpen && !dialog.open) {
      dialog.showModal();
      nameInputRef.current?.focus();
    } else if (!dialogOpen && dialog.open) {
      dialog.close();
    }
    return undefined;
  }, [dialogOpen]);

  const assignedElsewhere = useMemo(() => {
    const assignments = new Map();
    for (const cuadrilla of cuadrillas) {
      if (
        selectedCuadrilla &&
        Number(cuadrilla.id) === Number(selectedCuadrilla.id)
      ) {
        continue;
      }
      for (const empleado of cuadrilla.empleados ?? []) {
        assignments.set(Number(empleado.id), cuadrilla.nombre);
      }
    }
    return assignments;
  }, [cuadrillas, selectedCuadrilla]);

  const closeDialog = () => {
    if (saving) return;
    setDialogOpen(false);
    setSelectedCuadrilla(null);
    setForm(EMPTY_FORM);
    setFormError("");
  };

  const openDialog = (cuadrilla = null) => {
    setSelectedCuadrilla(cuadrilla);
    setForm(
      cuadrilla
        ? {
            nombre: cuadrilla.nombre,
            descripcion: cuadrilla.descripcion ?? "",
            activa: cuadrilla.activa,
            empleadoIds: (cuadrilla.empleados ?? [])
              .map((empleado) => Number(empleado.id))
              .filter((id) => Number.isSafeInteger(id) && id > 0),
          }
        : EMPTY_FORM
    );
    setFormError("");
    setDialogOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    const payload = {
      nombre: form.nombre.trim(),
      descripcion: form.descripcion.trim() || null,
      activa: form.activa,
      empleadoIds: form.empleadoIds.map(Number),
    };

    try {
      if (selectedCuadrilla) {
        await cuadrillaService.update(selectedCuadrilla.id, payload);
        setNotice("Cambios guardados.");
      } else {
        await cuadrillaService.create(payload);
        setNotice("Cuadrilla creada.");
      }
      setDialogOpen(false);
      setSelectedCuadrilla(null);
      setForm(EMPTY_FORM);
      await loadData();
    } catch (error) {
      setFormError(error.message || "No se pudo guardar la cuadrilla.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cuadrilla) => {
    const confirmed = window.confirm(
      `¿Eliminar la cuadrilla "${cuadrilla.nombre}"? Sus integrantes quedarán sin cuadrilla.`
    );
    if (!confirmed) return;

    setDeletingId(cuadrilla.id);
    setLoadError("");
    try {
      await cuadrillaService.remove(cuadrilla.id);
      setNotice("Cuadrilla eliminada. Sus integrantes quedaron disponibles.");
      await loadData();
    } catch (error) {
      setLoadError(error.message || "No se pudo eliminar la cuadrilla.");
    } finally {
      setDeletingId(null);
    }
  };

  const setEmployeeSelected = (rawEmployeeId, checked) => {
    const employeeId = Number(rawEmployeeId);
    setForm((current) => ({
      ...current,
      empleadoIds: checked
        ? [...new Set([...current.empleadoIds, employeeId])]
        : current.empleadoIds.filter((id) => id !== employeeId),
    }));
  };

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main id="main-content" tabIndex="-1" className="dashboard-content cuadrillas-content">
        <AccountActions />
        <section className="cuadrillas-page" aria-labelledby="cuadrillas-title">
          <header className="cuadrillas-header">
            <div>
              <h1 id="cuadrillas-title">Cuadrillas</h1>
              <p>Organizá operadores y consultá la carga de trabajo por equipo.</p>
            </div>
            <button
              className="cuadrillas-button cuadrillas-button-primary"
              type="button"
              onClick={() => openDialog()}
            >
              <i className="fa-solid fa-plus" aria-hidden="true" />
              Nueva cuadrilla
            </button>
          </header>

          {notice && (
            <p className="cuadrillas-notice" role="status" aria-live="polite">
              {notice}
            </p>
          )}

          {loadError && (
            <div className="cuadrillas-message cuadrillas-error" role="alert">
              <p>{loadError}</p>
              <button
                className="cuadrillas-button cuadrillas-button-secondary"
                type="button"
                onClick={loadData}
              >
                Reintentar
              </button>
            </div>
          )}

          {loading && !loadError && (
            <p className="cuadrillas-message" role="status">Cargando cuadrillas…</p>
          )}

          {!loading && !loadError && cuadrillas.length === 0 && (
            <div className="cuadrillas-message cuadrillas-empty">
              <span className="cuadrillas-empty-mark" aria-hidden="true">
                <i className="fa-solid fa-people-group" />
              </span>
              <h2>Todavía no hay cuadrillas</h2>
              <p>Creá una para reunir operadores y ver sus tareas asignadas.</p>
              <button
                className="cuadrillas-button cuadrillas-button-primary"
                type="button"
                onClick={() => openDialog()}
              >
                Crear primera cuadrilla
              </button>
            </div>
          )}

          {!loading && !loadError && cuadrillas.length > 0 && (
            <div className="cuadrillas-grid">
              {cuadrillas.map((cuadrilla) => (
                <article className="cuadrilla-card" key={cuadrilla.id}>
                  <div className="cuadrilla-card-main">
                    <div className="cuadrilla-card-heading">
                      <div>
                        <h2>{cuadrilla.nombre}</h2>
                        <span className={`cuadrilla-status${cuadrilla.activa ? " is-active" : ""}`}>
                          {cuadrilla.activa ? "Activa" : "Inactiva"}
                        </span>
                      </div>
                      <div className="cuadrilla-load" aria-label={`${cuadrilla.totalTareasAsignadas} tareas asignadas`}>
                        <strong>{cuadrilla.totalTareasAsignadas}</strong>
                        <span>Tareas asignadas</span>
                      </div>
                    </div>

                    <p className="cuadrilla-description">
                      {cuadrilla.descripcion || "Sin descripción"}
                    </p>

                    <div className="cuadrilla-roster">
                      <div className="cuadrilla-roster-heading">
                        <h3>Integrantes</h3>
                        <span>{cuadrilla.empleados.length}</span>
                      </div>
                      {cuadrilla.empleados.length > 0 ? (
                        <ul className="cuadrilla-members">
                          {cuadrilla.empleados.map((empleado) => (
                            <li className="cuadrilla-member" key={empleado.id}>
                              <span className="cuadrilla-member-avatar" aria-hidden="true">
                                {(empleado.nombre || "U").trim().charAt(0).toLocaleUpperCase("es")}
                              </span>
                              <span>{empleado.nombre}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="cuadrilla-no-members">Sin integrantes asignados</p>
                      )}
                    </div>
                  </div>

                  <footer className="cuadrilla-card-actions">
                    <button
                      className="cuadrillas-button cuadrillas-button-secondary"
                      type="button"
                      onClick={() => openDialog(cuadrilla)}
                    >
                      <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
                      Editar
                    </button>
                    <button
                      className="cuadrillas-button cuadrillas-button-danger"
                      type="button"
                      disabled={deletingId === cuadrilla.id}
                      onClick={() => handleDelete(cuadrilla)}
                    >
                      <i className="fa-solid fa-trash-can" aria-hidden="true" />
                      {deletingId === cuadrilla.id ? "Eliminando…" : "Eliminar"}
                    </button>
                  </footer>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <dialog
        ref={dialogRef}
        className="cuadrilla-dialog"
        aria-labelledby="cuadrilla-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
        onClose={() => {
          setDialogOpen(false);
          setFormError("");
        }}
      >
        <form className="cuadrilla-dialog-content" onSubmit={handleSubmit}>
          <div className="cuadrilla-dialog-heading">
            <div>
              <h2 id="cuadrilla-dialog-title">
                {selectedCuadrilla ? "Editar cuadrilla" : "Nueva cuadrilla"}
              </h2>
              <p>Definí el equipo y elegí sus integrantes.</p>
            </div>
            <button
              className="cuadrilla-close"
              type="button"
              aria-label="Cerrar"
              onClick={closeDialog}
              disabled={saving}
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </div>

          <label className="cuadrilla-field" htmlFor="cuadrilla-name">
            Nombre
            <input
              ref={nameInputRef}
              id="cuadrilla-name"
              name="nombre"
              value={form.nombre}
              maxLength={120}
              required
              onChange={(event) => setForm((current) => ({ ...current, nombre: event.target.value }))}
            />
          </label>

          <label className="cuadrilla-field" htmlFor="cuadrilla-description">
            Descripción
            <textarea
              id="cuadrilla-description"
              name="descripcion"
              rows="3"
              maxLength={500}
              value={form.descripcion}
              onChange={(event) => setForm((current) => ({ ...current, descripcion: event.target.value }))}
            />
          </label>

          <label className="cuadrilla-active-toggle">
            <input
              type="checkbox"
              checked={form.activa}
              onChange={(event) => setForm((current) => ({ ...current, activa: event.target.checked }))}
            />
            <span>Cuadrilla activa</span>
          </label>

          <fieldset className="cuadrilla-employee-fieldset">
            <legend>Integrantes disponibles</legend>
            {empleados.length === 0 ? (
              <p className="cuadrilla-employee-help">No hay operadores disponibles para asignar.</p>
            ) : (
              <div className="cuadrilla-employee-list">
                {empleados.map((empleado) => {
                  const employeeId = Number(empleado.id);
                  const assignedTo = assignedElsewhere.get(employeeId);
                  const checked = form.empleadoIds.includes(employeeId);
                  return (
                    <label className={`cuadrilla-employee-option${assignedTo ? " is-assigned" : ""}`} key={employeeId}>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={Boolean(assignedTo)}
                        onChange={(event) =>
                          setEmployeeSelected(employeeId, event.target.checked)
                        }
                      />
                      <span className="cuadrilla-employee-identity">
                        <strong>{empleado.nombre}</strong>
                        <small>{assignedTo ? `En ${assignedTo}` : empleado.email}</small>
                      </span>
                      {assignedTo && <span className="cuadrilla-employee-lock">Asignado</span>}
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>

          {formError && <p className="cuadrilla-form-error" role="alert">{formError}</p>}

          <div className="cuadrilla-dialog-actions">
            <button
              className="cuadrillas-button cuadrillas-button-secondary"
              type="button"
              onClick={closeDialog}
              disabled={saving}
            >
              Cancelar
            </button>
            <button
              className="cuadrillas-button cuadrillas-button-primary"
              type="submit"
              disabled={saving}
            >
              {saving ? "Guardando…" : selectedCuadrilla ? "Guardar cambios" : "Crear cuadrilla"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

export default Cuadrillas;
