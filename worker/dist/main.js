"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const shared_1 = require("@myplane/shared");
const client_1 = require("@prisma/client");
const bullmq_1 = require("bullmq");
const env_1 = require("./config/env");
const delivery_service_1 = require("./jobs/delivery.service");
const activity_deadlines_processor_1 = require("./processors/activity-deadlines.processor");
const reminders_processor_1 = require("./processors/reminders.processor");
const queues_1 = require("./queues/queues");
const reconciliation_scheduler_1 = require("./schedulers/reconciliation.scheduler");
async function bootstrap() {
    const env = (0, env_1.loadWorkerEnv)();
    const prisma = new client_1.PrismaClient();
    await prisma.$connect();
    const connection = (0, queues_1.buildRedisConnection)(env);
    const deliveryService = new delivery_service_1.NotificationDeliveryService(prisma, env);
    const remindersQueue = new bullmq_1.Queue(shared_1.BULLMQ_QUEUES.REMINDERS, {
        connection,
    });
    const deadlinesQueue = new bullmq_1.Queue(shared_1.BULLMQ_QUEUES.ACTIVITY_DEADLINES, { connection });
    const remindersWorker = new bullmq_1.Worker(shared_1.BULLMQ_QUEUES.REMINDERS, async (job) => (0, reminders_processor_1.processReminderJob)(prisma, deliveryService, job), { connection, concurrency: 5 });
    const deadlinesWorker = new bullmq_1.Worker(shared_1.BULLMQ_QUEUES.ACTIVITY_DEADLINES, async (job) => (0, activity_deadlines_processor_1.processActivityDeadlineJob)(prisma, deliveryService, job), { connection, concurrency: 5 });
    remindersWorker.on('failed', (job, err) => {
        console.error(`[Worker] Reminder job ${job?.id ?? 'unknown'} failed (attempt ${job?.attemptsMade ?? 0}): ${err.message}`);
    });
    deadlinesWorker.on('failed', (job, err) => {
        console.error(`[Worker] Deadline job ${job?.id ?? 'unknown'} failed (attempt ${job?.attemptsMade ?? 0}): ${err.message}`);
    });
    // Initial reconciliation + periodic sweep
    await (0, reconciliation_scheduler_1.reconcileDueWork)(prisma, remindersQueue, deadlinesQueue);
    const timer = setInterval(() => {
        void (0, reconciliation_scheduler_1.reconcileDueWork)(prisma, remindersQueue, deadlinesQueue).catch((err) => {
            console.error('[Worker] Reconciliation error:', err);
        });
    }, reconciliation_scheduler_1.RECONCILE_INTERVAL_MS);
    console.log('[Worker] MyPlane BullMQ worker started and listening');
    const shutdown = async (signal) => {
        console.log(`[Worker] Received ${signal}, shutting down gracefully...`);
        clearInterval(timer);
        await Promise.all([
            remindersWorker.close(),
            deadlinesWorker.close(),
            remindersQueue.close(),
            deadlinesQueue.close(),
        ]);
        await prisma.$disconnect();
        process.exit(0);
    };
    process.on('SIGINT', () => void shutdown('SIGINT'));
    process.on('SIGTERM', () => void shutdown('SIGTERM'));
}
void bootstrap().catch((error) => {
    console.error('[Worker] Fatal startup error:', error);
    process.exit(1);
});
