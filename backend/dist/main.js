"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const core_1 = require("@nestjs/core");
const platform_fastify_1 = require("@nestjs/platform-fastify");
const app_module_1 = require("./app.module");
const auth_service_1 = require("./auth/auth.service");
const http_exception_filter_1 = require("./common/filters/http-exception.filter");
async function bootstrap() {
    const logger = new common_1.Logger('Bootstrap');
    const app = await core_1.NestFactory.create(app_module_1.AppModule, new platform_fastify_1.FastifyAdapter({
        trustProxy: true,
    }));
    const config = app.get(config_1.ConfigService);
    const authService = app.get(auth_service_1.AuthService);
    const corsOrigin = config.get('CORS_ORIGIN') ?? 'http://localhost:3000';
    const allowedOrigins = corsOrigin
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);
    app.enableCors({
        origin: allowedOrigins,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    });
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new http_exception_filter_1.AllExceptionsFilter());
    const fastify = app.getHttpAdapter().getInstance();
    fastify.all('/api/auth/*', async (request, reply) => {
        return authService.handleFastifyRequest(request, reply);
    });
    app.enableShutdownHooks();
    const port = config.get('API_PORT') ?? 3001;
    await app.listen(port, '0.0.0.0');
    logger.log(`MyPlane API listening on http://0.0.0.0:${port}`);
}
void bootstrap();
//# sourceMappingURL=main.js.map