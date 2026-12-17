import { z } from 'zod';
export declare const envSchema: z.ZodObject<{
    NODE_ENV: z.ZodDefault<z.ZodEnum<{
        production: "production";
        development: "development";
        test: "test";
    }>>;
    API_PORT: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    DATABASE_URL: z.ZodString;
    REDIS_HOST: z.ZodDefault<z.ZodString>;
    REDIS_PORT: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    REDIS_PASSWORD: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    BETTER_AUTH_SECRET: z.ZodString;
    BETTER_AUTH_URL: z.ZodDefault<z.ZodString>;
    APP_URL: z.ZodDefault<z.ZodString>;
    CORS_ORIGIN: z.ZodDefault<z.ZodString>;
    VAPID_SUBJECT: z.ZodDefault<z.ZodString>;
    VAPID_PUBLIC_KEY: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    VAPID_PRIVATE_KEY: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    SMTP_HOST: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    SMTP_PORT: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    SMTP_SECURE: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<boolean, string | undefined>>;
    SMTP_USER: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    SMTP_PASS: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    SMTP_FROM: z.ZodDefault<z.ZodString>;
}, z.core.$strip>;
export type AppEnv = z.infer<typeof envSchema>;
export declare function validateEnv(config: Record<string, unknown>): AppEnv;
