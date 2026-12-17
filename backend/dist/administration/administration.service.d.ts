import { PrismaService } from '../database/prisma.service';
export declare class AdministrationService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getPlatformOverview(): Promise<{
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
    listUsers(page?: number, limit?: number): Promise<{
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
    updateUserAccount(actorId: string, targetUserId: string, dto: {
        role?: 'user' | 'admin';
        banned?: boolean;
        banReason?: string | null;
    }): Promise<{
        name: string;
        id: string;
        banned: boolean | null;
        email: string;
        role: string | null;
        banReason: string | null;
    }>;
    listLanguages(): Promise<{
        name: string;
        createdAt: Date;
        updatedAt: Date;
        enabled: boolean;
        code: string;
        nativeName: string;
        isDefault: boolean;
    }[]>;
    addLanguage(dto: {
        code: string;
        name: string;
        nativeName: string;
        enabled?: boolean;
    }): Promise<{
        name: string;
        createdAt: Date;
        updatedAt: Date;
        enabled: boolean;
        code: string;
        nativeName: string;
        isDefault: boolean;
    }>;
    updateLanguage(code: string, dto: {
        name?: string;
        nativeName?: string;
        enabled?: boolean;
    }): Promise<{
        name: string;
        createdAt: Date;
        updatedAt: Date;
        enabled: boolean;
        code: string;
        nativeName: string;
        isDefault: boolean;
    }>;
    listAuditEvents(limit?: number): Promise<{
        id: string;
        userId: string | null;
        createdAt: Date;
        entityType: string;
        metadata: import("@prisma/client/runtime/library").JsonValue | null;
        action: string;
        entityId: string | null;
    }[]>;
}
