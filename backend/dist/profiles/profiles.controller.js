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
exports.ProfilesController = void 0;
const common_1 = require("@nestjs/common");
const zod_1 = require("zod");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const zod_validation_pipe_1 = require("../common/pipes/zod-validation.pipe");
const profiles_service_1 = require("./profiles.service");
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
const updateProfileSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1).max(100).optional(),
    locale: zod_1.z.string().trim().min(2).max(16).optional(),
    timezone: zod_1.z.string().trim().min(1).max(100).optional(),
    onboardingCompleted: zod_1.z.boolean().optional(),
});
const updateNotificationSettingsSchema = zod_1.z.object({
    inAppNotifications: zod_1.z.boolean().optional(),
    pushNotifications: zod_1.z.boolean().optional(),
    emailNotifications: zod_1.z.boolean().optional(),
    dailyRemindersEnabled: zod_1.z.boolean().optional(),
    dailyReminderMinutes: zod_1.z
        .array(zod_1.z.number().int().min(1).max(1440))
        .max(10)
        .optional(),
    weeklyRemindersEnabled: zod_1.z.boolean().optional(),
    weeklyPrepTime: zod_1.z.string().regex(timeRegex).optional(),
    weeklyStartTime: zod_1.z.string().regex(timeRegex).optional(),
    monthlyRemindersEnabled: zod_1.z.boolean().optional(),
    monthlyPrepDays: zod_1.z.array(zod_1.z.number().int().min(1).max(28)).max(10).optional(),
    monthlyPrepTime: zod_1.z.string().regex(timeRegex).optional(),
    monthlyStartTime: zod_1.z.string().regex(timeRegex).optional(),
    annualRemindersEnabled: zod_1.z.boolean().optional(),
    annualPrepMonths: zod_1.z.number().int().min(0).max(6).optional(),
    annualPrepDays: zod_1.z.array(zod_1.z.number().int().min(1).max(30)).max(10).optional(),
    annualPrepTime: zod_1.z.string().regex(timeRegex).optional(),
    annualStartTime: zod_1.z.string().regex(timeRegex).optional(),
});
let ProfilesController = class ProfilesController {
    profilesService;
    constructor(profilesService) {
        this.profilesService = profilesService;
    }
    async getProfile(user) {
        return this.profilesService.getMyProfile(user.id);
    }
    async updateProfile(user, body) {
        return this.profilesService.updateMyProfile(user.id, body);
    }
    async updateNotificationSettings(user, body) {
        return this.profilesService.updateNotificationSettings(user.id, body);
    }
    async deleteProfile(user) {
        return this.profilesService.deleteMyAccount(user.id);
    }
};
exports.ProfilesController = ProfilesController;
__decorate([
    (0, common_1.Get)('profile'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ProfilesController.prototype, "getProfile", null);
__decorate([
    (0, common_1.Patch)('profile'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)(new zod_validation_pipe_1.ZodValidationPipe(updateProfileSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ProfilesController.prototype, "updateProfile", null);
__decorate([
    (0, common_1.Patch)('settings/notifications'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)(new zod_validation_pipe_1.ZodValidationPipe(updateNotificationSettingsSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ProfilesController.prototype, "updateNotificationSettings", null);
__decorate([
    (0, common_1.Delete)('profile'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ProfilesController.prototype, "deleteProfile", null);
exports.ProfilesController = ProfilesController = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [profiles_service_1.ProfilesService])
], ProfilesController);
//# sourceMappingURL=profiles.controller.js.map