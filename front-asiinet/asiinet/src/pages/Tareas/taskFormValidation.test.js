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
        propertyType: "casa",
      },
    },
  });

  assert.equal(serviceDetailsErrors.equipment, "Revisá el equipamiento y sus cantidades.");
});
