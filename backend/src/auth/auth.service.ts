import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PlanningType } from '@prisma/client';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { fromNodeHeaders } from 'better-auth/node';
import { admin } from 'better-auth/plugins';
import { PrismaService } from '../database/prisma.service';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);
  private auth!: ReturnType<AuthService['buildAuth']>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  onModuleInit(): void {
    this.auth = this.buildAuth();
  }

  private buildAuth() {
    const secret = this.config.getOrThrow<string>('BETTER_AUTH_SECRET');
    const baseURL =
      this.config.get<string>('BETTER_AUTH_URL') ?? 'http://localhost:3001';
    const appUrl =
      this.config.get<string>('APP_URL') ?? 'http://localhost:3000';
    const corsOrigin = this.config.get<string>('CORS_ORIGIN') ?? appUrl;
    const isProd = this.config.get<string>('NODE_ENV') === 'production';
    const useSecureCookies =
      isProd &&
      (appUrl.startsWith('https://') || baseURL.startsWith('https://'));

    const trustedOrigins = Array.from(
      new Set(
        [appUrl, ...corsOrigin.split(',').map((s) => s.trim())].filter(Boolean),
      ),
    );

    return betterAuth({
      database: prismaAdapter(this.prisma, { provider: 'postgresql' }),
      secret,
      baseURL,
      basePath: '/api/auth',
      trustedOrigins,
      emailAndPassword: {
        enabled: true,
        autoSignIn: true,
        minPasswordLength: 8,
        maxPasswordLength: 128,
      },
      session: {
        expiresIn: 60 * 60 * 24 * 7, // 7 days
        updateAge: 60 * 60 * 24, // refresh daily
        cookieCache: {
          enabled: false,
        },
      },
      advanced: {
        useSecureCookies,
        defaultCookieAttributes: {
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
        },
      },
      plugins: [admin()],
      databaseHooks: {
        user: {
          create: {
            after: async (user) => {
              await this.ensureUserDefaults(user.id);
              await this.prisma.auditEvent.create({
                data: {
                  userId: user.id,
                  action: 'USER_REGISTERED',
                  entityType: 'USER',
                  entityId: user.id,
                  metadata: { source: 'better_auth' },
                },
              });
            },
          },
        },
      },
    });
  }

  getInstance() {
    return this.auth;
  }

  async ensureUserDefaults(
    userId: string,
  ): Promise<{ locale: string; timezone: string }> {
    const existingProfile = await this.prisma.userProfile.findUnique({
      where: { userId },
      select: { locale: true, timezone: true },
    });

    if (existingProfile) {
      const prefCount = await this.prisma.planningTypePreference.count({
        where: { userId },
      });
      if (prefCount < 4) {
        await this.seedMissingPlanningPreferences(userId);
      }
      return existingProfile;
    }

    const profile = await this.prisma.userProfile.create({
      data: {
        userId,
        locale: 'en',
        timezone: 'UTC',
        onboardingCompleted: false,
      },
      select: { locale: true, timezone: true },
    });

    await this.seedMissingPlanningPreferences(userId);
    return profile;
  }

  private async seedMissingPlanningPreferences(userId: string): Promise<void> {
    const types = [
      PlanningType.DAILY,
      PlanningType.WEEKLY,
      PlanningType.MONTHLY,
      PlanningType.ANNUAL,
    ];
    await this.prisma.planningTypePreference.createMany({
      data: types.map((planningType) => ({
        userId,
        planningType,
        enabled: true,
      })),
      skipDuplicates: true,
    });
  }

  async getSessionFromRequest(request: {
    headers: Record<string, string | string[] | undefined>;
  }): Promise<{
    user: AuthenticatedUser;
    session: { id: string; token: string; expiresAt: Date };
  } | null> {
    const headers = fromNodeHeaders(request.headers);
    const result = await this.auth.api.getSession({ headers });
    if (!result || !result.user || !result.session) {
      return null;
    }

    const dbUser = await this.prisma.user.findUnique({
      where: { id: result.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        emailVerified: true,
        banned: true,
        banExpires: true,
        profile: {
          select: { locale: true, timezone: true },
        },
      },
    });

    if (!dbUser) {
      return null;
    }
    if (
      dbUser.banned &&
      (!dbUser.banExpires || dbUser.banExpires.getTime() > Date.now())
    ) {
      return null;
    }

    const profile =
      dbUser.profile ?? (await this.ensureUserDefaults(dbUser.id));

    return {
      user: {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        role: (dbUser.role ?? 'user').toLowerCase(),
        emailVerified: dbUser.emailVerified,
        locale: profile.locale,
        timezone: profile.timezone,
      },
      session: {
        id: result.session.id,
        token: result.session.token,
        expiresAt: new Date(result.session.expiresAt),
      },
    };
  }

  async handleFastifyRequest(
    request: {
      headers: Record<string, string | string[] | undefined>;
      protocol?: string;
      url: string;
      method: string;
      body?: unknown;
    },
    reply: {
      status: (code: number) => {
        send: (payload?: unknown) => unknown;
      };
      header: (key: string, value: string | string[]) => unknown;
      send: (payload?: unknown) => unknown;
    },
  ): Promise<unknown> {
    try {
      const protoHeader = request.headers['x-forwarded-proto'];
      const protocol =
        (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader) ||
        request.protocol ||
        'http';
      const hostHeader =
        request.headers['x-forwarded-host'] ?? request.headers.host;
      const host =
        (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader) ||
        'localhost:3001';
      const url = `${protocol}://${host}${request.url}`;

      const headers = fromNodeHeaders(request.headers);
      let body: string | undefined;
      if (
        request.method !== 'GET' &&
        request.method !== 'HEAD' &&
        request.body !== undefined &&
        request.body !== null
      ) {
        body =
          typeof request.body === 'string'
            ? request.body
            : JSON.stringify(request.body);
        if (!headers.has('content-type')) {
          headers.set('content-type', 'application/json');
        }
      }

      const webRequest = new Request(url, {
        method: request.method,
        headers,
        body,
      });

      const response = await this.auth.handler(webRequest);

      reply.status(response.status);
      const setCookies = response.headers.getSetCookie?.() ?? [];
      if (setCookies.length > 0) {
        reply.header('set-cookie', setCookies);
      }
      response.headers.forEach((value, key) => {
        if (key.toLowerCase() === 'set-cookie') return;
        reply.header(key, value);
      });

      const text = await response.text();
      return reply.send(text.length > 0 ? text : null);
    } catch (error) {
      this.logger.error('Better Auth handler error', error);
      return reply.status(500).send({
        statusCode: 500,
        code: 'AUTH_HANDLER_ERROR',
        message: 'Authentication service error',
      });
    }
  }
}
