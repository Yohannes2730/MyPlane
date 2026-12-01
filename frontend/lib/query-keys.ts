export const queryKeys = {
  currentUser: ["auth", "current-user"] as const,
  account: (accountId: string) => ["account", accountId] as const,
  plans: (accountId: string, search: string) =>
    ["account", accountId, "plans", search] as const,
  activities: (accountId: string, search: string) =>
    ["account", accountId, "activities", search] as const,
  calendar: (accountId: string, view: string, date: string) =>
    ["account", accountId, "calendar", view, date] as const,
  notifications: (accountId: string, page: number) =>
    ["account", accountId, "notifications", page] as const,
  progress: (accountId: string, period: string) =>
    ["account", accountId, "progress", period] as const,
  preferences: (accountId: string) =>
    ["account", accountId, "preferences"] as const,
  planningTypes: (accountId: string) =>
    ["account", accountId, "planning-types"] as const,
  reminders: (accountId: string) =>
    ["account", accountId, "reminders"] as const,
};
