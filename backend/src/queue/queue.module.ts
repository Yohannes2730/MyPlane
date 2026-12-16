import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { BULLMQ_QUEUES } from '@myplane/shared';
import { QueueService } from './queue.service';

@Global()
@Module({
  imports: [
    BullModule.registerQueue(
      { name: BULLMQ_QUEUES.REMINDERS },
      { name: BULLMQ_QUEUES.ACTIVITY_DEADLINES },
    ),
  ],
  providers: [QueueService],
  exports: [QueueService, BullModule],
})
export class QueueModule {}
