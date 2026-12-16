# Páginas del frontend

## Propósito

Resume el contenido, acceso, llamadas de red y estados visibles de cada página montada por `AppRoutes`.

## Responsabilidades

| Página y ruta | Acceso de ruta | Qué muestra | Endpoints que llama | Estados visibles principales |
| --- | --- | --- | --- | --- |
| Home (`/`) | Pública | Presentación institucional, red de conectividad, tipos de servicio y galería local; saludo y acción principal cambian según la sesión y el rol. | Ninguno | Contenido estático; invitación a iniciar sesión para visitantes, enlace al panel para roles internos y a solicitudes para clientes. |
| Login (`/login`) | Pública | Formulario de email y contraseña. | `POST /api/users/login` | Envío, error y transición al salir hacia el panel. |
| Register (`/register`) | Pública | Formulario de nombre, email, contraseña y confirmación. | `POST /api/users/register` | Envío, error por validación/error de servidor; éxito navega a login. |
| Panel (`/panel`) | Cualquier sesión local | Panel interno con navegación operativa, acceso a tareas y galería integrada para clientes. | Ninguno | Contenido estático; el texto de acción y la galería se adaptan al rol. |
| Profile (`/profile`) | Cualquier sesión local | Datos personales y formulario de nombre, email, fecha, domicilio, teléfono y foto comprimida en JPEG (máximo 400×400 px). | `GET /api/users/me`, `PUT /api/users/me` | Carga inicial, guardado, éxito/error; la sesión se actualiza al guardar; 401 limpia sesión local y redirige a login. |
| Users (`/users`) | Solo admin según `ProtectedRoute` | Tabla/lista adaptable de cuentas, roles y acciones de alta, edición y baja; búsqueda por nombre/correo, filtro por rol y paginación de 10 filas. | `GET /api/users`, `POST /api/users`, `PUT /api/users/:id`, `DELETE /api/users/:id` | Carga, error con reintento, lista vacía, aviso de éxito, diálogo y error de formulario; la búsqueda y el rol reinician la página. |
| Empleados (`/empleados`) | Solo admin según `ProtectedRoute` | ABM exclusivo de operadores; permite buscar, filtrar por cuadrilla, paginar y asignar o quitar cuadrilla desde el formulario. La tabla muestra nombre, email, teléfono, equipo y estado de acceso. | `GET /api/users`, `POST /api/users`, `PUT /api/users/:id`, `DELETE /api/users/:id`, `GET /api/cuadrillas` | Carga, error con reintento, lista vacía, confirmación de baja, diálogo de alta/edición y avisos. El estado se muestra como habilitado porque el modelo no contempla suspensión de cuentas. |
| Compatibilidad (`/home`) | Redirección | Redirige a `/panel`. | Ninguno | Mantiene enlaces antiguos al panel interno. |
| Gallery (`/galeria`) | Redirección | Redirige a `/`; la galería es parte de Home pública. | Ninguno | El carrusel usa navegación local. |
| Tareas (`/tareas`) | Cualquier sesión local | Solicitudes o tareas, búsqueda/filtro y formularios según rol; cada alta requiere dirección del servicio con campos dinámicos según el tipo de domicilio; `dueDate` es opcional para admin/supervisor al crear/editar y operador al actualizar, y se muestra `Sin fecha`; cliente elige visita opcional al crear y puede cancelar una solicitud pendiente propia; admin/supervisor gestionan fecha y franja en cualquier estado; todas las vistas muestran la visita programada o `A coordinar`. La tabla y las tarjetas abren una ficha modal compacta con el número de solicitud, servicio, dirección y desglose específico. El listado pagina en servidor y conserva página, tamaño y filtros en la URL. | `GET /api/tasks?page=&pageSize=&q=&status=`; `GET /api/users/assignables` para admin y supervisor; `POST`, `PUT`, `PATCH /api/tasks/:id/cancelar` y `DELETE` `/api/tasks/:id` según acción. | Carga, vacío, error, aviso de éxito, guardado/borrado/cancelación, confirmación de eliminación o cancelación, diálogo de detalles, filtros y rango/paginación accesibles. Un 401 elimina `user` de `sessionStorage` y navega a login. |
| Calendar (`/calendario`) | Admin, supervisor u operador según `allowedRoles` | Calendario mensual, leyenda, eventos con horario opcional y diálogo para ver/crear/editar/eliminar. Admin y supervisor tienen acceso al registro de actividad. | `GET /api/events?month=YYYY-MM`, `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id` | Carga, error con reintento, calendario sin/eventos, diálogo, error de operación y aviso de éxito. |
| CalendarLogs (`/calendario/logs`) | Admin o supervisor | Tabla de acciones de calendario con usuario, acción, evento, fecha y hora del registro. | `GET /api/events/logs` | Carga, error de API y estado vacío. |
| Vehículos (`/vehiculos`) | Admin, supervisor u operador según `allowedRoles` | Pestañas de vehículos, modelos y marcas; cada listado pagina de forma independiente y admite filtros/búsqueda; operadores tienen lectura y admin/supervisor escritura. | `GET`, `POST`, `PUT`, `DELETE` de `/api/vehicles`, `/api/vehicle-models` y `/api/brands` | Carga, error, listas vacías, filtros de marca/modelo y búsqueda, paginación que vuelve a la primera página al cambiar filtros, formularios, confirmación y avisos. |
| Cuadrillas (`/cuadrillas`) | Admin o supervisor | Tarjetas de cuadrillas con estado, integrantes y total de tareas asignadas; permite crear, editar miembros y estado, y eliminar liberando integrantes. | `GET`, `POST`, `PUT`, `DELETE` de `/api/cuadrillas`; `GET /api/users/assignables` para elegir operadores. | Carga, error con reintento, lista vacía, formulario, confirmación de eliminación y avisos de operación. Los operadores asignados a otra cuadrilla no se pueden seleccionar. |
| NotFound (`*`) | Pública; ruta comodín | Mensaje 404, logo y enlace a login. | Ninguno | Vista 404 estática. |

