import ServiceDetailsFields from "./ServiceDetailsFields";
import ServiceAddressFields from "./ServiceAddressFields";
import TaskFieldError from "./TaskFieldError";
import {
  NO_TASK_VISIT_LABEL,
  TASK_VISIT_TIME_SLOTS,
} from "../../../../../../shared/taskVisitSlots.js";

function TaskForm({ form, editingId, isClient, isEmployee, canEditServiceDetails, canEditServiceAddress, canEditVisit, onClearVisit, fieldErrors, serviceDetailsErrors, serviceAddressErrors, onServiceDetailsChange, onServiceAddressChange, tasks, today, clients, employees, loading, handleChange, getTaskStatusLabel, saving, handleSubmit, handleCancel }) {
  const employeeRequired = editingId === null || form.status !== "Vista";
  const employeeAssignmentError = fieldErrors.employeeId || (
    editingId !== null && employeeRequired && !form.employeeId
      ? "Seleccioná un operador para este estado."
      : ""
  );
  const errorProps = (name, hintId) => {
    const describedBy = [
      hintId,
      fieldErrors[name] ? `task-${name}-error` : null,
    ].filter(Boolean).join(" ");

    return {
      "aria-describedby": describedBy || undefined,
      "aria-invalid": Boolean(fieldErrors[name]),
    };
  };

  return (
        <section className="tasks-panel" aria-labelledby="task-form-title">
          <h2 id="task-form-title">
            {editingId !== null
              ? (isEmployee ? "Actualizar solicitud" : "Editar tarea")
              : (isClient ? "Nueva solicitud" : "Nueva tarea")}
          </h2>

          <form className="tasks-form" onSubmit={handleSubmit} noValidate>
            {!isEmployee && !isClient && (
              <div className="tasks-form-row tasks-form-row-meta">
                <label>
                  Número de tarea
                  <input
                    value={editingId !== null
                      ? tasks.find((task) => task.id === editingId)?.number ?? ""
                      : "Se asigna al guardar"}
                    readOnly
                  />
                </label>

                <label>
                  Fecha de creación
                  <input type="date" value={editingId !== null
                    ? tasks.find((task) => task.id === editingId)?.createdAt ?? today()
                    : today()} readOnly />
                </label>
              </div>
            )}

            {!isEmployee && !isClient && (
              <div className="tasks-form-row tasks-assignment-row">
                <label>
                  Cliente
                  <select
                    name="clientId"
                    value={form.clientId}
                    onChange={handleChange}
                    required
                    disabled={loading || clients.length === 0}
                    {...errorProps("clientId")}
                  >
                    <option value="">
                      {clients.length ? "Selecciona un cliente" : "No hay clientes con rol cliente"}
                    </option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.nombre} ({client.email})
                      </option>
                    ))}
                  </select>
                  <TaskFieldError id="task-clientId-error" message={fieldErrors.clientId} />
                </label>

                <label>
                  Empleado asignado
                  <select
                    name="employeeId"
                    value={form.employeeId ?? ""}
                    onChange={handleChange}
                    required={employeeRequired}
                    aria-describedby={employeeAssignmentError ? "task-employeeId-error" : undefined}
                    aria-invalid={Boolean(employeeAssignmentError)}
                    disabled={loading || (employeeRequired && employees.length === 0)}
                  >
                    <option value="" disabled={Boolean(form.employeeId)}>
                      {editingId !== null && form.status === "Vista" && !form.employeeId
                        ? "Sin asignar"
                        : employees.length ? "Selecciona un empleado" : "No hay empleados registrados"}
                    </option>
                    {employees.map((employee) => (
                      <option key={employee.id} value={employee.id}>
                        {employee.nombre} ({employee.email})
                      </option>
                    ))}
                  </select>
                  <TaskFieldError
                    id="task-employeeId-error"
                    message={employeeAssignmentError}
                  />
                </label>
              </div>
            )}

            {isClient && (
              <div className="tasks-form-row tasks-form-row-meta">
                <label>
                  Tipo de servicio
                  <input value={editingId !== null ? tasks.find((task) => task.id === editingId)?.service ?? "" : form.service} readOnly />
                </label>
                <label>
                  Fecha de creación
                  <input type="date" value={editingId !== null ? tasks.find((task) => task.id === editingId)?.createdAt ?? today() : today()} readOnly />
                </label>
              </div>
            )}

            {isEmployee && (
              <div className="tasks-form-row tasks-form-row-meta">
                <label>
                  Cliente
                  <input value={tasks.find((task) => task.id === editingId)?.client ?? ""} readOnly />
                </label>
                <label>
                  Servicio
                  <input value={tasks.find((task) => task.id === editingId)?.service ?? ""} readOnly />
                </label>
              </div>
            )}

            {!isClient && (
              <div className="tasks-form-row">
                <label>
                  Fecha de finalización
                  <input
                    type="date"
                    name="dueDate"
                    value={form.dueDate ?? ""}
                    min={editingId !== null
                      ? tasks.find((task) => task.id === editingId)?.createdAt ?? today()
                      : today()}
                    onChange={handleChange}
                    {...errorProps("dueDate", !form.dueDate ? "due-date-hint" : undefined)}
                  />
                  <TaskFieldError id="task-dueDate-error" message={fieldErrors.dueDate} />
                  {!form.dueDate && (
                    <span id="due-date-hint" className="tasks-field-hint">
                      Sin fecha
                    </span>
                  )}
                </label>

                {!isEmployee && (
                  <label>
                    Servicio
                    <select
                      name="service"
                      value={form.service}
                      onChange={handleChange}
                      required
                      {...errorProps("service")}
                    >
                      <option value="">Selecciona un servicio</option>
                      <option value="Instalación">Instalación</option>
                      <option value="Reconexión">Reconexión</option>
                      <option value="Servicio técnico">Servicio técnico</option>
                      <option value="Desconexión">Desconexión</option>
                    </select>
                    <TaskFieldError id="task-service-error" message={fieldErrors.service} />
                  </label>
                )}

                {!isEmployee && (
                  <label>
                    Prioridad
                    <select
                      name="priority"
                      value={form.priority}
                      onChange={handleChange}
                      required
                    >
                      <option value="Baja">Baja</option>
                      <option value="Media">Media</option>
                      <option value="Alta">Alta</option>
                    </select>
                  </label>
                )}
              </div>
            )}

            {isClient ? (
              editingId !== null ? (
                <>
                  <label>
                    Estado
                    <input
                      value={getTaskStatusLabel(form.status)}
                      readOnly
                    />
                  </label>

                  <label>
                    Descripción
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      placeholder="Describe el trabajo solicitado"
                      rows={4}
                      required
                      {...errorProps("description")}
                    />
                    <TaskFieldError id="task-description-error" message={fieldErrors.description} />
                  </label>
                </>
              ) : (
                <>
                  <div className="tasks-form-row">
                    <label>
                      Tipo de servicio
                      <select
                        name="service"
                        value={form.service}
                        onChange={handleChange}
                        required
                        {...errorProps("service")}
                      >
                        <option value="">Selecciona un servicio</option>
                        <option value="Instalación">Instalación</option>
                        <option value="Reconexión">Reconexión</option>
                        <option value="Servicio técnico">Servicio técnico</option>
                        <option value="Desconexión">Desconexión</option>
                      </select>
                      <TaskFieldError id="task-service-error" message={fieldErrors.service} />
                    </label>
                  </div>

                  <label>
                    Descripción
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      placeholder="Describe el trabajo solicitado"
                      rows={4}
                      required
                      {...errorProps("description")}
                    />
                    <TaskFieldError id="task-description-error" message={fieldErrors.description} />
                  </label>
                </>
              )
            ) : (
              <label>
                Descripción
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe el trabajo solicitado"
                  rows={4}
                  required
                  {...errorProps("description")}
                />
                <TaskFieldError id="task-description-error" message={fieldErrors.description} />
              </label>
            )}

            {canEditServiceDetails && form.service && (
              <ServiceDetailsFields
                service={form.service}
                value={form.serviceDetails}
                errors={serviceDetailsErrors}
                disabled={saving}
                onChange={onServiceDetailsChange}
              />
            )}

            {canEditServiceAddress && (
              <ServiceAddressFields
                value={form.serviceAddress}
                errors={serviceAddressErrors}
                disabled={saving}
                required={editingId === null}
                onChange={onServiceAddressChange}
              />
            )}

            {canEditVisit && (
              <fieldset className="tasks-visit" disabled={saving}>
                <legend>Visita al domicilio</legend>
                <div className="tasks-form-row tasks-visit-fields">
                  <label>
                    Fecha de visita
                    <input
                      type="date"
                      name="visitDate"
                      value={form.visitDate}
                      min={today()}
                      onChange={handleChange}
                      {...errorProps("visitDate")}
                    />
                    <TaskFieldError id="task-visitDate-error" message={fieldErrors.visitDate} />
                  </label>
                  <label>
                    Franja horaria
                    <select
                      name="visitTimeSlot"
                      value={form.visitTimeSlot}
                      onChange={handleChange}
                      {...errorProps("visitTimeSlot")}
                    >
                      <option value="">{NO_TASK_VISIT_LABEL}</option>
                      {TASK_VISIT_TIME_SLOTS.map((slot) => (
                        <option key={slot.value} value={slot.value}>{slot.label}</option>
                      ))}
                    </select>
                    <TaskFieldError id="task-visitTimeSlot-error" message={fieldErrors.visitTimeSlot} />
                  </label>
                </div>
                {canEditVisit && (form.visitDate || form.visitTimeSlot) && (
                  <button
                    className="tasks-button tasks-button-secondary"
                    type="button"
                    onClick={onClearVisit}
                  >
                    Quitar visita
                  </button>
                )}
              </fieldset>
            )}

            {(isEmployee || !isClient) && (
              <label>
                Estado
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  required
                >
                  <option value="Vista">Vista</option>
                  <option value="En proceso">En proceso</option>
                  <option value="Terminada">Terminada</option>
                  <option value="No terminada">No terminada</option>
                </select>
              </label>
            )}

            <div className="tasks-actions">
              <button className="tasks-button" type="submit" disabled={saving}>
                {saving ? "Guardando..." : editingId !== null ? (isEmployee ? "Guardá cambios" : "Guardá solicitud") : (isClient ? "Solicitar" : "Registrá tarea")}
              </button>
              <button
                className="tasks-button tasks-button-secondary"
                type="button"
                onClick={handleCancel}
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
  );
}

export default TaskForm;
