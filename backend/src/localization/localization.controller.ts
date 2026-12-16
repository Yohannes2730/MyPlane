import { Controller, Get } from '@nestjs/common';
import { Public } from '../common/decorators/auth.decorator';
import { LocalizationService } from './localization.service';

@Controller('locales')
export class LocalizationController {
  constructor(private readonly localizationService: LocalizationService) {}

  @Public()
  @Get()
  async listSupportedLanguages() {
    return this.localizationService.getSupportedLanguages(false);
  }
}
