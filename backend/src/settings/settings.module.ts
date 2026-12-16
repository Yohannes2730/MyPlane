import { Module } from '@nestjs/common';
import { PlanningPreferencesModule } from '../planning-preferences/planning-preferences.module';
import { ProfilesModule } from '../profiles/profiles.module';
import { SettingsController } from './settings.controller';

@Module({
  imports: [ProfilesModule, PlanningPreferencesModule],
  controllers: [SettingsController],
})
export class SettingsModule {}
