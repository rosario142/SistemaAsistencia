# SICAE — Sistema de Control de Asistencia Estudiantil

**SICAE** es un sistema académico para la gestión de la asistencia estudiantil: carreras, términos, cursos, secciones, horarios y sesiones de clase; marcado de asistencia por parte del docente (individual o masivo), justificaciones con adjuntos por parte del estudiante, revisión por coordinación, evaluación automática de riesgo académico con alertas de seguimiento y exportación de reportes (XLSX/PDF). Toda corrección de asistencia queda registrada en el log de auditoría.

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Monorepo | pnpm ≥ 9 (workspaces) |
| Base de datos | PostgreSQL 16 |
| API (`apps/api`) | NestJS 11 + Prisma 6, JWT + RBAC, argon2 |
| Web (`apps/web`) | React 19 + Vite 7 (SPA) |
| Pruebas E2E | Playwright (`e2e/`) |
| Infraestructura | Docker, Docker Compose, nginx |
| CI | GitHub Actions (`.github/workflows/ci.yml`) |

**Roles del sistema**: `ADMIN`, `COORDINADOR_ACADEMICO`, `DOCENTE`, `ESTUDIANTE`.

### Pantallas del SPA

- **General**: inicio, asistencia (sesiones, marcado y consulta filtrada de registros), alertas/seguimiento, justificaciones (con descarga de adjuntos) y reportes.
- **Públicas**: login y recuperación de contraseña (`/forgot-password`, `/reset-password`).
- **Administración** (visible para `ADMIN`): gestión académica (carreras, períodos, cursos, secciones y horarios), matrícula (estudiantes e inscripciones), usuarios, políticas de asistencia y auditoría.
- **Identidad visual**: emblema institucional, paleta azul/oro, tipografía académica y panel de acceso con información institucional.

## Estructura del repositorio

```text
SICAE/
├── apps/
│   ├── api/                  # NestJS 11 + Prisma 6 (módulos: identity, academic,
│   │                         #   enrollment, attendance, justification, followup,
│   │                         #   reporting, audit, health)
│   └── web/                  # React 19 + Vite 7 (SPA)
├── e2e/                      # Pruebas end-to-end con Playwright
├── docs/
│   ├── adr/                  # Decisiones de arquitectura (ADR-000 … ADR-005)
│   ├── srs-sad/              # SRS, SAD y diccionario de datos
│   └── api-routes.md         # Contrato de rutas API (v1)
├── infrastructure/
│   ├── ci/                   # Documentación del pipeline (los workflows reales
│   │                         #   viven en .github/workflows/, por exigencia de GitHub)
│   ├── docker/               # Dockerfiles + docker-compose.yml
│   ├── nginx/                # Configuración del proxy inverso
│   └── scripts/              # Backup/restauración de PostgreSQL
├── .github/workflows/ci.yml  # Pipeline de CI
├── .env.example              # Plantilla de variables de entorno
├── .prettierrc               # Formato de código
└── .editorconfig             # Convenciones de editor
```

## Requisitos

- **Node.js ≥ 20** (recomendado 22) — `node -v`
- **pnpm ≥ 9** — se activa con `corepack enable` (incluido con Node).
  **En Windows, si no tienes pnpm:** `npm i -g pnpm`
- **Docker + Docker Compose** — para levantar PostgreSQL 16 en local.
- Clientes de PostgreSQL (`psql`, `pg_dump`) solo si vas a usar los scripts de backup.

## Puesta en marcha (quickstart)

```bash
# 1) Activar pnpm e instalar dependencias del workspace
corepack enable
pnpm install

# 2) Levantar PostgreSQL 16 (imagen postgres:16-alpine, usuario/clave/db "sicae")
docker compose -f infrastructure/docker/docker-compose.yml up -d postgres

# 3) Crear los archivos de entorno desde la plantilla (raíz y API)
#    Windows (PowerShell):
cp .env.example .env
cp .env.example apps/api/.env
#    Edita .env y apps/api/.env: al menos JWT_SECRET (mínimo 32 caracteres).

# 4) Migrar el esquema y cargar datos iniciales (roles, admin, carreras de ejemplo)
pnpm --filter @sicae/api db:migrate
pnpm --filter @sicae/api db:seed

# 5) Arrancar en modo desarrollo
pnpm dev
#    → API NestJS en http://localhost:3000 (prefijo /api/v1)
#    → SPA React en http://localhost:5173
#    → Salud de la API: http://localhost:3000/api/v1/health
```

**Credenciales del seed** (rol `ADMIN`):

| Email | Contraseña |
|---|---|
| `admin@sicae.edu` | `Password123!` |

> Cámbialas en cuanto crees el primer entorno compartido. El seed también crea usuarios de ejemplo para `COORDINADOR_ACADEMICO`, `DOCENTE` y `ESTUDIANTE`.

## Scripts disponibles

Los scripts se ejecutan desde la raíz con `pnpm --filter <paquete> <script>` (o `pnpm dev` para todo el workspace):

