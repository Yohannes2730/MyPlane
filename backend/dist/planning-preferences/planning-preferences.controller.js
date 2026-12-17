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
exports.PlanningPreferencesController = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const zod_validation_pipe_1 = require("../common/pipes/zod-validation.pipe");
const planning_preferences_service_1 = require("./planning-preferences.service");
const updatePrefsSchema = zod_1.z.object({
    preferences: zod_1.z
        .array(zod_1.z.object({
        planningType: zod_1.z.nativeEnum(client_1.PlanningType),
        enabled: zod_1.z.boolean(),
    }))
        .min(1),
});
const typeParamSchema = zod_1.z.nativeEnum(client_1.PlanningType);
let PlanningPreferencesController = class PlanningPreferencesController {
    service;
    constructor(service) {
        this.service = service;
    }
    async list(user) {
        return this.service.listPreferences(user.id);
    }
    async update(user, body) {
        return this.service.updatePreferences(user.id, body.preferences);
    }
    async preserved(user, planningType) {
        return this.service.getPreservedData(user.id, planningType);
    }
};
exports.PlanningPreferencesController = PlanningPreferencesController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PlanningPreferencesController.prototype, "list", null);
__decorate([
    (0, common_1.Put)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)(new zod_validation_pipe_1.ZodValidationPipe(updatePrefsSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], PlanningPreferencesController.prototype, "update", null);
__decorate([
    (0, common_1.Get)(':type/preserved'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('type', new zod_validation_pipe_1.ZodValidationPipe(typeParamSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], PlanningPreferencesController.prototype, "preserved", null);
exports.PlanningPreferencesController = PlanningPreferencesController = __decorate([
    (0, common_1.Controller)('planning-preferences'),
    __metadata("design:paramtypes", [planning_preferences_service_1.PlanningPreferencesService])
], PlanningPreferencesController);
//# sourceMappingURL=planning-preferences.controller.js.map