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
import { PlansService } from './plans.service';

const listPlansQuerySchema = z.object({
  planningType: z.nativeEnum(PlanningType).optional(),
  periodKey: z.string().trim().optional(),
  includeDisabled: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const createPlanSchema = z.object({
  planningType: z.nativeEnum(PlanningType),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional(),
  notes: z.string().max(5000).optional(),
  priorities: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
  periodKey: z.string().trim().min(4).max(20),
});

const updatePlanSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
  priorities: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
  periodKey: z.string().trim().min(4).max(20).optional(),
});

@Controller('plans')
export class PlansController {
  constructor(private readonly plansService: PlansService) {}

  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(listPlansQuerySchema))
    query: z.infer<typeof listPlansQuerySchema>,
  ) {
    return this.plansService.list(user.id, query);
  }

  @Get(':id')
  async getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.plansService.getById(user.id, id);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createPlanSchema))
    body: z.infer<typeof createPlanSchema>,
  ) {
    return this.plansService.create(user.id, user.timezone, body);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updatePlanSchema))
    body: z.infer<typeof updatePlanSchema>,
  ) {
    return this.plansService.update(user.id, user.timezone, id, body);
  }

  @Post(':id/confirm')
  async confirm(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.plansService.confirm(user.id, id, 'APP');
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.plansService.remove(user.id, id);
  }
}
