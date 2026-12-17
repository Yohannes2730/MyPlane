"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const bullmq_1 = require("@nestjs/bullmq");
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const core_1 = require("@nestjs/core");
const throttler_1 = require("@nestjs/throttler");
const activities_module_1 = require("./activities/activities.module");
const administration_module_1 = require("./administration/administration.module");
const auth_module_1 = require("./auth/auth.module");
const calendar_module_1 = require("./calendar/calendar.module");
const categories_module_1 = require("./categories/categories.module");
const auth_guard_1 = require("./common/guards/auth.guard");
const roles_guard_1 = require("./common/guards/roles.guard");
const logging_interceptor_1 = require("./common/interceptors/logging.interceptor");
const env_validation_1 = require("./config/env.validation");
const dashboard_module_1 = require("./dashboard/dashboard.module");
const database_module_1 = require("./database/database.module");
const goals_module_1 = require("./goals/goals.module");
const health_controller_1 = require("./health/health.controller");
const localization_module_1 = require("./localization/localization.module");
const notifications_module_1 = require("./notifications/notifications.module");
const planning_preferences_module_1 = require("./planning-preferences/planning-preferences.module");
const plans_module_1 = require("./plans/plans.module");
const profiles_module_1 = require("./profiles/profiles.module");
const progress_module_1 = require("./progress/progress.module");
const queue_module_1 = require("./queue/queue.module");
const redis_module_1 = require("./redis/redis.module");
const reminders_module_1 = require("./reminders/reminders.module");
const settings_module_1 = require("./settings/settings.module");
const users_module_1 = require("./users/users.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                validate: env_validation_1.validateEnv,
                envFilePath: ['.env', '../.env'],
            }),
            bullmq_1.BullModule.forRootAsync({
                inject: [config_1.ConfigService],
                useFactory: (config) => ({
                    connection: {
                        host: config.get('REDIS_HOST') ?? '127.0.0.1',
                        port: config.get('REDIS_PORT') ?? 6379,
                        password: config.get('REDIS_PASSWORD') || undefined,
                    },
                }),
            }),
            throttler_1.ThrottlerModule.forRoot([
                {
                    ttl: 60_000,
                    limit: 120,
                },
            ]),
            database_module_1.DatabaseModule,
            redis_module_1.RedisModule,
            queue_module_1.QueueModule,
            auth_module_1.AuthModule,
            localization_module_1.LocalizationModule,
            reminders_module_1.RemindersModule,
            users_module_1.UsersModule,
            profiles_module_1.ProfilesModule,
            planning_preferences_module_1.PlanningPreferencesModule,
            categories_module_1.CategoriesModule,
            plans_module_1.PlansModule,
            goals_module_1.GoalsModule,
            activities_module_1.ActivitiesModule,
            notifications_module_1.NotificationsModule,
            calendar_module_1.CalendarModule,
            progress_module_1.ProgressModule,
            dashboard_module_1.DashboardModule,
            settings_module_1.SettingsModule,
            administration_module_1.AdministrationModule,
        ],
        controllers: [health_controller_1.HealthController],
        providers: [
            {
                provide: core_1.APP_INTERCEPTOR,
                useClass: logging_interceptor_1.LoggingInterceptor,
            },
            {
                provide: core_1.APP_GUARD,
                useClass: throttler_1.ThrottlerGuard,
            },
            {
                provide: core_1.APP_GUARD,
                useClass: auth_guard_1.AuthGuard,
            },
            {
                provide: core_1.APP_GUARD,
                useClass: roles_guard_1.RolesGuard,
            },
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map