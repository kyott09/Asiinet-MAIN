import { AppDataSource } from "../../database/data-source.js";
import type { EntityManager } from "typeorm";
import { createCalendarLogRepository } from "./calendar-log.repository.js";
import type { ICalendarLogRepository } from "./calendar-log.repository.js";
import { Event } from "./event.entity.js";

export interface IEventRepository {
  findAll: () => Promise<Event[]>;
  findById: (id: number) => Promise<Event | null>;
  create: (data: Partial<Event>) => Promise<Event>;
  save: (event: Event) => Promise<Event>;
  remove: (event: Event) => Promise<void>;
}

export const createEventRepository = (
  manager: EntityManager = AppDataSource.manager
): IEventRepository => {
  const repo = () => manager.getRepository(Event);

  return {
    findAll: async () =>
      repo().find({
        relations: { creador: true },
        order: { fecha: "ASC", id: "ASC" },
      }),

    findById: async (id: number) =>
      repo().findOne({
        where: { id },
        relations: { creador: true },
      }),

    create: async (data: Partial<Event>) =>
      repo().save(repo().create(data)),

    save: async (event: Event) =>
      repo().save(event),

    remove: async (event: Event) => {
      await repo().remove(event);
    },
  };
};

export const eventRepository = createEventRepository();

export const runEventAuditTransaction = <T>(
  operation: (
    events: IEventRepository,
    logs: ICalendarLogRepository
  ) => Promise<T>
) =>
  AppDataSource.transaction((manager) =>
    operation(
      createEventRepository(manager),
      createCalendarLogRepository(manager)
    )
  );