| Script | Ámbito | Descripción |
|---|---|---|
| `pnpm dev` | workspace | API (`watch`) + Web (`vite`) en paralelo (primera carga lenta) |
| `pnpm start` | workspace | API compilada + SPA compilada en `:5173` (arranque rápido) |
| `pnpm start:web` | Web | Solo el SPA compilado en `:5173` (requiere la API en `:3000`) |
| `pnpm --filter @sicae/api build` | API | Compila NestJS a `apps/api/dist` |
| `pnpm --filter @sicae/web build` | Web | Compila el SPA a `apps/web/dist` |
| `pnpm db:local` | Windows | Arranca el PostgreSQL local persistente de SICAE |
| `pnpm --filter @sicae/api prisma:generate` | API | Regenera el cliente Prisma |
| `pnpm --filter @sicae/api db:migrate` | API | Aplica migraciones (`prisma migrate dev`) |
| `pnpm --filter @sicae/api db:seed` | API | Carga datos iniciales |
| `pnpm --filter @sicae/api test` | API | Tests unitarios (Jest) |
| `pnpm --filter @sicae/api test:integration` | API | Pruebas de integración con PostgreSQL |
| `pnpm --filter @sicae/api test:e2e` | API | Pruebas end-to-end de la API (Supertest) |
| `pnpm --filter @sicae/api test:cov` | API | Unitarias + cobertura (mín. 70 %, RNF-05) |
| `pnpm -C e2e test` | Web | Tests end-to-end del SPA (Playwright) |

> Para **ver la app rápido**, usa `pnpm build && pnpm start` (API + SPA compiladas).
> `pnpm dev` recompila TS/TSX bajo demanda: la primera carga puede tardar 10–20 s, pero las siguientes son rápidas.
> La base local es PostgreSQL 16: `pnpm db:local` la arranca en `%LOCALAPPDATA%\SICAE` (detalles en `infrastructure/scripts/README.md`).

## Cómo correr los tests

```bash
# Unitarias (API, sin base de datos)
pnpm --filter @sicae/api test

# Unitarias + cobertura de lógica de negocio (application/domain/shared), umbral 70 %
pnpm --filter @sicae/api test:cov

# Integración (requiere PostgreSQL activo y DATABASE_URL apuntando a la BD de test)
pnpm --filter @sicae/api test:integration

# End-to-end de la API (requiere BD migrada y sembrada)
pnpm --filter @sicae/api test:e2e

# End-to-end del SPA (Playwright: levanta API + Web y ensaya flujos completos)
pnpm --filter @sicae/e2e exec playwright install chromium   # una sola vez
pnpm -C e2e test          # solo headless
pnpm -C e2e test:ui       # modo interactivo
```

El pipeline de CI (`.github/workflows/ci.yml`) ejecuta install → prisma validate/generate → build de API y Web → unitarias en cada push/PR a `main`. La documentación del pipeline está en `infrastructure/ci/README.md`.

## Despliegue (Docker)

```bash
# Compilar imágenes y levantar todo (postgres + api + web)
docker compose --env-file .env -f infrastructure/docker/docker-compose.yml up -d --build

# → API  en http://localhost:3000
# → Web  en http://localhost:8080  (nginx sirviendo el SPA con fallback)
```

- **Proxy inverso opcional con TLS** (perfil `tls`, puertos 80/443): configurar certificados con certbot y descomentar el bloque 443 de `infrastructure/nginx/default.conf`; ver comentarios en `infrastructure/docker/docker-compose.yml`.
- **Backups de PostgreSQL**: `infrastructure/scripts/backup.sh` (horario, retención 7 días) y `restore.sh`; uso documentado en `infrastructure/scripts/README.md`.
- `VITE_API_URL` (por defecto `/api/v1`) se hornea en el bundle del SPA; el contenedor `web` proxya `/api/` hacia el servicio `api`, así que no hace falta CORS cuando ambos comparten origen. Si se apunta a otro dominio, añádelo a `connect-src` en `infrastructure/nginx/nginx.conf`.
- Los `healthcheck` de Compose usan `GET /api/v1/health` (público, sin rate limit) para esperar a la API antes de arrancar la web.
- Las variables de entorno de producción se inyectan vía `.env` (nunca se versiona; `.env.example` es la plantilla).

## Documentación

| Documento | Contenido |
|---|---|
| [`docs/api-routes.md`](docs/api-routes.md) | Contrato de rutas API v1 (obligatorio backend ↔ frontend) |
| [`docs/srs-sad/SRS.md`](docs/srs-sad/SRS.md) | Especificación de requisitos (IEEE 830) |
| [`docs/srs-sad/SAD.md`](docs/srs-sad/SAD.md) | Arquitectura y diseño (vistas, flujo de asistencia, riesgos) |
| [`docs/srs-sad/diccionario-datos.md`](docs/srs-sad/diccionario-datos.md) | Glosario de entidades y estados |
| [`docs/adr/`](docs/adr/) | Decisiones de arquitectura (ADR-000 plantilla + ADR-001…005) |
| [`infrastructure/README` secciones](infrastructure/) | Docker, nginx, scripts y CI |
