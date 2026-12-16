# Asiinet — brief para reconstruir el frontend

## Objetivo para Claude

Rediseñar y reconstruir el frontend de Asiinet como una aplicación web clara, moderna, responsive y consistente, manteniendo la integración actual con la API. Antes de cambiar código, inspeccionar el frontend y el backend reales: este documento resume el estado observado y no reemplaza los contratos implementados.

Conservar React, Vite y React Router salvo que exista una razón técnica concreta para proponer otra cosa. No rehacer el backend, no inventar endpoints ni presentar como funcionales módulos que todavía no existen. Si se propone una función nueva que requiera cambios de API, señalarla como futura y separarla del trabajo de interfaz.

## Qué es Asiinet

Asiinet es una empresa contratista que brinda internet por cable a clientes residenciales y comerciales. El sistema apunta a centralizar operaciones que actualmente se gestionan en papel: pedidos de servicio, planificación y seguimiento de tareas, personal, vehículos y materiales.

El producto está pensado como una herramienta interna de gestión. Los perfiles de interés que se desprenden del código y del dominio son:

- **Administración:** supervisa usuarios y operaciones.
- **Personal operativo/empleados:** consulta o gestiona el trabajo asignado.
- **Clientes:** pueden figurar como solicitantes asociados a una tarea.

Los roles `admin`, `user`, `cliente` y `empleado` aparecen en distintos puntos del proyecto. La interfaz actual no tiene un flujo completo para crear o administrar todos esos tipos de usuario; validar cualquier experiencia nueva contra los roles y operaciones que realmente soporta la API.

## Tecnología y estructura real

- **Frontend:** React 19, JavaScript/JSX, Vite y React Router DOM 7.
- **Estilos:** CSS; las pantallas usan estilos globales y hojas CSS por componente/página. Font Awesome está instalado.
- **Backend:** Node.js, Express 5, TypeScript, TypeORM y MySQL (`mysql2`), autenticación JWT en cookie HTTP-only.
- **Puerto del frontend:** Vite está configurado en `http://localhost:5174`.
- **Puerto del backend:** por defecto `http://localhost:8080`.
- El frontend usa `import.meta.env.VITE_API_URL` en algunas pantallas (por defecto `http://localhost:8080`); login y registro tienen esa URL escrita directamente.

Directorios importantes:

- `front-asiinet/asiinet/src/pages/`: pantallas.
- `front-asiinet/asiinet/src/components/`: navegación, autenticación, perfil y componentes reutilizables.
- `front-asiinet/asiinet/src/assets/brand/`: logos de Asiinet.
- `back-asiinet/src/modules/user/`: usuarios y autenticación.
- `back-asiinet/src/modules/task/`: tareas.

**Nota sobre documentación:** algunos README mencionan Tailwind, Prisma, PostgreSQL u otros puertos; no coinciden con las dependencias y el código actuales. Para implementar, tomar como fuente de verdad los `package.json`, `vite.config.js` y `src/` de cada aplicación, además de los endpoints reales.

## Identidad visual existente

Usar los recursos de marca existentes en `front-asiinet/asiinet/src/assets/brand/` en vez de recrear o sustituir el logo sin necesidad. El sistema visual actual usa:

- Naranja principal `#F65C17` y naranja oscuro `#A5350F`.
- Grafito `#302824`, negro cálido `#13110F` y fondos gris verdoso claro alrededor de `#EBF1EB`.
- Interfaz predominantemente clara, con superficies blancas, bordes sobrios y acentos naranjas.
- Tipografía de sistema como base; algunas pantallas usan Arial.

Hay logos e imágenes de marca en las carpetas `brand/images`, `brand/logos` y `brand/icons`, además de tres fotos `foto1.jpg`, `foto2.jpg` y `foto3.jpg` en `src/assets/`. Reutilizar y verificar visualmente las variantes apropiadas.

El frontend actual ya contempla layouts de panel con barra lateral, encabezado de cuenta, tablas/listas, estados vacíos y formularios. La reconstrucción puede mejorar jerarquía, espaciado, navegación, coherencia entre pantallas, accesibilidad y experiencia móvil; no tiene que conservar el diseño actual pixel por pixel.

## Pantallas y rutas actuales

Las rutas registradas en `src/routes/AppRoutes.jsx` son:

