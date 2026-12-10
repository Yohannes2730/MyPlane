"use client";

import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  CalendarDays,
  Check,
  CheckCheck,
  CirclePlus,
  Clock3,
  Search,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { ApiError, apiRequest } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import {
  ActivitySchema,
  NotificationSchema,
  PlanSchema,
  parsePage,
  type Activity,
  type NotificationItem,
  type PageResult,
  type Plan,
} from "@/lib/types";
import { useCurrentUser } from "@/components/app-shell";
import { CreateDialog } from "@/components/create-dialog";
import { PushSettings } from "@/components/push-settings";
import {
  EmptyState,
  ErrorState,
  PageHeading,
  StatusBadge,
} from "@/components/ui";

function localDateString(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDateOnly(value: string, locale: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
    new Date(year, month - 1, day),
  );
}

function formatInstant(value: string, locale: string, timezone?: string) {
  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: timezone,
    }).format(new Date(value));
  } catch {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  }
}

function PageLoading() {
  const t = useTranslations();
  return (
    <div className="card empty-state" role="status">
      {t("common.loading")}
    </div>
  );
}

function useAccountId() {
  return useCurrentUser().data?.id ?? null;
}

function useActivityAction(accountId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      activityId,
      action,
    }: {
      activityId: string;
      action: "confirm" | "start" | "complete" | "cancel";
    }) =>
      apiRequest(
        `/activities/${encodeURIComponent(activityId)}/${action}`,
        z.unknown(),
        { method: "POST" },
      ),
    onSuccess: async () => {
      if (accountId)
        await queryClient.invalidateQueries({
          queryKey: queryKeys.account(accountId),
        });
    },
  });
}

function ActivityActions({
  activity,
  accountId,
}: {
  activity: Activity;
  accountId: string | null;
}) {
  const t = useTranslations();
  const action = useActivityAction(accountId);
  const active = !["completed", "cancelled", "missed"].includes(
    activity.status,
  );
  const isAcknowledged =
    Boolean(activity.confirmedAt) || activity.status === "confirmed";

  return (
    <div className="row-actions">
      {activity.status === "pending" && !isAcknowledged && (
        <button
          className="button button-secondary"
          type="button"
          disabled={action.isPending}
          onClick={() =>
            action.mutate({ activityId: activity.id, action: "confirm" })
          }
        >
          <Check size={14} aria-hidden="true" /> {t("forms.confirmActivity")}
        </button>
      )}
      {active && (
        <button
          className="button button-ghost"
          type="button"
          disabled={action.isPending}
          onClick={() =>
            action.mutate({ activityId: activity.id, action: "cancel" })
          }
        >
          {t("forms.cancelActivity")}
        </button>
      )}
      {active && activity.status !== "in_progress" && (
        <button
          className="button button-ghost"
          type="button"
          disabled={action.isPending}
          onClick={() =>
            action.mutate({ activityId: activity.id, action: "start" })
          }
        >
          {t("forms.start")}
        </button>
      )}
      {active && (
        <button
          className="button button-primary"
          type="button"
          disabled={action.isPending}
          onClick={() =>
            action.mutate({ activityId: activity.id, action: "complete" })
          }
        >
          <CheckCheck size={14} aria-hidden="true" /> {t("forms.markComplete")}
        </button>
      )}
      {action.isError && (
        <span className="field-error" role="alert">
          {t("errors.request")}
        </span>
      )}
    </div>
  );
}

function ActivityRow({
  activity,
  accountId,
}: {
  activity: Activity;
  accountId: string | null;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const acknowledged =
    Boolean(activity.confirmedAt) || activity.status === "confirmed";
  return (
    <article className="list-row">
      <div className="row-main">
        <h3>{activity.title}</h3>
        <p>
          {formatDateOnly(activity.date, locale)}
          {activity.startTime ? ` · ${activity.startTime}` : ""}
          {activity.category ? ` · ${activity.category}` : ""}
        </p>
        {acknowledged && <p>{t("dashboard.confirmedNote")}</p>}
      </div>
      <div className="row-actions">
        <StatusBadge status={activity.status} acknowledged={acknowledged} />
        <ActivityActions activity={activity} accountId={accountId} />
      </div>
    </article>
  );
}

function fetchList<T>(
  path: string,
  schema: z.ZodType<T>,
  signal: AbortSignal,
): Promise<PageResult<T>> {
  return apiRequest<unknown>(path, z.unknown(), { signal }).then((result) =>
    parsePage(result, schema),
  );
}

function useCollectionSearch() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const currentQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(currentQuery);

  useEffect(() => setQuery(currentQuery), [currentQuery]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    const value = query.trim();
    if (value) params.set("q", value);
    else params.delete("q");
    params.delete("page");
    router.replace(`${pathname}${params.size ? `?${params}` : ""}`, {
      scroll: false,
    });
  }

  return { query, setQuery, currentQuery, submit };
}

