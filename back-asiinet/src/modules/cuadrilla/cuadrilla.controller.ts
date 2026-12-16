import { Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../../middlewares/errors.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as cuadrillaService from "./cuadrilla.service.js";

const empleadoIdsSchema = z
  .array(z.number().int().positive())
  .refine((ids) => new Set(ids).size === ids.length, "No se pueden repetir integrantes");

const createSchema = z
  .object({
    nombre: z.string().trim().min(1, "El nombre es obligatorio").max(120),
    descripcion: z.string().trim().max(500).nullable().optional(),
    activa: z.boolean().optional(),
    empleadoIds: empleadoIdsSchema.optional(),
  })
  .strict();

const updateSchema = z
  .object({
    nombre: z.string().trim().min(1, "El nombre no puede estar vacío").max(120).optional(),
    descripcion: z.string().trim().max(500).nullable().optional(),
    activa: z.boolean().optional(),
    empleadoIds: empleadoIdsSchema.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Debe indicar al menos un campo para actualizar");

const parse = <T>(schema: z.ZodType<T>, input: unknown): T => {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw AppError.badRequest(result.error.issues[0]?.message ?? "Datos de cuadrilla inválidos");
  }
  return result.data;
};

export const parseCreateInput = (input: unknown) => parse(createSchema, input);
export const parseUpdateInput = (input: unknown) => parse(updateSchema, input);

export const getAll = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ cuadrillas: await cuadrillaService.getAll() });
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const input = parseCreateInput(req.body);
  const cuadrilla = await cuadrillaService.create(input);
  res.status(201).json({ cuadrilla });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw AppError.badRequest("Identificador de cuadrilla inválido");
  }

  const input = parseUpdateInput(req.body);
  const cuadrilla = await cuadrillaService.update(id, input);
  res.json({ cuadrilla });
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw AppError.badRequest("Identificador de cuadrilla inválido");
  }

  await cuadrillaService.remove(id);
  res.json({ message: "Cuadrilla eliminada" });
});
