# MyPlane

<p align="center">
  <strong>A Personal Planning, Scheduling, and Reminder Platform</strong>
</p>

<p align="center">
  Organize your plans, manage your activities, stay on schedule, and track your progress.
</p>

## Overview

**MyPlane** is a personal planning and reminder platform designed to help individuals organize their goals, plans, and activities across daily, weekly, monthly, and annual time periods.

MyPlane allows users to create their own plans, schedule activities, receive timely reminders, confirm their intentions, record completed activities, and review their progress through dashboards and calendar views.

Rather than automatically generating plans, MyPlane gives users control over how they organize their time, priorities, goals, and activities.

The platform is designed as a responsive web application and Progressive Web Application (PWA), making it accessible across desktop, tablet, and mobile devices.

## Features

### Personal Planning

- Create and manage daily, weekly, monthly, and annual plans.
- Enable or disable planning types based on personal preferences.
- Organize plans using goals, priorities, notes, and activities.
- Create multiple plans within the same planning period.
- Preserve existing plans and planning history when disabling a planning type.

### Activity Management

- Create, edit, reschedule, cancel, and delete activities.
- Set activity dates, start times, end times, priorities, and descriptions.
- Associate activities with higher-level goals.
- Track activities using distinct statuses:
  - Pending
  - Confirmed
  - In Progress
  - Completed
  - Missed
  - Cancelled
- Separate activity confirmation from activity completion.

### Reminder System

- Receive activity reminders before scheduled start times.
- Configure reminder intervals according to personal preferences.
- Receive weekly, monthly, and annual planning reminders.
- Receive reminders based on the user's timezone.
- Automatically skip reminders scheduled in the past.
- Cancel or reschedule pending reminders when activities or plans change.
- Prevent duplicate reminder deliveries.

### Calendar and Dashboard

- Daily, weekly, and monthly calendar views.
- Annual planning overview.
- Dashboard for today's activities and upcoming work.
- Pending confirmations and upcoming reminders.
- Overdue and missed activities.
- Completed activities and progress summaries.

### Progress Tracking

- Track total activities.
- Track completed, pending, missed, and cancelled activities.
- Calculate completion percentages.
- Review progress over specified date ranges.

### Personalization

- User profile management.
- Planning type preferences.
- Notification preferences.
- Language selection.
- Locale-specific date, time, and number formatting.
- Configurable user timezone.

### Notifications

- In-app notifications.
- Browser push notifications where supported.
- Optional email notifications.
- Notification actions such as Confirm, Review Plan, Open Activity, and Mark as Completed.

### Multilingual Support

- English.
- Additional configurable languages.
- Localized interface text and system-generated notifications.
- English fallback when translations are unavailable.
- User-authored content remains unchanged when the language is switched.

---

## System Architecture

MyPlane is designed around a modular backend architecture with a responsive frontend, persistent database storage, and asynchronous background processing for reminders and notifications.

```mermaid
flowchart TD
    A[User] --> B[Next.js Web Application / PWA]
    B --> C[Nginx Reverse Proxy]
    C --> D[NestJS Backend - Fastify]

    D --> E[Better Auth]
    D --> F[Application Modules]

    F --> G[Users and Settings]
    F --> H[Plans and Goals]
    F --> I[Activities]
    F --> J[Calendar and Progress]
    F --> K[Notifications]

    D --> L[PostgreSQL]
    D --> M[Redis]

    M --> N[BullMQ]
    N --> O[Reminder Workers]

    O --> P[Web Push]
    O --> Q[Email Service]
    O --> R[In-App Notifications]
```

### Architecture Overview

```bash
npm --prefix frontend install
npm run dev
```

Open http://localhost:3000. The root URL redirects to the dashboard with a
locale prefix (for example, `/en/dashboard` or `/am/dashboard`).

The Next.js app and its routes are in `frontend/`. Root-level npm commands
forward to that app.

| Component | Responsibility |
|---|---|
| Next.js | Responsive frontend application and PWA |
| Tailwind CSS | UI styling and responsive layouts |
| Nginx | Reverse proxy and deployment infrastructure |
| NestJS | Backend application and API development |
| Fastify | HTTP server platform |
| Better Auth | Authentication and session management |
| PostgreSQL | Persistent application data storage |
| Prisma | Database ORM and schema management |
| Redis | Queue infrastructure and supporting cache operations |
| BullMQ | Background jobs and reminder scheduling |
| Web Push | Browser push notifications |
| Email Service | Optional email notification delivery |
| Docker | Containerization and deployment |

