# Plataforma Grupo Medina

Aplicación web interna para la gestión integral de eventos de Grupo Medina. Centraliza el ciclo operativo desde la captación de prospectos hasta la planificación del evento, el control de invitados, el presupuesto, los documentos comerciales y la configuración del equipo.

> Estado documentado contra el código del repositorio al 26 de julio de 2026.

## Resumen técnico

- Aplicación **single-tenant**: todo el sistema opera sobre una única organización.
- Interfaz y contenido principal en español.
- **Next.js 14 App Router** con React Server Components y componentes cliente.
- API tipada end-to-end con **tRPC** y validación mediante **Zod**.
- Persistencia con **Prisma** sobre **PostgreSQL**.
- Autenticación con credenciales y Google OAuth mediante **Auth.js / NextAuth v5 beta**.
- Sesiones JWT con roles almacenados en la sesión.
- Modelo multi-moneda para `COP`, `USD`, `EUR` y `AUD`.
- 26 páginas App Router.
- 17 routers tRPC con 102 procedures.
- 43 modelos y 17 enums en Prisma.

## Estado actual

La aplicación ya contiene las interfaces principales para operar proyectos, invitados, presupuesto, ventas, calendario y configuración. Sin embargo, todavía no debe considerarse lista para producción sin completar el endurecimiento de autenticación, crear migraciones, conectar los servicios externos requeridos y cubrir los flujos críticos con pruebas.

### Convenciones de estado

| Estado | Significado |
|---|---|
| Implementado | Existe interfaz y flujo funcional conectado al backend local. |
| Parcial | Existe una parte del flujo, pero faltan operaciones o integración. |
| Backend | El router y el modelo existen, pero no hay una interfaz completa que los exponga. |
| Pendiente | Solo hay estructura, variables o placeholders. |

## Stack

| Capa | Tecnología declarada | Uso |
|---|---|---|
| Framework | Next.js `14.2.15` | App Router, RSC, rutas y handlers HTTP. |
| UI | React `18.3` | Componentes de servidor y cliente. |
| Lenguaje | TypeScript `5.x` | Tipado estricto en frontend y backend. |
| Estilos | Tailwind CSS `3.4` | Sistema visual y utilidades CSS. |
| Componentes | Radix UI + componentes propios | Diálogos, dropdowns, inputs, cards y badges. |
| API | tRPC `11.0.0-rc` | Contrato tipado entre cliente y servidor. |
| Estado remoto | TanStack Query `5.59` | Caché, queries, mutaciones e invalidación. |
| Validación | Zod `3.23` | Validación de inputs de tRPC y credenciales. |
| Autenticación | NextAuth `5.0.0-beta.22` | Credentials, Google OAuth y sesiones JWT. |
| Adaptador de auth | `@auth/prisma-adapter` | Persistencia de usuarios y cuentas OAuth. |
| ORM | Prisma `5.20` | Modelado, consultas y generación del cliente. |
| Base de datos | PostgreSQL 16 | Persistencia relacional y campos `Decimal`/`Json`. |
| Hash de contraseñas | bcryptjs | Contraseñas de usuarios locales. |
| Serialización | superjson | Transporte de fechas y tipos enriquecidos por tRPC. |
| Utilidades | date-fns, clsx, tailwind-merge | Fechas y composición de clases. |
| Iconos | Lucide React | Iconografía de la interfaz. |

> tRPC 11 y NextAuth 5 están declarados en versiones preliminares. Antes de actualizar dependencias se deben revisar cambios incompatibles entre releases.

## Arquitectura

```text
Navegador
├── React Server Components
│   └── getApi() → caller tRPC por solicitud
└── Componentes cliente
    └── TanStack Query + httpBatchLink
        └── /api/trpc
            └── appRouter
                ├── contexto de sesión Auth.js
                ├── validación Zod
                ├── autorización por procedure
                └── Prisma Client
                    └── PostgreSQL
```

### Frontend

- Las rutas viven en `src/app`.
- El grupo `(dashboard)` comparte el layout autenticado, sidebar global y topbar.
- Cada proyecto tiene un layout adicional con encabezado y sidebar contextual.
- Las páginas interactivas usan el cliente tRPC de `src/lib/trpc/client.ts`.
- `TrpcProvider` configura TanStack Query, `httpBatchLink`, `loggerLink` y `superjson`.
- Los Server Components usan `getApi()` desde `src/lib/trpc/server.ts`; el contexto se crea dentro de la solicitud para no evaluar `headers()` durante el build.

