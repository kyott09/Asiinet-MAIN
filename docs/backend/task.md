# Módulo task

## Propósito

Gestiona las solicitudes de servicio y tareas asignadas, con permisos por rol y comprobaciones de acceso al recurso.

## Responsabilidades

`task.routes.ts` define `GET /` (`tasks:read`), `POST /` (`tasks:create`), `PUT /:id` (`tasks:update` y acceso de recurso para actualizar), `PATCH /:id/cancelar` (solo cliente, `tasks:update` y acceso de recurso) y `DELETE /:id` (`tasks:delete` y acceso de recurso para borrar). Todas requieren sesión.

`getAll`, `create`, `update`, `cancel` y `remove` en `task.controller.ts` validan/ejecutan la operación y responden respectivamente con `{ tasks }`, `{ task }`, `{ task }`, `{ task }` y `{ message }` (altas con 201; las demás con 200). `parseTaskCreateInput` y `parseTaskUpdateInput` definen los campos aceptados según rol. `parseTaskListQuery` valida con Zod estricto los parámetros del listado paginado.

## Cómo se conecta

El middleware `requirePermission` consulta la matriz de `ROLE_PERMISSIONS`; `requireTaskAccess` carga la tarea y aplica `canAccessTask` en `middlewares/auth.ts`. `task.service.ts` valida asignaciones y serializa el resultado; `task.repository.ts` aplica alcance, filtros, conteo y recorte para la lista paginada. Los campos persistidos y las relaciones están en [base de datos](../base-de-datos.md).

## Contratos

| Rol | Leer lista | Crear | Actualizar | Eliminar |
| --- | --- | --- | --- | --- |
| Admin | Todas | Sí | Sí, campos generales | Sí |
| Supervisor | Todas | Sí | Sí, campos generales | No |
| Operador | Tareas asignadas como operador en la lista | Sí | Tareas asignadas; fecha y estado | No |
| Cliente | Sus solicitudes | Sí | Propias; descripción o cancelación mientras estén pendientes | No |

`PATCH /api/tasks/:id/cancelar` no recibe cuerpo y devuelve `{ task }` con estado `Cancelada`. Solo lo puede invocar un cliente para una solicitud propia. El servicio acepta estados iniciales `Pendiente`, `Vista`, `Solicitada` y `A coordinar`; en cualquier otro estado devuelve `400`, y una tarea ajena devuelve `403`. Las solicitudes canceladas no bloquean una nueva solicitud del mismo servicio.

El acceso de recurso para actualización permite admin y supervisor en cualquier tarea, operador únicamente si coincide `employeeId`, y cliente únicamente si coincide `clientId`. Para borrado, `canAccessTask` da acceso al admin, pero la ruta también exige `tasks:delete`, que solo tiene admin en la matriz actual. La lectura individual de `requireTaskAccess` permite operador si coincide `employeeId` o `clientId`, y cliente si coincide `clientId`; la lista de operador, en `getAll`, se filtra por `employeeId`.

### Listado y paginación

`GET /api/tasks` conserva sin parámetros la respuesta `{ tasks }` completa dentro del alcance del rol. Al recibir `page` o `pageSize`, responde `{ tasks, meta: { page, pageSize, total, totalPages } }`; por defecto usa página 1 y tamaño 20, con máximo 100. `q` busca en los campos del listado y `status` acepta `todos`, `vista`, `en_proceso`, `terminada` o `cancelacion`. Los filtros requieren activar paginación. Todos los parámetros se validan con Zod estricto: claves extra, valores repetidos o valores inválidos producen 400 con `{ status, code, message }`.

El repositorio aplica primero la visibilidad del actor (admin/supervisor, todas; operador, solo `employeeId` propio; cliente, solo `clientId` propio), luego los filtros, el conteo y `skip/take`. El orden estable es `id ASC`. Una página válida pero fuera del rango responde 200 con una lista vacía y metadata; `totalPages` es 0 cuando el resultado total es 0.

Al crear, el cliente queda fijado a la identidad de sesión; la solicitud del cliente se crea sin empleado asignado, con prioridad `Baja` y estado `Vista`. Toda solicitud nueva requiere `serviceAddress`, validada según `tipoDomicilio`: `calle` siempre es obligatoria; `numeroPiso` también para `departamento`, e `informacionExtra` para `otro`. `numeroCasa`, `numeroPiso` (salvo departamento) e `informacionExtra` (salvo otro) son opcionales según tipo. La dirección se persiste como JSON separado de `serviceDetails`. Cliente puede incluir opcionalmente una pareja completa de visita; si no la envía, ambos campos quedan `null`. Se rechaza otra solicitud activa del mismo servicio para ese cliente. Para admin/supervisor, la creación sigue exigiendo un empleado y valida que cliente y empleado tengan roles cliente y operador. `dueDate` es opcional: si se omite o llega vacío se guarda como `null`, sin fecha automática; si se informa, no puede preceder `createdAt`.

Al editar, admin/supervisor pueden conservar, quitar o modificar el operador solo con estas reglas: una tarea ya sin operador puede mantenerse así mientras el estado resultante sea `Vista`; si el estado cambia a otro valor, debe haber un operador. No se puede quitar el operador de una tarea que ya lo tiene asignado. Cliente sigue pudiendo editar solo la descripción y operador no puede editar visita ni detalles.

