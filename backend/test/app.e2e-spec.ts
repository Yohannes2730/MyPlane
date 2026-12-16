import { INestApplication } from '@nestjs/common';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import { Test, TestingModule } from '@nestjs/testing';
import { ActivityStatus, PlanningType, ReminderStatus } from '@prisma/client';
import { DateTime } from 'luxon';
import { AppModule } from '../src/app.module';
import { AuthService } from '../src/auth/auth.service';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/database/prisma.service';
import { NotificationDeliveryService } from '../../worker/src/jobs/delivery.service';
import { loadWorkerEnv } from '../../worker/src/config/env';
import { processActivityDeadlineJob } from '../../worker/src/processors/activity-deadlines.processor';
import { processReminderJob } from '../../worker/src/processors/reminders.processor';

function extractCookies(headers: Headers): string {
  const setCookies = headers.getSetCookie?.() ?? [];
  return setCookies.map((c) => c.split(';')[0]).join('; ');
}

describe('MyPlane Full-Stack API & Worker E2E (SRS Acceptance)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let baseUrl: string;

  const runId = Date.now();
  const userA = {
    name: 'Alice Planner',
    email: `alice_${runId}@myplane.test`,
    password: 'Password123!',
  };
  const userB = {
    name: 'Bob Isolated',
    email: `bob_${runId}@myplane.test`,
    password: 'Password123!',
  };

  let cookieA = '';
  let cookieB = '';
  let userAId = '';
  let userBId = '';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication(new FastifyAdapter());
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new AllExceptionsFilter());

    const authService = app.get(AuthService);
    const fastify = app.getHttpAdapter().getInstance();
    fastify.all('/api/auth/*', async (req: any, reply: any) =>
      authService.handleFastifyRequest(req, reply),
    );

    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    await app.listen(0, '127.0.0.1');

    baseUrl = await app.getUrl();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({
        where: { email: { in: [userA.email, userB.email] } },
      });
    }
    if (app) {
      await app.close();
    }
  });

  async function apiFetch(
    path: string,
    options: RequestInit & { cookie?: string } = {},
  ) {
    const headers = new Headers(options.headers);
    if (options.cookie) headers.set('cookie', options.cookie);
    if (options.body && !headers.has('content-type')) {
      headers.set('content-type', 'application/json');
    }
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
    });
    const text = await res.text();
    return {
      status: res.status,
      headers: res.headers,
      body: text ? (JSON.parse(text) as any) : null,
    };
  }

  it('1. Public health check passes and protected endpoints reject unauthenticated requests', async () => {
    const health = await apiFetch('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.services.db).toBe('up');
    expect(health.body.services.redis).toBe('up');

    const unauth = await apiFetch('/api/plans');
    expect(unauth.status).toBe(401);
  });

  it('2. Registers User A & User B via Better Auth and initializes profile & all 4 planning types', async () => {
    const regA = await apiFetch('/api/auth/sign-up/email', {
      method: 'POST',
      body: JSON.stringify(userA),
    });
    expect(regA.status).toBe(200);
    cookieA = extractCookies(regA.headers);
    expect(cookieA).toContain('better-auth');

    const regB = await apiFetch('/api/auth/sign-up/email', {
      method: 'POST',
      body: JSON.stringify(userB),
    });
    expect(regB.status).toBe(200);
    cookieB = extractCookies(regB.headers);

    const profA = await apiFetch('/api/profile', { cookie: cookieA });
    expect(profA.status).toBe(200);
    expect(profA.body.planningPreferences).toHaveLength(4);
    userAId = profA.body.id;

    const profB = await apiFetch('/api/profile', { cookie: cookieB });
    expect(profB.status).toBe(200);
    userBId = profB.body.id;
  });

  it('3. Updates profile timezone & locale and enforces planning type rules (FR-006..FR-010)', async () => {
    const upd = await apiFetch('/api/profile', {
      method: 'PATCH',
      cookie: cookieA,
      body: JSON.stringify({
        locale: 'am',
        timezone: 'Africa/Addis_Ababa',
        onboardingCompleted: true,
      }),
    });
    expect(upd.status).toBe(200);
    expect(upd.body.profile.locale).toBe('am');
    expect(upd.body.profile.timezone).toBe('Africa/Addis_Ababa');

    // Cannot disable all 4 planning types (FR-007)
    const disableAll = await apiFetch('/api/planning-preferences', {
      method: 'PUT',
      cookie: cookieA,
      body: JSON.stringify({
        preferences: [
          { planningType: 'DAILY', enabled: false },
          { planningType: 'WEEKLY', enabled: false },
          { planningType: 'MONTHLY', enabled: false },
          { planningType: 'ANNUAL', enabled: false },
        ],
      }),
    });
    expect(disableAll.status).toBe(400);
    expect(disableAll.body.code).toBe('CANNOT_DISABLE_ALL_PLANNING_TYPES');

    // Create an ANNUAL plan for 2028, then disable ANNUAL -> preserved data accessible, hidden from dashboard
    const annualPlan = await apiFetch('/api/plans', {
      method: 'POST',
      cookie: cookieA,
      body: JSON.stringify({
        planningType: 'ANNUAL',
        title: '2028 Vision',
        periodKey: '2028',
      }),
    });
    expect(annualPlan.status).toBe(201);

    const disableAnnual = await apiFetch('/api/planning-preferences', {
      method: 'PUT',
      cookie: cookieA,
      body: JSON.stringify({
        preferences: [{ planningType: 'ANNUAL', enabled: false }],
      }),
    });
    expect(disableAnnual.status).toBe(200);

    const preserved = await apiFetch(
      '/api/planning-preferences/ANNUAL/preserved',
      { cookie: cookieA },
    );
    expect(preserved.status).toBe(200);
    expect(preserved.body.enabled).toBe(false);
    expect(preserved.body.plans.length).toBe(1);

    const dash = await apiFetch('/api/dashboard', { cookie: cookieA });
    expect(dash.status).toBe(200);
    expect(dash.body.enabledPlanningTypes).not.toContain('ANNUAL');

    // Re-enable ANNUAL -> restores future reminders
    const reenable = await apiFetch('/api/planning-preferences', {
      method: 'PUT',
      cookie: cookieA,
      body: JSON.stringify({
        preferences: [{ planningType: 'ANNUAL', enabled: true }],
      }),
    });
    expect(reenable.status).toBe(200);
    const annualReminders = await prisma.reminder.findMany({
      where: {
        userId: userAId,
        planningType: PlanningType.ANNUAL,
        periodKey: '2028',
        status: ReminderStatus.PENDING,
      },
    });
    expect(annualReminders.length).toBe(5);
  });

  it('4. Deduplicates period reminders across multiple plans in the same period (FR-015, FR-016)', async () => {
    const w1 = await apiFetch('/api/plans', {
      method: 'POST',
      cookie: cookieA,
      body: JSON.stringify({
        planningType: 'WEEKLY',
        title: 'Weekly Work Plan',
        periodKey: '2027-W10',
      }),
    });
    const w2 = await apiFetch('/api/plans', {
      method: 'POST',
      cookie: cookieA,
      body: JSON.stringify({
        planningType: 'WEEKLY',
        title: 'Weekly Health Plan',
        periodKey: '2027-W10',
      }),
    });
    expect(w1.status).toBe(201);
    expect(w2.status).toBe(201);

    const weekReminders = await prisma.reminder.findMany({
      where: {
        userId: userAId,
        planningType: PlanningType.WEEKLY,
        periodKey: '2027-W10',
        status: ReminderStatus.PENDING,
      },
    });
    expect(weekReminders).toHaveLength(2); // 1 prep + 1 start, NOT 4!
  });

  it('5. Enforces goal hierarchy & cycle prevention (FR-017)', async () => {
    const monthlyGoal = await apiFetch('/api/goals', {
      method: 'POST',
      cookie: cookieA,
      body: JSON.stringify({
        planningType: 'MONTHLY',
        title: 'Ship v1',
      }),
    });
    expect(monthlyGoal.status).toBe(201);

    const weeklyGoal = await apiFetch('/api/goals', {
      method: 'POST',
      cookie: cookieA,
      body: JSON.stringify({
        planningType: 'WEEKLY',
        title: 'Finish Backend',
        parentGoalId: monthlyGoal.body.id,
      }),
    });
    expect(weeklyGoal.status).toBe(201);

    // Same-type cycle check
    const g1 = await apiFetch('/api/goals', {
      method: 'POST',
      cookie: cookieA,
      body: JSON.stringify({ planningType: 'DAILY', title: 'Cycle A' }),
    });
    const g2 = await apiFetch('/api/goals', {
      method: 'POST',
      cookie: cookieA,
      body: JSON.stringify({
        planningType: 'DAILY',
        title: 'Cycle B',
        parentGoalId: g1.body.id,
      }),
    });
    const cycleAttempt = await apiFetch(`/api/goals/${g1.body.id}`, {
      method: 'PATCH',
      cookie: cookieA,
      body: JSON.stringify({ parentGoalId: g2.body.id }),
    });
    expect(cycleAttempt.status).toBe(400);
    expect(cycleAttempt.body.code).toBe('GOAL_CYCLE_DETECTED');
  });

  it('6. Activity lifecycle: reminders, Confirm != Complete, Reschedule, Complete, Progress & Isolation', async () => {
    const tomorrow = DateTime.now()
      .setZone('Africa/Addis_Ababa')
      .plus({ days: 2 })
      .toFormat('yyyy-MM-dd');

    const dailyPlan = await apiFetch('/api/plans', {
      method: 'POST',
      cookie: cookieA,
      body: JSON.stringify({
        planningType: 'DAILY',
        title: 'Focus Day',
        periodKey: tomorrow,
      }),
    });
    expect(dailyPlan.status).toBe(201);

    const act1 = await apiFetch('/api/activities', {
      method: 'POST',
      cookie: cookieA,
      body: JSON.stringify({
        planId: dailyPlan.body.id,
        title: 'Deep Focus Session',
        scheduledDate: tomorrow,
        startTime: '14:00',
        endTime: '15:00',
      }),
    });
    expect(act1.status).toBe(201);

    let pendingRems = await prisma.reminder.findMany({
      where: { activityId: act1.body.id, status: ReminderStatus.PENDING },
    });
    expect(pendingRems).toHaveLength(3); // 10m, 5m, 1m

    // Confirm activity -> status CONFIRMED (NOT COMPLETED), later reminders CANCELLED (FR-022, FR-030)
    const confirmed = await apiFetch(`/api/activities/${act1.body.id}/confirm`, {
      method: 'POST',
      cookie: cookieA,
    });
    expect(confirmed.status).toBe(201);
    expect(confirmed.body.status).toBe('CONFIRMED');
    expect(confirmed.body.completedAt).toBeNull();

    pendingRems = await prisma.reminder.findMany({
      where: { activityId: act1.body.id, status: ReminderStatus.PENDING },
    });
    expect(pendingRems).toHaveLength(0);

    // Reschedule -> new deadline & reminders computed (FR-026)
    const nextDay = DateTime.now()
      .setZone('Africa/Addis_Ababa')
      .plus({ days: 3 })
      .toFormat('yyyy-MM-dd');
    const resched = await apiFetch(
      `/api/activities/${act1.body.id}/reschedule`,
      {
        method: 'POST',
        cookie: cookieA,
        body: JSON.stringify({
          scheduledDate: nextDay,
          startTime: '16:00',
          endTime: '17:00',
        }),
      },
    );
    expect(resched.status).toBe(201);
    expect(resched.body.scheduledDate).toBe(nextDay);

    // Start & Complete
    const started = await apiFetch(`/api/activities/${act1.body.id}/start`, {
      method: 'POST',
      cookie: cookieA,
    });
    expect(started.body.status).toBe('IN_PROGRESS');

    const completed = await apiFetch(
      `/api/activities/${act1.body.id}/complete`,
      { method: 'POST', cookie: cookieA },
    );
    expect(completed.body.status).toBe('COMPLETED');

    // Cancelled activity excluded from progress denominator (FR-060)
    const act2 = await apiFetch('/api/activities', {
      method: 'POST',
      cookie: cookieA,
      body: JSON.stringify({
        planId: dailyPlan.body.id,
        title: 'Cancelled Task',
        scheduledDate: tomorrow,
      }),
    });
    await apiFetch(`/api/activities/${act2.body.id}/cancel`, {
      method: 'POST',
      cookie: cookieA,
    });

    const prog = await apiFetch(
      `/api/progress?dateFrom=${tomorrow}&dateTo=${nextDay}`,
      { cookie: cookieA },
    );
    expect(prog.status).toBe(200);
    expect(prog.body.completed).toBe(1);
    expect(prog.body.cancelled).toBe(1);
    expect(prog.body.denominator).toBe(1);
    expect(prog.body.completionPercentage).toBe(100);

    // Cross-user isolation: User B cannot read or mutate User A's plan or activity (FR-003)
    const crossPlan = await apiFetch(`/api/plans/${dailyPlan.body.id}`, {
      cookie: cookieB,
    });
    expect(crossPlan.status).toBe(404);

    const crossAct = await apiFetch(`/api/activities/${act1.body.id}/complete`, {
      method: 'POST',
      cookie: cookieB,
    });
    expect(crossAct.status).toBe(404);

    // Non-admin cannot access admin endpoints (FR-004)
    const adminForbidden = await apiFetch('/api/admin/overview', {
      cookie: cookieA,
    });
    expect(adminForbidden.status).toBe(403);
  });

  it('7. Worker processors handle idempotent notification delivery & Missed deadlines accurately', async () => {
    const env = loadWorkerEnv();
    const deliveryService = new NotificationDeliveryService(prisma, env);

    // Create a plan & past-deadline PENDING activity directly for User B
    const pastPlan = await apiFetch('/api/plans', {
      method: 'POST',
      cookie: cookieB,
      body: JSON.stringify({
        planningType: 'DAILY',
        title: 'Past Plan',
        periodKey: '2026-12-01',
      }),
    });
    const pastAct = await prisma.activity.create({
      data: {
        userId: userBId,
        planId: pastPlan.body.id,
        title: 'Overdue Task',
        scheduledDate: '2026-12-01',
        deadlineAt: new Date(Date.now() - 60_000),
        status: ActivityStatus.PENDING,
      },
    });

    const deadlineRes = await processActivityDeadlineJob(
      prisma,
      deliveryService,
      {
        data: {
          activityId: pastAct.id,
          userId: userBId,
          deadlineAtIso: pastAct.deadlineAt.toISOString(),
        },
        attemptsMade: 0,
        opts: { attempts: 3 },
      } as any,
    );
    expect(deadlineRes.markedMissed).toBe(true);

    const updatedAct = await prisma.activity.findUnique({
      where: { id: pastAct.id },
    });
    expect(updatedAct?.status).toBe(ActivityStatus.MISSED);

    // Reminder processor idempotency: running twice must not duplicate Notification
    const rem = await prisma.reminder.create({
      data: {
        userId: userBId,
        kind: 'WEEKLY_START',
        planningType: PlanningType.WEEKLY,
        periodKey: '2026-W50',
        planId: pastPlan.body.id,
        offsetLabel: 'start',
        scheduledFor: new Date(Date.now() - 10_000),
        localWallTime: '2026-12-07T06:00:00',
        timezone: 'UTC',
        status: ReminderStatus.PENDING,
        dedupeKey: `e2e_test_rem_${runId}`,
      },
    });

    // Need a weekly plan in 2026-W50 so FR-015 check passes
    await prisma.plan.create({
      data: {
        userId: userBId,
        planningType: PlanningType.WEEKLY,
        title: 'Week 50',
        periodKey: '2026-W50',
        periodStart: new Date('2026-12-07T00:00:00Z'),
        periodEnd: new Date('2026-12-13T23:59:59Z'),
      },
    });

    const jobMock = {
      data: { reminderId: rem.id, userId: userBId },
      attemptsMade: 0,
      opts: { attempts: 4 },
    } as any;

    const first = await processReminderJob(prisma, deliveryService, jobMock);
    expect(first.delivered).toBe(true);

    const second = await processReminderJob(prisma, deliveryService, jobMock);
    expect(second.skipped).toBe('status_SENT');

    const notifs = await prisma.notification.findMany({
      where: { userId: userBId, reminderId: rem.id },
    });
    expect(notifs).toHaveLength(1);
  });
});
