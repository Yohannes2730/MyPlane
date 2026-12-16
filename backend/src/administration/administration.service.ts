import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AdministrationService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * FR-004: Aggregate system monitoring without exposing any user's personal plan/activity content.
   */
  async getPlatformOverview() {
    const [
      totalUsers,
      bannedUsers,
      totalPlans,
      totalActivities,
      pendingReminders,
      sentReminders,
      failedReminders,
      supportedLanguages,
      plansByType,
      activitiesByStatus,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { banned: true } }),
      this.prisma.plan.count(),
      this.prisma.activity.count(),
      this.prisma.reminder.count({ where: { status: 'PENDING' } }),
      this.prisma.reminder.count({ where: { status: 'SENT' } }),
      this.prisma.reminder.count({ where: { status: 'FAILED' } }),
      this.prisma.supportedLanguage.count({ where: { enabled: true } }),
      this.prisma.plan.groupBy({
        by: ['planningType'],
        _count: { _all: true },
      }),
      this.prisma.activity.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);

    return {
      users: { total: totalUsers, banned: bannedUsers },
      planning: {
        totalPlans,
        totalActivities,
        plansByType: plansByType.map((p) => ({
          planningType: p.planningType,
          count: p._count._all,
        })),
        activitiesByStatus: activitiesByStatus.map((a) => ({
          status: a.status,
          count: a._count._all,
        })),
      },
      reminders: {
        pending: pendingReminders,
        sent: sentReminders,
        failed: failedReminders,
      },
      supportedLanguagesCount: supportedLanguages,
    };
  }

  async listUsers(page = 1, limit = 25) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          banned: true,
          banReason: true,
          createdAt: true,
          profile: {
            select: {
              locale: true,
              timezone: true,
              onboardingCompleted: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count(),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async updateUserAccount(
    actorId: string,
    targetUserId: string,
    dto: {
      role?: 'user' | 'admin';
      banned?: boolean;
      banReason?: string | null;
    },
  ) {
    if (actorId === targetUserId) {
      throw new BadRequestException({
        code: 'CANNOT_MODIFY_SELF_ADMIN',
        message: 'Administrators cannot ban or demote their own account here.',
      });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    });
    if (!user) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'User not found',
      });
    }

    const updated = await this.prisma.user.update({
      where: { id: targetUserId },
      data: {
        ...(dto.role !== undefined ? { role: dto.role } : {}),
        ...(dto.banned !== undefined ? { banned: dto.banned } : {}),
        ...(dto.banReason !== undefined ? { banReason: dto.banReason } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        banned: true,
        banReason: true,
      },
    });

    await this.prisma.auditEvent.create({
      data: {
        userId: actorId,
        action: 'ADMIN_USER_UPDATED',
        entityType: 'USER',
        entityId: targetUserId,
        metadata: {
          role: dto.role,
          banned: dto.banned,
        },
      },
    });

    return updated;
  }

  async listLanguages() {
    return this.prisma.supportedLanguage.findMany({
      orderBy: [{ isDefault: 'desc' }, { code: 'asc' }],
    });
  }

  async addLanguage(dto: {
    code: string;
    name: string;
    nativeName: string;
    enabled?: boolean;
  }) {
    const code = dto.code.trim().toLowerCase();
    const existing = await this.prisma.supportedLanguage.findUnique({
      where: { code },
    });
    if (existing) {
      throw new ConflictException({
        code: 'LANGUAGE_EXISTS',
        message: `Language '${code}' already exists`,
      });
    }

    return this.prisma.supportedLanguage.create({
      data: {
        code,
        name: dto.name.trim(),
        nativeName: dto.nativeName.trim(),
        enabled: dto.enabled ?? true,
        isDefault: false,
      },
    });
  }

  async updateLanguage(
    code: string,
    dto: { name?: string; nativeName?: string; enabled?: boolean },
  ) {
    const normalized = code.trim().toLowerCase();
    const existing = await this.prisma.supportedLanguage.findUnique({
      where: { code: normalized },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'LANGUAGE_NOT_FOUND',
        message: `Language '${normalized}' not found`,
      });
    }
    if (existing.isDefault && dto.enabled === false) {
      throw new BadRequestException({
        code: 'CANNOT_DISABLE_DEFAULT_LANGUAGE',
        message: 'Default fallback language cannot be disabled.',
      });
    }
    return this.prisma.supportedLanguage.update({
      where: { code: normalized },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.nativeName !== undefined
          ? { nativeName: dto.nativeName.trim() }
          : {}),
        ...(dto.enabled !== undefined ? { enabled: dto.enabled } : {}),
      },
    });
  }

  async listAuditEvents(limit = 50) {
    return this.prisma.auditEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.min(Math.max(limit, 1), 200),
    });
  }
}