---

## Technology Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- Progressive Web Application (PWA)

### Backend

- NestJS
- Fastify
- TypeScript
- REST API architecture

### Authentication and Security

- Better Auth
- Session-based authentication
- Server-side authorization
- User data ownership enforcement

### Database and ORM

- PostgreSQL
- Prisma ORM

### Background Processing

- Redis
- BullMQ

### Notifications

- Web Push
- In-app notifications
- Optional email notifications

### Infrastructure and Deployment

- Docker
- Nginx
- Linux server environment

---

## Backend Modules

The backend is intended to use modular architecture with clear separation of responsibilities.

| Module | Responsibility |
|---|---|
| Authentication | Registration, login, sessions, and authentication |
| Users | User profiles and account-related information |
| Localization | Supported languages and localized system content |
| Planning Preferences | Enabled planning types and related preferences |
| Plans | Plan creation, management, and planning periods |
| Goals | Goal management and hierarchical goal associations |
| Activities | Scheduling, activity management, and status tracking |
| Categories | Activity categorization |
| Reminders | Reminder configuration and scheduling |
| Notifications | Notification creation, delivery, and tracking |
| Calendar | Calendar queries and date-based activity views |
| Progress | Activity statistics and progress calculations |
| Settings | User preferences and application settings |
| Administration | System management and platform monitoring |

---

## Planning Structure

MyPlane supports four planning types.

| Planning Type | Purpose |
|---|---|
| Daily | Organize activities for an individual day |
| Weekly | Organize weekly objectives and activities |
| Monthly | Organize monthly goals and priorities |
| Annual | Organize long-term goals and annual priorities |

Users can enable any combination of planning types, but at least one type must remain enabled.

Disabling a planning type does not delete its plans, activities, or history. Its data is preserved and can be restored by enabling the planning type again.

### Goal Relationships

MyPlane supports hierarchical goal associations:

- Daily activities can be associated with weekly goals.
- Weekly goals can be associated with monthly goals.
- Monthly goals can be associated with annual goals.

These relationships help users connect their activities with broader objectives without automatically generating plans or activities.

---

## Reminder Scheduling

MyPlane uses scheduled background jobs to manage reminders.

### Daily Activity Reminders

The default reminder intervals for activities with a start time are:

| Reminder | Timing |
|---|---|
| First reminder | 10 minutes before |
| Second reminder | 5 minutes before |
| Third reminder | 1 minute before |

Users can customize these intervals or disable daily reminders.

### Weekly Planning Reminders

| Reminder | Schedule |
|---|---|
| Preparation | Sunday, 9:00 AM |
| Weekly start | Monday, 6:00 AM |

### Monthly Planning Reminders

| Reminder | Schedule |
|---|---|
| Preparation | 7 days before the month |
| Preparation | 3 days before the month |
| Preparation | 1 day before the month |
| Monthly start | First day of the month, 6:00 AM |

### Annual Planning Reminders

| Reminder | Schedule |
|---|---|
| Preparation | One calendar month before January 1 |
| Preparation | 7 days before January 1 |
| Preparation | 3 days before January 1 |
| Preparation | 1 day before January 1 |
| Annual start | January 1, 6:00 AM |

### Reminder Reliability

The reminder system is designed to:

- Use the user's configured IANA timezone.
- Handle daylight-saving transitions.
- Skip past reminder schedules.
- Prevent duplicate reminder instances.
- Persist scheduled jobs across service restarts.
- Retry failed notification jobs with bounded attempts.
- Cancel obsolete reminders when plans or activities change.
- Avoid sending reminders for deleted or cancelled records.

---

## Activity Lifecycle

Activities follow an explicit lifecycle.

```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Confirmed
    Pending --> InProgress
    Confirmed --> InProgress
    Pending --> Completed
    Confirmed --> Completed
    InProgress --> Completed
    Pending --> Cancelled
    Confirmed --> Cancelled
    InProgress --> Cancelled
    Pending --> Missed
    Confirmed --> Missed
    InProgress --> Missed
```

<details>
<summary>Activity status definitions</summary>

- **Pending:** The activity has not yet been confirmed or started.
- **Confirmed:** The user acknowledged the activity.
- **In Progress:** The user explicitly marked the activity as started.
- **Completed:** The user explicitly marked the activity as finished.
- **Missed:** The activity was not completed before its defined deadline.
- **Cancelled:** The user cancelled the activity.

