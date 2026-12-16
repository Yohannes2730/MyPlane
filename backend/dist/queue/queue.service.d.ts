import type { Queue } from 'bullmq';
export declare class QueueService {
    private readonly remindersQueue;
    private readonly deadlinesQueue;
    constructor(remindersQueue: Queue, deadlinesQueue: Queue);
    getQueueStats(): Promise<{
        reminders: {
            [index: string]: number;
        };
        activityDeadlines: {
            [index: string]: number;
        };
    }>;
}
