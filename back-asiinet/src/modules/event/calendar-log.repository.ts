import { AppDataSource } from "../../database/data-source.js";
import type { EntityManager } from "typeorm";
import { CalendarLog } from "./calendar-log.entity.js";

export interface CalendarLogCreateData {
  accion: CalendarLog["accion"];
  eventoTitulo: string;
  fechaEvento: string;
  horarioEvento: string | null;
  detalles: string | null;
  usuarioId: number;
  usuarioNombre: string;
}

export interface ICalendarLogRepository {
  create: (data: CalendarLogCreateData) => Promise<CalendarLog>;
  findAll: () => Promise<CalendarLog[]>;
}

export const createCalendarLogRepository = (
  manager: EntityManager = AppDataSource.manager
): ICalendarLogRepository => {
  const repo = () => manager.getRepository(CalendarLog);

  return {
    create: async (data) => repo().save(repo().create(data)),
    findAll: async () =>
      repo().find({
        order: { createdAt: "DESC", id: "DESC" },
      }),
  };
};

export const calendarLogRepository = createCalendarLogRepository();
