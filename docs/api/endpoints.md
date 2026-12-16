# MyPlane API Reference

Base URL: `/api` (behind Nginx reverse proxy or `http://localhost:3001/api` locally).

## Authentication & Health
- `GET /api/health` (public): PostgreSQL & Redis readiness check.
- `GET /api/locales` (public): Enabled supported languages (`en`, `am`).
- `POST /api/auth/sign-up/email`, `POST /api/auth/sign-in/email`, `POST /api/auth/sign-out`, `GET /api/auth/get-session`: Better Auth session endpoints.

## Profile, Settings & Planning Preferences
- `GET /api/profile`, `PATCH /api/profile`, `DELETE /api/profile`
- `GET /api/users/me`
- `GET /api/settings`, `PATCH /api/settings/notifications`
- `GET /api/planning-preferences`, `PUT /api/planning-preferences`, `GET /api/planning-preferences/:type/preserved`

## Planning, Goals, Categories & Activities
- `GET/POST /api/plans`, `GET/PATCH/DELETE /api/plans/:id`, `POST /api/plans/:id/confirm`
- `GET/POST /api/goals`, `PATCH/DELETE /api/goals/:id`
- `GET/POST /api/categories`, `PATCH/DELETE /api/categories/:id`
- `GET/POST /api/activities`, `GET/PATCH/DELETE /api/activities/:id`
- Activity actions: `POST /api/activities/:id/{confirm,start,complete,cancel,reopen,reschedule}`

## Dashboard, Calendar, Progress, Notifications & Admin
- `GET /api/dashboard`
- `GET /api/calendar?view=daily|weekly|monthly|annual&date=YYYY-MM-DD`
- `GET /api/progress?dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD&planningType=...`
- `GET /api/reminders`
- `GET /api/notifications`, `POST /api/notifications/read-all`, `POST /api/notifications/:id/read`, `POST /api/notifications/:id/action`
- `GET /api/push/vapid-public-key`, `GET/POST/DELETE /api/push/subscribe[s]`
- Admin (`role = admin` only, no personal content exposed): `GET /api/admin/overview`, `GET /api/admin/users`, `PATCH /api/admin/users/:id`, `GET/POST/PATCH /api/admin/languages`, `GET /api/admin/audit-events`
