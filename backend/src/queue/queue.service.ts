import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { BULLMQ_QUEUES } from '@myplane/shared';
import type { Queue } from 'bullmq';

@Injectable()
export class QueueService {
  constructor(
    @InjectQueue(BULLMQ_QUEUES.REMINDERS)
    private readonly remindersQueue: Queue,
    @InjectQueue(BULLMQ_QUEUES.ACTIVITY_DEADLINES)
    private readonly deadlinesQueue: Queue,
  ) {}

  async getQueueStats() {
    const [remCounts, deadlineCounts] = await Promise.all([
      this.remindersQueue.getJobCounts(
        'waiting',
        'active',
        'delayed',
        'completed',
        'failed',
      ),
      this.deadlinesQueue.getJobCounts(
        'waiting',
        'active',
        'delayed',
        'completed',
        'failed',
      ),
    ]);

    return {
      reminders: remCounts,
      activityDeadlines: deadlineCounts,
    };
  }
}
