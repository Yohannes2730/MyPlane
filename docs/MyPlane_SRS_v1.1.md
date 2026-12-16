# MyPlane

## Software Requirements Specification

Project title: MyPlane
Product name: MyPlane
Document version: 1.1
Document status: Initial requirements baseline
System type: Responsive web application and Progressive Web Application (PWA)

## 1. Introduction

### 1.1 Purpose

This document specifies the functional and non-functional requirements for MyPlane, a personal planning and reminder platform. It is intended for product owners, designers, developers, testers, and operators.

MyPlane enables users to create and manage daily, weekly, monthly, and annual plans; organize activities; receive reminders; confirm intentions; record completion; and review progress. The system organizes and reminds users but does not automatically generate plans or activities.

### 1.2 Scope

The initial release shall provide user registration and authentication, personal planning, activities, reminders, confirmations, notifications, calendar views, progress tracking, user preferences, and multilingual user-interface support.

MyPlane is a personal planning system. Team collaboration, public sharing, social networking, external calendar synchronization, and AI-generated plans are outside the initial release scope.

### 1.3 Intended users

The system is intended for individuals, including students, teachers, athletes, employees, entrepreneurs, business owners, and freelancers. The system shall not require separate applications for different professions.

### 1.4 Definitions

- Planning type: One of daily, weekly, monthly, or annual planning.
- Plan: A user-created container for goals, priorities, and/or activities for a planning period.
- Activity: A user-created, schedulable item associated with a plan.
- Confirmation: A record that the user acknowledged a plan or activity. Confirmation does not mean completion.
- Locale: A language and regional-format preference used for interface text and presentation of dates, times, and numbers.
- User timezone: The IANA timezone configured in the user’s profile and used to calculate reminder times.

## 2. Overall Description

### 2.1 Product functions

MyPlane shall allow a user to:

- Register, authenticate, and manage a personal profile.
- Select one or more planning types to use.
- Create, view, edit, and delete plans.
- Create, view, edit, reschedule, cancel, and delete activities within plans.
- Configure reminder and notification preferences.
- Confirm plans and activities, and separately mark activities as completed.
- View calendars, notifications, upcoming work, overdue work, and progress summaries.
- Select a supported display language and regional format.

### 2.2 User classes

Registered user: Manages their own profile, planning preferences, plans, activities, reminders, confirmations, notifications, and progress.

Administrator: Manages user accounts, system configuration, supported application languages, and platform monitoring. Administrator access shall not automatically grant access to users’ personal plan or activity content.

### 2.3 Operating environment

The system shall be available as a responsive web application and PWA on supported desktop, tablet, and mobile browsers. Browser push notifications shall be available only where supported by the browser and permitted by the user.

### 2.4 Assumptions and constraints

- A user must have at least one planning type enabled. The user may change the selected types at any time.
- Each user has a configured timezone and locale. The system shall offer a default based on browser settings during onboarding and allow the user to change it.
- The initial release shall include English and at least one additional language selected by the product owner before release. Supported languages shall be configurable.
- User-authored plan, goal, activity, and description text shall be stored and displayed as entered; the system is not required to translate that content.
- Reminder delivery depends on the user’s notification permissions, configured channels, network availability, and the availability of external delivery services.

## 3. Functional Requirements

### 3.1 Account and profile

- FR-001: The system shall allow users to register, log in, and log out.
- FR-002: The system shall allow users to manage their profile, locale, timezone, and notification preferences.
- FR-003: The system shall ensure that a user can access only their own personal planning data.
- FR-004: The system shall provide administrators with account and system-management functions without granting access to personal plan or activity content by default.

### 3.2 Planning type preferences

- FR-005: The system shall provide daily, weekly, monthly, and annual planning types to every registered user.
- FR-006: The system shall allow a user to enable any combination of one or more planning types.
- FR-007: The system shall not allow a user to disable all planning types. The interface shall explain that at least one type must remain enabled.
- FR-008: Disabling a planning type shall not delete or modify its existing plans, activities, confirmations, or history.
- FR-009: While a type is disabled, its plans and activities shall not appear in the main dashboard and its period reminders shall be paused. The user shall be able to view the preserved data in planning-type settings and restore it by re-enabling the type.
- FR-010: When a type is re-enabled, the system shall resume applicable reminders only for current or future plans and shall not send reminders whose scheduled times have passed.

