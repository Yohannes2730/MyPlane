import { createParamDecorator, ExecutionContext } from '@nestjs/common';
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

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.authUser) {
      throw new Error('CurrentUser decorator used without AuthGuard');
    }
    return request.authUser;
  },
);
