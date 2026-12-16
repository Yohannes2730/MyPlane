import { Controller, Get } from '@nestjs/common';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { LocalizationService } from '../localization/localization.service';
import { PlanningPreferencesService } from '../planning-preferences/planning-preferences.service';
import { ProfilesService } from '../profiles/profiles.service';

@Controller('settings')
export class SettingsController {
  constructor(
    private readonly profilesService: ProfilesService,
    private readonly planningPreferencesService: PlanningPreferencesService,
    private readonly localizationService: LocalizationService,
  ) {}

  @Get()
  async getAllSettings(@CurrentUser() user: AuthenticatedUser) {
    const [profile, planningPreferences, supportedLanguages] =
      await Promise.all([
        this.profilesService.getMyProfile(user.id),
        this.planningPreferencesService.listPreferences(user.id),
        this.localizationService.getSupportedLanguages(false),
      ]);

    return {
      profile,
      planningPreferences,
      supportedLanguages,
    };
  }
}