function CollectionToolbar({
  query,
  setQuery,
  submit,
  status,
  onStatusChange,
}: {
  query: string;
  setQuery: (value: string) => void;
  submit: (event: FormEvent<HTMLFormElement>) => void;
  status?: string;
  onStatusChange?: (status: string) => void;
}) {
  const t = useTranslations();
  return (
    <form className="calendar-toolbar" role="search" onSubmit={submit}>
      <label className="topbar-search">
        <Search size={16} aria-hidden="true" />
        <span className="sr-only">{t("sections.search")}</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("sections.search")}
        />
      </label>
      {onStatusChange && (
        <div className="field" style={{ margin: 0 }}>
          <label className="sr-only" htmlFor="status-filter">
            {t("sections.status")}
          </label>
          <select
            id="status-filter"
            value={status}
            onChange={(event) => onStatusChange(event.target.value)}
          >
            <option value="">{t("sections.all")}</option>
            {(
              [
                "pending",
                "confirmed",
                "in_progress",
                "completed",
                "missed",
                "cancelled",
              ] as const
            ).map((value) => (
              <option key={value} value={value}>
                {t(`statuses.${value}`)}
              </option>
            ))}
          </select>
        </div>
      )}
      <button className="button button-secondary" type="submit">
        {t("sections.search")}
      </button>
    </form>
  );
}

export function DashboardPage() {
  const t = useTranslations();
  const locale = useLocale();
  const accountId = useAccountId();
  const today = localDateString();
  const activitiesQuery = useQuery({
    queryKey: accountId
      ? queryKeys.activities(accountId, `date=${today}`)
      : ["account", "unavailable", "today"],
    queryFn: ({ signal }) =>
      fetchList<Activity>(
        `/activities?date=${today}&page=1&pageSize=8`,
        ActivitySchema,
        signal,
      ),
    enabled: Boolean(accountId),
  });
  const progressQuery = useQuery({
    queryKey: accountId
      ? queryKeys.progress(accountId, `date=${today}`)
      : ["account", "unavailable", "progress"],
    queryFn: ({ signal }) =>
      apiRequest<unknown>(
        `/progress?startDate=${today}&endDate=${today}`,
        z.unknown(),
        { signal },
      ),
    enabled: Boolean(accountId),
  });
  const activities = activitiesQuery.data?.items ?? [];
  const completed = activities.filter(
    (activity) => activity.status === "completed",
  ).length;
  const overdue = activities.filter(
    (activity) => activity.status === "missed",
  ).length;
  const pendingConfirmations = activities.filter(
    (activity) =>
      activity.requiresConfirmation &&
      !activity.confirmedAt &&
      activity.status !== "confirmed",
  ).length;
  const upcoming = activities.filter((activity) =>
    ["pending", "confirmed", "in_progress"].includes(activity.status),
  ).length;
  const isLoading = activitiesQuery.isPending;
  const errorQuery = activitiesQuery.isError
    ? activitiesQuery
    : progressQuery.isError
      ? progressQuery
      : null;
  const [createKind, setCreateKind] = useState<"plan" | "activity" | null>(
    null,
  );

  return (
    <>
      <PageHeading
        title={t("common.today")}
        description={t("dashboard.greeting")}
        action={
          <div className="row-actions">
            <button
              className="button button-secondary"
              type="button"
              onClick={() => setCreateKind("plan")}
            >
              <CirclePlus size={16} aria-hidden="true" />{" "}
              {t("dashboard.newPlan")}
            </button>
            <button
              className="button button-primary"
              type="button"
              onClick={() => setCreateKind("activity")}
            >
              <CirclePlus size={16} aria-hidden="true" />{" "}
              {t("dashboard.newActivity")}
            </button>
          </div>
        }
      />
      <section className="dashboard-stats" aria-label={t("dashboard.subtitle")}>
        <StatCard
          label={t("dashboard.todayActivities")}
          value={activitiesQuery.data?.totalItems ?? "—"}
          icon={<CalendarDays size={18} />}
        />
        <StatCard
          label={t("dashboard.upcoming")}
          value={isLoading ? "—" : upcoming}
          icon={<Clock3 size={18} />}
        />
        <StatCard
          label={t("dashboard.pendingConfirmations")}
          value={isLoading ? "—" : pendingConfirmations}
          icon={<BellRing size={18} />}
        />
        <StatCard
          label={t("dashboard.completed")}
          value={isLoading ? "—" : completed}
          icon={<CheckCheck size={18} />}
        />
      </section>
      {overdue > 0 && (
        <div className="api-banner" role="status">
          <BellRing size={17} aria-hidden="true" />
          <div>
            <strong>
              {t("dashboard.overdue")}: {overdue}
            </strong>
          </div>
        </div>
      )}
      <div className="dashboard-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h2>{t("dashboard.schedule")}</h2>
              <p>{formatDateOnly(today, locale)}</p>
            </div>
            <Link className="button button-ghost" href={`/${locale}/calendar`}>
              {t("common.viewAll")} <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-body">
            {isLoading ? (
              <PageLoading />
            ) : activities.length === 0 ? (
              <EmptyState title={t("dashboard.emptyTitle")}>
                {t("dashboard.emptyBody")}
              </EmptyState>
            ) : (
              activities.map((activity) => (
                <ActivityRow
                  key={activity.id}
                  activity={activity}
                  accountId={accountId}
                />
              ))
            )}
            {errorQuery && (
              <ErrorState
                error={errorQuery.error}
                onRetry={() => void errorQuery.refetch()}
              />
            )}
          </div>
        </section>
        <aside className="stack">
          <section className="card">
            <div className="card-header">
              <h2>{t("dashboard.progress")}</h2>
            </div>
            <div className="card-body">
              <p className="field-help">{t("sections.progressSubtitle")}</p>
              {progressQuery.isPending ? (
                <PageLoading />
              ) : progressQuery.isError ? (
                <ErrorState
                  error={progressQuery.error}
                  onRetry={() => void progressQuery.refetch()}
                />
              ) : (
                <ProgressSummary data={progressQuery.data} />
              )}
            </div>
          </section>
          <section className="card">
            <div className="card-header">
              <h2>{t("dashboard.quickActions")}</h2>
            </div>
            <div className="card-body stack">
              <Link
                className="button button-secondary"
                href={`/${locale}/plans`}
              >
                {t("nav.plans")} <ArrowRight size={14} />
              </Link>
              <Link
                className="button button-secondary"
                href={`/${locale}/activities`}
              >
                {t("nav.activities")} <ArrowRight size={14} />
              </Link>
            </div>
          </section>
        </aside>
      </div>
      <CreateDialog
        kind={createKind ?? "activity"}
        open={createKind !== null}
        onClose={() => setCreateKind(null)}
      />
    </>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
}) {
  return (
    <article className="card stat-card">
      <div className="stat-label">
        <span className="stat-icon" aria-hidden="true">
          {icon}
        </span>
        <span>{label}</span>
      </div>
      <strong>{value}</strong>
    </article>
  );
}

