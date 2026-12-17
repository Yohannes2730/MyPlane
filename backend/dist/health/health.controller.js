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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HealthController = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const ioredis_1 = __importDefault(require("ioredis"));
const auth_decorator_1 = require("../common/decorators/auth.decorator");
const prisma_service_1 = require("../database/prisma.service");
let HealthController = class HealthController {
    prisma;
    config;
    constructor(prisma, config) {
        this.prisma = prisma;
        this.config = config;
    }
    async check() {
        let db = 'down';
        let redis = 'down';
        try {
            await this.prisma.$queryRaw `SELECT 1`;
            db = 'up';
        }
        catch {
            db = 'down';
        }
        const client = new ioredis_1.default({
            host: this.config.get('REDIS_HOST') ?? '127.0.0.1',
            port: this.config.get('REDIS_PORT') ?? 6379,
            password: this.config.get('REDIS_PASSWORD') || undefined,
            maxRetriesPerRequest: 1,
            connectTimeout: 2000,
            lazyConnect: true,
        });
        try {
            await client.connect();
            const pong = await client.ping();
            if (pong === 'PONG') {
                redis = 'up';
            }
        }
        catch {
            redis = 'down';
        }
        finally {
            client.disconnect();
        }
        return {
            status: db === 'up' && redis === 'up' ? 'ok' : 'degraded',
            services: { db, redis },
            timestamp: new Date().toISOString(),
        };
    }
};
exports.HealthController = HealthController;
__decorate([
    (0, auth_decorator_1.Public)(),
    (0, common_1.Get)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HealthController.prototype, "check", null);
exports.HealthController = HealthController = __decorate([
    (0, common_1.Controller)('health'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], HealthController);
//# sourceMappingURL=health.controller.js.map