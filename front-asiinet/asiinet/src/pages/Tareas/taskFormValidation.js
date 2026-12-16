import { validateTaskServiceDetails } from "../../../../../shared/taskServiceDetails.js";
import { validateTaskServiceAddress } from "../../../../../shared/taskServiceAddress.js";
import { isInactiveTaskRequestStatus } from "../../../../../shared/taskRequestStatus.js";

export function validateTaskForm({
  form,
  tasks,
  userId,
  isClient,
  isEmployee,
  editingId,
  today,
  canWriteVisit,
  canWriteDetails,
  canWriteAddress,
}) {
  const fieldErrors = {};
  const serviceDetailsErrors = {};
  const serviceAddressErrors = {};
  const task = editingId === null
    ? null
    : tasks.find((item) => item.id === editingId);

  const createdAt = task?.createdAt ?? today;
  if (!isClient && form.dueDate && form.dueDate < createdAt) {
    fieldErrors.dueDate = "La fecha de finalización no puede ser anterior a la fecha de creación.";
  }

  if (canWriteVisit) {
    if (form.visitDate && form.visitDate < today) {
      fieldErrors.visitDate = "La fecha de visita no puede ser anterior a hoy.";
    }
    if (Boolean(form.visitDate) !== Boolean(form.visitTimeSlot)) {
      if (!form.visitDate) fieldErrors.visitDate = "Seleccioná una fecha para la visita.";
      if (!form.visitTimeSlot) {
        fieldErrors.visitTimeSlot = "Seleccioná una franja horaria para la visita.";
      }
    }
  }

  if (!isClient && !isEmployee && !form.clientId) {
    fieldErrors.clientId = "Seleccioná un cliente.";
  }

  const employeeRequired = !isClient && !isEmployee
    && (editingId === null || form.status !== "Vista");
  if (employeeRequired && !form.employeeId) {
    fieldErrors.employeeId = "Seleccioná un operador para este estado.";
  }

  if (!isEmployee && !form.service) {
    fieldErrors.service = "Seleccioná un tipo de servicio.";
  }

  if (!isEmployee && !form.description.trim()) {
    fieldErrors.description = "Ingresá una descripción del trabajo solicitado.";
  }

  if (isClient && editingId === null && form.service) {
    const hasOpenRequestByService = tasks.some((item) => (
      Number(item.clientId) === Number(userId)
      && item.service === form.service
      && !isInactiveTaskRequestStatus(item.status)
    ));

    if (hasOpenRequestByService) {
      fieldErrors.service = "Ya tenés una solicitud activa para este tipo de servicio.";
    }
  }

  if (canWriteDetails && form.serviceDetails !== null) {
    Object.assign(
      serviceDetailsErrors,
      validateTaskServiceDetails(form.service, form.serviceDetails)
    );
  }

  if (
    canWriteAddress
    && (editingId === null || form.serviceAddress?.tipoDomicilio)
  ) {
    Object.assign(serviceAddressErrors, validateTaskServiceAddress(form.serviceAddress));
  }

  return { fieldErrors, serviceDetailsErrors, serviceAddressErrors };
}