En Tareas, la solicitud de asignables se omite para cliente y operador; la página solo la envía para admin y supervisor. El backend fija el cliente a la sesión. Cliente solo puede elegir visita al crear y no puede editarla después; también puede cancelar solicitudes propias pendientes antes del inicio, con confirmación y actualización de la lista. Cliente y admin/supervisor completan una dirección del servicio al crear; admin/supervisor también pueden editarla. Operador no puede escribir visitas, detalles ni dirección. Admin/supervisor pueden gestionar visitas y detalles al crear y editar, sin bloqueo por estado. Las fechas de visita se presentan desde `YYYY-MM-DD` para evitar cambios de día por zona local. Los permisos y el alcance por recurso del backend se documentan en [task](../backend/task.md). Las páginas del panel también incluyen `AccountActions`, que llama `POST /api/users/logout` al cerrar sesión.

Para Tareas, el tamaño inicial es 20 con opciones 10, 20 y 30. La API devuelve `meta` al paginar y conserva la respuesta histórica cuando no se envían `page` ni `pageSize`. El estado de la vista está en la query URL para compartirla y restaurarla con Atrás/Adelante; los filtros reinician la página a 1. Un borrado que deja vacía la última página lleva a la última página disponible.

Usuarios muestra 10 cuentas por página y aplica la búsqueda por nombre/correo y el filtro de rol antes de paginar. Vehículos, modelos y marcas usan paginadores separados con tamaño inicial de 10 y opciones 20 y 30; cada búsqueda o filtro lleva su lista a la primera página.
Empleados muestra 10 operadores por página; búsqueda por nombre/email y filtro por cuadrilla se aplican antes de paginar y reinician la página. La asignación directa usa `cuadrillaId`; `null` representa "Sin cuadrilla". La ruta y el enlace lateral son exclusivos de admin.

## Cómo se conecta

`AppRoutes.jsx` monta las rutas y aplica restricciones locales. `DashboardSidebar` y `AccountActions` aparecen en las páginas del panel. Los endpoints son los que usan las llamadas `fetch` de cada página o servicio; la base del API proviene de `VITE_API_URL` con un valor alternativo definido en código.

## Contratos

