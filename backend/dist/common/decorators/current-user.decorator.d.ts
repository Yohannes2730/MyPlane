import type { FastifyRequest } from 'fastify';
export interface AuthenticatedUser {
    id: string;
    email: string;
    name: string;
    role: string;
    emailVerified: boolean;
    locale: string;
    timezone: string;
}
export interface AuthenticatedRequest extends FastifyRequest {
    authUser?: AuthenticatedUser;
    authSession?: {
        id: string;
        token: string;
        expiresAt: Date;
    };
}
export declare const CurrentUser: (...dataOrPipes: unknown[]) => ParameterDecorator;