Los estados que no cuentan como solicitudes activas son `terminada`, `finalizada`, `finalizado`, `completada`, `completado`, `cancelada` y `cancelado`. Las reglas de normalización de campos y valores opcionales están en `parseTaskCreateInput` y `parseTaskUpdateInput` de `task.controller.ts`. Los schemas de creación y actualización son estrictos. Cliente crea con `description`, `service`, `serviceAddress` y `serviceDetails` opcional o `null`, actualiza solo descripción y cancela por el endpoint específico descrito arriba. Operador conserva el PUT limitado a `{ dueDate, status }`, con `dueDate` opcional; al omitirlo o enviarlo vacío se persiste `null`, y no puede enviar detalles, dirección ni campos de visita. Admin/supervisor pueden omitir o dejar vacío `dueDate` al crear y editar; `Terminada` no exige plazo. Cuando se informa, la fecha no puede ser anterior a `createdAt`. Admin/supervisor también pueden crear y editar `serviceDetails` opcional o `null` y editar `serviceAddress` junto con los campos administrativos y de visita.

`serviceAddress` se valida como una unión estricta discriminada por `tipoDomicilio` (`casa`, `departamento`, `comercio`, `otro`). Se acepta en creación para cliente, admin y supervisor; en edición administrativa es opcional para permitir cambios en tareas históricas y, si se omite, se conserva la dirección guardada. Las tareas anteriores sin dirección se serializan como `null`.

`serviceDetails` se valida con una unión estricta discriminada por `service`. Los campos y opciones están declarados en la única constante `SERVICE_DETAIL_OPTIONS` de `shared/taskServiceDetails.js`; sus opciones son ejemplos **a confirmar**. Instalación incluye equipamiento y cantidad, y velocidad; Reconexión motivo/equipamiento disponible; Servicio técnico problema/equipamiento afectado; Desconexión motivo y retiro de equipos. Los detalles no compatibles se rechazan con `400`. Al cambiar el servicio en una actualización administrativa sin detalles nuevos, se limpia el valor a `null`; si no cambia y el campo se omite, se conservan los detalles previamente validados. Tareas existentes sin el campo se serializan como `null`.

`visitDate` (`YYYY-MM-DD`) y `visitTimeSlot` (`manana`, `tarde` o `noche`) forman un par. La constante `TASK_VISIT_TIME_SLOTS` de `shared/taskVisitSlots.js` contiene los valores y etiquetas usados por ambos lados; `NO_TASK_VISIT_LABEL` centraliza `A coordinar`. Cliente puede asignar una visita opcional al crear. En un `PUT`, admin/supervisor pueden omitir ambos campos para conservar, enviar ambos como `null` para quitar o ambos completos para asignar/reprogramar; un par incompleto se rechaza con `400`. No hay bloqueo de visita por estado. Una visita nueva o una fecha cambiada debe ser igual o posterior al día actual de `America/Argentina/Buenos_Aires`; se comparan cadenas `YYYY-MM-DD`. Editar otros campos no revalida una visita pasada que ya existía. Cliente conserva su `PUT` de solo descripción; operador recibe `400` si intenta enviar campos de visita. Las fechas se serializan y muestran desde la cadena de fecha, sin conversión a zona local. Las tareas anteriores sin visita se serializan con ambos campos en `null`.

## Reglas de negocio

- `getAll` en `task.service.ts` limita resultados por rol como se detalla en Contratos y serializa identificadores, nombres y campos de la tarea.
- `getPage` solicita al repositorio resultados y conteo ya acotados por actor y filtros; no calcula metadata global para clientes u operadores.
- `create` aplica valores predeterminados y asociación de cliente/operador según rol; `getAssignees` verifica ambos roles.
- `update` permite al cliente cambiar solo la descripción de su solicitud, al operador la fecha y estado de su tarea asignada, y a admin/supervisor los campos generales y la visita con validación de asignaciones y estado.
- `requireTaskAccess` en `auth.ts` responde según la existencia e identidad de la tarea; la verificación de permiso de ruta se aplica además a la operación.

## Errores y limitaciones conocidas

La interfaz `Tareas.jsx` muestra el botón de eliminar a supervisores (`canDeleteTask` excluye clientes y empleados), mientras que el backend requiere `tasks:delete` y la matriz asigna ese permiso solo a admin. Es una diferencia observada entre visibilidad en interfaz y autorización de la API.

## Archivos fuente

- `back-asiinet/src/modules/task/task.routes.ts`
- `back-asiinet/src/modules/task/task.controller.ts`
- `back-asiinet/src/modules/task/task.service.ts`
- `back-asiinet/src/modules/task/task.repository.ts`
- `back-asiinet/src/middlewares/auth.ts`
- `back-asiinet/src/modules/task/task.controller.test.ts`
- `back-asiinet/src/modules/task/task.service.test.ts`
- `back-asiinet/src/modules/task/task.routes.test.ts`
- `back-asiinet/src/modules/task/task.pagination.test.ts`
- `back-asiinet/src/database/seeds/seed-clients.ts`
- `back-asiinet/src/database/seeds/seed-clients.test.ts`
- `back-asiinet/src/database/seeds/run-seed-clients.ts`
- `shared/taskServiceDetails.js`
- `shared/taskVisitSlots.js`
- `shared/taskRequestStatus.js`
- `shared/taskPayload.js`
- `front-asiinet/asiinet/src/pages/Tareas/index.jsx`
- `front-asiinet/asiinet/src/pages/Tareas/taskPagination.js`
- `front-asiinet/asiinet/src/pages/Tareas/taskPagination.test.js`
- `front-asiinet/asiinet/src/components/pagination/Pagination.jsx`
- `front-asiinet/asiinet/src/components/pagination/paginationUtils.js`
- `front-asiinet/asiinet/src/pages/Tareas/components/ServiceDetailsFields.jsx`
- `front-asiinet/asiinet/src/pages/Tareas/components/TaskServiceDetailsDisplay.jsx`
