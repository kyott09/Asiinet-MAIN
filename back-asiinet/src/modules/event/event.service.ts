import { normalizeRole } from "../../middlewares/auth.js";
import { AppError } from "../../middlewares/errors.js";
import {
  eventRepository as eventStoreRepository,
  runEventAuditTransaction,
} from "./event.repository.js";
import { calendarLogRepository } from "./calendar-log.repository.js";
import type { ICalendarLogRepository } from "./calendar-log.repository.js";
import * as userRepository from "../user/user.repository.js";

const todayInBuenosAires = () => {
  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const parts = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};

export interface EventActor {
  id: number;
  role?: string;
  email?: string;
  nombre?: string;
}

interface EventUserIdentity {
  id: number;
  nombre?: string | null;
  email?: string | null;
}

interface IEventUserStore {
  findById: (id: number) => Promise<EventUserIdentity | null>;
}

export interface CreateEventData {
  titulo: string;
  tipo: string;
  fecha: string;
  horario?: string | null;
  descripcion?: string | null;
}

export interface UpdateEventData {
  titulo?: string;
  tipo?: string;
  fecha?: string;
  horario?: string | null;
  descripcion?: string | null;
}

export interface EventItemLike {
  id: number;
  titulo: string;
  tipo: string;
  fecha: string;
  horario: string | null;
  descripcion: string | null;
  creadorId: number;
}

export interface IEventStore<T extends EventItemLike = EventItemLike> {
  findAll: () => Promise<T[]>;
  findById: (id: number) => Promise<T | null>;
  create: (data: any) => Promise<T>;
  save: (event: T) => Promise<T>;
  remove: (event: T) => Promise<void>;
}

type EventAuditTransaction<T extends EventItemLike> = <R>(
  operation: (
    events: IEventStore<T>,
    logs: ICalendarLogRepository
  ) => Promise<R>
) => Promise<R>;

export function createEventService<T extends EventItemLike = EventItemLike>(
  eventStore: IEventStore<T>,
  userStore?: IEventUserStore,
  todayProvider: () => string = todayInBuenosAires,
  logStore?: ICalendarLogRepository,
  auditTransaction?: EventAuditTransaction<T>
) {
  const runMutation = <R>(
    operation: (
      events: IEventStore<T>,
      logs?: ICalendarLogRepository
    ) => Promise<R>
  ) => {
    if (auditTransaction && logStore) {
      return auditTransaction((events, logs) => operation(events, logs));
    }
    return operation(eventStore, logStore);
  };

  const getActorName = async (actor: EventActor) => {
    const user = await userStore?.findById(actor.id);
    const name =
      user?.nombre?.trim() ||
      user?.email?.trim() ||
      actor.nombre?.trim() ||
      actor.email?.trim();
    if (!name) {
      throw AppError.internal("No se pudo identificar al usuario que realizó la acción.");
    }
    return name;
  };

  const createLog = (
    logs: ICalendarLogRepository | undefined,
    action: "CREACION" | "EDICION" | "ELIMINACION",
    event: EventItemLike,
    actor: EventActor,
    actorName: string,
    details: string | null
  ) =>
    logs?.create({
      accion: action,
      eventoTitulo: event.titulo,
      fechaEvento: event.fecha,
      horarioEvento: event.horario ?? null,
      detalles: details,
      usuarioId: actor.id,
      usuarioNombre: actorName,
    });

  const fieldLabels: Record<keyof UpdateEventData, string> = {
    titulo: "título",
    tipo: "tipo",
    fecha: "fecha",
    horario: "horario",
    descripcion: "descripción",
  };

  return {
    getAll: async (actor: EventActor, month?: string) => {
      let events = await eventStore.findAll();
      if (month) {
        events = events.filter(
          (e) => typeof e.fecha === "string" && e.fecha.startsWith(month)
        );
      }
      return events.map((e) => ({
        ...e,
        esPropio: e.creadorId === actor.id,
      }));
    },

    getById: async (id: number, actor: EventActor) => {
      const event = await eventStore.findById(id);
      if (!event) {
        throw AppError.notFound("Evento no encontrado");
      }
      return {
        ...event,
        esPropio: event.creadorId === actor.id,
      };
    },

    getLogs: async (actor: EventActor) => {
      const role = normalizeRole(actor.role);
      if (role !== "admin" && role !== "supervisor") {
        throw AppError.forbidden("No tenés permisos para consultar el registro de actividad");
      }
      if (!logStore) {
        throw AppError.internal("El registro de actividad no está configurado.");
      }
      return logStore.findAll();
    },

    create: async (data: CreateEventData, actor: EventActor) => {
      if (
        normalizeRole(actor.role) === "operador" &&
        data.fecha < todayProvider()
      ) {
        throw AppError.forbidden(
          "No tenés permisos para crear eventos en fechas anteriores a hoy."
        );
      }

      const actorName = logStore ? await getActorName(actor) : "";

      return runMutation(async (events, logs) => {
        const created = await events.create({
          ...data,
          horario: data.horario ?? null,
          descripcion: data.descripcion ?? null,
          creadorId: actor.id,
        });
        await createLog(logs, "CREACION", created, actor, actorName, null);

        return {
          ...created,
          esPropio: true,
        };
      });
    },

    update: async (id: number, data: UpdateEventData, actor: EventActor) => {
      const actorName = logStore ? await getActorName(actor) : "";

      return runMutation(async (events, logs) => {
        const event = await events.findById(id);
        if (!event) {
          throw AppError.notFound("Evento no encontrado");
        }

        if (event.creadorId !== actor.id) {
          throw AppError.forbidden("Solo el creador puede modificar este evento");
        }

        Object.assign(event, data);
        const saved = await events.save(event);
        const changedFields = Object.keys(data)
          .map((field) => fieldLabels[field as keyof UpdateEventData])
          .join(", ");
        await createLog(
          logs,
          "EDICION",
          saved,
          actor,
          actorName,
          `Campos modificados: ${changedFields}`
        );

        return {
          ...saved,
          esPropio: true,
        };
      });
    },

    remove: async (id: number, actor: EventActor) => {
      const actorName = logStore ? await getActorName(actor) : "";

      await runMutation(async (events, logs) => {
        const event = await events.findById(id);
        if (!event) {
          throw AppError.notFound("Evento no encontrado");
        }

        if (event.creadorId !== actor.id) {
          throw AppError.forbidden("Solo el creador puede eliminar este evento");
        }

        await events.remove(event);
        await createLog(logs, "ELIMINACION", event, actor, actorName, null);
      });
    },
  };
}

export const eventService = createEventService(
  eventStoreRepository,
  userRepository,
  todayInBuenosAires,
  calendarLogRepository,
  runEventAuditTransaction
);
