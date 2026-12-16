import { Module } from '@nestjs/common';
import { PlanningPreferencesController } from './planning-preferences.controller';
import { PlanningPreferencesService } from './planning-preferences.service';

@Module({
  controllers: [PlanningPreferencesController],
  providers: [PlanningPreferencesService],
  exports: [PlanningPreferencesService],
})
export class PlanningPreferencesModule {}
