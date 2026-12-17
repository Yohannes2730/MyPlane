import { z } from 'zod';
import { type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { CategoriesService } from './categories.service';
declare const createCategorySchema: z.ZodObject<{
    name: z.ZodString;
    color: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
declare const updateCategorySchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    color: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare class CategoriesController {
    private readonly service;
    constructor(service: CategoriesService);
    list(user: AuthenticatedUser): Promise<({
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
    create(user: AuthenticatedUser, body: z.infer<typeof createCategorySchema>): Promise<{
        name: string;
        id: string;
        userId: string;
        createdAt: Date;
        updatedAt: Date;
        color: string;
    }>;
    update(user: AuthenticatedUser, id: string, body: z.infer<typeof updateCategorySchema>): Promise<{
        name: string;
        id: string;
        userId: string;
        createdAt: Date;
        updatedAt: Date;
        color: string;
    }>;
    remove(user: AuthenticatedUser, id: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
}
export {};