### Backend

- `/api/trpc/[trpc]` expone el router tRPC para el navegador.
- Los Server Components llaman al mismo router directamente mediante `createCaller`.
- `/api/auth/[...nextauth]` expone los handlers de Auth.js.
- El contexto tRPC incorpora la sesión, Prisma y los headers de la solicitud.
- Los errores de Zod se incluyen en el formato de error de tRPC.

### Persistencia

- `src/server/db.ts` mantiene una instancia singleton de Prisma durante desarrollo.
- `prisma/schema.prisma` define 43 modelos y 17 enums.
- El esquema usa `Decimal(18,2)` para montos y `Decimal(18,8)` para tasas de cambio.
- El repositorio no contiene actualmente un historial en `prisma/migrations`.
- En desarrollo se usa `prisma db push`; antes de producción debe crearse y versionarse una migración inicial.

## Autenticación y permisos

### Proveedores de acceso

- Email y contraseña mediante `Credentials`.
- Google OAuth mediante `AUTH_GOOGLE_ID` y `AUTH_GOOGLE_SECRET`.
- Contraseñas locales almacenadas con bcrypt.
- Estrategia de sesión JWT.
- La raíz `/` redirige a `/dashboard` si hay sesión y a `/login` en caso contrario.
- El layout `(dashboard)` exige una sesión antes de renderizar.

### Niveles de procedure

| Procedure | Acceso |
|---|---|
| `publicProcedure` | No requiere sesión. |
| `protectedProcedure` | Requiere una sesión válida. |
| `plannerProcedure` | `SUPER_ADMIN`, `PLANNER` o `ASSISTANT`. |
| `adminProcedure` | Solo `SUPER_ADMIN`. |

### Roles definidos

| Rol | Estado actual |
|---|---|
| `SUPER_ADMIN` | Acceso operativo y configuración administrativa. |
| `PLANNER` | Acceso a los módulos operativos. |
| `ASSISTANT` | Comparte actualmente los permisos de `PLANNER`. |
| `CLIENT` | Definido en el modelo, pero no existe un portal funcional específico. |
| `VENDOR` | Definido en el modelo, pero no existe un portal funcional específico. |

Los permisos son globales por rol. Todavía no existe autorización granular por proyecto, módulo o acción, y los roles operativos pueden consultar todos los datos del tenant.

## Funcionalidades

### Dashboard global — Implementado

- Conteo de proyectos activos y totales.
- Conteo de eventos dentro de los próximos 30 días.
- Listado resumido de proyectos con estado `ACTIVE`.
- Navegación hacia proyectos y módulos principales.

### Proyectos — Implementado / parcial

Interfaz disponible:

- Creación de proyectos.
- Tipo de evento, fecha, horario, ubicación, ciudad y país.
- Moneda, número estimado de invitados y descripción.
- Listado en grid con fecha, venue, invitados y countdown.
- Dashboard por proyecto con:
  - días hasta el evento;
  - progreso del checklist;
  - estadísticas RSVP;
  - presupuesto estimado, real y pagado;
  - accesos rápidos a submódulos.
- Aplicación opcional de una plantilla de checklist al crear el proyecto.

Capacidades adicionales del backend:

- Filtros por estado, tipo y búsqueda.
- Actualización de datos del proyecto.
- URL de portada.
- Archivado lógico mediante `archivedAt` y estado `ARCHIVED`.

La interfaz actual no expone todos los filtros ni controles de edición/archivado disponibles en el router.

### Checklist — Implementado / parcial

Interfaz disponible:

- Secciones ordenadas.
- Creación y eliminación de secciones.
- Creación y eliminación de tareas.
- Prioridad y fecha límite.
- Marcado rápido como completada o pendiente.
- Progreso agregado e indicador de vencimiento.

El modelo y el backend también contemplan asignación, estados adicionales, subtareas y comentarios. La interfaz actual no expone completamente esas capacidades.

### Cronograma — Implementado / parcial

- Listado cronológico del día del evento.
- Bloques con inicio, fin, duración, categoría, ubicación, descripción y color.
- Creación y eliminación desde la interfaz.
- Soporte de asignados a usuarios o contactos en el modelo.
- Procedure de actualización disponible en backend.

