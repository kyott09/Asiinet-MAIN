export type TaskFormPayload = {
  clientId?: string | number;
  employeeId?: string | number | null;
  dueDate?: string | null;
  description: string;
  service: string;
  priority?: string;
  status?: string;
  serviceDetails?: unknown;
  serviceAddress?: {
    tipoDomicilio: "casa" | "departamento" | "comercio" | "otro" | "";
    calle: string;
    numeroCasa?: string | null;
    numeroPiso?: string | null;
    informacionExtra?: string | null;
  } | null;
  visitDate?: string | null;
  visitTimeSlot?: string | null;
};

export function buildTaskPayload(input: {
  role: string;
  editingId: number | string | null;
  form: TaskFormPayload;
  canWriteVisit?: boolean;
}): Record<string, unknown> | null;
