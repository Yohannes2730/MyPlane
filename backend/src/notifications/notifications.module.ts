import { Module } from '@nestjs/common';
import { ActivitiesModule } from '../activities/activities.module';
import { PlansModule } from '../plans/plans.module';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

@Module({
  imports: [ActivitiesModule, PlansModule],
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
