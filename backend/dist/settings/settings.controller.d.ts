import { type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { LocalizationService } from '../localization/localization.service';
import { PlanningPreferencesService } from '../planning-preferences/planning-preferences.service';
import { ProfilesService } from '../profiles/profiles.service';
export declare class SettingsController {
    private readonly profilesService;
    private readonly planningPreferencesService;
    private readonly localizationService;
    constructor(profilesService: ProfilesService, planningPreferencesService: PlanningPreferencesService, localizationService: LocalizationService);
    getAllSettings(user: AuthenticatedUser): Promise<{
        profile: {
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
        };
        planningPreferences: {
            planningType: import("@prisma/client").$Enums.PlanningType;
            enabled: boolean;
            planCount: number;
            updatedAt: Date;
        }[];
        supportedLanguages: {
            name: string;
            createdAt: Date;
            updatedAt: Date;
            enabled: boolean;
            code: string;
            nativeName: string;
            isDefault: boolean;
        }[];
    }>;
}
