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
var RedisService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedisService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const ioredis_1 = __importDefault(require("ioredis"));
let RedisService = RedisService_1 = class RedisService {
    config;
    logger = new common_1.Logger(RedisService_1.name);
    client;
    constructor(config) {
        this.config = config;
    }
    onModuleInit() {
        this.client = new ioredis_1.default({
            host: this.config.get('REDIS_HOST') ?? '127.0.0.1',
            port: this.config.get('REDIS_PORT') ?? 6379,
            password: this.config.get('REDIS_PASSWORD') || undefined,
            maxRetriesPerRequest: 2,
            lazyConnect: true,
        });
        this.client.on('error', (err) => {
            this.logger.warn(`Redis client error: ${err.message}`);
        });
    }
    async ping() {
        try {
            if (this.client.status === 'wait') {
                await this.client.connect();
            }
            const res = await this.client.ping();
            return res === 'PONG';
        }
        catch {
            return false;
        }
    }
    getClient() {
        return this.client;
    }
    async onModuleDestroy() {
        if (this.client) {
            await this.client.quit().catch(() => this.client.disconnect());
        }
    }
};
exports.RedisService = RedisService;
exports.RedisService = RedisService = RedisService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], RedisService);
//# sourceMappingURL=redis.service.js.map