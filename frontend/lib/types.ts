import { z } from "zod";

export const planningTypes = ["daily", "weekly", "monthly", "annual"] as const;
export const activityStatuses = [
  "pending",
  "confirmed",
  "in_progress",
  "completed",
  "missed",
  "cancelled",
] as const;

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const PlanSchema = z.object({
  id: z.string(),
  title: z.string(),
  planningType: z.enum(planningTypes),
  period: dateOnly,
  description: z.string().nullable().optional(),
  status: z.string(),
  confirmedAt: z.string().datetime().nullable().optional(),
});

export const ActivitySchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  date: dateOnly,
  startTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  priority: z.enum(["low", "normal", "high"]).nullable().optional(),
  status: z.enum(activityStatuses),
  confirmedAt: z.string().datetime().nullable().optional(),
  requiresConfirmation: z.boolean().optional(),
  planId: z.string().nullable().optional(),
  updatedAt: z.string().datetime().optional(),
});

export const NotificationSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  createdAt: z.string().datetime(),
  readAt: z.string().datetime().nullable().optional(),
  action: z.enum(["confirm", "review_plan", "open_activity", "complete"]).optional(),
  resourceId: z.string().optional(),
});

export const CurrentUserSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  email: z.string().email(),
  role: z.string().optional(),
  locale: z.enum(["en", "am"]).optional(),
  timezone: z.string().optional(),
  enabledPlanningTypes: z.array(z.enum(planningTypes)).optional(),
});

export type Plan = z.infer<typeof PlanSchema>;
export type Activity = z.infer<typeof ActivitySchema>;
export type NotificationItem = z.infer<typeof NotificationSchema>;
export type CurrentUser = z.infer<typeof CurrentUserSchema>;
export type PlanningType = (typeof planningTypes)[number];
export type ActivityStatus = (typeof activityStatuses)[number];

export type PageResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
};

export function parsePage<T>(
  value: unknown,
  schema: z.ZodType<T>,
): PageResult<T> {
  const paginated = z.object({
    items: z.array(schema),
    page: z.number().int().positive().optional(),
    pageSize: z.number().int().positive().optional(),
    totalItems: z.number().int().nonnegative().optional(),
  });
  const parsedPage = paginated.safeParse(value);
  if (parsedPage.success) {
    return {
      items: parsedPage.data.items,
      page: parsedPage.data.page ?? 1,
      pageSize: parsedPage.data.pageSize ?? parsedPage.data.items.length,
      totalItems: parsedPage.data.totalItems ?? parsedPage.data.items.length,
    };
  }

  return {
    items: z.array(schema).parse(value),
    page: 1,
    pageSize: Array.isArray(value) ? value.length : 0,
    totalItems: Array.isArray(value) ? value.length : 0,
  };
}
