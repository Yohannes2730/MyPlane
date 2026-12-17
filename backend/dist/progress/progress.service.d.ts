import type { ProgressSummary } from '@myplane/shared';
import { PlanningType } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
export declare class ProgressService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getSummary(userId: string, timezone: string, options?: {
        dateFrom?: string;
        dateTo?: string;
        planningType?: PlanningType;
        includeDisabled?: boolean;
    }): Promise<ProgressSummary & {
        byPlanningType: Record<string, {
            total: number;
            completed: number;
            missed: number;
            cancelled: number;
            completionPercentage: number;
        }>;
        goalsSummary: {
            total: number;
            completed: number;
        };
    }>;
}
