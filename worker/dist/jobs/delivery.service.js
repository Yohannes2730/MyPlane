"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationDeliveryService = void 0;
const client_1 = require("@prisma/client");
const nodemailer = __importStar(require("nodemailer"));
const webpush = __importStar(require("web-push"));
const translations_1 = require("./translations");
class NotificationDeliveryService {
    prisma;
    env;
    transporter = null;
    pushEnabled = false;
    constructor(prisma, env) {
        this.prisma = prisma;
        this.env = env;
        if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY) {
            webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
            this.pushEnabled = true;
        }
        if (env.SMTP_HOST) {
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
    async deliver(input) {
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
        if (!user)
            return;
        const locale = user.profile?.locale ?? 'en';
        const titleRes = (0, translations_1.renderSystemText)(locale, input.titleKey, input.params);
        const bodyRes = (0, translations_1.renderSystemText)(locale, input.bodyKey, input.params);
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
                    params: input.params,
                    renderedTitle: titleRes.text,
                    renderedBody: bodyRes.text,
                    locale: titleRes.resolvedLocale,
                    actions: input.actions,
                },
            });
        }
        // 2. IN_APP delivery (FR-043: always shown if enabled, or fallback when push is unavailable)
        const inAppDedupe = `${input.baseDedupeKey}:IN_APP`;
        await this.recordDeliveryOnce({
            userId: user.id,
            notificationId: notification.id,
            reminderId: input.reminderId ?? null,
            channel: client_1.NotificationChannel.IN_APP,
            dedupeKey: inAppDedupe,
            execute: async () => ({ status: 'DELIVERED' }),
        });
        // 3. PUSH delivery (FR-043: never report push as delivered when unavailable or permission denied)
        if (user.profile?.pushNotifications &&
            this.pushEnabled &&
            user.pushSubscriptions.length > 0) {
            const pushDedupe = `${input.baseDedupeKey}:PUSH`;
            await this.recordDeliveryOnce({
                userId: user.id,
                notificationId: notification.id,
                reminderId: input.reminderId ?? null,
                channel: client_1.NotificationChannel.PUSH,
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
                    let lastError;
                    for (const sub of user.pushSubscriptions) {
                        try {
                            await webpush.sendNotification({
                                endpoint: sub.endpoint,
                                keys: { p256dh: sub.p256dh, auth: sub.auth },
                            }, payload);
                            deliveredCount++;
                        }
                        catch (err) {
                            const statusCode = typeof err === 'object' && err !== null && 'statusCode' in err
                                ? Number(err.statusCode)
                                : undefined;
                            if (statusCode === 404 || statusCode === 410) {
                                await this.prisma.pushSubscription.deleteMany({
                                    where: { id: sub.id },
                                });
                            }
                            lastError = err instanceof Error ? err.message : String(err);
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
        }
        // 4. Optional EMAIL delivery (FR-041 & Section 4)
        if (user.profile?.emailNotifications && this.transporter && user.email) {
            const emailDedupe = `${input.baseDedupeKey}:EMAIL`;
            await this.recordDeliveryOnce({
                userId: user.id,
                notificationId: notification.id,
                reminderId: input.reminderId ?? null,
                channel: client_1.NotificationChannel.EMAIL,
                dedupeKey: emailDedupe,
                execute: async () => {
                    await this.transporter.sendMail({
                        from: this.env.SMTP_FROM,
                        to: user.email,
                        subject: titleRes.text,
                        text: `${bodyRes.text}\n\nOpen MyPlane: ${this.env.APP_URL}/notifications`,
                    });
                    return { status: 'DELIVERED' };
                },
            });
        }
    }
    async recordDeliveryOnce(params) {
        const existing = await this.prisma.notificationDelivery.findUnique({
            where: { dedupeKey: params.dedupeKey },
        });
        // FR-044: Prevent duplicate delivery on the same channel for the same reminder instance
        if (existing && existing.status === 'DELIVERED') {
            return;
        }
        let result;
        try {
            result = await params.execute();
        }
        catch (error) {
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
        }
        else {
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
            }
            catch (error) {
                if (error instanceof client_1.Prisma.PrismaClientKnownRequestError &&
                    error.code === 'P2002') {
                    return; // Unique dedupeKey race already handled idempotently
                }
                throw error;
            }
        }
        if (result.status === 'FAILED') {
            throw new Error(result.error ?? `${params.channel} notification delivery failed`);
        }
    }
}
exports.NotificationDeliveryService = NotificationDeliveryService;