Confirmation is not completion. Confirming an activity cancels its subsequent confirmation reminders, but the activity remains incomplete until the user marks it Completed.

</details>

---

## Localization and Timezone Handling

MyPlane separates localization from timezone management.

### Localization

- Translated interface labels.
- Translated navigation.
- Localized validation messages.
- Localized system-generated notifications.
- Localized help content.
- Locale-specific date, time, and number formatting.

### Timezone

- Each user has a configured timezone.
- Reminder calculations use the user's timezone.
- Reminder schedules use local wall-clock time.
- Timezone changes recalculate future reminders.
- Already-delivered notifications are not repeated.
- Daylight-saving transitions are handled using timezone database rules.

User-authored plans, goals, activity titles, descriptions, and notes are not automatically translated.

---

## Security and Privacy

MyPlane is designed with user privacy and data ownership as core requirements.

- Authentication and session management.
- Server-side authorization.
- User-specific data ownership enforcement.
- Protection against unauthorized access to personal records.
- Secure password and credential handling through authentication infrastructure.
- HTTPS in production.
- Input validation and request security.
- Administrative access separated from personal planning content.
- Data retention policies for deleted accounts and records.

Every operation involving personal plans, goals, activities, reminders, notifications, and confirmations must validate the appropriate ownership and authorization.

Administrators are not automatically permitted to access users' personal planning content.

---

## User Interface

MyPlane is intended to provide a simple, responsive, and accessible interface.

The interface will include:

- Dashboard.
- Daily planning.
- Weekly planning.
- Monthly planning.
- Annual planning.
- Activity management.
- Calendar.
- Progress summaries.
- Notifications.
- Settings and preferences.
- Profile management.

The application is designed to work across supported desktop, tablet, and mobile browsers.

---

## Project Structure

The Next.js frontend is the only implemented application in this repository. Root-level npm scripts are convenience wrappers for the frontend; install its dependencies with `npm --prefix frontend install`.

```text
MyPlane/
├── package.json                 # Root command wrappers
├── README.md
├── frontend/
│   ├── app/                     # Locale-aware routes and layouts
│   ├── components/              # Shared UI and application components
│   ├── i18n/                    # Locale configuration
│   ├── lib/                     # API helpers, types, and query keys
│   ├── messages/                # Translation messages
│   ├── public/                  # PWA assets and service worker
│   ├── next.config.ts
│   └── package.json             # Frontend dependencies and scripts
```

The backend, database, workers, and deployment components shown in the architecture overview are planned; they are not present in the current repository.

---

## Installation and Setup

<sub>Setup instructions will be updated as the project implementation progresses.</sub>

### Prerequisites

The development environment is expected to require:

- Node.js
- npm
- PostgreSQL
- Redis
- Docker and Docker Compose
- Git

### Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/MyPlane.git
cd MyPlane
```

### Environment Configuration

Environment variables will be configured separately for the frontend and backend.

Example backend environment configuration:

```env
DATABASE_URL=
REDIS_HOST=
REDIS_PORT=

BETTER_AUTH_SECRET=
BETTER_AUTH_URL=

FRONTEND_URL=

