const INACTIVE_TASK_REQUEST_STATUSES = new Set([
  "terminada",
  "finalizada",
  "finalizado",
  "completada",
  "completado",
  "cancelada",
  "cancelado",
]);

export function isInactiveTaskRequestStatus(status) {
  if (typeof status !== "string") return false;
  return INACTIVE_TASK_REQUEST_STATUSES.has(status.trim().toLowerCase());
}
