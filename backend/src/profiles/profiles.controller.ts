import { Body, Controller, Delete, Get, Patch } from '@nestjs/common';
import { z } from 'zod';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ProfilesService } from './profiles.service';

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  locale: z.string().trim().min(2).max(16).optional(),
  timezone: z.string().trim().min(1).max(100).optional(),
  onboardingCompleted: z.boolean().optional(),
});

const updateNotificationSettingsSchema = z.object({
  inAppNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
  dailyRemindersEnabled: z.boolean().optional(),
  dailyReminderMinutes: z
    .array(z.number().int().min(1).max(1440))
    .max(10)
    .optional(),
  weeklyRemindersEnabled: z.boolean().optional(),
  weeklyPrepTime: z.string().regex(timeRegex).optional(),
  weeklyStartTime: z.string().regex(timeRegex).optional(),
  monthlyRemindersEnabled: z.boolean().optional(),
  monthlyPrepDays: z.array(z.number().int().min(1).max(28)).max(10).optional(),
  monthlyPrepTime: z.string().regex(timeRegex).optional(),
  monthlyStartTime: z.string().regex(timeRegex).optional(),
  annualRemindersEnabled: z.boolean().optional(),
  annualPrepMonths: z.number().int().min(0).max(6).optional(),
  annualPrepDays: z.array(z.number().int().min(1).max(30)).max(10).optional(),
  annualPrepTime: z.string().regex(timeRegex).optional(),
  annualStartTime: z.string().regex(timeRegex).optional(),
});

@Controller()
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get('profile')
  async getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.profilesService.getMyProfile(user.id);
  }

  @Patch('profile')
  async updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateProfileSchema))
    body: z.infer<typeof updateProfileSchema>,
  ) {
    return this.profilesService.updateMyProfile(user.id, body);
  }

  @Patch('settings/notifications')
  async updateNotificationSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateNotificationSettingsSchema))
    body: z.infer<typeof updateNotificationSettingsSchema>,
  ) {
    return this.profilesService.updateNotificationSettings(user.id, body);
  }

  @Delete('profile')
  async deleteProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.profilesService.deleteMyAccount(user.id);
  }
}
