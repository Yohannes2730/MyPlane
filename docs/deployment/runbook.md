# MyPlane Deployment & Operations Runbook

## Environment Configuration
Copy `.env.example` to `.env` and populate strong production secrets:
- `BETTER_AUTH_SECRET`: 32+ random characters.
- `POSTGRES_PASSWORD`: strong database password.
- `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`: generate via `npx web-push generate-vapid-keys`.
- `CORS_ORIGIN`, `APP_URL`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_API_URL`: set to your HTTPS domain in production.

## Docker Compose Stack
```bash
docker compose --profile full up -d --build
```
Services started:
- `postgres` (`postgres:16-alpine`)
- `redis` (`redis:7-alpine`, append-only persistence)
- `api` (runs `npx prisma migrate deploy && node dist/main.js` on port 3001)
- `worker` (runs BullMQ reminder & deadline processors)
- `web` (Next.js production server on port 3000)
- `nginx` (reverse proxy on `${NGINX_PORT:-8088}`)

## Health Checks & Monitoring
- API Health: `GET /api/health` checks PostgreSQL (`SELECT 1`) and Redis (`PING`).
- Failed BullMQ jobs retry with exponential backoff (4 attempts for reminders, 3 for deadlines) and persist `lastError` / `FAILED` status in `Reminder`.

## Backups & Restoration
```bash
# Backup PostgreSQL
docker exec myplane-postgres pg_dump -U myplane myplane > backup_$(date +%F).sql

# Restore PostgreSQL
cat backup_YYYY-MM-DD.sql | docker exec -i myplane-postgres psql -U myplane myplane
```
