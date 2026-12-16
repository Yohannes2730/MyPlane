import { PrismaService } from '../database/prisma.service';
import { ProgressService } from '../progress/progress.service';
export declare class DashboardService {
    private readonly prisma;
    private readonly progressService;
    constructor(prisma: PrismaService, progressService: ProgressService);
    getOverview(userId: string, timezone: string): Promise<{
        today: string;
        timezone: string;
        enabledPlanningTypes: import("@prisma/client").$Enums.PlanningType[];
        unreadNotificationsCount: any;
        todayActivities: any;
        upcomingActivities: any;
        overdueActivities: any;
        pendingConfirmations: {
            activities: any;
            plans: any;
        };
        upcomingReminders: any;
        completedActivities: any;
        progress: any;
    }>;
}
