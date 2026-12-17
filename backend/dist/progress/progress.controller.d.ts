import { z } from 'zod';
import { type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { ProgressService } from './progress.service';
declare const progressQuerySchema: z.ZodObject<{
    dateFrom: z.ZodOptional<z.ZodString>;
    dateTo: z.ZodOptional<z.ZodString>;
    planningType: z.ZodOptional<z.ZodEnum<{
        DAILY: "DAILY";
        WEEKLY: "WEEKLY";
        MONTHLY: "MONTHLY";
        ANNUAL: "ANNUAL";
    }>>;
    includeDisabled: z.ZodPipe<z.ZodOptional<z.ZodEnum<{
        true: "true";
        false: "false";
    }>>, z.ZodTransform<boolean, "true" | "false" | undefined>>;
}, z.core.$strip>;
export declare class ProgressController {
    private readonly service;
    constructor(service: ProgressService);
    getProgress(user: AuthenticatedUser, query: z.infer<typeof progressQuerySchema>): Promise<import("@myplane/shared").ProgressSummary & {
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
export {};
