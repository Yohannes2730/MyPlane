import type { NotificationActionPayload } from '@myplane/shared';
import { NotificationChannel, Prisma, PrismaClient } from '@prisma/client';
import * as nodemailer from 'nodemailer';
import * as webpush from 'web-push';
import type { WorkerEnv } from '../config/env';
import { renderSystemText } from './translations';

export class NotificationDeliveryService {
  private readonly transporter: nodemailer.Transporter | null = null;
  private readonly pushEnabled: boolean = false;

  constructor(
    private readonly prisma: PrismaClient,
    private readonly env: WorkerEnv,
  ) {
    if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY) {
      const subject =
        env.VAPID_SUBJECT &&
        env.VAPID_SUBJECT !== 'mailto:' &&
        (env.VAPID_SUBJECT.startsWith('mailto:') ||
          env.VAPID_SUBJECT.startsWith('https://'))
          ? env.VAPID_SUBJECT
          : 'mailto:admin@myplane.local';
      webpush.setVapidDetails(
        subject,
        env.VAPID_PUBLIC_KEY,
        env.VAPID_PRIVATE_KEY,
      );
      this.pushEnabled = true;
    }

    const smtpReady =
      Boolean(env.SMTP_HOST) && (!env.SMTP_USER || Boolean(env.SMTP_PASS));
    if (smtpReady) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: env.SMTP_USER
          ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
          : undefined,
      });
    }
  }

  async deliver(input: {
    userId: string;
    reminderId?: string | null;
    planId?: string | null;
    activityId?: string | null;
    baseDedupeKey: string;
    titleKey: string;
    bodyKey: string;
    params: Record<string, string | number>;
    actions: NotificationActionPayload[];
  }): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: input.userId },
      select: {
        id: true,
        email: true,
        profile: {
          select: {
            locale: true,
            inAppNotifications: true,
            pushNotifications: true,
            emailNotifications: true,
          },
        },
        pushSubscriptions: true,
      },
    });

    if (!user) return;

    const locale = user.profile?.locale ?? 'en';
    const titleRes = renderSystemText(locale, input.titleKey, input.params);
    const bodyRes = renderSystemText(locale, input.bodyKey, input.params);

    // 1. Ensure single Notification record per reminder instance (via IN_APP delivery check or reminderId)
    let notification = input.reminderId
      ? await this.prisma.notification.findFirst({
          where: { userId: user.id, reminderId: input.reminderId },
        })
      : await this.prisma.notification.findFirst({
          where: {
            userId: user.id,
            deliveries: {
              some: { dedupeKey: `${input.baseDedupeKey}:IN_APP` },
            },
          },
        });

    if (!notification) {
      notification = await this.prisma.notification.create({
        data: {
          userId: user.id,
          reminderId: input.reminderId ?? null,
          planId: input.planId ?? null,
          activityId: input.activityId ?? null,
          titleKey: input.titleKey,
          bodyKey: input.bodyKey,
          params: input.params as Prisma.InputJsonValue,
          renderedTitle: titleRes.text,
          renderedBody: bodyRes.text,
          locale: titleRes.resolvedLocale,
          actions: input.actions as unknown as Prisma.InputJsonValue,
        },
      });
    }

    const pushAvailable = Boolean(
      user.profile?.pushNotifications &&
        this.pushEnabled &&
        user.pushSubscriptions.length > 0,
    );
    const emailAvailable = Boolean(
      user.profile?.emailNotifications && this.transporter && user.email,
    );

    const channelErrors: string[] = [];

    // 2. IN_APP delivery (FR-043: shown if enabled, or fallback when push/email is unavailable)
    if (
      user.profile?.inAppNotifications !== false ||
      (!pushAvailable && !emailAvailable)
    ) {
      const inAppDedupe = `${input.baseDedupeKey}:IN_APP`;
      await this.recordDeliveryOnce({
        userId: user.id,
        notificationId: notification.id,
        reminderId: input.reminderId ?? null,
        channel: NotificationChannel.IN_APP,
        dedupeKey: inAppDedupe,
        execute: async () => ({ status: 'DELIVERED' }),
      });
    }

    // 3. PUSH delivery (FR-043: never report push as delivered when unavailable or permission denied)
    if (pushAvailable) {
      const pushDedupe = `${input.baseDedupeKey}:PUSH`;
      try {
        await this.recordDeliveryOnce({
          userId: user.id,
          notificationId: notification.id,
          reminderId: input.reminderId ?? null,
          channel: NotificationChannel.PUSH,
          dedupeKey: pushDedupe,
          execute: async () => {
            const payload = JSON.stringify({
              title: titleRes.text,
              body: bodyRes.text,
              notificationId: notification.id,
              url: input.actions[0]?.targetUrl ?? '/notifications',
              actions: input.actions,
            });

            let deliveredCount = 0;
            let lastError: string | undefined;

            for (const sub of user.pushSubscriptions) {
              try {
                await webpush.sendNotification(
                  {
                    endpoint: sub.endpoint,
                    keys: { p256dh: sub.p256dh, auth: sub.auth },
                  },
                  payload,
                );
                deliveredCount++;
              } catch (err: unknown) {
                const statusCode =
                  typeof err === 'object' && err !== null && 'statusCode' in err
                    ? Number((err as { statusCode: number }).statusCode)
                    : undefined;
                const msg = err instanceof Error ? err.message : String(err);
                const isInvalidKey =
                  /p256dh|auth.*bytes|invalid.*endpoint|must be a valid/i.test(
                    msg,
                  );
                if (statusCode === 404 || statusCode === 410 || isInvalidKey) {
                  await this.prisma.pushSubscription.deleteMany({
                    where: { id: sub.id },
                  });
                }
                lastError = msg;
              }
            }

            if (deliveredCount > 0) {
              return { status: 'DELIVERED' };
            }
            return {
              status: 'FAILED',
              error: lastError ?? 'No active push subscription succeeded',
            };
          },
        });
      } catch (err) {
        channelErrors.push(err instanceof Error ? err.message : String(err));
      }
    }

    // 4. Optional EMAIL delivery (FR-041 & Section 4)
    if (emailAvailable) {
      const emailDedupe = `${input.baseDedupeKey}:EMAIL`;
      try {
        await this.recordDeliveryOnce({
          userId: user.id,
          notificationId: notification.id,
          reminderId: input.reminderId ?? null,
          channel: NotificationChannel.EMAIL,
          dedupeKey: emailDedupe,
          execute: async () => {
            await this.transporter!.sendMail({
              from: this.env.SMTP_FROM,
              to: user.email,
              subject: titleRes.text,
              text: `${bodyRes.text}\n\nOpen MyPlane: ${this.env.APP_URL}/notifications`,
            });
            return { status: 'DELIVERED' };
          },
        });
      } catch (err) {
        channelErrors.push(err instanceof Error ? err.message : String(err));
      }
    }

    if (channelErrors.length > 0) {
      throw new Error(channelErrors.join('; '));
    }
  }

  private async recordDeliveryOnce(params: {
    userId: string;
    notificationId: string;
    reminderId: string | null;
    channel: NotificationChannel;
    dedupeKey: string;
    execute: () => Promise<{ status: 'DELIVERED' | 'FAILED'; error?: string }>;
  }): Promise<void> {
    const existing = await this.prisma.notificationDelivery.findUnique({
      where: { dedupeKey: params.dedupeKey },
    });

    // FR-044: Prevent duplicate delivery on the same channel for the same reminder instance
    if (existing && existing.status === 'DELIVERED') {
      return;
    }

    let result: { status: 'DELIVERED' | 'FAILED'; error?: string };
    try {
      result = await params.execute();
    } catch (error) {
      result = {
        status: 'FAILED',
        error: error instanceof Error ? error.message : String(error),
      };
    }

    if (existing) {
      await this.prisma.notificationDelivery.update({
        where: { id: existing.id },
        data: {
          status: result.status,
          error: result.error ?? null,
          deliveredAt: result.status === 'DELIVERED' ? new Date() : null,
        },
      });
    } else {
      try {
        await this.prisma.notificationDelivery.create({
          data: {
            userId: params.userId,
            notificationId: params.notificationId,
            reminderId: params.reminderId,
            channel: params.channel,
            dedupeKey: params.dedupeKey,
            status: result.status,
            error: result.error ?? null,
            deliveredAt: result.status === 'DELIVERED' ? new Date() : null,
          },
        });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          return; // Unique dedupeKey race already handled idempotently
        }
        throw error;
      }
    }

    if (result.status === 'FAILED') {
      throw new Error(
        result.error ?? `${params.channel} notification delivery failed`,
      );
    }
  }
}