La edición completa y la gestión de asignados todavía no están expuestas en la interfaz.

### Invitados y RSVP — Implementado

- Invitados agrupados por proyecto.
- Búsqueda y filtros por estado RSVP.
- Creación, actualización y eliminación.
- Grupos de invitados.
- Importación masiva de hasta 500 registros por solicitud.
- Restricciones alimentarias, alergias, acompañante y asistencia por momento.
- Token RSVP aleatorio de 32 caracteres hexadecimales.
- URL pública `/rsvp/[token]`.
- Consulta y respuesta RSVP sin iniciar sesión.
- Estados `PENDING`, `CONFIRMED`, `DECLINED`, `WAITLIST` y `TENTATIVE`.

### Presupuesto — Implementado

- Categorías por proyecto.
- Ítems con valor estimado y real.
- Totales agregados por categoría y proyecto.
- Alertas visuales de sobrepresupuesto.
- Registro de pagos por ítem.
- Moneda, método, referencia, fecha y notas del pago.
- Métodos registrados: efectivo, transferencia, tarjetas, Stripe, Wompi, PayU y otros.

El registro de un método de pago representa información contable interna; no ejecuta cobros con pasarelas externas.

### Design Studio — Implementado / parcial

- Mood boards.
- Ítems de mood board mediante URL pública.
- Paletas de colores con nombre y códigos de color.
- Mesas con nombre, capacidad y asientos generados automáticamente.
- Creación y eliminación de boards, imágenes, paletas y mesas.

El backend permite relacionar invitados con asientos, pero la interfaz no ofrece todavía asignación visual, plano del salón ni drag and drop. La subida directa de archivos tampoco está implementada.

### Proveedores por proyecto — Implementado

- Selección desde contactos de tipo `VENDOR`.
- Servicio contratado.
- Monto acordado y moneda.
- Estados `CONTACTED`, `QUOTED`, `BOOKED`, `COMPLETED` y `CANCELLED`.
- Vinculación, cambio de estado y desvinculación.

### Notas — Implementado

- Notas vinculadas opcionalmente a un proyecto.
- Contenido de texto almacenado como JSON `{ text }`.
- Notas públicas para usuarios autenticados o privadas para su autor.
- Fijado de notas.
- Solo el autor puede editar o eliminar su nota.

### Archivos — Pendiente

- Existen los modelos `Folder` y `File`.
- Existe la ruta `/projects/[id]/files`.
- La interfaz muestra un placeholder informativo.
- No existe subida, descarga, eliminación física ni conexión con Cloudinary/S3.

### Contactos — Implementado / parcial

- Directorio unificado para clientes, proveedores, staff y otros.
- Búsqueda y filtro por tipo.
- Creación desde la interfaz.
- Soft delete mediante `deletedAt`.
- Datos personales, empresa, redes, dirección y campos específicos de proveedor.

El backend incluye consulta individual, actualización y vinculación como proveedor. La interfaz actual se concentra en listado, creación y eliminación lógica.

### Leads — Implementado / parcial

- Pipeline Kanban con siete estados.
- Creación y eliminación.
- Drag and drop HTML5 para cambiar el estado.
- Origen, contacto, fecha, ubicación, presupuesto y notas.
- Procedure público para recibir leads.
- Procedure para convertir un lead ganado en proyecto.

La conversión automática a proyecto y el formulario público de captación existen en backend, pero no están expuestos completamente en la interfaz actual.

### Propuestas — Implementado

- Creación con contacto y proyecto opcional.
- Líneas con descripción, cantidad y precio unitario.
- Cálculo de subtotal, impuesto y total.
- Moneda y fecha de vencimiento.
- Numeración configurable con formato anual.
- Estados desde borrador hasta aceptada, rechazada o expirada.
- Cambio de estado y eliminación.

No existe envío por email ni generación de PDF.

### Contratos — Implementado / parcial

- Creación con contacto, proyecto opcional, título y contenido.
- Numeración configurable con formato anual.
- Estados de borrador, firma pendiente, firmado y cancelado.
- Marcado manual como firmado con nombre, email y fecha.
- Eliminación.

El marcado como firmado es un registro interno y no constituye firma electrónica con validez jurídica. No hay integración con un proveedor de firma.

