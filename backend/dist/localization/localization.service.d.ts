import { PrismaService } from '../database/prisma.service';
export declare class LocalizationService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getSupportedLanguages(includeDisabled?: boolean): Promise<{
        name: string;
        createdAt: Date;
        updatedAt: Date;
        enabled: boolean;
        code: string;
        nativeName: string;
        isDefault: boolean;
    }[]>;
    translate(locale: string | undefined, key: string, params?: Record<string, string | number>): {
        text: string;
        resolvedLocale: string;
    };
}
