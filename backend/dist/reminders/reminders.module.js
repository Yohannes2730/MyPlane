"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RemindersModule = void 0;
const bullmq_1 = require("@nestjs/bullmq");
const common_1 = require("@nestjs/common");
const shared_1 = require("@myplane/shared");
const reminders_controller_1 = require("./reminders.controller");
const reminders_service_1 = require("./reminders.service");
let RemindersModule = class RemindersModule {
};
exports.RemindersModule = RemindersModule;
exports.RemindersModule = RemindersModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        imports: [
            bullmq_1.BullModule.registerQueue({ name: shared_1.BULLMQ_QUEUES.REMINDERS }, { name: shared_1.BULLMQ_QUEUES.ACTIVITY_DEADLINES }),
        ],
        controllers: [reminders_controller_1.RemindersController],
        providers: [reminders_service_1.RemindersService],
        exports: [reminders_service_1.RemindersService, bullmq_1.BullModule],
    })
], RemindersModule);
//# sourceMappingURL=reminders.module.js.map