import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ActivityStatus, PriorityLevel } from '@prisma/client';
import { z } from 'zod';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ActivitiesService } from './activities.service';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const listActivitiesQuerySchema = z.object({
  planId: z.string().trim().optional(),
  status: z.nativeEnum(ActivityStatus).optional(),
  dateFrom: z.string().regex(dateRegex).optional(),
  dateTo: z.string().regex(dateRegex).optional(),
  overdue: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  includeDisabled: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const createActivitySchema = z.object({
  planId: z.string().trim().min(1),
  categoryId: z.string().trim().optional(),
  goalId: z.string().trim().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional(),
  scheduledDate: z.string().regex(dateRegex),
  startTime: z.string().regex(timeRegex).optional(),
  endTime: z.string().regex(timeRegex).optional(),
  priority: z.nativeEnum(PriorityLevel).optional(),
  remindersEnabled: z.boolean().optional(),
  reminderMinutes: z
    .array(z.number().int().min(1).max(1440))
    .max(10)
    .optional(),
});

const updateActivitySchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  categoryId: z.string().trim().nullable().optional(),
  goalId: z.string().trim().nullable().optional(),
  priority: z.nativeEnum(PriorityLevel).optional(),
  remindersEnabled: z.boolean().optional(),
  reminderMinutes: z
    .array(z.number().int().min(1).max(1440))
    .max(10)
    .optional(),
  scheduledDate: z.string().regex(dateRegex).optional(),
  startTime: z.string().regex(timeRegex).nullable().optional(),
  endTime: z.string().regex(timeRegex).nullable().optional(),
});

const rescheduleActivitySchema = z.object({
  scheduledDate: z.string().regex(dateRegex),
  startTime: z.string().regex(timeRegex).nullable().optional(),
  endTime: z.string().regex(timeRegex).nullable().optional(),
});

@Controller('activities')
export class ActivitiesController {
  constructor(private readonly service: ActivitiesService) {}

  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(listActivitiesQuerySchema))
    query: z.infer<typeof listActivitiesQuerySchema>,
  ) {
    return this.service.list(user.id, query);
  }

  @Get(':id')
  async getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.service.getById(user.id, id);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createActivitySchema))
    body: z.infer<typeof createActivitySchema>,
  ) {
    return this.service.create(user.id, user.timezone, body);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateActivitySchema))
    body: z.infer<typeof updateActivitySchema>,
  ) {
    return this.service.update(user.id, user.timezone, id, body);
  }

  @Post(':id/reschedule')
  async reschedule(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(rescheduleActivitySchema))
    body: z.infer<typeof rescheduleActivitySchema>,
  ) {
    return this.service.reschedule(user.id, user.timezone, id, body);
  }

  @Post(':id/confirm')
  async confirm(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.service.confirm(user.id, id, 'APP');
  }

  @Post(':id/start')
  async start(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.service.start(user.id, id);
  }

  @Post(':id/complete')
  async complete(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.service.complete(user.id, id);
  }

  @Post(':id/cancel')
  async cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.service.cancel(user.id, id);
  }

  @Post(':id/reopen')
  async reopen(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.service.reopen(user.id, id);
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.service.remove(user.id, id);
  }
}