```

<sub>Actual environment variables and setup instructions will be documented as the implementation evolves. Never commit real secrets or credentials.</sub>

### Running the Application

Frontend, backend, database, Redis, and background workers will be configured to run through the development environment and Docker Compose as the project implementation progresses.

---

## Development Roadmap

### Phase 1: Foundation

- [ ] Project setup and configuration.
- [ ] Backend modular architecture.
- [ ] Database schema and migrations.
- [ ] Authentication and session management.
- [ ] User profiles and preferences.
- [ ] Planning type preferences.

### Phase 2: Planning Management

- [ ] Daily plans.
- [ ] Weekly plans.
- [ ] Monthly plans.
- [ ] Annual plans.
- [ ] Goals and hierarchical associations.
- [ ] Plan management operations.

### Phase 3: Activities

- [ ] Activity creation and management.
- [ ] Activity scheduling.
- [ ] Activity status management.
- [ ] Activity categories.
- [ ] Rescheduling and cancellation.
- [ ] Missed activity processing.

### Phase 4: Reminder Infrastructure

- [ ] Redis integration.
- [ ] BullMQ integration.
- [ ] Daily reminder scheduling.
- [ ] Weekly reminder scheduling.
- [ ] Monthly reminder scheduling.
- [ ] Annual reminder scheduling.
- [ ] Reminder cancellation and rescheduling.
- [ ] Reminder idempotency.
- [ ] Background worker implementation.

### Phase 5: Notifications

- [ ] In-app notifications.
- [ ] Browser push notifications.
- [ ] Notification preferences.
- [ ] Confirmation actions.
- [ ] Optional email notifications.
- [ ] Notification retry handling.
- [ ] Notification delivery tracking.

### Phase 6: Frontend

- [ ] Responsive dashboard.
- [ ] Planning interfaces.
- [ ] Activity interfaces.
- [ ] Calendar views.
- [ ] Progress summaries.
- [ ] Notification interface.
- [ ] Profile and settings.
- [ ] PWA configuration.

### Phase 7: Localization

- [ ] English interface.
- [ ] Additional language support.
- [ ] Language selector.
- [ ] Localized system notifications.
- [ ] Regional formatting.
- [ ] Localization testing.

### Phase 8: Deployment

- [ ] Docker containerization.
- [ ] Nginx configuration.
- [ ] Production environment configuration.
- [ ] HTTPS.
- [ ] Database deployment.
- [ ] Redis deployment.
- [ ] Background worker deployment.
- [ ] Logging and monitoring.
- [ ] Production testing.

---

## Non-Functional Requirements

MyPlane is designed to satisfy the following quality requirements.

| Category | Requirement |
|---|---|
| Performance | 95% of dashboard requests complete within 2 seconds under the agreed reference load |
| Reminder performance | Reminder jobs are evaluated and dispatched within 60 seconds of scheduled time under normal operation |
| Reliability | Scheduled reminders persist across worker and application restarts |
| Security | Authentication, authorization, validation, and data ownership enforcement |
| Privacy | Personal planning information is protected from unauthorized access |
| Usability | Responsive and accessible interface |
| Maintainability | Modular backend architecture |
| Scalability | Support for future features and additional supported languages |
| Internationalization | Locale-aware formatting and timezone-aware reminder scheduling |

---

## Scope and Limitations

### Included in the Initial Release

- Personal planning.
- Daily, weekly, monthly, and annual plans.
- Activities and goal associations.
- Reminders and notifications.
- Confirmation and completion tracking.
- Calendar views.
- Progress summaries.
- User preferences.
- Multilingual interface.
- Responsive web application.
- Progressive Web Application.

### Out of Scope

- AI-generated plans or activities.
- Team collaboration.
- Public plan sharing.
- Social networking.
- Advanced habit analytics.
- External calendar synchronization.
- Automatic rescheduling without user approval.
- Automatic translation of user-authored content.

---

## Acceptance Criteria

The initial release is expected to satisfy the following:

- Users can register, authenticate, and manage their profiles.
- Users can select one or more planning types.
- Users cannot disable all planning types.
- Plans and activities are preserved when a planning type is disabled.
- Users can manage plans and activities across supported planning periods.
- Daily reminders follow the configured reminder intervals.
- Weekly, monthly, and annual reminders follow their defined schedules.
- Confirmation and completion are separate actions.
- Activities transition to Missed when their deadlines pass and they remain incomplete.
- Rescheduling and cancellation update pending reminder schedules.
- Duplicate reminder instances are prevented.
- Users can view activities in calendar views.
- Users can review progress summaries.
- Users cannot access another user's private planning data.
- Supported languages are available through a language selector.
- System-generated notifications are localized.
- Dates, times, and numbers follow locale preferences.
- Reminder times follow configured timezone rules.
- The application works on supported desktop, tablet, and mobile browsers.

---

## Documentation

Additional project documentation may include:

- Software Requirements Specification (SRS).
- System architecture documentation.
- Database schema.
- API documentation.
- Deployment documentation.
- User guide.
- Testing documentation.

---

## Contributing

Contributions, suggestions, bug reports, and feature discussions are welcome as the project develops.

For significant changes, consider opening an issue first to discuss the proposed implementation.

---

## License

The project's license will be specified before public release.

---

## Author

Developed as a personal software engineering project focused on planning, scheduling, reminder management, modular backend architecture, and responsive application design.

---

<p align="center">
  <strong>Plan intentionally. Stay organized. Make progress.</strong>
</p>
