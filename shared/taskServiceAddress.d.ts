export type TaskServiceAddressType = "casa" | "departamento" | "comercio" | "otro";

export type TaskServiceAddress = {
  tipoDomicilio: TaskServiceAddressType;
  calle: string;
  numeroCasa?: string | null;
  numeroPiso?: string | null;
  informacionExtra?: string | null;
};

export const TASK_SERVICE_ADDRESS_TYPES: Array<{
  value: TaskServiceAddressType;
  label: string;
}>;

export function validateTaskServiceAddress(address: unknown): Record<string, string>;

export function getTaskServiceAddressEntries(
  address: TaskServiceAddress | null | undefined
): Array<{ label: string; value: string }>;