function ProgressSummary({ data }: { data: unknown }) {
  const t = useTranslations();
  const locale = useLocale();
  const progress = z
    .object({
      from: z.string().optional(),
      to: z.string().optional(),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
      completionPercentage: z.number().min(0).max(100).optional(),
      completedActivities: z.number().int().nonnegative().optional(),
      totalActivities: z.number().int().nonnegative().optional(),
      includedStatuses: z.array(z.string()).optional(),
    })
    .safeParse(data);
  if (!progress.success) {
    return <p className="field-help">{t("sections.noData")}</p>;
  }
  const metrics = progress.data;
  const from = metrics.from ?? metrics.startDate;
  const to = metrics.to ?? metrics.endDate;
  const completionLabel =
    metrics.completionPercentage === undefined
      ? null
      : new Intl.NumberFormat(locale, {
          style: "percent",
          maximumFractionDigits: 0,
        }).format(metrics.completionPercentage / 100);
  return (
    <div className="progress-overview">
      {completionLabel !== null && (
        <div
          className="progress-ring"
          role="img"
          aria-label={`${t("dashboard.progress")}: ${completionLabel}`}
          style={{
            background: `conic-gradient(var(--primary) ${metrics.completionPercentage}%, var(--border) 0)`,
          }}
        >
          <span>{completionLabel}</span>
        </div>
      )}
      <div className="progress-copy">
        {metrics.completedActivities !== undefined &&
          metrics.totalActivities !== undefined && (
            <strong>
              {metrics.completedActivities} / {metrics.totalActivities}
            </strong>
          )}
        {metrics.completedActivities !== undefined &&
          metrics.totalActivities !== undefined && (
            <span>{t("dashboard.completed").toLocaleLowerCase()}</span>
          )}
        {(from || to) && (
          <p className="field-help">
            {from ?? "—"} – {to ?? "—"}
          </p>
        )}
        {metrics.includedStatuses && (
          <p className="field-help">{metrics.includedStatuses.join(", ")}</p>
        )}
      </div>
    </div>
  );
}

