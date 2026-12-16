"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueueService = void 0;
const bullmq_1 = require("@nestjs/bullmq");
const common_1 = require("@nestjs/common");
const shared_1 = require("@myplane/shared");
let QueueService = class QueueService {
    remindersQueue;
    deadlinesQueue;
    constructor(remindersQueue, deadlinesQueue) {
        this.remindersQueue = remindersQueue;
        this.deadlinesQueue = deadlinesQueue;
    }
    async getQueueStats() {
        const [remCounts, deadlineCounts] = await Promise.all([
            this.remindersQueue.getJobCounts('waiting', 'active', 'delayed', 'completed', 'failed'),
            this.deadlinesQueue.getJobCounts('waiting', 'active', 'delayed', 'completed', 'failed'),
        ]);
        return {
            reminders: remCounts,
            activityDeadlines: deadlineCounts,
        };
    }
};
exports.QueueService = QueueService;
exports.QueueService = QueueService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, bullmq_1.InjectQueue)(shared_1.BULLMQ_QUEUES.REMINDERS)),
    __param(1, (0, bullmq_1.InjectQueue)(shared_1.BULLMQ_QUEUES.ACTIVITY_DEADLINES)),
    __metadata("design:paramtypes", [Function, Function])
], QueueService);
//# sourceMappingURL=queue.service.js.map