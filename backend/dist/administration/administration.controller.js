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
exports.AdministrationController = void 0;
const common_1 = require("@nestjs/common");
const zod_1 = require("zod");
const auth_decorator_1 = require("../common/decorators/auth.decorator");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const zod_validation_pipe_1 = require("../common/pipes/zod-validation.pipe");
const administration_service_1 = require("./administration.service");
const paginationSchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(25),
});
const updateUserSchema = zod_1.z.object({
    role: zod_1.z.enum(['user', 'admin']).optional(),
    banned: zod_1.z.boolean().optional(),
    banReason: zod_1.z.string().max(300).nullable().optional(),
});
const addLanguageSchema = zod_1.z.object({
    code: zod_1.z.string().trim().min(2).max(16),
    name: zod_1.z.string().trim().min(1).max(80),
    nativeName: zod_1.z.string().trim().min(1).max(80),
    enabled: zod_1.z.boolean().optional(),
});
const updateLanguageSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1).max(80).optional(),
    nativeName: zod_1.z.string().trim().min(1).max(80).optional(),
    enabled: zod_1.z.boolean().optional(),
});
let AdministrationController = class AdministrationController {
    service;
    constructor(service) {
        this.service = service;
    }
    async overview() {
        return this.service.getPlatformOverview();
    }
    async users(query) {
        return this.service.listUsers(query.page, query.limit);
    }
    async updateUser(actor, targetUserId, body) {
        return this.service.updateUserAccount(actor.id, targetUserId, body);
    }
    async languages() {
        return this.service.listLanguages();
    }
    async addLanguage(body) {
        return this.service.addLanguage(body);
    }
    async updateLanguage(code, body) {
        return this.service.updateLanguage(code, body);
    }
    async auditEvents(limit) {
        return this.service.listAuditEvents(limit ? Number(limit) : 50);
    }
};
exports.AdministrationController = AdministrationController;
__decorate([
    (0, common_1.Get)('overview'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdministrationController.prototype, "overview", null);
__decorate([
    (0, common_1.Get)('users'),
    __param(0, (0, common_1.Query)(new zod_validation_pipe_1.ZodValidationPipe(paginationSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AdministrationController.prototype, "users", null);
__decorate([
    (0, common_1.Patch)('users/:id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)(new zod_validation_pipe_1.ZodValidationPipe(updateUserSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], AdministrationController.prototype, "updateUser", null);
__decorate([
    (0, common_1.Get)('languages'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdministrationController.prototype, "languages", null);
__decorate([
    (0, common_1.Post)('languages'),
    __param(0, (0, common_1.Body)(new zod_validation_pipe_1.ZodValidationPipe(addLanguageSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AdministrationController.prototype, "addLanguage", null);
__decorate([
    (0, common_1.Patch)('languages/:code'),
    __param(0, (0, common_1.Param)('code')),
    __param(1, (0, common_1.Body)(new zod_validation_pipe_1.ZodValidationPipe(updateLanguageSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], AdministrationController.prototype, "updateLanguage", null);
__decorate([
    (0, common_1.Get)('audit-events'),
    __param(0, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdministrationController.prototype, "auditEvents", null);
exports.AdministrationController = AdministrationController = __decorate([
    (0, auth_decorator_1.Roles)('admin'),
    (0, common_1.Controller)('admin'),
    __metadata("design:paramtypes", [administration_service_1.AdministrationService])
], AdministrationController);
//# sourceMappingURL=administration.controller.js.map