# MyPlane Architecture Overview

MyPlane is implemented as a modular monolith REST API (`backend/`) paired with a Next.js App Router PWA (`frontend/`), a dedicated BullMQ background worker (`worker/`), and shared TypeScript domain contracts (`packages/shared/`).

## Runtime Components

1. **Web (`frontend/`, Next.js 16 + React 19 + Tailwind CSS v4)**
   - Serves responsive mobile/tablet/desktop UI and PWA shell (`public/manifest.json`, `public/sw.js`, `public/offline.html`).
   - Integrates with Better Auth (`better-auth/react`) using HTTP-only session cookies and communicates with the API via a centralized typed client (`src/lib/api/client.ts`).
   - Supports client-side & server-side localization (`en`, `am` with English fallback) and `Intl.*` locale formatting independent of user IANA timezone.

2. **API (`backend/`, NestJS 11 + Fastify)**
   - Owns Prisma schema (`backend/prisma/schema/*.prisma`), migrations, and `prisma.config.ts`.
   - Mounts Better Auth directly on Fastify at `/api/auth/*` with `admin` plugin support.
   - Enforces authentication (`AuthGuard`), RBAC (`RolesGuard`), rate limiting (`ThrottlerGuard`), Zod request validation (`ZodValidationPipe`), structured exception formatting (`AllExceptionsFilter`), and strict ownership scoping on every personal-data resource.

3. **Worker (`worker/`, BullMQ + Redis + PostgreSQL)**
   - Consumes `myplane-reminders` and `myplane-activity-deadlines` queues.
   - Performs periodic 30s safety-net reconciliation (`reconcileDueWork`) to recover any overdue deadlines or pending reminders across process restarts.
   - Guarantees idempotent delivery per channel (`IN_APP`, `PUSH`, optional `EMAIL`) via `NotificationDelivery.dedupeKey` unique constraints.
