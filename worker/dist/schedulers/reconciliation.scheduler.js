"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BULLMQ_QUEUES = exports.RECONCILE_INTERVAL_MS = void 0;
exports.reconcileDueWork = reconcileDueWork;
const shared_1 = require("@myplane/shared");
Object.defineProperty(exports, "BULLMQ_QUEUES", { enumerable: true, get: function () { return shared_1.BULLMQ_QUEUES; } });
const client_1 = require("@prisma/client");
/**
 * Safety-net reconciliation scheduler (NFR-002, NFR-004):
 * Runs periodically to catch any overdue activities or due pending reminders
 * that may have missed a queue trigger across restarts.
 */
async function reconcileDueWork(prisma, remindersQueue, deadlinesQueue) {
    const now = new Date();
    // 1. Overdue uncompleted activities -> enqueue immediate deadline evaluation
    const overdueActivities = await prisma.activity.findMany({
        where: {
            status: {
                in: [
                    client_1.ActivityStatus.PENDING,
                    client_1.ActivityStatus.CONFIRMED,
                    client_1.ActivityStatus.IN_PROGRESS,
                ],
            },
            deadlineAt: { lte: now },
        },
        select: { id: true, userId: true, deadlineAt: true },
        take: 100,
    });
    for (const act of overdueActivities) {
        const jobId = `deadline__${act.id}__${act.deadlineAt.getTime()}`;
        await deadlinesQueue.add('evaluate-activity-deadline', {
            activityId: act.id,
            userId: act.userId,
            deadlineAtIso: act.deadlineAt.toISOString(),
        }, {
            jobId,
            delay: 0,
            attempts: 3,
            backoff: { type: 'exponential', delay: 5000 },
            removeOnComplete: 500,
            removeOnFail: 500,
        });
    }
    // 2. Due pending reminders -> enqueue immediate reminder delivery
    const dueReminders = await prisma.reminder.findMany({
        where: {
            status: client_1.ReminderStatus.PENDING,
            scheduledFor: { lte: now },
        },
        select: { id: true, userId: true, dedupeKey: true, scheduledFor: true },
        take: 100,
    });
    for (const rem of dueReminders) {
        const jobId = `rem__${rem.dedupeKey.replace(/:/g, '__')}__${rem.scheduledFor.getTime()}`;
        await remindersQueue.add('send-reminder', { reminderId: rem.id, userId: rem.userId }, {
            jobId,
            delay: 0,
            attempts: 4,
            backoff: { type: 'exponential', delay: 10000 },
            removeOnComplete: 500,
            removeOnFail: 500,
        });
    }
}
exports.RECONCILE_INTERVAL_MS = 30_000;
