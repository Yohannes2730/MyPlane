import { Controller, Get, Query } from '@nestjs/common';
import { PlanningType } from '@prisma/client';
import { z } from 'zod';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ProgressService } from './progress.service';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const progressQuerySchema = z.object({
  dateFrom: z.string().regex(dateRegex).optional(),
  dateTo: z.string().regex(dateRegex).optional(),
  planningType: z.nativeEnum(PlanningType).optional(),
  includeDisabled: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

@Controller('progress')
export class ProgressController {
  constructor(private readonly service: ProgressService) {}

  @Get()
  async getProgress(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(progressQuerySchema))
    query: z.infer<typeof progressQuerySchema>,
  ) {
    return this.service.getSummary(user.id, user.timezone, query);
  }
}
