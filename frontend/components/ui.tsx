"use client";

import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { ApiError, apiErrorMessageKey } from "@/lib/api";

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">MYPLANE</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon"><Inbox size={20} aria-hidden="true" /></div>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}

export function ErrorState({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry: () => void;
}) {
  const t = useTranslations();
  const key = apiErrorMessageKey(error);
  return (
    <div className="error-box" role="alert">
      <span><AlertCircle size={17} aria-hidden="true" /> {t(`errors.${key}` as "errors.request")}</span>
      <button className="button button-ghost" type="button" onClick={onRetry}>
        <RefreshCw size={14} aria-hidden="true" /> {t("common.retry")}
      </button>
    </div>
  );
}

export function StatusBadge({ status, acknowledged = false }: { status: string; acknowledged?: boolean }) {
  const t = useTranslations();
  const knownStatus = ["pending", "confirmed", "in_progress", "completed", "missed", "cancelled"].includes(status)
    ? status
    : "pending";
  return (
    <span className={`status-badge status-${knownStatus}`}>
      {t(`statuses.${knownStatus}` as "statuses.pending")}
      {acknowledged && status !== "confirmed" ? ` · ${t("statuses.acknowledged")}` : ""}
    </span>
  );
}

export function ApiStatus({ error }: { error: unknown }) {
  const t = useTranslations();
  if (!(error instanceof ApiError)) return t("errors.request");
  return t(`errors.${apiErrorMessageKey(error)}` as "errors.request");
}
