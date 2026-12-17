import { PrismaService } from '../database/prisma.service';
export declare class CategoriesService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    list(userId: string): Promise<({
        _count: {
            activities: number;
        };
    } & {
        name: string;
        id: string;
        userId: string;
        createdAt: Date;
        updatedAt: Date;
        color: string;
    })[]>;
    create(userId: string, dto: {
        name: string;
        color?: string;
    }): Promise<{
        name: string;
        id: string;
        userId: string;
        createdAt: Date;
        updatedAt: Date;
        color: string;
    }>;
    update(userId: string, id: string, dto: {
        name?: string;
        color?: string;
    }): Promise<{
        name: string;
        id: string;
        userId: string;
        createdAt: Date;
        updatedAt: Date;
        color: string;
    }>;
    remove(userId: string, id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
}