### 3.3 Plans

- FR-011: The system shall allow users to create, view, edit, and delete plans.
- FR-012: Each plan shall have an owner, planning type, title, applicable date or period, creation timestamp, and last-updated timestamp.
- FR-013: A plan may contain multiple activities and may also contain goals, priorities, or notes.
- FR-014: The system shall allow multiple plans for the same planning period unless the user chooses to organize them otherwise.
- FR-015: A period reminder shall be created only when the user has at least one plan for that period and the corresponding planning type is enabled.
- FR-016: When more than one plan exists for a period, the system shall send no more than one notification per user, planning type, period, and scheduled reminder time. The notification shall direct the user to the relevant plans.
- FR-017: The system shall allow a user to associate an activity with a higher-level goal where applicable: daily activity to weekly goal, weekly goal to monthly goal, and monthly goal to annual goal. Associations shall not generate plans or activities automatically.
- FR-018: Deleting a plan shall cancel its pending reminders and delete or archive its associated activities and related records according to the product’s data-retention policy. The initial release shall use cascading deletion for associated activities, reminders, and notifications, while preserving account-level audit events that do not expose deleted content.

### 3.4 Activities and status

- FR-019: The system shall allow users to create, view, edit, reschedule, cancel, and delete activities within plans.
- FR-020: An activity shall support a title, optional description, optional category, date, start time, optional end time, optional priority, reminder settings, status, and timestamps.
- FR-021: The system shall support the following activity statuses:
- Pending: Not yet confirmed or started.
- Confirmed: The user acknowledged the activity; it is not thereby completed.
- In Progress: The user explicitly marked the activity as started.
- Completed: The user explicitly marked the activity as finished.
- Missed: The activity was not completed by its defined deadline.
- Cancelled: The user cancelled the activity.
- FR-022: Confirmation and completion shall be separate actions and separate status changes.
- FR-023: An activity with an end time that is not completed or cancelled shall become Missed at its end time in the user’s timezone.
- FR-024: An activity without an end time that is not completed or cancelled shall become Missed at 11:59:59 PM on its scheduled date in the user’s timezone.
- FR-025: A user shall be able to mark an activity completed or cancelled before its deadline. A completed or cancelled activity shall not subsequently be marked Missed automatically.
- FR-026: Rescheduling an activity shall cancel its pending reminders and schedule new reminders based on the updated date, time, and preferences. The system shall not send reminders for the previous schedule.

### 3.5 Daily planning and reminders

- FR-027: Users shall be able to create daily plans and add activities with dates and optional start/end times.
- FR-028: By default, an activity with a start time shall have reminders scheduled 10 minutes, 5 minutes, and 1 minute before its start time.
- FR-029: Users shall be able to enable or disable the daily reminders and customize the reminder intervals. The user shall not receive a reminder scheduled in the past.
- FR-030: If the user confirms an activity through a reminder or the application, the system shall cancel later reminders for that activity. The activity shall remain incomplete until separately marked Completed.
- FR-031: If a reminder is not confirmed, the system shall send the next enabled reminder, provided the activity has not been cancelled, completed, or rescheduled.

### 3.6 Weekly, monthly, and annual planning reminders

- FR-032: The system shall use Monday as the start of a week for the initial release.
- FR-033: For an enabled weekly plan, the system shall schedule a preparation reminder on the preceding Sunday at 9:00 AM local time and a start reminder on Monday at 6:00 AM local time.
- FR-034: For an enabled monthly plan, the system shall schedule preparation reminders 7 days, 3 days, and 1 day before the first day of the month, and a start reminder at 6:00 AM local time on the first day of the month.
- FR-035: For an enabled annual plan, the system shall schedule preparation reminders one calendar month, 7 days, 3 days, and 1 day before January 1, and a start reminder at 6:00 AM local time on January 1.
- FR-036: If a plan is created after one or more reminder times for its period have passed, the system shall skip those past reminders and schedule only the remaining reminders for that period. It shall not send past reminders immediately.
- FR-037: A user shall be able to enable, disable, or customize period reminders. The configured reminder time shall be interpreted in the user’s timezone.
- FR-038: Period reminders shall be sent only for a period with at least one plan, as defined in FR-015 and FR-016.

### 3.7 Confirmation and notifications

