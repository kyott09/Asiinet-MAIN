import { TASK_SERVICE_ADDRESS_TYPES } from "../../../../../../shared/taskServiceAddress.js";
import TaskFieldError from "./TaskFieldError";

function ServiceAddressFields({ value, errors = {}, disabled = false, required = true, onChange }) {
  const address = value ?? {};
  const updateField = (field, nextValue) => {
    onChange({ ...address, [field]: nextValue });
  };
  const type = address.tipoDomicilio;
  const fieldError = (name) => errors[name];
  const inputProps = (name, isRequired = false) => ({
    value: address[name] ?? "",
    onChange: (event) => updateField(name, event.target.value),
    required: isRequired,
    disabled,
    "aria-describedby": fieldError(name) ? `service-address-${name}-error` : undefined,
    "aria-invalid": Boolean(fieldError(name)),
  });

  return (
    <fieldset className="tasks-service-address" disabled={disabled}>
      <legend>Dirección del servicio</legend>
      <div className="tasks-service-address-grid">
        <label className="tasks-detail-field">
          <span>Tipo de domicilio{required ? " *" : ""}</span>
          <select
            value={type ?? ""}
            onChange={(event) => onChange({
              tipoDomicilio: event.target.value,
              calle: address.calle ?? "",
              numeroCasa: address.numeroCasa ?? "",
              numeroPiso: event.target.value === "casa" ? "" : address.numeroPiso ?? "",
              informacionExtra: address.informacionExtra ?? "",
            })}
            required={required}
            aria-describedby={fieldError("tipoDomicilio") ? "service-address-tipoDomicilio-error" : undefined}
            aria-invalid={Boolean(fieldError("tipoDomicilio"))}
          >
            <option value="" disabled={Boolean(type)}>Seleccioná un tipo de domicilio</option>
            {TASK_SERVICE_ADDRESS_TYPES.map(({ value: optionValue, label }) => (
              <option key={optionValue} value={optionValue}>{label}</option>
            ))}
          </select>
          <TaskFieldError id="service-address-tipoDomicilio-error" message={fieldError("tipoDomicilio")} />
        </label>

        {type && (
          <>
            <label className="tasks-detail-field">
              <span>Calle *</span>
              <input {...inputProps("calle", true)} maxLength={160} />
              <TaskFieldError id="service-address-calle-error" message={fieldError("calle")} />
            </label>
            <label className="tasks-detail-field">
              <span>Número de casa</span>
              <input {...inputProps("numeroCasa")} maxLength={30} />
              <TaskFieldError id="service-address-numeroCasa-error" message={fieldError("numeroCasa")} />
            </label>
            {type !== "casa" && (
              <label className="tasks-detail-field">
                <span>
                  {type === "departamento"
                    ? "Número de piso / depto *"
                    : type === "comercio" ? "Número de piso / local" : "Número de piso"}
                </span>
                <input {...inputProps("numeroPiso", type === "departamento")} maxLength={60} />
                <TaskFieldError id="service-address-numeroPiso-error" message={fieldError("numeroPiso")} />
              </label>
            )}
            <label className="tasks-detail-field tasks-detail-field-wide">
              <span>Información extra{type === "otro" ? " *" : ""}</span>
              <textarea {...inputProps("informacionExtra", type === "otro")} rows={3} maxLength={500} />
              <TaskFieldError id="service-address-informacionExtra-error" message={fieldError("informacionExtra")} />
            </label>
          </>
        )}
      </div>
    </fieldset>
  );
}

export default ServiceAddressFields;
