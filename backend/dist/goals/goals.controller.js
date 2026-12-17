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
exports.GoalsController = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const zod_validation_pipe_1 = require("../common/pipes/zod-validation.pipe");
const goals_service_1 = require("./goals.service");
const listGoalsQuerySchema = zod_1.z.object({
    planningType: zod_1.z.nativeEnum(client_1.PlanningType).optional(),
    planId: zod_1.z.string().trim().optional(),
    completed: zod_1.z
        .enum(['true', 'false'])
        .optional()
        .transform((v) => (v === undefined ? undefined : v === 'true')),
});
const createGoalSchema = zod_1.z.object({
    planId: zod_1.z.string().trim().optional(),
    planningType: zod_1.z.nativeEnum(client_1.PlanningType),
    parentGoalId: zod_1.z.string().trim().optional(),
    title: zod_1.z.string().trim().min(1).max(200),
    description: zod_1.z.string().max(2000).optional(),
    targetValue: zod_1.z.number().positive().optional(),
    currentValue: zod_1.z.number().min(0).optional(),
    unit: zod_1.z.string().trim().max(40).optional(),
});
const updateGoalSchema = zod_1.z.object({
    title: zod_1.z.string().trim().min(1).max(200).optional(),
    description: zod_1.z.string().max(2000).nullable().optional(),
    parentGoalId: zod_1.z.string().trim().nullable().optional(),
    targetValue: zod_1.z.number().positive().nullable().optional(),
    currentValue: zod_1.z.number().min(0).nullable().optional(),
    unit: zod_1.z.string().trim().max(40).nullable().optional(),
    completed: zod_1.z.boolean().optional(),
});
let GoalsController = class GoalsController {
    goalsService;
    constructor(goalsService) {
        this.goalsService = goalsService;
    }
    async list(user, query) {
        return this.goalsService.list(user.id, query);
    }
    async create(user, body) {
        return this.goalsService.create(user.id, body);
    }
    async update(user, id, body) {
        return this.goalsService.update(user.id, id, body);
    }
    async remove(user, id) {
        return this.goalsService.remove(user.id, id);
    }
};
exports.GoalsController = GoalsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)(new zod_validation_pipe_1.ZodValidationPipe(listGoalsQuerySchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], GoalsController.prototype, "list", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)(new zod_validation_pipe_1.ZodValidationPipe(createGoalSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], GoalsController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)(new zod_validation_pipe_1.ZodValidationPipe(updateGoalSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], GoalsController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], GoalsController.prototype, "remove", null);
exports.GoalsController = GoalsController = __decorate([
    (0, common_1.Controller)('goals'),
    __metadata("design:paramtypes", [goals_service_1.GoalsService])
], GoalsController);
//# sourceMappingURL=goals.controller.js.map