- **Tareas y permiso de eliminar:** `Tareas.jsx` calcula `canDeleteTask` excluyendo clientes y empleados, por lo que el botón de eliminar también se muestra a supervisores. El backend protege `DELETE /api/tasks/:id` con `tasks:delete`, permiso que en la matriz actual corresponde a admin. Esta es una discrepancia observada entre la presentación de la acción y la autorización del endpoint.
- **Calendar:** la ruta limita roles en el cliente; además, las operaciones de eventos requieren permisos del backend y las mutaciones tienen regla de creador. La interfaz distingue errores de carga y mensajes de operación.
- **CalendarLogs:** el registro está protegido en el frontend y el backend para admin y supervisor; el backend ordena por fecha de creación descendente.
- **Users:** los formularios usan los endpoints administrativos de usuarios; el backend es quien aplica `users:write` y sus validaciones.
- Los datos de Home y las fotos de la galería son locales y apuntan a archivos empaquetados; no solicitan esos contenidos al API.

## Reglas de negocio

La columna de acceso describe exclusivamente la regla declarada en la ruta frontend, no una concesión de permisos del servidor. Las páginas protegidas por `ProtectedRoute` dependen de `sessionStorage`; la autorización real está en el backend, según [rutas y sesión](rutas-y-sesion.md) y [autenticación y permisos](../autenticacion-y-permisos.md).

## Errores y limitaciones conocidas

Las listas y formularios muestran estados explícitos, pero el tratamiento de 401 no es común a todas las páginas: Profile y Tareas limpian la sesión local; Users y Calendar muestran errores de solicitud sin limpieza específica observada. La prueba manual del menú móvil, teclado y responsive está pendiente.

## Archivos fuente

- `front-asiinet/asiinet/src/routes/AppRoutes.jsx`
- `front-asiinet/asiinet/src/pages/Login.jsx`
- `front-asiinet/asiinet/src/pages/Register.jsx`
- `front-asiinet/asiinet/src/pages/Home/Home.jsx`
- `front-asiinet/asiinet/src/pages/Profile.jsx`
- `front-asiinet/asiinet/src/pages/Users.jsx`
- `front-asiinet/asiinet/src/pages/Panel.jsx`
- `front-asiinet/asiinet/src/components/gallery/GalleryCarousel.jsx`
- `front-asiinet/asiinet/src/pages/Tareas/index.jsx`
- `front-asiinet/asiinet/src/pages/Tareas/taskPagination.js`
- `front-asiinet/asiinet/src/pages/Tareas/taskPagination.test.js`
- `front-asiinet/asiinet/src/components/pagination/Pagination.jsx`
- `front-asiinet/asiinet/src/components/pagination/Pagination.css`
- `front-asiinet/asiinet/src/components/pagination/paginationUtils.js`
- `front-asiinet/asiinet/src/pages/Tareas/components/TaskForm.jsx`
- `front-asiinet/asiinet/src/pages/Tareas/components/TaskTable.jsx`
- `front-asiinet/asiinet/src/pages/Tareas/components/TaskCards.jsx`
- `front-asiinet/asiinet/src/pages/Tareas/components/ServiceDetailsFields.jsx`
- `front-asiinet/asiinet/src/pages/Tareas/components/ServiceAddressFields.jsx`
- `front-asiinet/asiinet/src/pages/Tareas/components/TaskServiceDetailsDisplay.jsx`
- `shared/taskPayload.js`
- `shared/taskServiceDetails.js`
- `shared/taskVisitSlots.js`
- `front-asiinet/asiinet/src/pages/Calendar.jsx`
- `front-asiinet/asiinet/src/pages/CalendarLogs.jsx`
- `front-asiinet/asiinet/src/pages/Empleados.jsx`
- `front-asiinet/asiinet/src/pages/Empleados.css`
- `front-asiinet/asiinet/src/pages/CalendarLogs.css`
- `front-asiinet/asiinet/src/pages/NotFound.jsx`
- `front-asiinet/asiinet/src/services/calendarService.js`
- `back-asiinet/src/middlewares/auth.ts`
- `back-asiinet/src/modules/task/task.routes.ts`
- `front-asiinet/asiinet/src/pages/Vehiculos/Vehiculos.jsx`
- `front-asiinet/asiinet/src/services/vehicleService.js`
