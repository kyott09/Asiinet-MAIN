# Cuadrillas

## Alcance y acceso

Las rutas se montan en `/api/cuadrillas`. Requieren sesión y el rol `admin` o `supervisor` en todas las operaciones. El módulo agrupa usuarios con rol operador; un operador solo puede pertenecer a una cuadrilla.

## Modelo

La entidad `Cuadrilla` persiste `id`, `nombre` (obligatorio y único), `descripcion` (nullable), `activa` (por defecto `true`) y `createdAt`. Su relación OneToMany apunta a `User.empleados`. El usuario tiene `cuadrillaId` nullable y la relación ManyToOne usa `onDelete: SET NULL`.

El esquema se sincroniza con TypeORM al arrancar. La entidad se registra en `database/data-source.ts`.

## API

| Método | Ruta | Entrada / respuesta |
| --- | --- | --- |
| `GET` | `/api/cuadrillas` | `{ cuadrillas }`; cada elemento contiene `id`, `nombre`, `descripcion`, `activa`, `createdAt`, operadores públicos `{ id, nombre, email }` y `totalTareasAsignadas`. |
| `POST` | `/api/cuadrillas` | Recibe `{ nombre, descripcion?, activa?, empleadoIds? }`; responde `201 { cuadrilla }`. |
| `PUT` | `/api/cuadrillas/:id` | Acepta uno o más de `nombre`, `descripcion`, `activa`, `empleadoIds`; responde `{ cuadrilla }`. La lista vacía de integrantes los desasigna. |
| `DELETE` | `/api/cuadrillas/:id` | Desasigna integrantes y responde `{ message }`. |

`totalTareasAsignadas` cuenta todas las tareas con `employeeId` asociado a cualquiera de los integrantes de la cuadrilla, sin filtrar por estado. La carga se calcula desde `Task` y no se almacena como dato persistente.

Los nombres se normalizan quitando espacios de los extremos y deben ser únicos sin distinguir mayúsculas/minúsculas. Los cuerpos rechazan campos desconocidos, IDs de integrantes inválidos o repetidos y roles que no sean de operador. Un integrante ya asignado a otra cuadrilla produce `409`; una cuadrilla inexistente produce `404`.

## Frontend

La ruta `/cuadrillas` está restringida a `admin` y `supervisor`. La vista consulta `/api/users/assignables` para listar operadores; las personas asignadas a otro grupo aparecen deshabilitadas. Al eliminar una cuadrilla, el frontend pide confirmación y notifica que sus integrantes quedan libres.
