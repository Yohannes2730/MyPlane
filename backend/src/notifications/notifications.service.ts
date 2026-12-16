import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ActivitiesService } from '../activities/activities.service';
import { PrismaService } from '../database/prisma.service';
import { PlansService } from '../plans/plans.service';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly activitiesService: ActivitiesService,
    private readonly plansService: PlansService,
  ) {}

  async list(userId: string, unreadOnly = false, page = 1, limit = 30) {
    const where = {
      userId,
      ...(unreadOnly ? { readAt: null } : {}),
    };

    const [items, total, unreadCount] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        include: {
          deliveries: {
            select: {
              channel: true,
              status: true,
              deliveredAt: true,
              error: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ]);

    return {
      items,
      total,
      unreadCount,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async markRead(userId: string, id: string) {
    const existing = await this.prisma.notification.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'NOTIFICATION_NOT_FOUND',
        message: 'Notification not found',
      });
    }
    return this.prisma.notification.update({
      where: { id },
      data: { readAt: existing.readAt ?? new Date() },
    });
  }

  async markAllRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { updatedCount: result.count };
  }

  async performAction(
    userId: string,
    id: string,
    action: 'CONFIRM' | 'MARK_COMPLETED',
  ) {
    const notification = await this.prisma.notification.findFirst({
      where: { id, userId },
    });
    if (!notification) {
      throw new NotFoundException({
        code: 'NOTIFICATION_NOT_FOUND',
        message: 'Notification not found',
      });
    }

    await this.markRead(userId, id);

    if (action === 'CONFIRM') {
      if (notification.activityId) {
        const activity = await this.activitiesService.confirm(
          userId,
          notification.activityId,
          'NOTIFICATION',
        );
        return { action, entityType: 'ACTIVITY', activity };
      }
      if (notification.planId) {
        const plan = await this.plansService.confirm(
          userId,
          notification.planId,
          'NOTIFICATION',
        );
        return { action, entityType: 'PLAN', plan };
      }
      throw new BadRequestException({
        code: 'NO_TARGET_ENTITY',
        message: 'Notification has no confirmable target',
      });
    }

    if (action === 'MARK_COMPLETED') {
      if (!notification.activityId) {
        throw new BadRequestException({
          code: 'NO_TARGET_ACTIVITY',
          message: 'Only activity notifications can be marked completed',
        });
      }
      const activity = await this.activitiesService.complete(
        userId,
        notification.activityId,
      );
      return { action, entityType: 'ACTIVITY', activity };
    }

    throw new BadRequestException({
      code: 'UNSUPPORTED_ACTION',
      message: `Unsupported notification action: ${String(action)}`,
    });
  }

  getVapidPublicKey() {
    const publicKey = this.config.get<string>('VAPID_PUBLIC_KEY') ?? '';
    return {
      configured: Boolean(publicKey),
      publicKey,
    };
  }

  async subscribePush(
    userId: string,
    dto: {
      endpoint: string;
      keys: { p256dh: string; auth: string };
      userAgent?: string;
    },
  ) {
    const existing = await this.prisma.pushSubscription.findUnique({
      where: { endpoint: dto.endpoint },
    });

    if (existing && existing.userId !== userId) {
      // Re-bind endpoint exclusively to currently authenticated user on this browser
      return this.prisma.pushSubscription.update({
        where: { endpoint: dto.endpoint },
        data: {
          userId,
          p256dh: dto.keys.p256dh,
          auth: dto.keys.auth,
          userAgent: dto.userAgent ?? null,
        },
      });
    }

    return this.prisma.pushSubscription.upsert({
      where: { endpoint: dto.endpoint },
      update: {
        p256dh: dto.keys.p256dh,
        auth: dto.keys.auth,
        userAgent: dto.userAgent ?? null,
      },
      create: {
        userId,
        endpoint: dto.endpoint,
        p256dh: dto.keys.p256dh,
        auth: dto.keys.auth,
        userAgent: dto.userAgent ?? null,
      },
    });
  }

  async listPushSubscriptions(userId: string) {
    return this.prisma.pushSubscription.findMany({
      where: { userId },
      select: {
        id: true,
        endpoint: true,
        userAgent: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async unsubscribePush(userId: string, endpoint: string) {
    await this.prisma.pushSubscription.deleteMany({
      where: { userId, endpoint },
    });
    return { unsubscribed: true };
  }
}
