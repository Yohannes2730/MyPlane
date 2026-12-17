import { LocalizationService } from './localization.service';
export declare class LocalizationController {
    private readonly localizationService;
    constructor(localizationService: LocalizationService);
    listSupportedLanguages(): Promise<{
        name: string;
        createdAt: Date;
        updatedAt: Date;
        enabled: boolean;
        code: string;
        nativeName: string;
        isDefault: boolean;
    }[]>;
}