- FR-039: Notifications may provide relevant actions, including Confirm, Review Plan, Open Activity, and Mark as Completed.
- FR-040: The system shall record confirmation state and timestamp separately for plans and activities.
- FR-041: The system shall support in-app notifications and browser push notifications. Email notifications may be provided as an optional channel.
- FR-042: The user shall be able to manage notification channel preferences and browser push permission.
- FR-043: If browser push is unavailable or permission is denied, the system shall continue to show in-app notifications and shall not represent a push notification as delivered.
- FR-044: The system shall prevent duplicate delivery of the same reminder through the same channel for the same user, plan/activity, and scheduled reminder instance.
- FR-045: The system shall cancel pending notifications when their related activity or plan is cancelled or deleted, or when a reminder is cancelled by confirmation or rescheduling.
- FR-046: System-generated notification text shall be presented in the user’s selected supported language. If a translation is unavailable, the system shall use English as the fallback language.

### 3.8 Multilingual and regionalization requirements

- FR-047: The application shall provide a language selector listing all languages supported by the release.
- FR-048: The application shall initially support English and at least one additional language selected by the product owner before release.
- FR-049: The system shall provide translated interface labels, navigation, validation messages, system-generated notification text, and help text for each supported language.
- FR-050: The system shall allow users to change their language preference at any time. A preference change shall apply to subsequent interface and system-generated notification content without changing user-authored content.
- FR-051: The system shall format dates, times, and numbers according to the user’s selected locale, independently of the user’s timezone.
- FR-052: The system shall store date/time data in a format that preserves the intended instant and shall display scheduled reminder times in the user’s configured timezone.
- FR-053: The system shall use English when the user’s selected language is unsupported or a translation is unavailable, and shall provide a way for the user to select another supported language.
- FR-054: User-authored titles, descriptions, goals, and notes shall not be automatically translated.

### 3.9 Dashboard, calendar, and progress

- FR-055: The dashboard shall display enabled planning types, today’s activities, upcoming activities, pending confirmations, upcoming reminders, completed activities, and progress summaries.
- FR-056: The dashboard shall not show disabled planning types in its main overview.
- FR-057: The system shall provide daily, weekly, and monthly calendar views and an annual overview.
- FR-058: The system shall allow users to view pending and overdue activities.
- FR-059: The system shall track total, completed, pending, missed, and cancelled activities, and calculate completion percentages from a clearly identified set of included statuses.
- FR-060: Cancelled activities shall be excluded from completion-percentage denominators. The interface shall identify the date range and statuses used in each progress summary.

## 4. Reminder and Time Rules

- All reminder dates and times shall be calculated using the user’s configured IANA timezone.
- Reminder schedules shall use local wall-clock time. Daylight-saving transitions shall follow the timezone database: nonexistent local reminder times shall be moved to the next valid local time, and ambiguous local times shall be sent once.
- If a user changes timezone, future reminders shall be recalculated using the new timezone. Already delivered notifications shall not be repeated.
- If an activity or plan is edited, rescheduled, cancelled, deleted, or disabled, the system shall update or cancel its pending reminder jobs accordingly.
- Reminder scheduling shall be idempotent: processing the same scheduling request more than once shall not create duplicate reminder instances.
- The system shall not send a reminder after its related activity or plan has been cancelled or deleted.
- Email delivery, when enabled, shall follow the same reminder timing and cancellation rules as other notification channels.

## 5. Data Requirements

### 5.1 Core entities

The system is expected to store the following logical entities:

- User
- User profile and preferences
- Planning type preference
- Plan
- Goal
- Activity
- Category
- Reminder
- Notification
- Confirmation

### 5.2 Data ownership and privacy

- Every personal plan, goal, activity, reminder, notification, and confirmation shall be associated with its owning user either directly or through a validated relationship.
- The system shall enforce authorization on every operation that reads or changes personal planning data.
- Users shall not be able to access another user’s personal planning records by changing identifiers in a request.
- Administrative system functions shall not expose personal plan and activity content by default.
- The product shall define and implement a data-retention policy for deleted accounts and records before production release.

## 6. Non-Functional Requirements

### 6.1 Performance

- NFR-001: Under the agreed production reference load, 95% of dashboard requests shall complete within 2 seconds, excluding client network latency and external notification provider latency.
- NFR-002: Reminder jobs shall be evaluated and dispatched within 60 seconds of their scheduled time under normal service operation.
- NFR-003: The system shall support concurrent users without exposing data across accounts or corrupting plan, activity, or reminder records.

