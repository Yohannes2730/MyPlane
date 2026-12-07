"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ApiError, apiErrorMessageKey, apiRequest } from "@/lib/api";
import { z } from "zod";

type PushState = "checking" | "unsupported" | "denied" | "available" | "subscribed";

function decodeApplicationKey(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

export function PushSettings() {
  const t = useTranslations();
  const [state, setState] = useState<PushState>("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function readSubscription() {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        if (active) setState("unsupported");
        return;
      }
      if (!window.isSecureContext) {
        if (active) setState("unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        if (active) setState("denied");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (active) setState(subscription ? "subscribed" : "available");
    }

    void readSubscription().catch(() => {
      if (active) setState("unsupported");
    });
    return () => {
      active = false;
    };
  }, []);


  
  async function subscribe() {
    setBusy(true);
    setError(null);
    try {
      if (Notification.permission !== "granted") {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setState(permission === "denied" ? "denied" : "available");
          return;
        }
      }
      const applicationKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!applicationKey) throw new ApiError("configuration");
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeApplicationKey(applicationKey),
      });
      try {
        await apiRequest("/push-subscriptions", z.unknown(), {
          method: "POST",
          body: subscription.toJSON(),
        });
      } catch (requestError) {
        await subscription.unsubscribe();
        throw requestError;
      }
      setState("subscribed");
    } catch (requestError) {
      setError(apiErrorMessageKey(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function unsubscribe() {
    setBusy(true);
    setError(null);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        setState("available");
        return;
      }
      await apiRequest("/push-subscriptions", z.unknown(), {
        method: "DELETE",
        body: { endpoint: subscription.endpoint },
      });
      await subscription.unsubscribe();
      setState("available");
    } catch (requestError) {
      setError(apiErrorMessageKey(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card card-body" aria-labelledby="push-settings-title">
      <h2 id="push-settings-title" style={{ margin: "0 0 8px", fontSize: 14 }}>{t("forms.notificationPreference")}</h2>
      <p className="field-help">{t("forms.pushExplanation")}</p>
      {state === "checking" && <p className="field-help" role="status">{t("common.loading")}</p>}
      {state === "unsupported" && <p className="field-help">{t("forms.pushUnsupported")}</p>}
      {state === "denied" && <p className="field-help">{t("forms.pushDenied")}</p>}
      {state === "subscribed" && (
        <>
          <p className="field-help">{t("forms.pushSubscribed")}</p>
          <button className="button button-secondary" type="button" disabled={busy} onClick={unsubscribe}>{t("forms.disablePush")}</button>
        </>
      )}
      {state === "available" && (
        <button className="button button-primary" type="button" disabled={busy} onClick={subscribe}>
          {busy ? t("common.loading") : t("forms.enablePush")}
        </button>
      )}
      {error && <p className="field-error" role="alert">{t(`errors.${error}` as "errors.request")}</p>}
    </section>
  );
}
