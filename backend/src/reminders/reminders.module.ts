import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { BULLMQ_QUEUES } from '@myplane/shared';
import { RemindersController } from './reminders.controller';
import { RemindersService } from './reminders.service';

@Global()
@Module({
  imports: [
    BullModule.registerQueue(
      { name: BULLMQ_QUEUES.REMINDERS },
      { name: BULLMQ_QUEUES.ACTIVITY_DEADLINES },
    ),
  ],
  controllers: [RemindersController],
  providers: [RemindersService],
  exports: [RemindersService, BullModule],
})
export class RemindersModule {}
