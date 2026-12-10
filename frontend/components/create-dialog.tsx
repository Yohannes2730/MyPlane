"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiError, apiRequest } from "@/lib/api";
import { useCurrentUser } from "@/components/app-shell";
import { queryKeys } from "@/lib/query-keys";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const planFormSchema = z.object({
  title: z.string().trim().min(1, "required").max(160),
  planningType: z.enum(["daily", "weekly", "monthly", "annual"]),
  period: z.string().regex(datePattern, "required"),
  description: z.string().max(2000).optional(),
});
const activityFormSchema = z.object({
  title: z.string().trim().min(1, "required").max(160),
  date: z.string().regex(datePattern, "required"),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  priority: z.enum(["low", "normal", "high"]),
  description: z.string().max(2000).optional(),
}).superRefine((values, context) => {
  if (values.startTime && values.endTime && values.endTime <= values.startTime) {
    context.addIssue({
      code: "custom",
      path: ["endTime"],
      message: "endTime",
    });
  }
});

type PlanFormValues = z.infer<typeof planFormSchema>;
type ActivityFormValues = z.infer<typeof activityFormSchema>;

export function CreateDialog({
  kind,
  open,
  onClose,
}: {
  kind: "plan" | "activity";
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();
  const planForm = useForm<PlanFormValues>({
    resolver: zodResolver(planFormSchema),
    defaultValues: { title: "", planningType: "daily", period: "", description: "" },
  });
  const activityForm = useForm<ActivityFormValues>({
    resolver: zodResolver(activityFormSchema),
    defaultValues: { title: "", date: "", startTime: "", endTime: "", priority: "normal", description: "" },
  });
  const mutation = useMutation({
    mutationFn: (body: PlanFormValues | ActivityFormValues) =>
      apiRequest(
        kind === "plan" ? "/plans" : "/activities",
        z.unknown(),
        { method: "POST", body },
      ),
    onSuccess: async () => {
      if (user?.id) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.account(user.id) });
      }
      onClose();
      planForm.reset();
      activityForm.reset();
    },
  });

  if (!open) return null;

  const title = kind === "plan" ? t("sections.newPlan") : t("sections.newActivity");
  const activeForm = kind === "plan" ? planForm : activityForm;
  const errorMessage = mutation.error
    ? t(`errors.${apiErrorMessageKey(mutation.error)}` as "errors.request")
    : null;

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="create-dialog-title">
        <div className="card-header" style={{ padding: "0 0 16px", marginBottom: 18 }}>
          <h2 id="create-dialog-title">{title}</h2>
          <button className="icon-button" type="button" onClick={onClose} aria-label={t("common.close")}>
            <X size={18} />
          </button>
        </div>

        {errorMessage && <div className="error-box" role="alert">{errorMessage}</div>}

        {kind === "plan" ? (
          <form onSubmit={planForm.handleSubmit((values) => mutation.mutate(values))} noValidate>
            <div className="field">
              <label htmlFor="plan-title">{t("forms.planTitle")}</label>
              <input id="plan-title" maxLength={160} aria-invalid={Boolean(planForm.formState.errors.title)} {...planForm.register("title")} />
              {planForm.formState.errors.title && <p className="field-error">{t("errors.required")}</p>}
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="plan-type">{t("forms.planningType")}</label>
                <select id="plan-type" {...planForm.register("planningType")}>
                  {(["daily", "weekly", "monthly", "annual"] as const).map((type) => (
                    <option key={type} value={type}>{t(`forms.${type}`)}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="plan-period">{t("forms.date")}</label>
                <input id="plan-period" type="date" aria-invalid={Boolean(planForm.formState.errors.period)} {...planForm.register("period")} />
                {planForm.formState.errors.period && <p className="field-error">{t("errors.required")}</p>}
              </div>
            </div>
            <div className="field">
              <label htmlFor="plan-description">{t("forms.description")}</label>
              <textarea id="plan-description" maxLength={2000} {...planForm.register("description")} />
            </div>
            <DialogActions onClose={onClose} busy={mutation.isPending} />
          </form>
        ) : (
          <form onSubmit={activityForm.handleSubmit((values) => mutation.mutate(values))} noValidate>
            <div className="field">
              <label htmlFor="activity-title">{t("forms.activityTitle")}</label>
              <input id="activity-title" maxLength={160} aria-invalid={Boolean(activityForm.formState.errors.title)} {...activityForm.register("title")} />
              {activityForm.formState.errors.title && <p className="field-error">{t("errors.required")}</p>}
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="activity-date">{t("forms.date")}</label>
                <input id="activity-date" type="date" aria-invalid={Boolean(activityForm.formState.errors.date)} {...activityForm.register("date")} />
                {activityForm.formState.errors.date && <p className="field-error">{t("errors.required")}</p>}
              </div>
              <div className="field">
                <label htmlFor="activity-priority">{t("forms.priority")}</label>
                <select id="activity-priority" {...activityForm.register("priority")}>
                  {(["low", "normal", "high"] as const).map((priority) => (
                    <option key={priority} value={priority}>{t(`forms.${priority}`)}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="activity-start">{t("forms.startTime")}</label>
                <input id="activity-start" type="time" {...activityForm.register("startTime")} />
              </div>
              <div className="field">
                <label htmlFor="activity-end">{t("forms.endTime")}</label>
                <input id="activity-end" type="time" aria-invalid={Boolean(activityForm.formState.errors.endTime)} {...activityForm.register("endTime")} />
                {activityForm.formState.errors.endTime && (
                  <p className="field-error">{t("errors.endTime")}</p>
                )}
              </div>
            </div>
            <div className="field">
              <label htmlFor="activity-description">{t("forms.description")}</label>
              <textarea id="activity-description" maxLength={2000} {...activityForm.register("description")} />
            </div>
            <DialogActions onClose={onClose} busy={mutation.isPending} />
          </form>
        )}
      </section>
    </div>
  );
}

function DialogActions({
  onClose,
  busy,
}: {
  onClose: () => void;
  busy: boolean;
}) {
  const t = useTranslations();
  return (
    <div className="form-actions">
      <button className="button button-secondary" type="button" onClick={onClose}>{t("common.cancel")}</button>
      <button className="button button-primary" type="submit" disabled={busy}>
        {busy ? t("common.loading") : t("common.create")}
      </button>
    </div>
  );
}

function apiErrorMessageKey(error: unknown): string {
  if (error instanceof ApiError) {
    return error.code === "configuration" ? "configuration" : error.code === "unauthorized" ? "unauthorized" : error.code === "forbidden" ? "forbidden" : error.code === "validation" ? "validation" : error.code === "not_found" ? "notFound" : "request";
  }
  return "request";
}
  