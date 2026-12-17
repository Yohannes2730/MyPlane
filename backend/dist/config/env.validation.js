"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.envSchema = void 0;
exports.validateEnv = validateEnv;
const zod_1 = require("zod");
exports.envSchema = zod_1.z.object({
    NODE_ENV: zod_1.z
        .enum(['development', 'test', 'production'])
        .default('development'),
    API_PORT: zod_1.z.coerce.number().int().positive().default(3001),
    DATABASE_URL: zod_1.z.string().min(1, 'DATABASE_URL is required'),
    REDIS_HOST: zod_1.z.string().default('127.0.0.1'),
    REDIS_PORT: zod_1.z.coerce.number().int().positive().default(6379),
    REDIS_PASSWORD: zod_1.z.string().optional().default(''),
    BETTER_AUTH_SECRET: zod_1.z
        .string()
        .min(16, 'BETTER_AUTH_SECRET must be at least 16 characters'),
    BETTER_AUTH_URL: zod_1.z.string().url().default('http://localhost:3001'),
    APP_URL: zod_1.z.string().url().default('http://localhost:3000'),
    CORS_ORIGIN: zod_1.z.string().default('http://localhost:3000'),
    VAPID_SUBJECT: zod_1.z.string().default('mailto:admin@myplane.local'),
    VAPID_PUBLIC_KEY: zod_1.z.string().optional().default(''),
    VAPID_PRIVATE_KEY: zod_1.z.string().optional().default(''),
    SMTP_HOST: zod_1.z.string().optional().default(''),
    SMTP_PORT: zod_1.z.coerce.number().int().positive().default(587),
    SMTP_SECURE: zod_1.z
        .string()
        .optional()
        .transform((v) => v === 'true'),
    SMTP_USER: zod_1.z.string().optional().default(''),
    SMTP_PASS: zod_1.z.string().optional().default(''),
    SMTP_FROM: zod_1.z.string().default('MyPlane <noreply@myplane.local>'),
});
function validateEnv(config) {
    const parsed = exports.envSchema.safeParse(config);
    if (!parsed.success) {
        const errors = parsed.error.issues
            .map((i) => `${i.path.join('.')}: ${i.message}`)
            .join('; ');
        throw new Error(`Invalid environment configuration: ${errors}`);
    }
    return parsed.data;
}
//# sourceMappingURL=env.validation.js.map