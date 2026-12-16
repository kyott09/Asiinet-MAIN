import { useCallback, useEffect, useRef, useState } from "react";
import AccountActions from "../components/dashboard/AccountActions";
import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import Pagination from "../components/pagination/Pagination";
import { getValidPage } from "../components/pagination/paginationUtils.js";
import { cuadrillaService } from "../services/cuadrillaService";
import "./Empleados.css";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
const USERS_URL = `${API_BASE_URL}/api/users`;
const PAGE_SIZE = 10;
const EMPTY_FORM = {
  nombre: "",
  email: "",
  password: "",
  telefono: "",
  cuadrillaId: "",
};

async function requestUsers(path = "", options = {}) {
  const response = await fetch(`${USERS_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("El servidor devolvió una respuesta no válida.");
  }

  if (!response.ok) {
    const error = new Error(payload.message || "No se pudo completar la operación.");
    error.status = response.status;
    if (response.status === 401) {
      sessionStorage.removeItem("user");
      window.location.assign("/login");
    }
    throw error;
  }

  return payload;
}

function isOperator(user) {
  const role = String(user.role ?? "").trim().toLowerCase();
  return role === "operador" || role === "empleado" || role === "employee";
}

function getErrorMessage(error) {
  if (error instanceof TypeError) {
    return "No se pudo conectar con el servidor. Revisá la conexión y probá de nuevo.";
  }
  return error.message || "No se pudo completar la operación.";
}

function Empleados() {
  const dialogRef = useRef(null);
  const dialogTriggerRef = useRef(null);
  const addButtonRef = useRef(null);
  const dialogHeadingRef = useRef(null);
  const errorRef = useRef(null);
  const [employees, setEmployees] = useState([]);
  const [cuadrillas, setCuadrillas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [dialogMode, setDialogMode] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [teamFilter, setTeamFilter] = useState("");
  const [page, setPage] = useState(1);

  const fetchData = useCallback(async () => {
    const [usersResponse, teamsResponse] = await Promise.all([
      requestUsers(),
      cuadrillaService.getAll(),
    ]);
    if (!Array.isArray(usersResponse.users)) {
      throw new Error("El servidor no devolvió un listado válido de usuarios.");
    }
    if (!Array.isArray(teamsResponse.cuadrillas)) {
      throw new Error("El servidor no devolvió un listado válido de cuadrillas.");
    }
    return {
      employees: usersResponse.users.filter(isOperator),
      cuadrillas: teamsResponse.cuadrillas,
    };
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await fetchData();
      setEmployees(data.employees);
      setCuadrillas(data.cuadrillas);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [fetchData]);

  useEffect(() => {
    let active = true;
    fetchData()
      .then((data) => {
        if (!active) return;
        setEmployees(data.employees);
        setCuadrillas(data.cuadrillas);
      })
      .catch((error) => {
        if (active) setLoadError(getErrorMessage(error));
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
    if (!dialog) return;

    if (dialogMode && !dialog.open) {
      dialog.showModal();
      dialogHeadingRef.current?.focus();
    } else if (!dialogMode && dialog.open) {
      dialog.close();
    }
  }, [dialogMode]);

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase("es");
  const filteredEmployees = employees.filter((employee) => {
    const matchesQuery = !normalizedQuery
      || String(employee.nombre ?? "").toLocaleLowerCase("es").includes(normalizedQuery)
      || String(employee.email ?? "").toLocaleLowerCase("es").includes(normalizedQuery);
    const employeeTeamId = employee.cuadrilla?.id;
    const matchesTeam = teamFilter === ""
      || (teamFilter === "none" ? !employeeTeamId : Number(employeeTeamId) === Number(teamFilter));
    return matchesQuery && matchesTeam;
  });
  const totalPages = Math.ceil(filteredEmployees.length / PAGE_SIZE);
  const currentPage = getValidPage(page, totalPages);
  const visibleEmployees = filteredEmployees.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const closeDialog = () => {
    if (saving) return;
    setDialogMode(null);
    setSelectedEmployee(null);
    setForm(EMPTY_FORM);
    setFormError("");
  };

  const openCreateDialog = (event) => {
    dialogTriggerRef.current = event.currentTarget;
    setSelectedEmployee(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setDialogMode("create");
  };

  const openEditDialog = (employee, event) => {
    dialogTriggerRef.current = event.currentTarget;
    setSelectedEmployee(employee);
    setForm({
      nombre: employee.nombre ?? "",
      email: employee.email ?? "",
      password: "",
      telefono: employee.telefono ?? "",
      cuadrillaId: employee.cuadrilla?.id ? String(employee.cuadrilla.id) : "",
    });
    setFormError("");
    setDialogMode("edit");
  };

  const openDeleteDialog = (employee, event) => {
    dialogTriggerRef.current = event.currentTarget;
    setSelectedEmployee(employee);
    setFormError("");
    setDialogMode("delete");
  };

  const handleDialogClose = () => {
    setDialogMode(null);
    setSelectedEmployee(null);
    setForm(EMPTY_FORM);
    setFormError("");
    if (dialogTriggerRef.current?.isConnected) {
      dialogTriggerRef.current.focus();
    } else {
      addButtonRef.current?.focus();
    }
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    const isCreating = dialogMode === "create";
    const payload = {
      nombre: form.nombre.trim(),
      email: form.email.trim(),
      telefono: form.telefono.trim() || null,
      cuadrillaId: form.cuadrillaId ? Number(form.cuadrillaId) : null,
      ...(isCreating ? { password: form.password, role: "operador" } : {}),
      ...(!isCreating && form.password ? { password: form.password } : {}),
    };

    try {
      await requestUsers(isCreating ? "" : `/${selectedEmployee.id}`, {
        method: isCreating ? "POST" : "PUT",
        body: JSON.stringify(payload),
      });
      setDialogMode(null);
      setSelectedEmployee(null);
      setForm(EMPTY_FORM);
      setNotice(isCreating ? "Empleado creado." : "Cambios guardados.");
      await loadData();
    } catch (error) {
      setFormError(getErrorMessage(error));
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    setFormError("");
    try {
      await requestUsers(`/${selectedEmployee.id}`, { method: "DELETE" });
      setDialogMode(null);
      setSelectedEmployee(null);
      setNotice("Empleado eliminado.");
      setPage(1);
      await loadData();
    } catch (error) {
      setFormError(getErrorMessage(error));
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      setSaving(false);
    }
  };

  const renderActions = (employee) => (
    <div className="employees-actions">
      <button
        className="employees-button employees-button-secondary"
        type="button"
        aria-label={`Editar empleado ${employee.nombre}`}
        onClick={(event) => openEditDialog(employee, event)}
      >
        <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
        Editar
      </button>
      <button
        className="employees-button employees-button-danger"
        type="button"
        aria-label={`Eliminar empleado ${employee.nombre}`}
        onClick={(event) => openDeleteDialog(employee, event)}
      >
        <i className="fa-solid fa-trash-can" aria-hidden="true" />
        Eliminar
      </button>
    </div>
  );

  const renderTeam = (employee) => employee.cuadrilla
    ? <span className="employees-team">{employee.cuadrilla.nombre}</span>
    : <span className="employees-no-team">Sin asignar</span>;

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main id="main-content" tabIndex="-1" className="dashboard-content employees-content">
        <AccountActions />
        <section className="employees-page" aria-labelledby="employees-title">
          <header className="employees-header">
            <div className="employees-heading">
              <span className="employees-heading-mark" aria-hidden="true">
                <i className="fa-solid fa-id-badge" />
              </span>
              <div>
                <h1 id="employees-title">Empleados</h1>
                <p>Administrá las cuentas operativas y su asignación a cuadrillas.</p>
              </div>
            </div>
            <button
              ref={addButtonRef}
              className="employees-button employees-button-primary"
              type="button"
              onClick={openCreateDialog}
            >
              <i className="fa-solid fa-plus" aria-hidden="true" />
              Nuevo empleado
            </button>
          </header>

          <p className="employees-status-note">
            Las cuentas disponibles se muestran como habilitadas; el sistema no tiene una opción para suspenderlas.
          </p>

          {notice && (
            <p className="employees-notice" role="status" aria-live="polite">
              {notice}
            </p>
          )}

          {loading && (
            <div className="employees-loading" role="status">
              <span>Cargando empleados…</span>
              <span className="employees-skeleton" aria-hidden="true" />
              <span className="employees-skeleton" aria-hidden="true" />
              <span className="employees-skeleton" aria-hidden="true" />
            </div>
          )}

          {!loading && loadError && (
            <div className="employees-message employees-error" role="alert">
              <p>{loadError}</p>
              <button
                className="employees-button employees-button-secondary"
                type="button"
                onClick={loadData}
              >
                Reintentar
              </button>
            </div>
          )}

          {!loading && !loadError && employees.length === 0 && (
            <div className="employees-message employees-empty">
              <h2>Todavía no hay empleados</h2>
              <p>Creá una cuenta operativa para incorporarla al equipo.</p>
              <button
                className="employees-button employees-button-primary"
                type="button"
                onClick={openCreateDialog}
              >
                Crear primer empleado
              </button>
            </div>
          )}

          {!loading && !loadError && employees.length > 0 && (
            <>
              <div className="employees-toolbar">
                <label className="employees-filter" htmlFor="employees-search">
                  Buscar empleado
                  <input
                    id="employees-search"
                    type="search"
                    value={searchQuery}
                    onChange={(event) => {
                      setSearchQuery(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Nombre o email"
                  />
                </label>
                <label className="employees-filter employees-team-filter" htmlFor="employees-team-filter">
                  Cuadrilla
                  <select
                    id="employees-team-filter"
                    value={teamFilter}
                    onChange={(event) => {
                      setTeamFilter(event.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Todas las cuadrillas</option>
                    <option value="none">Sin cuadrilla</option>
                    {cuadrillas.map((cuadrilla) => (
                      <option key={cuadrilla.id} value={cuadrilla.id}>
                        {cuadrilla.nombre}{cuadrilla.activa ? "" : " (inactiva)"}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {filteredEmployees.length === 0 ? (
                <div className="employees-message employees-empty">
                  <h2>No encontramos empleados</h2>
                  <p>Probá con otro nombre, email o cuadrilla.</p>
                </div>
              ) : (
                <>
                  <div className="employees-table-wrap">
                    <table className="employees-table">
                      <thead>
                        <tr>
                          <th scope="col">Nombre</th>
                          <th scope="col">Email</th>
                          <th scope="col">Teléfono</th>
                          <th scope="col">Cuadrilla asignada</th>
                          <th scope="col">Estado</th>
                          <th scope="col"><span className="employees-sr-only">Acciones</span></th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleEmployees.map((employee) => (
                          <tr key={employee.id}>
                            <td className="employees-name">{employee.nombre}</td>
                            <td className="employees-email">{employee.email}</td>
                            <td>{employee.telefono || "Sin teléfono"}</td>
                            <td>{renderTeam(employee)}</td>
                            <td><span className="employees-status">Habilitada</span></td>
                            <td>{renderActions(employee)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <ul className="employees-cards">
                    {visibleEmployees.map((employee) => (
                      <li key={employee.id} className="employees-card">
                        <div className="employees-card-heading">
                          <span className="employees-avatar" aria-hidden="true">
                            {(employee.nombre || "E").trim().charAt(0).toLocaleUpperCase("es")}
                          </span>
                          <div>
                            <h2>{employee.nombre}</h2>
                            <span className="employees-status">Habilitada</span>
                          </div>
                        </div>
                        <dl className="employees-details">
                          <div><dt>Email</dt><dd>{employee.email}</dd></div>
                          <div><dt>Teléfono</dt><dd>{employee.telefono || "Sin teléfono"}</dd></div>
                          <div><dt>Cuadrilla</dt><dd>{renderTeam(employee)}</dd></div>
                        </dl>
                        {renderActions(employee)}
                      </li>
                    ))}
                  </ul>

                  <Pagination
                    ariaLabel="Paginación de empleados"
                    page={currentPage}
                    pageSize={PAGE_SIZE}
                    pageSizeOptions={[PAGE_SIZE]}
                    total={filteredEmployees.length}
                    totalPages={totalPages}
                    onPageChange={setPage}
                    onPageSizeChange={() => {}}
                  />
                </>
              )}
            </>
          )}
        </section>
      </main>

      <dialog
        ref={dialogRef}
        className="employees-dialog"
        aria-labelledby="employees-dialog-title"
        aria-describedby={dialogMode === "delete" ? "employees-delete-description" : undefined}
        onClose={handleDialogClose}
        onCancel={(event) => {
          if (saving) event.preventDefault();
        }}
      >
        {dialogMode === "delete" ? (
          <div className="employees-dialog-content">
            <h2 id="employees-dialog-title" ref={dialogHeadingRef} tabIndex="-1">Eliminar empleado</h2>
            <p id="employees-delete-description">
              ¿Querés eliminar la cuenta de <strong>{selectedEmployee?.nombre}</strong>?
              No se podrá eliminar si tiene tareas asociadas.
            </p>
            {formError && <p className="employees-form-error" role="alert" tabIndex="-1" ref={errorRef}>{formError}</p>}
            <div className="employees-dialog-actions">
              <button className="employees-button employees-button-secondary" type="button" onClick={closeDialog} disabled={saving}>
                Cancelar
              </button>
              <button className="employees-button employees-button-danger" type="button" onClick={handleDelete} disabled={saving}>
                {saving ? "Eliminando…" : "Eliminar empleado"}
              </button>
            </div>
          </div>
        ) : (
          <form className="employees-dialog-content employees-form" onSubmit={handleSubmit}>
            <div>
              <h2
                id="employees-dialog-title"
                ref={dialogHeadingRef}
                tabIndex="-1"
              >
                {dialogMode === "create" ? "Nuevo empleado" : "Editar empleado"}
              </h2>
              <p>Completá los datos de acceso y definí su cuadrilla.</p>
            </div>
            <label className="employees-field">
              Nombre completo
              <input
                autoComplete="name"
                name="nombre"
                value={form.nombre}
                onChange={handleFormChange}
                required
              />
            </label>
            <label className="employees-field">
              Email
              <input
                autoComplete="email"
                name="email"
                type="email"
                spellCheck="false"
                value={form.email}
                onChange={handleFormChange}
                required
              />
            </label>
            <label className="employees-field">
              Contraseña {dialogMode === "edit" && <span className="employees-optional">Opcional</span>}
              <input
                autoComplete="new-password"
                name="password"
                type="password"
                minLength={8}
                maxLength={72}
                value={form.password}
                onChange={handleFormChange}
                required={dialogMode === "create"}
                placeholder={dialogMode === "edit" ? "Dejar en blanco para mantenerla" : ""}
              />
              {dialogMode === "create" && <small>Usá entre 8 y 72 bytes.</small>}
            </label>
            <label className="employees-field">
              Teléfono
              <input
                autoComplete="tel"
                name="telefono"
                type="tel"
                value={form.telefono}
                onChange={handleFormChange}
              />
            </label>
            <label className="employees-field">
              Cuadrilla asignada
              <select name="cuadrillaId" value={form.cuadrillaId} onChange={handleFormChange}>
                <option value="">Sin cuadrilla</option>
                {cuadrillas.map((cuadrilla) => (
                  <option key={cuadrilla.id} value={cuadrilla.id}>
                    {cuadrilla.nombre}{cuadrilla.activa ? "" : " (inactiva)"}
                  </option>
                ))}
              </select>
            </label>
            {formError && <p className="employees-form-error" role="alert" tabIndex="-1" ref={errorRef}>{formError}</p>}
            <div className="employees-dialog-actions">
              <button className="employees-button employees-button-secondary" type="button" onClick={closeDialog} disabled={saving}>
                Cancelar
              </button>
              <button className="employees-button employees-button-primary" type="submit" disabled={saving}>
                {saving ? "Guardando…" : dialogMode === "create" ? "Crear empleado" : "Guardar cambios"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}

export default Empleados;
