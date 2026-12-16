import { Controller, Get } from '@nestjs/common';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { ProfilesService } from '../profiles/profiles.service';

@Controller('users')
export class UsersController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get('me')
  async me(@CurrentUser() user: AuthenticatedUser) {
    return this.profilesService.getMyProfile(user.id);
  }
}