### Facturas — Implementado

- Creación con contacto y proyecto opcional.
- Ítems, cantidades, precios, impuesto y total.
- Numeración configurable con formato anual.
- Fecha de vencimiento y moneda.
- Registro de pagos.
- Recalculo de `amountPaid`.
- Cambio automático a `PARTIALLY_PAID` o `PAID` según el total registrado.
- Eliminación.

No existe emisión fiscal, integración con DIAN, cobro real con pasarela, envío por email ni exportación a PDF.

### Calendario — Implementado / parcial

- Vista mensual.
- Eventos derivados automáticamente de la fecha de los proyectos.
- Eventos manuales con horario, ubicación, descripción, color y proyecto opcional.
- Navegación por meses.
- Creación desde la interfaz.
- Eliminación disponible en backend.

El campo `googleEventId` existe, pero no hay sincronización con Google Calendar.

### Configuración de empresa — Implementado

- Nombre comercial y razón social.
- NIT, email, teléfono, WhatsApp, web y dirección.
- Moneda predeterminada.
- Prefijos para propuestas, contratos y facturas.
- Términos y condiciones.
- Edición restringida a `SUPER_ADMIN`.

### Equipo y roles — Implementado

- Listado de usuarios.
- Creación de usuarios con contraseña temporal.
- Asignación y cambio de rol.
- Activación y desactivación.
- Protección para no desactivar al último `SUPER_ADMIN` activo.

### Plantillas de checklist — Parcial

- El seed incluye la plantilla `Boda Standard`.
- La plantilla se aplica automáticamente a proyectos compatibles.
- La interfaz permite consultar plantillas y conteos.
- La edición de plantillas no está implementada en la UI.

### Notificaciones — Parcial

- Modelo y router de notificaciones.
- Dropdown en la topbar.
- Contador de no leídas.
- Consulta de las 30 notificaciones más recientes.
- Marcar una o todas como leídas.
- Refetch periódico.

Actualmente los flujos del sistema no crean notificaciones automáticamente.

## Rutas

| Ruta | Acceso operativo | Descripción |
|---|---|---|
| `/` | Público | Redirige según la sesión. |
| `/login` | Público | Login con credenciales o Google. |
| `/dashboard` | Planner | Dashboard global. |
| `/projects` | Planner | Listado de proyectos. |
| `/projects/new` | Planner | Creación de proyecto. |
| `/projects/[id]` | Planner | Dashboard del proyecto. |
| `/projects/[id]/checklist` | Planner | Tareas y secciones. |
| `/projects/[id]/timeline` | Planner | Cronograma. |
| `/projects/[id]/guests` | Planner | Invitados y RSVP. |
| `/projects/[id]/budget` | Planner | Presupuesto y pagos internos. |
| `/projects/[id]/design` | Planner | Mood boards, paletas y mesas. |
| `/projects/[id]/vendors` | Planner | Proveedores vinculados. |
| `/projects/[id]/notes` | Planner | Notas del proyecto; el router de notas requiere sesión y el layout del proyecto exige rol operativo. |
| `/projects/[id]/files` | Planner | Placeholder de archivos. |
| `/calendar` | Planner | Calendario global. |
| `/contacts` | Planner | Directorio de contactos. |
| `/sales` | Planner | Hub comercial. |
| `/sales/leads` | Planner | Pipeline de leads. |
| `/sales/proposals` | Planner | Propuestas. |
| `/sales/contracts` | Planner | Contratos. |
| `/sales/invoices` | Planner | Facturas y pagos. |
| `/settings` | Sesión | Hub de configuración. |
| `/settings/company` | Admin para editar | Perfil de empresa. |
| `/settings/team` | Admin | Equipo y roles. |
| `/settings/templates` | Sesión | Consulta de plantillas. |
| `/rsvp/[token]` | Público | Respuesta RSVP. |
| `/api/auth/[...nextauth]` | API | Handlers de Auth.js. |
| `/api/trpc/[trpc]` | API | Endpoint tRPC GET/POST. |

> “Planner” representa `SUPER_ADMIN`, `PLANNER` y `ASSISTANT`.

## Routers tRPC

