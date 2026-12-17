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
exports.SettingsController = void 0;
const common_1 = require("@nestjs/common");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const localization_service_1 = require("../localization/localization.service");
const planning_preferences_service_1 = require("../planning-preferences/planning-preferences.service");
const profiles_service_1 = require("../profiles/profiles.service");
let SettingsController = class SettingsController {
    profilesService;
    planningPreferencesService;
    localizationService;
    constructor(profilesService, planningPreferencesService, localizationService) {
        this.profilesService = profilesService;
        this.planningPreferencesService = planningPreferencesService;
        this.localizationService = localizationService;
    }
    async getAllSettings(user) {
        const [profile, planningPreferences, supportedLanguages] = await Promise.all([
            this.profilesService.getMyProfile(user.id),
            this.planningPreferencesService.listPreferences(user.id),
            this.localizationService.getSupportedLanguages(false),
        ]);
        return {
            profile,
            planningPreferences,
            supportedLanguages,
        };
    }
};
exports.SettingsController = SettingsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SettingsController.prototype, "getAllSettings", null);
exports.SettingsController = SettingsController = __decorate([
    (0, common_1.Controller)('settings'),
    __metadata("design:paramtypes", [profiles_service_1.ProfilesService,
        planning_preferences_service_1.PlanningPreferencesService,
        localization_service_1.LocalizationService])
], SettingsController);
//# sourceMappingURL=settings.controller.js.map