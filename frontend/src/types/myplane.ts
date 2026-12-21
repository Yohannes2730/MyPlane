export type PlanningType = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'ANNUAL';

export type ActivityStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'MISSED'
  | 'CANCELLED';

export type PriorityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface UserProfileData {
  id: string;
  userId: string;
  locale: string;
  timezone: string;
  onboardingCompleted: boolean;
  inAppNotifications: boolean;
  pushNotifications: boolean;
  emailNotifications: boolean;
  dailyRemindersEnabled: boolean;
  dailyReminderMinutes: number[];
  weeklyRemindersEnabled: boolean;
  weeklyPrepTime: string;
  weeklyStartTime: string;
  monthlyRemindersEnabled: boolean;
  monthlyPrepDays: number[];
  monthlyPrepTime: string;
  monthlyStartTime: string;
  annualRemindersEnabled: boolean;
  annualPrepMonths: number;
  annualPrepDays: number[];
  annualPrepTime: string;
  annualStartTime: string;
}

export interface PlanningPreferenceItem {
  planningType: PlanningType;
  enabled: boolean;
  planCount: number;
  updatedAt: string;
}

export interface UserProfileResponse {
  id: string;
  name: string;
  email: string;
  role: string | null;
  emailVerified: boolean;
  createdAt: string;
  profile: UserProfileData;
  planningPreferences: Array<{
    planningType: PlanningType;
    enabled: boolean;
  }>;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  _count?: { activities: number };
}

export interface PlanSummary {
  id: string;
  planningType: PlanningType;
  title: string;
  description: string | null;
  notes: string | null;
  priorities: string[];
  periodKey: string;
  periodStart: string;
  periodEnd: string;
  confirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { activities: number; goals: number };
  activities?: Array<{ status: ActivityStatus }>;
}

export interface GoalItem {
  id: string;
  planId: string | null;
  planningType: PlanningType;
  parentGoalId: string | null;
  title: string;
  description: string | null;
  targetValue: number | null;
  currentValue: number | null;
  unit: string | null;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  plan?: { id: string; title: string; planningType: PlanningType; periodKey: string } | null;
  parentGoal?: { id: string; title: string; planningType: PlanningType } | null;
  subGoals?: Array<{ id: string; title: string; completed: boolean; planningType?: PlanningType }>;
  _count?: { activities: number; subGoals: number };
}

export interface ActivityItem {
  id: string;
  planId: string;
  categoryId: string | null;
  goalId: string | null;
  title: string;
  description: string | null;
  scheduledDate: string;
  startTime: string | null;
  endTime: string | null;
  startAt: string | null;
  endAt: string | null;
  deadlineAt: string;
  priority: PriorityLevel;
  remindersEnabled: boolean;
  reminderMinutes: number[];
  status: ActivityStatus;
  confirmedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  missedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  plan?: { id: string; title: string; planningType: PlanningType; periodKey: string };
  category?: Category | null;
  goal?: { id: string; title: string; planningType?: PlanningType } | null;
}

export interface PlanDetail extends PlanSummary {
  goals: GoalItem[];
  activities: ActivityItem[];
  confirmations: Array<{ id: string; confirmedAt: string; channel: string }>;
}

export interface ReminderItem {
  id: string;
  kind: string;
  planningType: PlanningType;
  periodKey: string | null;
  offsetLabel: string;
  scheduledFor: string;
  localWallTime: string;
  timezone: string;
  status: 'PENDING' | 'SENT' | 'CANCELLED' | 'FAILED';
  lastError: string | null;
  plan?: { id: string; title: string; planningType: PlanningType; periodKey: string } | null;
  activity?: { id: string; title: string; scheduledDate: string; startTime: string | null; status: ActivityStatus } | null;
}

export interface NotificationItem {
  id: string;
  planId: string | null;
  activityId: string | null;
  renderedTitle: string;
  renderedBody: string;
  locale: string;
  actions: Array<{
    action: 'CONFIRM' | 'REVIEW_PLAN' | 'OPEN_ACTIVITY' | 'MARK_COMPLETED';
    labelKey: string;
    targetUrl: string;
    planId?: string;
    activityId?: string;
  }>;
  readAt: string | null;
  createdAt: string;
  deliveries: Array<{
    channel: 'IN_APP' | 'PUSH' | 'EMAIL';
    status: string;
    deliveredAt: string | null;
    error: string | null;
  }>;
}

export interface ProgressResponse {
  dateFrom: string;
  dateTo: string;
  includedStatuses: ActivityStatus[];
  excludedFromDenominator: ActivityStatus[];
  total: number;
  pending: number;
  confirmed: number;
  inProgress: number;
  completed: number;
  missed: number;
  cancelled: number;
  denominator: number;
  completionPercentage: number;
  byPlanningType: Record<
    string,
    {
      total: number;
      completed: number;
      missed: number;
      cancelled: number;
      completionPercentage: number;
    }
  >;
  goalsSummary: { total: number; completed: number };
}

export interface DashboardResponse {
  today: string;
  timezone: string;
  enabledPlanningTypes: PlanningType[];
  unreadNotificationsCount: number;
  overdueCount?: number;
  upcomingRemindersCount?: number;
  todayActivities: ActivityItem[];
  upcomingActivities: ActivityItem[];
  overdueActivities: ActivityItem[];
  pendingConfirmations: {
    activities: ActivityItem[];
    plans: Array<{
      id: string;
      title: string;
      planningType: PlanningType;
      periodKey: string;
      periodStart: string;
      periodEnd: string;
    }>;
  };
  upcomingReminders: ReminderItem[];
  completedActivities: ActivityItem[];
  progress: ProgressResponse;
}

export interface CalendarResponse {
  view: 'daily' | 'weekly' | 'monthly' | 'annual';
  timezone: string;
  anchorDate: string;
  dateFrom: string;
  dateTo: string;
  enabledPlanningTypes: PlanningType[];
  plans: PlanSummary[];
  activities: ActivityItem[];
}

export interface SupportedLanguageItem {
  code: string;
  name: string;
  nativeName: string;
  enabled: boolean;
  isDefault: boolean;
}
