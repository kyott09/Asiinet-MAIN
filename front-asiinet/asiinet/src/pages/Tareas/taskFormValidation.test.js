import assert from "node:assert/strict";
import test from "node:test";
import { validateTaskForm } from "./taskFormValidation.js";

const baseOptions = {
  form: {
    clientId: "",
    employeeId: "",
    dueDate: "",
    description: "",
    service: "",
    status: "Vista",
    serviceDetails: null,
    serviceAddress: {
      tipoDomicilio: "",
      calle: "",
      numeroCasa: "",
      numeroPiso: "",
      informacionExtra: "",
    },
    visitDate: "",
    visitTimeSlot: "",
  },
  tasks: [],
  userId: 7,
  isClient: true,
  isEmployee: false,
  editingId: null,
  today: "2026-12-15",
  canWriteVisit: true,
  canWriteDetails: true,
  canWriteAddress: true,
};

test("fecha de visita y franja producen errores vinculados a cada campo", () => {
  const { fieldErrors } = validateTaskForm({
    ...baseOptions,
    form: {
      ...baseOptions.form,
      service: "Instalación",
      description: "Instalar conexión",
      visitDate: "2026-12-14",
      visitTimeSlot: "",
    },
  });

  assert.equal(fieldErrors.visitDate, "La fecha de visita no puede ser anterior a hoy.");
  assert.equal(fieldErrors.visitTimeSlot, "Seleccioná una franja horaria para la visita.");
});

test("validación de solicitud asigna errores a servicio y descripción", () => {
  const { fieldErrors } = validateTaskForm(baseOptions);
  assert.equal(fieldErrors.service, "Seleccioná un tipo de servicio.");
  assert.equal(fieldErrors.description, "Ingresá una descripción del trabajo solicitado.");
});

test("las solicitudes canceladas y finalizadas no bloquean una solicitud del mismo servicio", () => {
  for (const status of [
    "Cancelada",
    "Cancelado",
    "  cancelado ",
    "Terminada",
    "Finalizada",
    "Finalizado",
    "Completada",
    "Completado",
  ]) {
    const { fieldErrors } = validateTaskForm({
      ...baseOptions,
      canWriteAddress: false,
      canWriteDetails: false,
      canWriteVisit: false,
      form: {
        ...baseOptions.form,
        service: "Desconexión",
        description: "Dar de baja el servicio",
      },
      tasks: [{ clientId: 7, service: "Desconexión", status }],
    });

    assert.equal(fieldErrors.service, undefined, status);
  }

  const { fieldErrors } = validateTaskForm({
    ...baseOptions,
    canWriteAddress: false,
    canWriteDetails: false,
    canWriteVisit: false,
    form: {
      ...baseOptions.form,
      service: "Desconexión",
      description: "Dar de baja el servicio",
    },
    tasks: [{ clientId: 7, service: "Desconexión", status: "Vista" }],
  });
  assert.equal(fieldErrors.service, "Ya tenés una solicitud activa para este tipo de servicio.");
});

test("cantidad fuera del máximo conserva la validación del detalle de servicio", () => {
  const { serviceDetailsErrors } = validateTaskForm({
    ...baseOptions,
    form: {
      ...baseOptions.form,
      service: "Instalación",
      description: "Instalar conexión",
      serviceDetails: {
        equipment: [{ type: "router", quantity: 6 }],
        speed: "100",
      },
    },
  });

  assert.equal(serviceDetailsErrors.equipment, "Revisá el equipamiento y sus cantidades.");
});

test("dirección valida calle y los requisitos dinámicos de departamento y otro", () => {
  const department = validateTaskForm({
    ...baseOptions,
    form: {
      ...baseOptions.form,
      serviceAddress: { tipoDomicilio: "departamento", calle: " ", numeroPiso: "" },
    },
  });
  assert.equal(department.serviceAddressErrors.calle, "Ingresá la calle.");
  assert.equal(
    department.serviceAddressErrors.numeroPiso,
    "Ingresá el número de piso o departamento."
  );

  const other = validateTaskForm({
    ...baseOptions,
    form: {
      ...baseOptions.form,
      serviceAddress: { tipoDomicilio: "otro", calle: "Belgrano", informacionExtra: "" },
    },
  });
  assert.equal(
    other.serviceAddressErrors.informacionExtra,
    "Ingresá información para identificar el domicilio."
  );
});