export function PlansPage() {
  const t = useTranslations();
  const locale = useLocale();
  const accountId = useAccountId();
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const { query, setQuery, currentQuery, submit } = useCollectionSearch();
  const searchParams = useSearchParams();
  const status = searchParams.get("status") ?? "";
  const [createOpen, setCreateOpen] = useState(false);
  const endpoint = new URLSearchParams({
    page: searchParams.get("page") ?? "1",
    pageSize: "20",
  });
  if (currentQuery) endpoint.set("search", currentQuery);
  if (status) endpoint.set("status", status);
  const plansQuery = useQuery({
    queryKey: accountId
      ? queryKeys.plans(accountId, endpoint.toString())
      : ["account", "unavailable", "plans"],
    queryFn: ({ signal }) =>
      fetchList<Plan>(`/plans?${endpoint}`, PlanSchema, signal),
    enabled: Boolean(accountId),
  });
  const deletePlan = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/plans/${encodeURIComponent(id)}`, z.unknown(), {
        method: "DELETE",
      }),
    onSuccess: () =>
      accountId &&
      queryClient.invalidateQueries({ queryKey: queryKeys.account(accountId) }),
  });

  function removePlan(plan: Plan) {
    if (
      !window.confirm(
        `${t("sections.deletePlanWarning")}\n\n${t("common.delete")}: ${plan.title}`,
      )
    )
      return;
    deletePlan.mutate(plan.id);
  }

  return (
    <>
      <PageHeading
        title={t("sections.plansTitle")}
        description={t("sections.plansSubtitle")}
        action={
          <button
            className="button button-primary"
            type="button"
            onClick={() => setCreateOpen(true)}
          >
            <CirclePlus size={16} /> {t("sections.newPlan")}
          </button>
        }
      />
      <section className="card">
        <CollectionToolbar
          query={query}
          setQuery={setQuery}
          submit={submit}
          status={status}
          onStatusChange={(value) => setQueryParam("status", value)}
        />
        <div className="card-body">
          {plansQuery.isPending ? (
            <PageLoading />
          ) : plansQuery.isError ? (
            <ErrorState
              error={plansQuery.error}
              onRetry={() => void plansQuery.refetch()}
            />
          ) : plansQuery.data.items.length === 0 ? (
            <EmptyState title={t("sections.noPlans")} />
          ) : (
            plansQuery.data.items.map((plan) => (
              <article className="list-row" key={plan.id}>
                <div className="row-main">
                  <h3>{plan.title}</h3>
                  <p>
                    {t(`forms.${plan.planningType}`)} ·{" "}
                    {formatDateOnly(plan.period, locale)}
                  </p>
                  {plan.description && <p>{plan.description}</p>}
                </div>
                <div className="row-actions">
                  <StatusBadge status={plan.status} />
                  <button
                    className="icon-button"
                    type="button"
                    aria-label={`${t("common.delete")} ${plan.title}`}
                    onClick={() => removePlan(plan)}
                    disabled={deletePlan.isPending}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))
          )}
          {deletePlan.isError && (
            <p className="field-error" role="alert">
              {t("errors.request")}
            </p>
          )}
        </div>
      </section>
      <CreateDialog
        kind="plan"
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </>
  );

  function setQueryParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    router.replace(`${pathname}${params.size ? `?${params}` : ""}`, {
      scroll: false,
    });
  }
}

export function ActivitiesPage() {
  const t = useTranslations();
  const accountId = useAccountId();
  const searchParams = useSearchParams();
  const { query, setQuery, currentQuery, submit } = useCollectionSearch();
  const router = useRouter();
  const pathname = usePathname();
  const status = searchParams.get("status") ?? "";
  const [createOpen, setCreateOpen] = useState(false);
  const endpoint = new URLSearchParams({
    page: searchParams.get("page") ?? "1",
    pageSize: "20",
  });
  if (currentQuery) endpoint.set("search", currentQuery);
  if (status) endpoint.set("status", status);
  const activitiesQuery = useQuery({
    queryKey: accountId
      ? queryKeys.activities(accountId, endpoint.toString())
      : ["account", "unavailable", "activities"],
    queryFn: ({ signal }) =>
      fetchList<Activity>(`/activities?${endpoint}`, ActivitySchema, signal),
    enabled: Boolean(accountId),
  });

  function changeStatus(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set("status", value);
    else params.delete("status");
    params.delete("page");
    router.replace(`${pathname}${params.size ? `?${params}` : ""}`, {
      scroll: false,
    });
  }

  return (
    <>
      <PageHeading
        title={t("sections.activitiesTitle")}
        description={t("sections.activitiesSubtitle")}
        action={
          <button
            className="button button-primary"
            type="button"
            onClick={() => setCreateOpen(true)}
          >
            <CirclePlus size={16} /> {t("sections.newActivity")}
          </button>
        }
      />
      <section className="card">
        <CollectionToolbar
          query={query}
          setQuery={setQuery}
          submit={submit}
          status={status}
          onStatusChange={changeStatus}
        />
        <div className="card-body">
          {activitiesQuery.isPending ? (
            <PageLoading />
          ) : activitiesQuery.isError ? (
            <ErrorState
              error={activitiesQuery.error}
              onRetry={() => void activitiesQuery.refetch()}
            />
          ) : activitiesQuery.data.items.length === 0 ? (
            <EmptyState title={t("sections.noActivities")} />
          ) : (
            activitiesQuery.data.items.map((activity) => (
              <ActivityRow
                key={activity.id}
                activity={activity}
                accountId={accountId}
              />
            ))
          )}
        </div>
      </section>
      <CreateDialog
        kind="activity"
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </>
  );
}

export function CalendarPage() {
  const t = useTranslations();
  const locale = useLocale();
  const accountId = useAccountId();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const view = ["day", "week", "month", "year"].includes(
    searchParams.get("view") ?? "",
  )
    ? searchParams.get("view")!
    : "month";
  const date = searchParams.get("date") ?? localDateString();
  const calendarQuery = useQuery({
    queryKey: accountId
      ? queryKeys.calendar(accountId, view, date)
      : ["account", "unavailable", "calendar"],
    queryFn: ({ signal }) =>
      apiRequest<unknown>(
        `/calendar?view=${view}&date=${encodeURIComponent(date)}`,
        z.unknown(),
        { signal },
      ),
    enabled: Boolean(accountId),
  });
  const response = z
    .object({
      activities: z.array(ActivitySchema).default([]),
      plans: z.array(PlanSchema).default([]),
    })
    .safeParse(calendarQuery.data);

  function updateParams(next: { view?: string; date?: string }) {
    const params = new URLSearchParams(searchParams.toString());
    if (next.view) params.set("view", next.view);
    if (next.date) params.set("date", next.date);
    router.replace(`${pathname}?${params}`, { scroll: false });
  }

  function moveDate(direction: number) {
    const [year, month, day] = date.split("-").map(Number);
    const cursor = new Date(year, month - 1, day);
    if (view === "day") cursor.setDate(cursor.getDate() + direction);
    else if (view === "week") cursor.setDate(cursor.getDate() + direction * 7);
    else if (view === "year")
      cursor.setFullYear(cursor.getFullYear() + direction);
    else cursor.setMonth(cursor.getMonth() + direction);
    updateParams({ date: localDateString(cursor) });
  }

  return (
    <>
      <PageHeading
        title={t("sections.calendarTitle")}
        description={t("sections.calendarSubtitle")}
      />
      <section className="card">
        <div className="calendar-toolbar">
          <div
            className="calendar-tabs"
            role="tablist"
            aria-label={t("sections.calendarTitle")}
          >
            {(["day", "week", "month", "year"] as const).map((period) => (
              <button
                className={`button ${view === period ? "button-primary" : "button-ghost"}`}
                type="button"
                key={period}
                aria-pressed={view === period}
                onClick={() => updateParams({ view: period })}
              >
                {t(`sections.${period}`)}
              </button>
            ))}
          </div>
          <div className="calendar-date">
            <button
              className="icon-button"
              type="button"
              aria-label={t("common.cancel")}
              onClick={() => moveDate(-1)}
            >
              <ArrowLeft size={16} />
            </button>
            <label>
              <span className="sr-only">{t("forms.date")}</span>
              <input
                type="date"
                value={date}
                onChange={(event) => updateParams({ date: event.target.value })}
              />
            </label>
            <button
              className="icon-button"
              type="button"
              aria-label={t("common.today")}
              onClick={() => updateParams({ date: localDateString() })}
            >
              {t("common.today")}
            </button>
            <button
              className="icon-button"
              type="button"
              aria-label={t("sections.month")}
              onClick={() => moveDate(1)}
            >
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
        <div className="card-body">
          {calendarQuery.isPending ? (
            <PageLoading />
          ) : calendarQuery.isError ? (
            <ErrorState
              error={calendarQuery.error}
              onRetry={() => void calendarQuery.refetch()}
            />
          ) : !response.success ? (
            <EmptyState title={t("sections.noData")} />
          ) : response.data.activities.length === 0 ? (
            <EmptyState title={t("sections.noActivities")} />
          ) : (
            response.data.activities.map((activity) => (
              <ActivityRow
                key={activity.id}
                activity={activity}
                accountId={accountId}
              />
            ))
          )}
          {response.success && response.data.plans.length > 0 && (
            <div className="stack" style={{ marginTop: 18 }}>
              <h2>{t("nav.plans")}</h2>
              {response.data.plans.map((plan) => (
                <article className="list-row" key={plan.id}>
                  <div className="row-main">
                    <h3>{plan.title}</h3>
                    <p>
                      {formatDateOnly(plan.period, locale)} ·{" "}
                      {t(`forms.${plan.planningType}`)}
                    </p>
                  </div>
                  <StatusBadge status={plan.status} />
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export function NotificationsPage() {
  const t = useTranslations();
  const locale = useLocale();
  const accountId = useAccountId();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const notificationsQuery = useQuery({
    queryKey: accountId
      ? queryKeys.notifications(accountId, page)
      : ["account", "unavailable", "notifications"],
    queryFn: ({ signal }) =>
      fetchList<NotificationItem>(
        `/notifications?page=${page}&pageSize=20`,
        NotificationSchema,
        signal,
      ),
    enabled: Boolean(accountId),
  });
  const markRead = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/notifications/${encodeURIComponent(id)}/read`, z.unknown(), {
        method: "POST",
      }),
    onSuccess: () =>
      accountId &&
      queryClient.invalidateQueries({ queryKey: queryKeys.account(accountId) }),
  });
  const notifications = notificationsQuery.data?.items ?? [];

  return (
    <>
      <PageHeading
        title={t("sections.notificationsTitle")}
        description={t("sections.notificationsSubtitle")}
      />
      <section className="card">
        <div className="card-body">
          {notificationsQuery.isPending ? (
            <PageLoading />
          ) : notificationsQuery.isError ? (
            <ErrorState
              error={notificationsQuery.error}
              onRetry={() => void notificationsQuery.refetch()}
            />
          ) : notifications.length === 0 ? (
            <EmptyState title={t("sections.noNotifications")} />
          ) : (
            notifications.map((notification) => (
              <article className="list-row" key={notification.id}>
                <div className="row-main">
                  <h3>{notification.title}</h3>
                  <p>{notification.body}</p>
                  <p>{formatInstant(notification.createdAt, locale)}</p>
                </div>
                <div className="row-actions">
                  {!notification.readAt && (
                    <button
                      className="button button-secondary"
                      type="button"
                      disabled={markRead.isPending}
                      onClick={() => markRead.mutate(notification.id)}
                    >
                      <Check size={14} /> {t("common.save")}
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
          {notificationsQuery.data &&
            notificationsQuery.data.totalItems > notifications.length && (
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setPage((value) => value + 1)}
              >
                {t("common.viewAll")}
              </button>
            )}
          {markRead.isError && (
            <p className="field-error" role="alert">
              {t("errors.request")}
            </p>
          )}
        </div>
      </section>
    </>
  );
}

const ProgressSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  includedStatuses: z.array(z.string()).optional(),
  totalActivities: z.number().int().nonnegative(),
  completedActivities: z.number().int().nonnegative(),
  pendingActivities: z.number().int().nonnegative(),
  missedActivities: z.number().int().nonnegative(),
  cancelledActivities: z.number().int().nonnegative(),
  completionPercentage: z.number().min(0).max(100),
  byPlanningType: z
    .array(
      z.object({
        planningType: z.string(),
        totalActivities: z.number().int().nonnegative(),
        completedActivities: z.number().int().nonnegative(),
        completionPercentage: z.number().min(0).max(100),
      }),
    )
    .optional(),
});

export function ProgressPage() {
  const t = useTranslations();
  const locale = useLocale();
  const accountId = useAccountId();
  const [period, setPeriod] = useState("month");
  const progressQuery = useQuery({
    queryKey: accountId
      ? queryKeys.progress(accountId, period)
      : ["account", "unavailable", "progress"],
    queryFn: ({ signal }) =>
      apiRequest<unknown>(`/progress?period=${period}`, z.unknown(), {
        signal,
      }),
    enabled: Boolean(accountId),
  });
  const data = ProgressSchema.safeParse(progressQuery.data);

  return (
    <>
      <PageHeading
        title={t("sections.progressTitle")}
        description={t("sections.progressSubtitle")}
      />
      <section className="card">
        <div className="calendar-toolbar">
          <label className="field" style={{ margin: 0 }}>
            <span>{t("sections.period")}</span>
            <select
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
            >
              {["week", "month", "year"].map((item) => (
                <option key={item} value={item}>
                  {t(`sections.${item}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="card-body">
          {progressQuery.isPending ? (
            <PageLoading />
          ) : progressQuery.isError ? (
            <ErrorState
              error={progressQuery.error}
              onRetry={() => void progressQuery.refetch()}
            />
          ) : !data.success ? (
            <EmptyState title={t("sections.noData")} />
          ) : (
            <>
              {(data.data.startDate || data.data.endDate) && (
                <p className="field-help">
                  {data.data.startDate
                    ? formatDateOnly(data.data.startDate, locale)
                    : "—"}{" "}
                  –{" "}
                  {data.data.endDate
                    ? formatDateOnly(data.data.endDate, locale)
                    : "—"}
                  {" · "}
                  {data.data.includedStatuses?.join(", ") ??
                    t("sections.status")}
                </p>
              )}
              <div className="dashboard-stats">
                <StatCard
                  label={t("dashboard.todayActivities")}
                  value={data.data.totalActivities}
                  icon={<CalendarDays size={18} />}
                />
                <StatCard
                  label={t("dashboard.completed")}
                  value={data.data.completedActivities}
                  icon={<CheckCheck size={18} />}
                />
                <StatCard
                  label={t("dashboard.upcoming")}
                  value={data.data.pendingActivities}
                  icon={<Clock3 size={18} />}
                />
                <StatCard
                  label={t("dashboard.overdue")}
                  value={data.data.missedActivities}
                  icon={<BellRing size={18} />}
                />
              </div>
              <p className="field-help">
                {t("sections.cancelledActivities")}:{" "}
                {data.data.cancelledActivities}.{" "}
                {t("sections.cancelledExcluded")}
              </p>
              <div className="card">
                <div className="card-header">
                  <h2>{t("dashboard.progress")}</h2>
                  <strong>
                    {new Intl.NumberFormat(locale, {
                      style: "percent",
                      maximumFractionDigits: 0,
                    }).format(data.data.completionPercentage / 100)}
                  </strong>
                </div>
                {data.data.byPlanningType?.map((row) => (
                  <div className="list-row" key={row.planningType}>
                    <div className="row-main">
                      <h3>{t(`forms.${row.planningType}` as "forms.daily")}</h3>
                      <p>
                        {row.completedActivities} / {row.totalActivities}
                      </p>
                    </div>
                    <strong>
                      {new Intl.NumberFormat(locale, {
                        style: "percent",
                        maximumFractionDigits: 0,
                      }).format(row.completionPercentage / 100)}
                    </strong>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}

export function SettingsPage() {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <>
      <PageHeading
        title={t("sections.settingsTitle")}
        description={t("sections.settingsSubtitle")}
      />
      <div className="dashboard-grid">
        {[
          ["profile", "profileTitle", "profileSubtitle"],
          ["planning-types", "planningTypesTitle", "planningTypesSubtitle"],
          ["reminders", "remindersTitle", "remindersSubtitle"],
          ["notifications", "notificationsTitle", "notificationsSubtitle"],
        ].map(([path, title, description]) => (
          <Link
            className="card card-body"
            key={path}
            href={`/${locale}/${path}`}
            style={{ color: "inherit", textDecoration: "none" }}
          >
            <h2 style={{ margin: "0 0 7px", fontSize: 14 }}>
              {t(`sections.${title}`)}
            </h2>
            <p className="field-help">{t(`sections.${description}`)}</p>
          </Link>
        ))}
      </div>
      <div style={{ marginTop: 18 }}>
        <PushSettings />
      </div>
    </>
  );
}

export function AdminPage() {
  const t = useTranslations();
  const user = useCurrentUser();
  const accountId = useAccountId();
  const adminQuery = useQuery({
    queryKey: ["account", accountId ?? "unavailable", "admin", "system"],
    queryFn: ({ signal }) =>
      apiRequest<unknown>("/admin/system", z.unknown(), { signal }),
    enabled: user.data?.role === "admin",
  });
  if (user.data?.role !== "admin") {
    return (
      <>
        <PageHeading
          title={t("sections.adminTitle")}
          description={t("sections.adminSubtitle")}
        />
        <div className="error-box" role="alert">
          {t("errors.forbidden")}
        </div>
      </>
    );
  }
  return (
    <>
      <PageHeading
        title={t("sections.adminTitle")}
        description={t("sections.adminSubtitle")}
      />
      <section className="card card-body">
        {adminQuery.isPending ? (
          <PageLoading />
        ) : adminQuery.isError ? (
          <ErrorState
            error={adminQuery.error}
            onRetry={() => void adminQuery.refetch()}
          />
        ) : (
          <pre>{JSON.stringify(adminQuery.data, null, 2)}</pre>
        )}
      </section>
    </>
  );
}

export function WorkspaceSection({ section }: { section: string }) {
  switch (section) {
    case "plans":
      return <PlansPage />;
    case "activities":
      return <ActivitiesPage />;
    case "calendar":
      return <CalendarPage />;
    case "notifications":
      return <NotificationsPage />;
    case "progress":
      return <ProgressPage />;
    case "settings":
      return <SettingsPage />;
    case "admin":
      return <AdminPage />;
    default:
      return <PreferencesPage section={section} />;
  }
}

function PreferencesPage({ section }: { section: string }) {
  const t = useTranslations();
  const titles: Record<string, string> = {
    "planning-types": "planningTypesTitle",
    reminders: "remindersTitle",
    profile: "profileTitle",
    onboarding: "profileTitle",
  };
  const descriptions: Record<string, string> = {
    "planning-types": "planningTypesSubtitle",
    reminders: "remindersSubtitle",
    profile: "profileSubtitle",
    onboarding: "profileSubtitle",
  };
  if (section === "planning-types") return <PlanningTypesPage />;
  if (section === "reminders") return <RemindersPage />;
  if (section === "profile" || section === "onboarding")
    return <ProfilePage onboarding={section === "onboarding"} />;
  return (
    <PageHeading
      title={t(`sections.${titles[section] ?? "settingsTitle"}`)}
      description={t(`sections.${descriptions[section] ?? "settingsSubtitle"}`)}
    />
  );
}

function PlanningTypesPage() {
  const t = useTranslations();
  const accountId = useAccountId();
  const queryClient = useQueryClient();
  const [enabledTypes, setEnabledTypes] = useState<string[]>([]);
  const typesQuery = useQuery({
    queryKey: accountId
      ? queryKeys.planningTypes(accountId)
      : ["account", "unavailable", "planning-types"],
    queryFn: ({ signal }) =>
      apiRequest<unknown>("/settings/planning-types", z.unknown(), { signal }),
    enabled: Boolean(accountId),
  });
  const parsed = z
    .object({
      enabledPlanningTypes: z.array(
        z.enum(["daily", "weekly", "monthly", "annual"]),
      ),
    })
    .safeParse(typesQuery.data);
  useEffect(() => {
    if (parsed.success) setEnabledTypes(parsed.data.enabledPlanningTypes);
  }, [typesQuery.data]);
  const save = useMutation({
    mutationFn: () =>
      apiRequest("/settings/planning-types", z.unknown(), {
        method: "PATCH",
        body: { enabledPlanningTypes: enabledTypes },
      }),
    onSuccess: () =>
      accountId &&
      queryClient.invalidateQueries({ queryKey: queryKeys.account(accountId) }),
  });
  function toggle(type: string) {
    setEnabledTypes((current) => {
      if (current.includes(type)) {
        if (current.length === 1) {
          window.alert(t("forms.finalPlanningType"));
          return current;
        }
        return current.filter((value) => value !== type);
      }
      return [...current, type];
    });
  }

  return (
    <>
      <PageHeading
        title={t("sections.planningTypesTitle")}
        description={t("sections.planningTypesSubtitle")}
      />
      <section className="card card-body">
        {typesQuery.isPending ? (
          <PageLoading />
        ) : typesQuery.isError ? (
          <ErrorState
            error={typesQuery.error}
            onRetry={() => void typesQuery.refetch()}
          />
        ) : (
          <>
            <div className="type-list">
              {(["daily", "weekly", "monthly", "annual"] as const).map(
                (type) => (
                  <div className="type-row" key={type}>
                    <label htmlFor={`planning-${type}`}>
                      <input
                        id={`planning-${type}`}
                        type="checkbox"
                        checked={enabledTypes.includes(type)}
                        onChange={() => toggle(type)}
                      />{" "}
                      {t(`forms.${type}`)}
                    </label>
                    <span className="field-help">
                      {enabledTypes.includes(type)
                        ? t("forms.enabled")
                        : t("forms.disabled")}
                    </span>
                  </div>
                ),
              )}
            </div>
            <p className="field-help" style={{ marginTop: 14 }}>
              {t("forms.finalPlanningType")}
            </p>
            {save.isError && (
              <p className="field-error" role="alert">
                {t("errors.request")}
              </p>
            )}
            <div className="form-actions">
              <button
                className="button button-primary"
                type="button"
                disabled={save.isPending || enabledTypes.length === 0}
                onClick={() => save.mutate()}
              >
                {save.isPending
                  ? t("common.loading")
                  : t("forms.savePreferences")}
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}

function ProfilePage({ onboarding }: { onboarding: boolean }) {
  const t = useTranslations();
  const locale = useLocale();
  const accountId = useAccountId();
  const queryClient = useQueryClient();
  const user = useCurrentUser();
  const [displayName, setDisplayName] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  useEffect(() => {
    if (user.data) {
      setDisplayName(user.data.displayName);
      setTimezone(
        user.data.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
      );
    }
  }, [user.data]);
  const save = useMutation({
    mutationFn: () =>
      apiRequest("/me/preferences", z.unknown(), {
        method: "PATCH",
        body: { displayName, locale, timezone },
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.currentUser }),
  });
  const timezoneIsValid = (() => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: timezone });
      return Boolean(timezone.trim());
    } catch {
      return false;
    }
  })();

  return (
    <>
      <PageHeading
        title={onboarding ? t("forms.continue") : t("sections.profileTitle")}
        description={t("sections.profileSubtitle")}
      />
      <section className="card card-body">
        {user.isPending ? (
          <PageLoading />
        ) : user.isError ? (
          <ErrorState error={user.error} onRetry={() => void user.refetch()} />
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              save.mutate();
            }}
          >
            <div className="field">
              <label htmlFor="display-name">{t("forms.displayName")}</label>
              <input
                id="display-name"
                maxLength={100}
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="profile-locale">{t("forms.locale")}</label>
              <select
                id="profile-locale"
                value={locale}
                onChange={(event) =>
                  window.location.assign(`/${event.target.value}/profile`)
                }
              >
                <option value="en">English</option>
                <option value="am">አማርኛ</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="timezone">{t("forms.timezone")}</label>
              <input
                id="timezone"
                value={timezone}
                onChange={(event) => setTimezone(event.target.value)}
                aria-invalid={!timezoneIsValid}
                required
              />
              {!timezoneIsValid && (
                <p className="field-error">{t("errors.validation")}</p>
              )}
            </div>
            {save.isError && (
              <p className="field-error" role="alert">
                {t("errors.request")}
              </p>
            )}
            <div className="form-actions">
              <button
                className="button button-primary"
                type="submit"
                disabled={
                  save.isPending || !timezoneIsValid || !displayName.trim()
                }
              >
                {save.isPending ? t("common.loading") : t("common.save")}
              </button>
            </div>
          </form>
        )}
      </section>
      {accountId && (
        <div style={{ marginTop: 18 }}>
          <PushSettings />
        </div>
      )}
    </>
  );
}

function RemindersPage() {
  const t = useTranslations();
  const accountId = useAccountId();
  const queryClient = useQueryClient();
  const [enabled, setEnabled] = useState(true);
  const [intervals, setIntervals] = useState("10,5,1");
  const remindersQuery = useQuery({
    queryKey: accountId
      ? queryKeys.reminders(accountId)
      : ["account", "unavailable", "reminders"],
    queryFn: ({ signal }) =>
      apiRequest<unknown>("/settings/reminders", z.unknown(), { signal }),
    enabled: Boolean(accountId),
  });
  const parsed = z
    .object({
      dailyActivity: z
        .object({
          enabled: z.boolean(),
          intervalsMinutes: z.array(z.number().int().positive()),
        })
        .optional(),
    })
    .safeParse(remindersQuery.data);
  useEffect(() => {
    if (parsed.success && parsed.data.dailyActivity) {
      setEnabled(parsed.data.dailyActivity.enabled);
      setIntervals(parsed.data.dailyActivity.intervalsMinutes.join(","));
    }
  }, [remindersQuery.data]);
  const save = useMutation({
    mutationFn: () =>
      apiRequest("/settings/reminders", z.unknown(), {
        method: "PATCH",
        body: {
          dailyActivity: {
            enabled,
            intervalsMinutes: intervals
              .split(",")
              .map((value) => Number(value.trim())),
          },
        },
      }),
    onSuccess: () =>
      accountId &&
      queryClient.invalidateQueries({ queryKey: queryKeys.account(accountId) }),
  });

  return (
    <>
      <PageHeading
        title={t("sections.remindersTitle")}
        description={t("sections.remindersSubtitle")}
      />
      <section className="card card-body">
        {remindersQuery.isPending ? (
          <PageLoading />
        ) : remindersQuery.isError ? (
          <ErrorState
            error={remindersQuery.error}
            onRetry={() => void remindersQuery.refetch()}
          />
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              save.mutate();
            }}
          >
            <div className="type-row">
              <label htmlFor="daily-reminders">
                <input
                  id="daily-reminders"
                  type="checkbox"
                  checked={enabled}
                  onChange={(event) => setEnabled(event.target.checked)}
                />{" "}
                {t("dashboard.todayActivities")}
              </label>
            </div>
            <div className="field" style={{ marginTop: 16 }}>
              <label htmlFor="reminder-intervals">
                {t("forms.reminderIntervals")}
              </label>
              <input
                id="reminder-intervals"
                inputMode="numeric"
                value={intervals}
                onChange={(event) => setIntervals(event.target.value)}
                aria-describedby="interval-help"
              />
              <p className="field-help" id="interval-help">
                {t("forms.reminderIntervalHelp")}
              </p>
            </div>
            <p className="field-help">
              {t("forms.confirmationCancelsReminders")}
            </p>
            {save.isError && (
              <p className="field-error" role="alert">
                {t("errors.request")}
              </p>
            )}
            <div className="form-actions">
              <button
                className="button button-primary"
                type="submit"
                disabled={
                  save.isPending ||
                  !intervals
                    .split(",")
                    .every(
                      (value) =>
                        Number.isInteger(Number(value)) && Number(value) > 0,
                    )
                }
              >
                {save.isPending ? t("common.loading") : t("common.save")}
              </button>
            </div>
          </form>
        )}
      </section>
      <div style={{ marginTop: 18 }}>
        <PushSettings />
      </div>
    </>
  );
}
