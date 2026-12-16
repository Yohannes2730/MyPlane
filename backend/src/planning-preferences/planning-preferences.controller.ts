import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { PlanningType } from '@prisma/client';
import { z } from 'zod';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PlanningPreferencesService } from './planning-preferences.service';

const updatePrefsSchema = z.object({
  preferences: z
    .array(
      z.object({
        planningType: z.nativeEnum(PlanningType),
        enabled: z.boolean(),
      }),
    )
    .min(1),
});

const typeParamSchema = z.nativeEnum(PlanningType);

@Controller('planning-preferences')
export class PlanningPreferencesController {
  constructor(private readonly service: PlanningPreferencesService) {}

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser) {
    return this.service.listPreferences(user.id);
  }

  @Put()
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updatePrefsSchema))
    body: z.infer<typeof updatePrefsSchema>,
  ) {
    return this.service.updatePreferences(user.id, body.preferences);
  }

  @Get(':type/preserved')
  async preserved(
    @CurrentUser() user: AuthenticatedUser,
    @Param('type', new ZodValidationPipe(typeParamSchema))
    planningType: PlanningType,
  ) {
    return this.service.getPreservedData(user.id, planningType);
  }
}
