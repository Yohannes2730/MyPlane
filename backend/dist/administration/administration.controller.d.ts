import { z } from 'zod';
import { type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { AdministrationService } from './administration.service';
declare const paginationSchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
declare const updateUserSchema: z.ZodObject<{
    role: z.ZodOptional<z.ZodEnum<{
        user: "user";
        admin: "admin";
    }>>;
    banned: z.ZodOptional<z.ZodBoolean>;
    banReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
declare const addLanguageSchema: z.ZodObject<{
    code: z.ZodString;
    name: z.ZodString;
    nativeName: z.ZodString;
    enabled: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
declare const updateLanguageSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    nativeName: z.ZodOptional<z.ZodString>;
    enabled: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export declare class AdministrationController {
    private readonly service;
    constructor(service: AdministrationService);
    overview(): Promise<{
        users: {
            total: number;
            banned: number;
        };
        planning: {
            totalPlans: number;
            totalActivities: number;
            plansByType: {
                planningType: import("@prisma/client").$Enums.PlanningType;
                count: number;
            }[];
            activitiesByStatus: {
                status: import("@prisma/client").$Enums.ActivityStatus;
                count: number;
            }[];
        };
        reminders: {
            pending: number;
            sent: number;
            failed: number;
        };
        supportedLanguagesCount: number;
    }>;
    users(query: z.infer<typeof paginationSchema>): Promise<{
        items: {
            name: string;
            id: string;
            createdAt: Date;
            banned: boolean | null;
            email: string;
            role: string | null;
            banReason: string | null;
            profile: {
                locale: string;
                timezone: string;
                onboardingCompleted: boolean;
            } | null;
        }[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    updateUser(actor: AuthenticatedUser, targetUserId: string, body: z.infer<typeof updateUserSchema>): Promise<{
        name: string;
        id: string;
        banned: boolean | null;
        email: string;
        role: string | null;
        banReason: string | null;
    }>;
    languages(): Promise<{
        name: string;
        createdAt: Date;
        updatedAt: Date;
        enabled: boolean;
        code: string;
        nativeName: string;
        isDefault: boolean;
    }[]>;
    addLanguage(body: z.infer<typeof addLanguageSchema>): Promise<{
        name: string;
        createdAt: Date;
        updatedAt: Date;
        enabled: boolean;
        code: string;
        nativeName: string;
        isDefault: boolean;
    }>;
    updateLanguage(code: string, body: z.infer<typeof updateLanguageSchema>): Promise<{
        name: string;
        createdAt: Date;
        updatedAt: Date;
        enabled: boolean;
        code: string;
        nativeName: string;
        isDefault: boolean;
    }>;
    auditEvents(limit?: string): Promise<{
        id: string;
        userId: string | null;
        createdAt: Date;
        entityType: string;
        metadata: import("@prisma/client/runtime/library").JsonValue | null;
        action: string;
        entityId: string | null;
    }[]>;
}
export {};