### 6.2 Reliability

- NFR-004: Scheduled reminders shall persist across application and worker restarts.
- NFR-005: Failed notification jobs shall support retry with bounded attempts and logging. Retries shall not create duplicate user-visible notifications.
- NFR-006: Changes to plans, activities, timezones, and reminder preferences shall be reflected in pending scheduled jobs.

### 6.3 Security

- NFR-007: Passwords and authentication credentials shall be handled using current secure practices and shall not be stored in plaintext.
- NFR-008: The system shall validate and authorize incoming requests on the server.
- NFR-009: Sensitive operations shall require authentication and appropriate authorization.
- NFR-010: Data shall be protected in transit using HTTPS in production.

### 6.4 Usability and accessibility

- NFR-011: The application shall provide responsive layouts for supported desktop, tablet, and mobile viewport sizes.
- NFR-012: The interface shall use consistent labels and clearly distinguish confirmation from completion.
- NFR-013: Core user flows shall be usable with keyboard navigation and accessible labels.
- NFR-014: All supported languages shall be tested for text expansion, character rendering, and layout overflow.

### 6.5 Maintainability and scalability

- NFR-015: Planning types shall use a shared plan model with an explicit planning-type field rather than separate unrelated plan systems.
- NFR-016: The architecture shall support adding languages and future features without requiring a complete redesign.

## 7. Proposed Technical Architecture

The following technologies are proposed and may be changed during design without changing the functional requirements:

| Layer | Proposed technology |
| --- | --- |
| Frontend | Next.js |
| UI | Tailwind CSS |
| Backend | NestJS with Fastify |
| Authentication | Better Auth |
| Database | PostgreSQL |
| ORM | Prisma |
| Background jobs | BullMQ |
| Queue/cache | Redis |
| Notifications | Web Push, in-app, optional email |
| Deployment | Docker and Nginx |

### 7.1 Proposed backend modules

Authentication; users and profiles; localization; planning preferences; plans and goals; activities; categories; reminders; notifications; calendar; progress; settings; administration.

## 8. Acceptance Criteria

The initial release shall be accepted when the following criteria pass:

- A user can register, log in, log out, and manage their profile.
- A user can enable any one or more planning types but cannot disable all planning types.
- Disabling a planning type preserves its data, hides it from the main dashboard, and pauses its reminders. Re-enabling it restores access and schedules only future applicable reminders.
- A user can create, view, edit, and delete plans and can manage multiple activities within a plan.
- Daily activity reminders are scheduled at the configured intervals; the default intervals are 10, 5, and 1 minute before the activity start time.
- Confirming an activity cancels its later reminders but does not mark it completed.
- Weekly plan reminders are scheduled for Sunday at 9:00 AM and Monday at 6:00 AM local time, when the relevant weekly plan exists and reminders are enabled.
- Monthly plan reminders are scheduled 7 days, 3 days, and 1 day before the first of the month and at 6:00 AM on the first day, in the user’s timezone.
- Annual plan reminders are scheduled one calendar month, 7 days, 3 days, and 1 day before January 1 and at 6:00 AM on January 1, in the user’s timezone.
- No period reminder is sent when the user has no plan for the relevant period. Multiple plans for the same period do not cause duplicate period notifications.
- Past reminders are skipped when a plan is created late; they are not sent immediately.
- Rescheduling, cancelling, or deleting an activity or plan cancels obsolete pending reminders and does not cause duplicate reminders.
- An uncompleted activity becomes Missed at its end time, or at 11:59:59 PM on its scheduled date when it has no end time.
- The user can view activities in calendar views and can review progress summaries.
- A user cannot access another user’s private planning information.
- The application includes English and at least one additional product-owner-selected language, provides a language selector, localizes system-generated text, and falls back to English where a translation is unavailable.
- Dates, times, and numbers are formatted according to the selected locale, while reminders use the configured timezone.
- The application functions on supported desktop, tablet, and mobile browsers, and browser push is sent only when supported and permitted.

## 9. Out of Scope for the Initial Release

The following are outside the initial release unless separately approved:

- AI-generated plans or activities.
- Social networking.
- Public sharing of personal plans.
- Team collaboration.
- Advanced habit analytics.
- External calendar synchronization.
- Automatic rescheduling without user approval.
- Automatic translation of user-authored content.
