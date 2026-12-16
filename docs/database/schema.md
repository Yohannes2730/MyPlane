# MyPlane Database Architecture

Prisma multi-file schema lives in `backend/prisma/schema/` and is configured via `backend/prisma.config.ts`.

## Schema Files
- `base.prisma`: Generator, PostgreSQL datasource, and domain enums (`PlanningType`, `ActivityStatus`, `PriorityLevel`, `NotificationChannel`, `ReminderKind`, `ReminderStatus`, `ConfirmationEntityType`).
- `auth.prisma` & `user.prisma`: Better Auth `User`, `Session`, `Account`, `Verification`.
- `profile.prisma`: `UserProfile` (locale, IANA timezone, notification channels, reminder schedules).
- `planning-preference.prisma`: `PlanningTypePreference` (`DAILY`, `WEEKLY`, `MONTHLY`, `ANNUAL`).
- `plan.prisma`: Shared `Plan` model + `Confirmation` audit table.
- `goal.prisma`: `Goal` with `parentGoalId` self-relation for sub-goals and hierarchical planning links.
- `category.prisma`: `Category` per user.
- `activity.prisma`: `Activity` with local `scheduledDate`, optional `startTime`/`endTime`, UTC `startAt`/`endAt`/`deadlineAt`, and 6 statuses.
- `reminder.prisma`: `Reminder` with unique `dedupeKey` for idempotent scheduling and multi-plan period deduplication.
- `notification.prisma`: `Notification`, `NotificationDelivery` (unique `dedupeKey` per channel), and `PushSubscription`.
- `settings.prisma`: `AuditEvent`, `SupportedLanguage`, `SystemSetting`.

## Migration Workflow
```bash
cd backend
npx prisma validate
npx prisma migrate dev --name <change_name>
npm run prisma:seed
```
