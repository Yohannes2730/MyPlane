import type {
  ActivityItem,
  ActivityStatus,
  CalendarResponse,
  Category,
  DashboardResponse,
  GoalItem,
  NotificationItem,
  PlanDetail,
  PlanSummary,
  PlanningPreferenceItem,
  PlanningType,
  PriorityLevel,
  ProgressResponse,
  ReminderItem,
  SupportedLanguageItem,
  UserProfileResponse,
} from '@/types/myplane';

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') ?? '';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}/api${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  const text = await res.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      if (res.ok) {
        throw new Error('The server returned an invalid response.');
      }
    }
  }

  if (!res.ok) {
    const errObj =
      payload && typeof payload === 'object' && !Array.isArray(payload)
        ? (payload as Record<string, unknown>)
        : null;
    throw new ApiError(
      res.status,
      typeof errObj?.code === 'string' ? errObj.code : `HTTP_${res.status}`,
      typeof errObj?.message === 'string'
        ? errObj.message
        : `Request failed (${res.status})`,
      errObj?.details,
    );
  }

  return payload as T;
}

export const api = {
  health: () => request<{ status: string; services: { db: string; redis: string } }>('/health'),
  locales: () => request<SupportedLanguageItem[]>('/locales'),

  // Profile & Settings
  getProfile: () => request<UserProfileResponse>('/profile'),
  updateProfile: (data: {
    name?: string;
    locale?: string;
    timezone?: string;
    onboardingCompleted?: boolean;
  }) =>
    request<UserProfileResponse>('/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  updateNotificationSettings: (data: Record<string, unknown>) =>
    request<UserProfileResponse>('/settings/notifications', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteAccount: () =>
    request<{ deleted: boolean }>('/profile', { method: 'DELETE' }),

  // Planning Preferences
  getPlanningPreferences: () =>
    request<PlanningPreferenceItem[]>('/planning-preferences'),
  updatePlanningPreferences: (
    preferences: Array<{ planningType: PlanningType; enabled: boolean }>,
  ) =>
    request<PlanningPreferenceItem[]>('/planning-preferences', {
      method: 'PUT',
      body: JSON.stringify({ preferences }),
    }),
  getPreservedTypeData: (type: PlanningType) =>
    request<{ planningType: PlanningType; enabled: boolean; plans: PlanDetail[] }>(
      `/planning-preferences/${type}/preserved`,
    ),

  // Dashboard, Calendar, Progress
  getDashboard: () => request<DashboardResponse>('/dashboard'),
  getCalendar: (view: 'daily' | 'weekly' | 'monthly' | 'annual', date?: string) => {
    const qs = new URLSearchParams({ view, ...(date ? { date } : {}) });
    return request<CalendarResponse>(`/calendar?${qs.toString()}`);
  },
  getProgress: (params?: {
    dateFrom?: string;
    dateTo?: string;
    planningType?: PlanningType;
  }) => {
    const qs = new URLSearchParams();
    if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params?.dateTo) qs.set('dateTo', params.dateTo);
    if (params?.planningType) qs.set('planningType', params.planningType);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<ProgressResponse>(`/progress${suffix}`);
  },

  // Plans
  listPlans: (params?: {
    planningType?: PlanningType;
    periodKey?: string;
    includeDisabled?: boolean;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.planningType) qs.set('planningType', params.planningType);
    if (params?.periodKey) qs.set('periodKey', params.periodKey);
    if (params?.includeDisabled) qs.set('includeDisabled', 'true');
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{
      items: PlanSummary[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/plans${suffix}`);
  },
  getPlan: (id: string) => request<PlanDetail>(`/plans/${id}`),
  createPlan: (data: {
    planningType: PlanningType;
    title: string;
    description?: string;
    notes?: string;
    priorities?: string[];
    periodKey: string;
  }) =>
    request<PlanSummary>('/plans', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updatePlan: (
    id: string,
    data: {
      title?: string;
      description?: string | null;
      notes?: string | null;
      priorities?: string[];
      periodKey?: string;
    },
  ) =>
    request<PlanDetail>(`/plans/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  confirmPlan: (id: string) =>
    request<PlanSummary>(`/plans/${id}/confirm`, { method: 'POST' }),
  deletePlan: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/plans/${id}`, {
      method: 'DELETE',
    }),

  // Goals
  listGoals: (params?: {
    planningType?: PlanningType;
    planId?: string;
    completed?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params?.planningType) qs.set('planningType', params.planningType);
    if (params?.planId) qs.set('planId', params.planId);
    if (params?.completed !== undefined) qs.set('completed', String(params.completed));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<GoalItem[]>(`/goals${suffix}`);
  },
  createGoal: (data: {
    planId?: string;
    planningType: PlanningType;
    parentGoalId?: string;
    title: string;
    description?: string;
    targetValue?: number;
    currentValue?: number;
    unit?: string;
  }) =>
    request<GoalItem>('/goals', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateGoal: (
    id: string,
    data: {
      title?: string;
      description?: string | null;
      parentGoalId?: string | null;
      targetValue?: number | null;
      currentValue?: number | null;
      unit?: string | null;
      completed?: boolean;
    },
  ) =>
    request<GoalItem>(`/goals/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteGoal: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/goals/${id}`, {
      method: 'DELETE',
    }),

  // Categories
  listCategories: () => request<Category[]>('/categories'),
  createCategory: (data: { name: string; color?: string }) =>
    request<Category>('/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deleteCategory: (id: string) =>
    request<{ deleted: boolean }>(`/categories/${id}`, { method: 'DELETE' }),

  // Activities
  listActivities: (params?: {
    planId?: string;
    status?: ActivityStatus;
    overdue?: boolean;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.planId) qs.set('planId', params.planId);
    if (params?.status) qs.set('status', params.status);
    if (params?.overdue) qs.set('overdue', 'true');
    if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params?.dateTo) qs.set('dateTo', params.dateTo);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{
      items: ActivityItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/activities${suffix}`);
  },
  createActivity: (data: {
    planId: string;
    categoryId?: string;
    goalId?: string;
    title: string;
    description?: string;
    scheduledDate: string;
    startTime?: string;
    endTime?: string;
    priority?: PriorityLevel;
    remindersEnabled?: boolean;
    reminderMinutes?: number[];
  }) =>
    request<ActivityItem>('/activities', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateActivity: (
    id: string,
    data: {
      title?: string;
      description?: string | null;
      categoryId?: string | null;
      goalId?: string | null;
      priority?: PriorityLevel;
      remindersEnabled?: boolean;
      reminderMinutes?: number[];
      scheduledDate?: string;
      startTime?: string | null;
      endTime?: string | null;
    },
  ) =>
    request<ActivityItem>(`/activities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  rescheduleActivity: (
    id: string,
    data: {
      scheduledDate: string;
      startTime?: string | null;
      endTime?: string | null;
    },
  ) =>
    request<ActivityItem>(`/activities/${id}/reschedule`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  confirmActivity: (id: string) =>
    request<ActivityItem>(`/activities/${id}/confirm`, { method: 'POST' }),
  startActivity: (id: string) =>
    request<ActivityItem>(`/activities/${id}/start`, { method: 'POST' }),
  completeActivity: (id: string) =>
    request<ActivityItem>(`/activities/${id}/complete`, { method: 'POST' }),
  cancelActivity: (id: string) =>
    request<ActivityItem>(`/activities/${id}/cancel`, { method: 'POST' }),
  reopenActivity: (id: string) =>
    request<ActivityItem>(`/activities/${id}/reopen`, { method: 'POST' }),
  deleteActivity: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/activities/${id}`, {
      method: 'DELETE',
    }),

  // Reminders & Notifications & Push
  listReminders: (status?: 'PENDING' | 'SENT' | 'CANCELLED' | 'FAILED') => {
    const qs = status ? `?status=${status}` : '';
    return request<ReminderItem[]>(`/reminders${qs}`);
  },
  listNotifications: (unreadOnly = false) =>
    request<{
      items: NotificationItem[];
      total: number;
      unreadCount: number;
    }>(`/notifications?unreadOnly=${unreadOnly}`),
  markNotificationRead: (id: string) =>
    request<NotificationItem>(`/notifications/${id}/read`, { method: 'POST' }),
  markAllNotificationsRead: () =>
    request<{ updatedCount: number }>('/notifications/read-all', {
      method: 'POST',
    }),
  performNotificationAction: (
    id: string,
    action: 'CONFIRM' | 'MARK_COMPLETED',
  ) =>
    request<Record<string, unknown>>(`/notifications/${id}/action`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    }),
  getVapidPublicKey: () =>
    request<{ configured: boolean; publicKey: string }>('/push/vapid-public-key'),
  subscribePush: (data: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    userAgent?: string;
  }) =>
    request('/push/subscribe', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  unsubscribePush: (endpoint: string) =>
    request('/push/subscribe', {
      method: 'DELETE',
      body: JSON.stringify({ endpoint }),
    }),

  // Admin
  adminOverview: () =>
    request<{
      users: { total: number; banned: number };
      planning: {
        totalPlans: number;
        totalActivities: number;
        plansByType: Array<{ planningType: PlanningType; count: number }>;
        activitiesByStatus: Array<{ status: ActivityStatus; count: number }>;
      };
      reminders: { pending: number; sent: number; failed: number };
      supportedLanguagesCount: number;
    }>('/admin/overview'),
  adminUsers: (page = 1) =>
    request<{
      items: Array<{
        id: string;
        name: string;
        email: string;
        role: string | null;
        banned: boolean | null;
        banReason: string | null;
        createdAt: string;
        profile: { locale: string; timezone: string } | null;
      }>;
      total: number;
    }>(`/admin/users?page=${page}`),
  adminUpdateUser: (
    id: string,
    data: { role?: 'user' | 'admin'; banned?: boolean; banReason?: string | null },
  ) =>
    request(`/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  adminLanguages: () => request<SupportedLanguageItem[]>('/admin/languages'),
  adminAddLanguage: (data: {
    code: string;
    name: string;
    nativeName: string;
    enabled?: boolean;
  }) =>
    request<SupportedLanguageItem>('/admin/languages', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  adminUpdateLanguage: (
    code: string,
    data: { enabled?: boolean; name?: string; nativeName?: string },
  ) =>
    request<SupportedLanguageItem>(`/admin/languages/${code}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
};
