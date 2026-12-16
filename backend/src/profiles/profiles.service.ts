import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { assertValidIanaTimezone } from '../common/utils/timezone.util';
import { PrismaService } from '../database/prisma.service';
import { RemindersService } from '../reminders/reminders.service';

@Injectable()
export class ProfilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly remindersService: RemindersService,
  ) {}

  async getMyProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        emailVerified: true,
        createdAt: true,
        profile: true,
        planningPreferences: {
          orderBy: { planningType: 'asc' },
        },
      },
    });
    if (!user) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'User not found',
      });
    }
    return user;
  }

  async updateMyProfile(
    userId: string,
    dto: {
      name?: string;
      locale?: string;
      timezone?: string;
      onboardingCompleted?: boolean;
    },
  ) {
    if (dto.timezone !== undefined) {
      assertValidIanaTimezone(dto.timezone);
    }

    if (dto.locale !== undefined) {
      const lang = await this.prisma.supportedLanguage.findUnique({
        where: { code: dto.locale.toLowerCase() },
      });
      if (!lang || !lang.enabled) {
        throw new BadRequestException({
          code: 'UNSUPPORTED_LOCALE',
          message: `Language '${dto.locale}' is not supported`,
        });
      }
    }

    const existing = await this.prisma.userProfile.findUnique({
      where: { userId },
      select: { timezone: true },
    });

    await this.prisma.$transaction(async (tx) => {
      if (dto.name !== undefined) {
        await tx.user.update({
          where: { id: userId },
          data: { name: dto.name.trim() },
        });
      }

      await tx.userProfile.update({
        where: { userId },
        data: {
          ...(dto.locale !== undefined
            ? { locale: dto.locale.toLowerCase() }
            : {}),
          ...(dto.timezone !== undefined ? { timezone: dto.timezone } : {}),
          ...(dto.onboardingCompleted !== undefined
            ? { onboardingCompleted: dto.onboardingCompleted }
            : {}),
        },
      });
    });

    if (dto.timezone !== undefined && dto.timezone !== existing?.timezone) {
      await this.remindersService.recalculateForUser(userId, dto.timezone);
    }

    return this.getMyProfile(userId);
  }

  async updateNotificationSettings(
    userId: string,
    dto: {
      inAppNotifications?: boolean;
      pushNotifications?: boolean;
      emailNotifications?: boolean;
      dailyRemindersEnabled?: boolean;
      dailyReminderMinutes?: number[];
      weeklyRemindersEnabled?: boolean;
      weeklyPrepTime?: string;
      weeklyStartTime?: string;
      monthlyRemindersEnabled?: boolean;
      monthlyPrepDays?: number[];
      monthlyPrepTime?: string;
      monthlyStartTime?: string;
      annualRemindersEnabled?: boolean;
      annualPrepMonths?: number;
      annualPrepDays?: number[];
      annualPrepTime?: string;
      annualStartTime?: string;
    },
  ) {
    await this.prisma.userProfile.update({
      where: { userId },
      data: {
        ...(dto.inAppNotifications !== undefined
          ? { inAppNotifications: dto.inAppNotifications }
          : {}),
        ...(dto.pushNotifications !== undefined
          ? { pushNotifications: dto.pushNotifications }
          : {}),
        ...(dto.emailNotifications !== undefined
          ? { emailNotifications: dto.emailNotifications }
          : {}),
        ...(dto.dailyRemindersEnabled !== undefined
          ? { dailyRemindersEnabled: dto.dailyRemindersEnabled }
          : {}),
        ...(dto.dailyReminderMinutes !== undefined
          ? { dailyReminderMinutes: dto.dailyReminderMinutes }
          : {}),
        ...(dto.weeklyRemindersEnabled !== undefined
          ? { weeklyRemindersEnabled: dto.weeklyRemindersEnabled }
          : {}),
        ...(dto.weeklyPrepTime !== undefined
          ? { weeklyPrepTime: dto.weeklyPrepTime }
          : {}),
        ...(dto.weeklyStartTime !== undefined
          ? { weeklyStartTime: dto.weeklyStartTime }
          : {}),
        ...(dto.monthlyRemindersEnabled !== undefined
          ? { monthlyRemindersEnabled: dto.monthlyRemindersEnabled }
          : {}),
        ...(dto.monthlyPrepDays !== undefined
          ? { monthlyPrepDays: dto.monthlyPrepDays }
          : {}),
        ...(dto.monthlyPrepTime !== undefined
          ? { monthlyPrepTime: dto.monthlyPrepTime }
          : {}),
        ...(dto.monthlyStartTime !== undefined
          ? { monthlyStartTime: dto.monthlyStartTime }
          : {}),
        ...(dto.annualRemindersEnabled !== undefined
          ? { annualRemindersEnabled: dto.annualRemindersEnabled }
          : {}),
        ...(dto.annualPrepMonths !== undefined
          ? { annualPrepMonths: dto.annualPrepMonths }
          : {}),
        ...(dto.annualPrepDays !== undefined
          ? { annualPrepDays: dto.annualPrepDays }
          : {}),
        ...(dto.annualPrepTime !== undefined
          ? { annualPrepTime: dto.annualPrepTime }
          : {}),
        ...(dto.annualStartTime !== undefined
          ? { annualStartTime: dto.annualStartTime }
          : {}),
      },
    });

    await this.remindersService.recalculateForUser(userId);
    return this.getMyProfile(userId);
  }

  async deleteMyAccount(userId: string): Promise<{ deleted: true }> {
    await this.remindersService.cancelRemindersByWhere({ userId });
    const activities = await this.prisma.activity.findMany({
      where: { userId },
      select: { id: true, deadlineAt: true },
    });
    for (const act of activities) {
      await this.remindersService.cancelActivityDeadline(
        act.id,
        act.deadlineAt,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.auditEvent.create({
        data: {
          userId: null,
          action: 'ACCOUNT_DELETED',
          entityType: 'USER',
          entityId: userId,
          metadata: { mode: 'cascade_immediate' },
        },
      });
      await tx.user.delete({ where: { id: userId } });
    });

    return { deleted: true };
  }
}
