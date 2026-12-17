import { type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { ProfilesService } from '../profiles/profiles.service';
export declare class UsersController {
    private readonly profilesService;
    constructor(profilesService: ProfilesService);
    me(user: AuthenticatedUser): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        email: string;
        emailVerified: boolean;
        role: string | null;
        profile: {
            locale: string;
            id: string;
            userId: string;
            timezone: string;
            onboardingCompleted: boolean;
            inAppNotifications: boolean;
            pushNotifications: boolean;
            emailNotifications: boolean;
            dailyRemindersEnabled: boolean;
            dailyReminderMinutes: number[];
            weeklyRemindersEnabled: boolean;
            weeklyPrepTime: string;
            weeklyStartTime: string;
            monthlyRemindersEnabled: boolean;
            monthlyPrepDays: number[];
            monthlyPrepTime: string;
            monthlyStartTime: string;
            annualRemindersEnabled: boolean;
            annualPrepMonths: number;
            annualPrepDays: number[];
            annualPrepTime: string;
            annualStartTime: string;
            createdAt: Date;
            updatedAt: Date;
        } | null;
        planningPreferences: {
            id: string;
            userId: string;
            createdAt: Date;
            updatedAt: Date;
            planningType: import("@prisma/client").$Enums.PlanningType;
            enabled: boolean;
        }[];
    }>;
}
