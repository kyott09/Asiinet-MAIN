import { AppDataSource } from "../../database/data-source.js";
import { AppError } from "../../middlewares/errors.js";
import type { EntityManager, Repository } from "typeorm";
import { Task } from "../task/task.entity.js";
import { User } from "../user/user.entity.js";
import { Cuadrilla } from "./cuadrilla.entity.js";

type CuadrillaInput = {
  nombre?: string;
  descripcion?: string | null;
  activa?: boolean;
  empleadoIds?: number[];
};

const publicEmployee = (user: User) => ({
  id: user.id,
  nombre: user.nombre || "Usuario",
  email: user.email,
});

const findOperators = async (
  manager: EntityManager,
  ids: number[],
  currentCuadrillaId?: number
) => {
  if (ids.length === 0) return [];

  const employees = await manager
    .getRepository(User)
    .createQueryBuilder("user")
    .leftJoinAndSelect("user.cuadrilla", "cuadrilla")
    .setLock("pessimistic_write")
    .where("user.id IN (:...ids)", { ids })
    .andWhere("LOWER(user.role) IN (:...roles)", { roles: ["operador", "empleado"] })
    .getMany();

  if (employees.length !== ids.length) {
    throw AppError.badRequest("Uno o más integrantes no son operadores válidos");
  }

  if (
    employees.some(
      (employee) =>
        employee.cuadrilla && employee.cuadrilla.id !== currentCuadrillaId
    )
  ) {
    throw AppError.conflict("Uno o más operadores ya pertenecen a otra cuadrilla");
  }

  return employees;
};

const ensureUniqueName = async (
  repository: Repository<Cuadrilla>,
  nombre: string,
  excludedId?: number
) => {
  const query = repository
    .createQueryBuilder("cuadrilla")
    .where("LOWER(cuadrilla.nombre) = LOWER(:nombre)", { nombre });

  if (excludedId !== undefined) {
    query.andWhere("cuadrilla.id != :excludedId", { excludedId });
  }

  if (await query.getOne()) {
    throw AppError.conflict("Ya existe una cuadrilla con ese nombre");
  }
};

const replaceEmployees = async (
  manager: EntityManager,
  cuadrilla: Cuadrilla,
  employees: User[]
) => {
  const users = manager.getRepository(User);
  await users
    .createQueryBuilder()
    .update(User)
    .set({ cuadrilla: null })
    .where("cuadrillaId = :cuadrillaId", { cuadrillaId: cuadrilla.id })
    .execute();

  for (const employee of employees) {
    employee.cuadrilla = cuadrilla;
  }
  if (employees.length > 0) {
    await users.save(employees);
  }
};

const serializeCuadrilla = (
  cuadrilla: Cuadrilla,
  totalTareasAsignadas: number
) => ({
  id: cuadrilla.id,
  nombre: cuadrilla.nombre,
  descripcion: cuadrilla.descripcion,
  activa: cuadrilla.activa,
  createdAt: cuadrilla.createdAt,
  empleados: (cuadrilla.empleados ?? []).map(publicEmployee),
  totalTareasAsignadas,
});

const getTaskCounts = async (manager: EntityManager, employeeIds: number[]) => {
  const taskCounts = new Map<number, number>();
  if (employeeIds.length === 0) return taskCounts;

  const rows = await manager
    .getRepository(Task)
    .createQueryBuilder("task")
    .select("task.employeeId", "employeeId")
    .addSelect("COUNT(task.id)", "total")
    .where("task.employeeId IN (:...employeeIds)", { employeeIds })
    .groupBy("task.employeeId")
    .getRawMany<{ employeeId: number; total: string }>();

  for (const row of rows) {
    taskCounts.set(Number(row.employeeId), Number(row.total));
  }
  return taskCounts;
};

export const getAll = async () => {
  const cuadrillas = await AppDataSource.getRepository(Cuadrilla).find({
    relations: { empleados: true },
    order: { nombre: "ASC" },
  });
  const employeeIds = cuadrillas.flatMap((cuadrilla) =>
    cuadrilla.empleados.map((empleado) => empleado.id)
  );
  const taskCounts = await getTaskCounts(AppDataSource.manager, employeeIds);

  return cuadrillas.map((cuadrilla) => ({
    ...serializeCuadrilla(
      cuadrilla,
      cuadrilla.empleados.reduce(
        (total, empleado) => total + (taskCounts.get(empleado.id) ?? 0),
        0
      )
    ),
  }));
};

export const create = async (input: Required<Pick<CuadrillaInput, "nombre">> & CuadrillaInput) =>
  AppDataSource.transaction(async (manager) => {
    const cuadrillas = manager.getRepository(Cuadrilla);
    await ensureUniqueName(cuadrillas, input.nombre);
    const employees = await findOperators(manager, input.empleadoIds ?? []);

    const cuadrilla = await cuadrillas.save(
      cuadrillas.create({
        nombre: input.nombre,
        descripcion: input.descripcion ?? null,
        activa: input.activa ?? true,
      })
    );
    await replaceEmployees(manager, cuadrilla, employees);

    const saved = await cuadrillas.findOne({
      where: { id: cuadrilla.id },
      relations: { empleados: true },
    });
    if (!saved) throw AppError.internal("No se pudo recuperar la cuadrilla creada");
    const taskCounts = await getTaskCounts(
      manager,
      employees.map((employee) => employee.id)
    );
    const totalTasks = employees.reduce(
      (total, employee) => total + (taskCounts.get(employee.id) ?? 0),
      0
    );
    return serializeCuadrilla(saved, totalTasks);
  });

export const update = async (id: number, input: CuadrillaInput) =>
  AppDataSource.transaction(async (manager) => {
    const cuadrillas = manager.getRepository(Cuadrilla);
    const cuadrilla = await cuadrillas.findOneBy({ id });
    if (!cuadrilla) throw AppError.notFound("Cuadrilla no encontrada");

    const employees =
      input.empleadoIds === undefined
        ? undefined
        : await findOperators(manager, input.empleadoIds, id);
    const changes: Partial<Cuadrilla> = {};

    if (input.nombre !== undefined) {
      await ensureUniqueName(cuadrillas, input.nombre, id);
      changes.nombre = input.nombre;
    }
    if (input.descripcion !== undefined) {
      changes.descripcion = input.descripcion;
    }
    if (input.activa !== undefined) {
      changes.activa = input.activa;
    }

    if (Object.keys(changes).length > 0) {
      await cuadrillas.update(id, changes);
    }
    if (employees !== undefined) {
      await replaceEmployees(manager, cuadrilla, employees);
    }
    const updated = await cuadrillas.findOne({
      where: { id },
      relations: { empleados: true },
    });
    if (!updated) throw AppError.internal("No se pudo recuperar la cuadrilla actualizada");
    const taskCounts = await getTaskCounts(
      manager,
      updated.empleados.map((employee) => employee.id)
    );
    const totalTasks = updated.empleados.reduce(
      (total, employee) => total + (taskCounts.get(employee.id) ?? 0),
      0
    );
    return serializeCuadrilla(updated, totalTasks);
  });

export const remove = async (id: number) =>
  AppDataSource.transaction(async (manager) => {
    const cuadrillas = manager.getRepository(Cuadrilla);
    const cuadrilla = await cuadrillas.findOneBy({ id });
    if (!cuadrilla) throw AppError.notFound("Cuadrilla no encontrada");

    await manager
      .getRepository(User)
      .createQueryBuilder()
      .update(User)
      .set({ cuadrilla: null })
      .where("cuadrillaId = :id", { id })
      .execute();
    await cuadrillas.remove(cuadrilla);
  });
