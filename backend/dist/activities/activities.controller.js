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
exports.ActivitiesController = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const zod_validation_pipe_1 = require("../common/pipes/zod-validation.pipe");
const activities_service_1 = require("./activities.service");
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
const listActivitiesQuerySchema = zod_1.z.object({
    planId: zod_1.z.string().trim().optional(),
    status: zod_1.z.nativeEnum(client_1.ActivityStatus).optional(),
    dateFrom: zod_1.z.string().regex(dateRegex).optional(),
    dateTo: zod_1.z.string().regex(dateRegex).optional(),
    overdue: zod_1.z
        .enum(['true', 'false'])
        .optional()
        .transform((v) => v === 'true'),
    includeDisabled: zod_1.z
        .enum(['true', 'false'])
        .optional()
        .transform((v) => v === 'true'),
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(50),
});
const createActivitySchema = zod_1.z.object({
    planId: zod_1.z.string().trim().min(1),
    categoryId: zod_1.z.string().trim().optional(),
    goalId: zod_1.z.string().trim().optional(),
    title: zod_1.z.string().trim().min(1).max(200),
    description: zod_1.z.string().max(2000).optional(),
    scheduledDate: zod_1.z.string().regex(dateRegex),
    startTime: zod_1.z.string().regex(timeRegex).optional(),
    endTime: zod_1.z.string().regex(timeRegex).optional(),
    priority: zod_1.z.nativeEnum(client_1.PriorityLevel).optional(),
    remindersEnabled: zod_1.z.boolean().optional(),
    reminderMinutes: zod_1.z
        .array(zod_1.z.number().int().min(1).max(1440))
        .max(10)
        .optional(),
});
const updateActivitySchema = zod_1.z.object({
    title: zod_1.z.string().trim().min(1).max(200).optional(),
    description: zod_1.z.string().max(2000).nullable().optional(),
    categoryId: zod_1.z.string().trim().nullable().optional(),
    goalId: zod_1.z.string().trim().nullable().optional(),
    priority: zod_1.z.nativeEnum(client_1.PriorityLevel).optional(),
    remindersEnabled: zod_1.z.boolean().optional(),
    reminderMinutes: zod_1.z
        .array(zod_1.z.number().int().min(1).max(1440))
        .max(10)
        .optional(),
    scheduledDate: zod_1.z.string().regex(dateRegex).optional(),
    startTime: zod_1.z.string().regex(timeRegex).nullable().optional(),
    endTime: zod_1.z.string().regex(timeRegex).nullable().optional(),
});
const rescheduleActivitySchema = zod_1.z.object({
    scheduledDate: zod_1.z.string().regex(dateRegex),
    startTime: zod_1.z.string().regex(timeRegex).nullable().optional(),
    endTime: zod_1.z.string().regex(timeRegex).nullable().optional(),
});
let ActivitiesController = class ActivitiesController {
    service;
    constructor(service) {
        this.service = service;
    }
    async list(user, query) {
        return this.service.list(user.id, query);
    }
    async getById(user, id) {
        return this.service.getById(user.id, id);
    }
    async create(user, body) {
        return this.service.create(user.id, user.timezone, body);
    }
    async update(user, id, body) {
        return this.service.update(user.id, user.timezone, id, body);
    }
    async reschedule(user, id, body) {
        return this.service.reschedule(user.id, user.timezone, id, body);
    }
    async confirm(user, id) {
        return this.service.confirm(user.id, id, 'APP');
    }
    async start(user, id) {
        return this.service.start(user.id, id);
    }
    async complete(user, id) {
        return this.service.complete(user.id, id);
    }
    async cancel(user, id) {
        return this.service.cancel(user.id, id);
    }
    async reopen(user, id) {
        return this.service.reopen(user.id, id);
    }
    async remove(user, id) {
        return this.service.remove(user.id, id);
    }
};
exports.ActivitiesController = ActivitiesController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)(new zod_validation_pipe_1.ZodValidationPipe(listActivitiesQuerySchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ActivitiesController.prototype, "list", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ActivitiesController.prototype, "getById", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)(new zod_validation_pipe_1.ZodValidationPipe(createActivitySchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ActivitiesController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)(new zod_validation_pipe_1.ZodValidationPipe(updateActivitySchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], ActivitiesController.prototype, "update", null);
__decorate([
    (0, common_1.Post)(':id/reschedule'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)(new zod_validation_pipe_1.ZodValidationPipe(rescheduleActivitySchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], ActivitiesController.prototype, "reschedule", null);
__decorate([
    (0, common_1.Post)(':id/confirm'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ActivitiesController.prototype, "confirm", null);
__decorate([
    (0, common_1.Post)(':id/start'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ActivitiesController.prototype, "start", null);
__decorate([
    (0, common_1.Post)(':id/complete'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ActivitiesController.prototype, "complete", null);
__decorate([
    (0, common_1.Post)(':id/cancel'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ActivitiesController.prototype, "cancel", null);
__decorate([
    (0, common_1.Post)(':id/reopen'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ActivitiesController.prototype, "reopen", null);
__decorate([
    (0, common_1.Delete)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ActivitiesController.prototype, "remove", null);
exports.ActivitiesController = ActivitiesController = __decorate([
    (0, common_1.Controller)('activities'),
    __metadata("design:paramtypes", [activities_service_1.ActivitiesService])
], ActivitiesController);
//# sourceMappingURL=activities.controller.js.map