| Ruta | Pantalla | Acceso / función actual |
|---|---|---|
| `/` | Inicio institucional | Pública; informa sobre Asiinet, sus servicios y trabajo; adapta saludo y acción a la sesión local. |
| `/login` | Iniciar sesión | Formulario de autenticación. |
| `/register` | Crear cuenta | Registro con nombre, email y contraseña. |
| `/panel` | Panel operativo | Requiere usuario en `sessionStorage`. |
| `/home` | Compatibilidad | Redirige a `/panel`. |
| `/profile` | Perfil | Editar nombre, email, foto, fecha de nacimiento, domicilio y teléfono. Requiere sesión. |
| `/users` | Usuarios | Protegida para `role === "admin"`; lista usuarios reales y permite alta, edición de nombre/email/rol y eliminación confirmada. |
| `/galeria` | Redirección a Home | Redirige a `/`; la galería se muestra en la portada pública. |
| `/tareas` | Tareas | Protegida; CRUD conectado a la API. |
| `/calendario` | Calendario | Protegida (`admin`, `supervisor`, `operador`); eventos con persistencia en API. Clientes sin acceso. |
| `/vehiculos` | Vehículos | Protegida (`admin`, `supervisor`, `operador`); administra vehículos, modelos y marcas. Operadores tienen lectura; admin y supervisor tienen escritura. |

La barra lateral no muestra un acceso independiente a la galería. El acceso funcional a `/vehiculos` se mantiene para los roles con permiso de lectura. Empleados, roles y documentación continúan como accesos informativos sin CRUD activo.

Hay una ruta catch-all que muestra la pantalla 404 para direcciones desconocidas.

## Funcionalidad existente que debe preservarse

### Autenticación y sesión

- Inicio de sesión: `POST /api/users/login`, cuerpo `{ email, password }`; el backend devuelve el usuario y establece una cookie de sesión HTTP-only.
- Registro: `POST /api/users/register`. La interfaz envía `nombre`, `email`, `password` y `role: "user"`.
- El usuario devuelto se guarda en `sessionStorage` bajo la clave `user`.
- La navegación protegida redirige a `/login` cuando no encuentra usuario en `sessionStorage`; `/users` requiere rol `admin`.
- Cierre de sesión: `POST /api/users/logout`, con `credentials: "include"`, y posterior limpieza del usuario local.
- Las peticiones autenticadas deben conservar `credentials: "include"`.
- La gestión administrativa usa `GET`/`POST /api/users` y `PUT`/`DELETE /api/users/:id`; el servidor exige `users:write` (solo admin).
- El alta administrativa requiere contraseña de entre 8 y 72 bytes UTF-8. No hay flujo para cambiar la contraseña propia ni para restablecer la de otro usuario.
- El middleware vuelve a cargar el rol actual desde la base en cada request autenticado; no cambiar la cookie ni el contrato JWT para implementar gestión de usuarios.
- Mostrar estados de carga y errores de la API; no reemplazarlos por éxito ficticio.

### Perfil

- `GET /api/users/me` carga los datos actuales; `PUT /api/users/me` actualiza `nombre`, `email`, `fechaNacimiento`, `domicilio`, `telefono` y `fotoPerfil`.
- Campos opcionales de perfil: fecha, domicilio y foto.
- El teléfono es opcional y se incluye en las respuestas del perfil y de login.
- La foto se redimensiona a un máximo de 400×400 px y se convierte a JPEG antes de leerse como Data URL. El backend acepta cuerpos JSON y URL-encoded de hasta 10 MB y guarda la foto en `longtext`. Al actualizar el usuario, el frontend actualiza también `sessionStorage` y emite `asiinet:user-updated`.
- Un `401` elimina la sesión local y redirige a inicio de sesión.

### Tareas

- Endpoints autenticados:
  - `GET /api/tasks` → `{ tasks }` sin paginación, para compatibilidad; con `page` o `pageSize`, `{ tasks, meta: { page, pageSize, total, totalPages } }`
  - `POST /api/tasks` → `{ task }`
  - `PUT /api/tasks/:id` → `{ task }`
  - `DELETE /api/tasks/:id` → confirmación de eliminación
