import assert from "node:assert/strict";
import test from "node:test";
import { AppError } from "../../middlewares/errors.js";
import { parseCreateInput, parseUpdateInput } from "./cuadrilla.controller.js";

test("parses and normalizes a cuadrilla create payload", () => {
  assert.deepEqual(
    parseCreateInput({
      nombre: "  Equipo Norte  ",
      descripcion: "  Instalaciones  ",
      empleadoIds: [2, 5],
    }),
    {
      nombre: "Equipo Norte",
      descripcion: "Instalaciones",
      empleadoIds: [2, 5],
    }
  );
});

test("rejects invalid cuadrilla members and unknown payload fields", () => {
  for (const payload of [
    { nombre: "Equipo Norte", empleadoIds: [2, 2] },
    { nombre: "Equipo Norte", empleadoIds: [0] },
    { nombre: "Equipo Norte", extra: true },
  ]) {
    assert.throws(
      () => parseCreateInput(payload),
      (error: unknown) => error instanceof AppError && error.statusCode === 400
    );
  }
});

test("requires at least one field when updating a cuadrilla", () => {
  assert.throws(
    () => parseUpdateInput({}),
    (error: unknown) => error instanceof AppError && error.statusCode === 400
  );
  assert.deepEqual(parseUpdateInput({ activa: false, empleadoIds: [] }), {
    activa: false,
    empleadoIds: [],
  });
  assert.deepEqual(parseUpdateInput({ empleadoIds: [2, 5] }), {
    empleadoIds: [2, 5],
  });
});