| Router | Procedures | Responsabilidad |
|---|---:|---|
| `auth` | 2 | Sesión actual y registro inicial. |
| `project` | 7 | Proyectos, estadísticas, creación, actualización y archivo. |
| `checklist` | 7 | Secciones y tareas. |
| `timeline` | 4 | Cronograma. |
| `guest` | 9 | Invitados, grupos, importación y RSVP público. |
| `budget` | 8 | Categorías, ítems y pagos. |
| `contact` | 6 | Contactos y soft delete. |
| `lead` | 8 | Pipeline, captación y conversión. |
| `proposal` | 5 | Propuestas y estados. |
| `contract` | 6 | Contratos y firma manual. |
| `invoice` | 6 | Facturas y pagos. |
| `note` | 5 | Notas y privacidad. |
| `calendar` | 3 | Eventos y rango de calendario. |
| `design` | 12 | Mood boards, paletas, mesas y asientos. |
| `projectVendor` | 4 | Proveedores por proyecto. |
| `settings` | 6 | Empresa, equipo y plantillas. |
| `notification` | 4 | Lectura y marcado de notificaciones. |

## Modelo de datos

### Resumen por dominio

| Dominio | Modelos |
|---|---|
| Auth y usuarios | `User`, `Account`, `Session`, `VerificationToken` |
| Empresa | `CompanyProfile` |
| Contactos | `Contact`, `Tag`, `ContactInteraction` |
| CRM y ventas | `Lead`, `Proposal`, `ProposalItem`, `Contract`, `Invoice`, `InvoiceItem`, `Payment` |
| Proyectos | `Project`, `ProjectMember`, `ProjectClient`, `ProjectVendor` |
| Checklist | `ChecklistSection`, `ChecklistItem`, `ChecklistComment`, `ChecklistTemplate`, `ChecklistTemplateSection`, `ChecklistTemplateItem` |
| Cronograma | `TimelineItem`, `TimelineAssignee` |
| Invitados y mesas | `GuestGroup`, `Guest`, `EventTable`, `TableSeat` |
| Presupuesto | `BudgetCategory`, `BudgetItem` |
| Diseño | `MoodBoard`, `MoodBoardItem`, `ColorPalette` |
| Notas | `Note` |
| Archivos | `Folder`, `File` |
| Calendario | `CalendarEvent` |
| Monedas | `ExchangeRate` |
| Sistema | `Notification`, `ActivityLog` |

### Decisiones de datos

- IDs `cuid`.
- Una sola fila esperada de `CompanyProfile`.
- Contactos eliminados lógicamente mediante `deletedAt`.
- Proyectos archivados con `archivedAt`; no se eliminan desde el flujo principal.
- Otros dominios usan eliminaciones físicas y cascadas donde están declaradas.
- Pagos pueden relacionarse con una factura o con un ítem de presupuesto.
- Las tasas de cambio se almacenan históricamente por fecha.
- Las notas se almacenan como JSON para permitir evolución futura del editor.
- Los tokens RSVP se generan con `crypto.randomBytes(16)`.
- La numeración de documentos usa prefijo, año y secuencia calculada mediante consulta.

## Estructura del proyecto

