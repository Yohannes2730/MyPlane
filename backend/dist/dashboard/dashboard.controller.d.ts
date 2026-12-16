import { type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { DashboardService } from './dashboard.service';
export declare class DashboardController {
    private readonly service;
    constructor(service: DashboardService);
    getDashboard(user: AuthenticatedUser): Promise<{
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