- Para asignar una tarea se usa `GET /api/users/assignables` → `{ clients, employees }`.
- Campos de alta/edición administrativa: `clientId`, `employeeId`, `dueDate` (opcional), `description`, `service`, `priority` y `status`.
- Admin/supervisor pueden omitir la fecha de finalización al crear o editar; operador conserva el PUT `{ dueDate, status }` con `dueDate` opcional. Si se omite o queda vacía, se guarda `null` y no se asigna una fecha automática. `Terminada` no exige plazo.
- Si se informa `dueDate`, no puede preceder `createdAt`. Formulario, tabla y tarjetas muestran `Sin fecha` cuando está vacía.
- Servicios válidos: `Instalación`, `Reconexión`, `Servicio técnico`, `Desconexión`.
- Prioridades: `Baja`, `Media`, `Alta`.
- Estados: `Vista`, `En proceso`, `Terminada`, `No terminada` y `Cancelada`; el cliente puede cancelar sus solicitudes pendientes antes del inicio.
- La pantalla actual soporta alta, edición y eliminación con confirmación; muestra número, cliente, empleado, fechas, servicio, prioridad, estado y descripción.
- En pantallas estrechas existe una representación en tarjetas en lugar de la tabla.
- La API solo permite asociar clientes con rol `cliente` y empleados con rol `empleado`. El formulario no puede asignar hasta que existan usuarios de esos roles.
- Los detalles de servicio se despliegan en `TaskForm` según el servicio, usando `fieldset`, `legend`, etiquetas y errores en línea. La tabla y las tarjetas los muestran bajo demanda; los campos/opciones se comparten desde `shared/taskServiceDetails.js`.
- Cliente puede elegir fecha y franja de visita opcionales al crear; si no elige, el formulario y los listados muestran `A coordinar`. La fecha y franja se comparten desde `shared/taskVisitSlots.js`.
- Los payloads por rol se construyen explícitamente en `shared/taskPayload.js`: cliente crea detalles y visita opcionales y solo edita descripción; operador no escribe detalles ni visita; admin/supervisor pueden gestionar ambos al crear y editar, cualquiera sea el estado.
- En una edición administrativa, una tarea ya sin operador puede seguir sin asignación mientras el estado resultante sea `Vista`; si pasa a otro estado, el formulario requiere operador. La creación administrativa siempre requiere operador.
- El listado de tareas pagina en el servidor. La URL conserva `page`, `pageSize`, `q` y `status`; el tamaño inicial es 20 y las opciones son 10, 20 y 30. Búsqueda y estado se filtran antes del recorte, dentro del alcance autorizado por rol. La navegación de páginas usa el componente accesible compartido `components/pagination/Pagination.jsx`; al cambiar un filtro o tamaño vuelve a la primera página.
- La API limita `pageSize` a 100 y valida estrictamente los parámetros de consulta. Si la página queda fuera de rango por cambios concurrentes o borrado, devuelve una colección vacía con metadata y la interfaz vuelve a la última página válida. El número de una tarea nueva lo asigna el servidor al guardar.

### Inicio, navegación y galería

- Home pública explica los servicios de Asiinet, incluye la galería local y personaliza el saludo y la acción principal según sesión y rol. Panel mantiene la introducción operativa para usuarios autenticados.
- La navegación del panel incluye marca, secciones de registrar y accesos a calendario y documentación. La entrada de registro se puede expandir; roles se muestra condicionalmente a administradores.
- El encabezado de cuenta enlaza al perfil, muestra el nombre/avatar y permite cerrar sesión.
- La galería usa tres imágenes locales y reutiliza `GalleryCarousel`, `GalleryArrows` y `GalleryIndicators` dentro de Home pública.

### Vehículos

- `Vehiculos.jsx` presenta las pestañas de vehículos, modelos y marcas con patrón WAI-ARIA.
- `VehiclesTab`, `ModelsTab` y `BrandsTab` muestran estados de carga, error y vacío.
- Admin y supervisor pueden crear, editar y eliminar; operador solo consulta vehículos y mantiene los filtros de marca y modelo.
- `vehicleService.js` consume `/api/vehicles`, `/api/vehicle-models` y `/api/brands` con `credentials: "include"` y la base definida por `VITE_API_URL`.
- La API protege 16 rutas con `vehicles:read` y `vehicles:write`.

## Visión funcional del producto (no confundir con lo implementado)

El inicio menciona áreas que describen el alcance deseado, pero todavía no tienen su propio CRUD/API completo en este repositorio:

- **Órdenes de trabajo:** flujo previsto `nueva → vista → en proceso → terminada / no terminada`.
- **Móviles y equipos:** cuadrillas de 2 o 3 empleados asignadas a vehículos; integrantes variables.
- **Rendimiento:** productividad semanal y priorización para clientes premium.
- **Stock:** materiales como precintos, tarugos, módems y routers, con alertas de reposición.
- **Vehículos:** el módulo básico de vehículos, marcas y modelos está implementado; las verificaciones técnicas, neumáticos y mantenimiento no forman parte de este alcance.
- Módulos previstos que aparecen en la navegación: empleados, roles y documentación.

La pantalla de tareas sí permite actualmente registrar y cambiar estado de tareas, pero no hay evidencia en el backend actual de órdenes asociadas a móviles, inventario, mantenimiento, ranking o calendario. No presentar esos módulos como implementados hasta que exista backend correspondiente.

## Pautas de experiencia para la reconstrucción

1. Diseñar un panel operativo fácil de escanear: navegación persistente y clara, contenido con jerarquía, acciones primarias visibles e indicadores legibles para prioridades/estados.
2. Unificar el lenguaje visual entre login/registro y las pantallas autenticadas, manteniendo marca, contraste, tipografía y estados de foco coherentes.
3. Hacer que las vistas de tareas y perfil funcionen bien en móvil, tablet y escritorio; evitar tablas que desborden sin alternativa usable.
4. Contemplar carga, error, éxito, lista vacía, falta de permisos y sesión vencida. No ocultar errores reales de API.
5. Mantener navegación por teclado, etiquetas de formulario, nombres accesibles para iconos/controles, foco visible y confirmación clara para acciones destructivas.
6. Usar textos en español rioplatense de forma consistente (por ejemplo, “Iniciá sesión”, “Guardá cambios”), sin mezclar idiomas innecesariamente.
7. No agregar pantallas o datos de muestra que aparenten persistencia real. Si se necesitan mocks para una propuesta visual, identificarlos explícitamente y separarlos del flujo conectado a API.
8. Evitar cambiar contratos API, roles, almacenamiento de sesión o reglas de negocio solo para facilitar el diseño. Si algún contrato debe cambiar, documentar el impacto y pedir confirmación antes de hacerlo.

## Advertencias sobre el estado actual del árbol

- El estado visual completo no quedó verificado en el navegador compartido durante la preparación de este brief; validar las pantallas arrancando frontend y backend localmente.
- Hay cambios locales preexistentes sin confirmar. Revisar `git status` antes de editar y preservar cualquier trabajo existente.
- La galería independiente fue retirada; `GalleryCarousel` se reutiliza desde Home y sus estilos compartidos permanecen en `pages/Gallery.css`.
- El registro pide “Usuario” y “Nombre completo”, pero el backend solo persiste `nombre`; el nombre de usuario no es un campo del modelo actual.
- `/users/assignables` sigue alimentando los selectores de tareas; no sustituye al listado administrativo, que usa `users:write`.
- No copiar secretos ni datos de `.env` a código, documentación pública o mensajes.

## Criterios de aceptación sugeridos

- Las rutas existentes conservan sus funciones y protección de sesión/rol.
- Login, registro, perfil y CRUD de tareas siguen hablando con los endpoints descritos, usando cookies de credenciales.
- La UI se entiende en escritorio y móvil y tiene estados de carga, error y contenido vacío.
- La marca usa los logos/colores del proyecto y la navegación no apunta a pantallas inexistentes como si fueran funcionales.
- Los módulos futuros quedan identificados como prototipos o pendientes de backend.
- La aplicación compila y pasa los scripts disponibles del frontend (`npm run build` y `npm run lint`).

## Instrucción lista para reutilizar con Claude

> Lee `CLAUDE_FRONTEND_BRIEF.md` y luego inspecciona el código real de frontend y backend antes de modificar nada. Quiero que reconstruyas el frontend de Asiinet con una interfaz moderna, coherente, responsive y en español, conservando las integraciones y reglas actuales. Primero identifica el plan de cambios y cualquier limitación de API; después implementa las pantallas existentes de forma completa, sin inventar endpoints, sin borrar cambios locales y sin presentar módulos futuros como funcionales. Reutiliza los recursos de marca y valida el resultado con el build y lint existentes. Si una decisión requiere cambiar el alcance o el backend, explícala y consulta antes.