```text
medina-platform/
├── prisma/
│   ├── schema.prisma            # 43 modelos y 17 enums
│   └── seed.ts                  # Empresa, admin, plantilla y tasas
├── public/                      # Assets públicos; actualmente sin archivos propios
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── layout.tsx
│   │   │   └── login/page.tsx
│   │   ├── (dashboard)/
│   │   │   ├── dashboard/
│   │   │   ├── projects/
│   │   │   ├── calendar/
│   │   │   ├── contacts/
│   │   │   ├── sales/
│   │   │   └── settings/
│   │   ├── (public)/
│   │   │   └── rsvp/[token]/
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/
│   │   │   └── trpc/[trpc]/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── layout/              # Sidebar, Topbar y ProjectSidebar
│   │   ├── providers/           # TrpcProvider
│   │   ├── shared/              # EmptyState
│   │   └── ui/                  # Controles visuales reutilizables
│   ├── lib/
│   │   ├── trpc/
│   │   │   ├── client.ts        # Cliente React tRPC
│   │   │   └── server.ts        # Caller tRPC por solicitud
│   │   └── utils.ts
│   └── server/
│       ├── api/
│       │   ├── routers/         # 17 routers
│       │   ├── root.ts
│       │   └── trpc.ts
│       ├── auth/
│       │   └── config.ts
│       └── db.ts
├── .env.example
├── docker-compose.yml
├── next.config.mjs
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

## Variables de entorno

Copiar `.env.example` a `.env`. Los archivos `.env` están excluidos por `.gitignore`.

| Variable | Requerida | Estado | Uso |
|---|---|---|---|
| `DATABASE_URL` | Sí | Activa | Conexión de Prisma a PostgreSQL. |
| `AUTH_SECRET` | Sí | Activa | Cifrado y protección de sesiones Auth.js. |
| `AUTH_URL` | Local/recomendado | Activa | URL base de Auth.js, por ejemplo `http://localhost:3000`. |
| `AUTH_GOOGLE_ID` | No | Activa si se configura | OAuth de Google. |
| `AUTH_GOOGLE_SECRET` | No | Activa si se configura | OAuth de Google. |
| `RESEND_API_KEY` | No | Reservada | No hay envío de emails implementado. |
| `EMAIL_FROM` | No | Reservada | No se consume actualmente. |
| `CLOUDINARY_CLOUD_NAME` | No | Reservada | No hay SDK ni flujo de upload. |
| `CLOUDINARY_API_KEY` | No | Reservada | No se consume actualmente. |
| `CLOUDINARY_API_SECRET` | No | Reservada | No se consume actualmente. |
| `STRIPE_SECRET_KEY` | No | Reservada | No hay integración Stripe. |
| `STRIPE_WEBHOOK_SECRET` | No | Reservada | No hay webhooks Stripe. |
| `WOMPI_PUBLIC_KEY` | No | Reservada | No hay integración Wompi. |
| `WOMPI_PRIVATE_KEY` | No | Reservada | No hay integración Wompi. |

Variables de runtime usadas adicionalmente:

- `NODE_ENV`
- `PORT`
- `VERCEL_URL`

### Generar `AUTH_SECRET`

Con Node.js:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Copiar el valor generado a `.env`:

```env
AUTH_SECRET="valor-aleatorio-generado"
```

Cada entorno debe usar un secreto distinto. No se debe publicar ni versionar.

## Desarrollo local

### Requisitos

- Node.js `18.17+`; se recomienda Node.js 20 LTS.
- npm.
- Docker Desktop para PostgreSQL local, o una instancia PostgreSQL externa.

### Instalación

```powershell
npm install
Copy-Item .env.example .env
```

Editar `.env` y reemplazar como mínimo:

```env
DATABASE_URL="postgresql://medina:medina@localhost:5432/medina_platform?schema=public"
AUTH_SECRET="un-secreto-aleatorio"
AUTH_URL="http://localhost:3000"
```

### Base de datos local

```powershell
docker compose up -d
npm run db:generate
npm run db:push
npm run db:seed
```

### Iniciar la aplicación

```powershell
npm run dev
```

Abrir `http://localhost:3000`.

### Usuario inicial

El seed crea este usuario solo si todavía no existe:

```text
Email:      admin@grupomedina.co
Contraseña: cambiame123
Rol:        SUPER_ADMIN
```

La contraseña debe cambiarse antes de usar el sistema fuera de un entorno local controlado.

### Contenido del seed

- Perfil inicial de Grupo Medina.
- Usuario `SUPER_ADMIN`.
- Plantilla `Boda Standard`.
- 5 secciones y 23 tareas de checklist.
- Tasas manuales de referencia:
  - USD → COP: `4100`
  - EUR → COP: `4500`
  - AUD → COP: `2700`

Las tasas son datos de ejemplo y no deben tratarse como valores vigentes.

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo. |
| `npm run build` | Genera el build de producción. |
| `npm run start` | Inicia el build de producción. |
| `npm run lint` | Ejecuta el lint configurado por Next.js. |
| `npm run db:generate` | Regenera Prisma Client. |
| `npm run db:push` | Sincroniza el schema directamente con la base. |
| `npm run db:migrate` | Ejecuta `prisma migrate dev` para crear/aplicar migraciones locales. |
| `npm run db:studio` | Abre Prisma Studio. |
| `npm run db:seed` | Ejecuta el seed idempotente. |

## Servicios externos

