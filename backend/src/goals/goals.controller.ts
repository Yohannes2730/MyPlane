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
import { PlanningType } from '@prisma/client';
import { z } from 'zod';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { GoalsService } from './goals.service';

const listGoalsQuerySchema = z.object({
  planningType: z.nativeEnum(PlanningType).optional(),
  planId: z.string().trim().optional(),
  completed: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
});

const createGoalSchema = z.object({
  planId: z.string().trim().optional(),
  planningType: z.nativeEnum(PlanningType),
  parentGoalId: z.string().trim().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional(),
  targetValue: z.number().positive().optional(),
  currentValue: z.number().min(0).optional(),
  unit: z.string().trim().max(40).optional(),
});

const updateGoalSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  parentGoalId: z.string().trim().nullable().optional(),
  targetValue: z.number().positive().nullable().optional(),
  currentValue: z.number().min(0).nullable().optional(),
  unit: z.string().trim().max(40).nullable().optional(),
  completed: z.boolean().optional(),
});

@Controller('goals')
export class GoalsController {
  constructor(private readonly goalsService: GoalsService) {}

  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(listGoalsQuerySchema))
    query: z.infer<typeof listGoalsQuerySchema>,
  ) {
    return this.goalsService.list(user.id, query);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createGoalSchema))
    body: z.infer<typeof createGoalSchema>,
  ) {
    return this.goalsService.create(user.id, body);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateGoalSchema))
    body: z.infer<typeof updateGoalSchema>,
  ) {
    return this.goalsService.update(user.id, id, body);
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.goalsService.remove(user.id, id);
  }
}
