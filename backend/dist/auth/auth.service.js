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
var AuthService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const client_1 = require("@prisma/client");
const better_auth_1 = require("better-auth");
const prisma_1 = require("better-auth/adapters/prisma");
const node_1 = require("better-auth/node");
const plugins_1 = require("better-auth/plugins");
const prisma_service_1 = require("../database/prisma.service");
let AuthService = AuthService_1 = class AuthService {
    prisma;
    config;
    logger = new common_1.Logger(AuthService_1.name);
    auth;
    constructor(prisma, config) {
        this.prisma = prisma;
        this.config = config;
    }
    onModuleInit() {
        this.auth = this.buildAuth();
    }
    buildAuth() {
        const secret = this.config.getOrThrow('BETTER_AUTH_SECRET');
        const baseURL = this.config.get('BETTER_AUTH_URL') ?? 'http://localhost:3001';
        const appUrl = this.config.get('APP_URL') ?? 'http://localhost:3000';
        const corsOrigin = this.config.get('CORS_ORIGIN') ?? appUrl;
        const isProd = this.config.get('NODE_ENV') === 'production';
        const trustedOrigins = Array.from(new Set([appUrl, ...corsOrigin.split(',').map((s) => s.trim())].filter(Boolean)));
        return (0, better_auth_1.betterAuth)({
            database: (0, prisma_1.prismaAdapter)(this.prisma, { provider: 'postgresql' }),
            secret,
            baseURL,
            basePath: '/api/auth',
            trustedOrigins,
            emailAndPassword: {
                enabled: true,
                autoSignIn: true,
                minPasswordLength: 8,
                maxPasswordLength: 128,
            },
            session: {
                expiresIn: 60 * 60 * 24 * 7,
                updateAge: 60 * 60 * 24,
                cookieCache: {
                    enabled: false,
                },
            },
            advanced: {
                useSecureCookies: isProd,
                defaultCookieAttributes: {
                    httpOnly: true,
                    sameSite: 'lax',
                    path: '/',
                },
            },
            plugins: [(0, plugins_1.admin)()],
            databaseHooks: {
                user: {
                    create: {
                        after: async (user) => {
                            await this.ensureUserDefaults(user.id);
                            await this.prisma.auditEvent.create({
                                data: {
                                    userId: user.id,
                                    action: 'USER_REGISTERED',
                                    entityType: 'USER',
                                    entityId: user.id,
                                    metadata: { source: 'better_auth' },
                                },
                            });
                        },
                    },
                },
            },
        });
    }
    getInstance() {
        return this.auth;
    }
    async ensureUserDefaults(userId) {
        const existingProfile = await this.prisma.userProfile.findUnique({
            where: { userId },
            select: { locale: true, timezone: true },
        });
        if (existingProfile) {
            const prefCount = await this.prisma.planningTypePreference.count({
                where: { userId },
            });
            if (prefCount < 4) {
                await this.seedMissingPlanningPreferences(userId);
            }
            return existingProfile;
        }
        const profile = await this.prisma.userProfile.create({
            data: {
                userId,
                locale: 'en',
                timezone: 'UTC',
                onboardingCompleted: false,
            },
            select: { locale: true, timezone: true },
        });
        await this.seedMissingPlanningPreferences(userId);
        return profile;
    }
    async seedMissingPlanningPreferences(userId) {
        const types = [
            client_1.PlanningType.DAILY,
            client_1.PlanningType.WEEKLY,
            client_1.PlanningType.MONTHLY,
            client_1.PlanningType.ANNUAL,
        ];
        for (const planningType of types) {
            await this.prisma.planningTypePreference.upsert({
                where: { userId_planningType: { userId, planningType } },
                update: {},
                create: { userId, planningType, enabled: true },
            });
        }
    }
    async getSessionFromRequest(request) {
        const headers = (0, node_1.fromNodeHeaders)(request.headers);
        const result = await this.auth.api.getSession({ headers });
        if (!result || !result.user || !result.session) {
            return null;
        }
        const dbUser = await this.prisma.user.findUnique({
            where: { id: result.user.id },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                emailVerified: true,
                banned: true,
                banExpires: true,
            },
        });
        if (!dbUser) {
            return null;
        }
        if (dbUser.banned &&
            (!dbUser.banExpires || dbUser.banExpires.getTime() > Date.now())) {
            return null;
        }
        const profile = await this.ensureUserDefaults(dbUser.id);
        return {
            user: {
                id: dbUser.id,
                email: dbUser.email,
                name: dbUser.name,
                role: (dbUser.role ?? 'user').toLowerCase(),
                emailVerified: dbUser.emailVerified,
                locale: profile.locale,
                timezone: profile.timezone,
            },
            session: {
                id: result.session.id,
                token: result.session.token,
                expiresAt: new Date(result.session.expiresAt),
            },
        };
    }
    async handleFastifyRequest(request, reply) {
        try {
            const protoHeader = request.headers['x-forwarded-proto'];
            const protocol = (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader) ||
                request.protocol ||
                'http';
            const hostHeader = request.headers['x-forwarded-host'] ?? request.headers.host;
            const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader) ||
                'localhost:3001';
            const url = `${protocol}://${host}${request.url}`;
            const headers = (0, node_1.fromNodeHeaders)(request.headers);
            let body;
            if (request.method !== 'GET' &&
                request.method !== 'HEAD' &&
                request.body !== undefined &&
                request.body !== null) {
                body =
                    typeof request.body === 'string'
                        ? request.body
                        : JSON.stringify(request.body);
                if (!headers.has('content-type')) {
                    headers.set('content-type', 'application/json');
                }
            }
            const webRequest = new Request(url, {
                method: request.method,
                headers,
                body,
            });
            const response = await this.auth.handler(webRequest);
            reply.status(response.status);
            const setCookies = response.headers.getSetCookie?.() ?? [];
            if (setCookies.length > 0) {
                reply.header('set-cookie', setCookies);
            }
            response.headers.forEach((value, key) => {
                if (key.toLowerCase() === 'set-cookie')
                    return;
                reply.header(key, value);
            });
            const text = await response.text();
            return reply.send(text.length > 0 ? text : null);
        }
        catch (error) {
            this.logger.error('Better Auth handler error', error);
            return reply.status(500).send({
                statusCode: 500,
                code: 'AUTH_HANDLER_ERROR',
                message: 'Authentication service error',
            });
        }
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = AuthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], AuthService);
//# sourceMappingURL=auth.service.js.map