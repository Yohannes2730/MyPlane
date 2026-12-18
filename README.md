# MyPlane

**Personal Planning, Intentional Confirmations, and Reliable Reminders Platform**

MyPlane is a full-stack responsive web application and Progressive Web Application (PWA) built from [MyPlane SRS v1.1](docs/MyPlane_SRS_v1.1.md).

## Features Implemented
- **Authentication & Privacy:** Better Auth cookie sessions (`emailAndPassword` + `admin` plugin), server-side session & ownership enforcement on every endpoint, and privacy-preserving admin monitoring (no personal plan/activity content exposed).
- **4 Planning Horizons:** Shared `Plan` model supporting `DAILY`, `WEEKLY` (Monday week start), `MONTHLY`, and `ANNUAL` plans, with multiple plans allowed per period.
- **Planning Preferences:** Enable any combination of planning types (enforcing >= 1 enabled), preserve & view data when disabled, hide disabled types from dashboard/calendars, and resume only future reminders when re-enabled.
- **Goals & Sub-goals:** Hierarchical goal linking (`WEEKLY -> MONTHLY`, `MONTHLY -> ANNUAL`, and same-level sub-goals) with cycle detection.
- **Activities & State Machine:** `PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `MISSED`, and `CANCELLED` statuses; confirmation is explicitly separate from completion and cancels later pre-start reminders without marking the activity completed.
- **Timezone & DST-Safe Reminders:** BullMQ + Redis + standalone `worker/` using Luxon in the user's IANA timezone, handling DST transitions, period reminder deduplication across multiple plans, bounded retries, idempotent channel delivery (`IN_APP`, Web Push via `web-push`, optional SMTP via `nodemailer`), and automatic `MISSED` transition at `endTime` or `23:59:59` local date.
- **Multilingual UI & Locale Formatting:** English (`en`, fallback) and Amharic (`am`) with `Intl` date/time/number formatting independent of IANA timezone, without translating user-authored text.
- **Calendar, Progress & PWA:** Daily/Weekly/Monthly/Annual calendar views, progress analytics excluding `CANCELLED` from denominators, `manifest.json`, service worker (`sw.js`), and offline fallback.

## Project Structure
- `backend/` — NestJS 11 + Fastify REST API, Better Auth, Prisma multi-file PostgreSQL schema (`backend/prisma/schema/`)
- `frontend/` — Next.js 16 App Router + React 19 + Tailwind CSS v4 + TanStack Query + React Hook Form + Zod
- `worker/` — Standalone BullMQ consumer & reconciliation scheduler
- `packages/shared/` — Shared TypeScript domain types, constants, and state transition rules
- `nginx/` — Nginx reverse proxy configuration
- `docs/` — Architecture, API, database, and deployment documentation

## Quick Start (Local Development)
1. Copy `.env.example` to `.env` and `backend/.env`. For `frontend/.env.local`, set `NEXT_PUBLIC_API_URL=http://localhost:3001` so the browser calls the local API directly.
2. Start PostgreSQL & Redis (e.g., `docker compose up -d postgres` with local Redis on `6379`).
3. Run migrations & seed:
   ```bash
   cd backend
   npx prisma migrate deploy
   npm run prisma:seed
   ```
4. Start API, Worker, and Web:
   ```bash
   cd backend && npm run start:dev
   cd worker && npm run start:dev
   cd frontend && npm run dev
   ```

## Full Docker Stack
```bash
docker compose --profile full up -d --build
```
Access the app through Nginx at `http://localhost:8088` (configurable via `NGINX_PORT`); the web container is intentionally internal so browser `/api` requests use the same-origin Nginx proxy. Set `PUBLIC_APP_URL` to the externally accessible web origin when deploying, so Better Auth trusts the correct browser origin.

## Verification Commands
- Backend unit tests: `cd backend && npm test`
- Backend E2E & worker tests: `cd backend && npm run test:e2e`
- Backend build & lint: `cd backend && npm run build && npm run lint`
- Worker build: `./backend/node_modules/.bin/tsc -p worker/tsconfig.json`
- Frontend typecheck, lint & build: `cd frontend && npx tsc --noEmit && npm run lint && npm run build`
