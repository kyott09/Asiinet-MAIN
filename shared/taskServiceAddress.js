export const TASK_SERVICE_ADDRESS_TYPES = [
  { value: "casa", label: "Casa" },
  { value: "departamento", label: "Departamento" },
  { value: "comercio", label: "Comercio" },
  { value: "otro", label: "Otro" },
];

const ADDRESS_FIELD_LABELS = {
  calle: "Calle",
  numeroCasa: "Número de casa",
  numeroPiso: "Número de piso",
  informacionExtra: "Información extra",
};

export function validateTaskServiceAddress(address) {
  const errors = {};
  const typeValues = new Set(TASK_SERVICE_ADDRESS_TYPES.map(({ value }) => value));

  if (!address || typeof address !== "object" || Array.isArray(address)) {
    return { tipoDomicilio: "Seleccioná un tipo de domicilio." };
  }

  if (!typeValues.has(address.tipoDomicilio)) {
    errors.tipoDomicilio = "Seleccioná un tipo de domicilio válido.";
    return errors;
  }

  if (typeof address.calle !== "string" || !address.calle.trim()) {
    errors.calle = "Ingresá la calle.";
  }
  if (
    address.tipoDomicilio === "departamento"
    && (typeof address.numeroPiso !== "string" || !address.numeroPiso.trim())
  ) {
    errors.numeroPiso = "Ingresá el número de piso o departamento.";
  }
  if (
    address.tipoDomicilio === "otro"
    && (typeof address.informacionExtra !== "string" || !address.informacionExtra.trim())
  ) {
    errors.informacionExtra = "Ingresá información para identificar el domicilio.";
  }

  return errors;
}

export function getTaskServiceAddressEntries(address) {
  if (!address || typeof address !== "object") return [];

  const typeLabel = TASK_SERVICE_ADDRESS_TYPES.find(
    ({ value }) => value === address.tipoDomicilio
  )?.label;
  const entries = [];
  if (typeLabel) entries.push({ label: "Tipo de domicilio", value: typeLabel });

  for (const field of ["calle", "numeroCasa", "numeroPiso", "informacionExtra"]) {
    const value = address[field];
    if (typeof value !== "string" || !value.trim()) continue;
    const label = field === "numeroPiso" && address.tipoDomicilio === "departamento"
      ? "Número de piso / depto"
      : field === "numeroPiso" && address.tipoDomicilio === "comercio"
        ? "Número de piso / local"
        : ADDRESS_FIELD_LABELS[field];
    entries.push({ label, value: value.trim() });
  }

  return entries;
}