| Servicio | Estado real |
|---|---|
| PostgreSQL | Requerido y conectado mediante Prisma. |
| Google OAuth | Provider implementado; requiere credenciales. |
| Resend | Dependencia y variables presentes, sin envío implementado. |
| Cloudinary | Variables y host de imágenes previstos, sin SDK ni upload. |
| Amazon S3 | Mencionado como alternativa, sin implementación. |
| Stripe | Variables y método contable previstos, sin SDK, checkout ni webhooks. |
| Wompi | Variables y método contable previstos, sin SDK, checkout ni webhooks. |
| PayU | Método contable disponible, sin integración. |
| Google Calendar | Campo de referencia disponible, sin sincronización. |
| Sentry | Sin dependencia ni configuración. |
| DocuSign/Dropbox Sign | Sin integración. |
| Generación PDF | Sin implementación. |

## Sistema de diseño

### Paleta

- Cream: `#FAF7F2`
- Charcoal: `#2C2825`
- Rose: `#D49585`
- Gold: `#B8954A`
- Sage: `#7D9670`

### Tipografías

- Cormorant Garamond para títulos.
- Inter para cuerpo y controles.

La configuración visual se encuentra en `tailwind.config.ts` y `src/app/globals.css`.

## Limitaciones y trabajo pendiente

### Autenticación y autorización

1. `auth.register` es un `publicProcedure`. El primer usuario recibe `SUPER_ADMIN` y los siguientes reciben `PLANNER`; el endpoint debe cerrarse o restringirse después del bootstrap.
2. No existe interfaz pública de registro, pero el procedure sigue expuesto en `/api/trpc`.
3. La desactivación de un usuario impide nuevos logins con credenciales, pero no invalida explícitamente una sesión JWT ya emitida.
4. `CLIENT` y `VENDOR` no tienen portales funcionales ni navegación adaptada a su rol.
5. No existe autorización por pertenencia a proyecto; los roles operativos acceden globalmente.
6. El botón de Google se muestra aunque las credenciales OAuth no estén configuradas.
7. No hay rate limiting, bloqueo por intentos fallidos ni recuperación de contraseña.

### Datos y operación

1. No existe historial de migraciones versionado.
2. No hay paginación; los listados cargan todos los registros que coinciden.
3. La numeración `PROP/CONT/INV-año-secuencia` usa consulta más incremento y no es atómica ante concurrencia.
4. `ActivityLog` existe en el schema, pero no se escribe desde los mutations.
5. Las tasas de cambio no se actualizan automáticamente.
6. No hay estrategia implementada de backup, restauración o retención.
7. No hay separación de organizaciones porque el diseño es single-tenant.

### Funcionalidad

1. No hay upload ni repositorio funcional de archivos.
2. No hay envío de emails.
3. No hay pagos reales ni procesamiento de webhooks.
4. No hay PDFs para propuestas, contratos o facturas.
5. No hay firma electrónica real.
6. No hay sincronización con Google Calendar.
7. No se generan notificaciones automáticamente.
8. Las plantillas de checklist son de solo lectura en la UI.
9. Varias operaciones disponibles en routers todavía no tienen controles en la interfaz.
10. No hay internacionalización; los textos están escritos directamente en español.

### Calidad y entrega

1. El repositorio no contiene pruebas unitarias, de integración ni end-to-end.
2. No hay configuración de CI/CD versionada.
3. No hay monitoreo de errores ni observabilidad externa.
4. No hay documentación de recuperación ante incidentes.
5. No se declara una licencia de distribución.

## Checklist mínimo antes de producción

- Cambiar o eliminar las credenciales predeterminadas del seed.
- Generar secretos distintos para desarrollo y producción.
- Restringir o eliminar el registro público.
- Invalidar sesiones de usuarios desactivados.
- Definir la matriz final de permisos y acceso por proyecto.
- Crear y versionar una migración inicial de Prisma.
- Configurar PostgreSQL con backups y probar una restauración.
- Configurar el dominio y callbacks de Auth.js/Google.
- Añadir pruebas de autenticación, creación de proyecto, RSVP y pagos internos.
- Añadir rate limiting y protección de endpoints públicos.
- Implementar logs de auditoría para acciones sensibles.
- Hacer atómica la numeración de documentos.
- Integrar solo los servicios externos realmente necesarios.
- Configurar monitoreo y alertas.
- Revisar tratamiento de datos personales de clientes, invitados y proveedores.
