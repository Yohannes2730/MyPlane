import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { z } from 'zod';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { NotificationsService } from './notifications.service';

const listNotificationsQuerySchema = z.object({
  unreadOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

const actionBodySchema = z.object({
  action: z.enum(['CONFIRM', 'MARK_COMPLETED']),
});

function decodeBase64UrlBytes(value: string): Buffer | null {
  if (!/^[A-Za-z0-9\-_]+={0,2}$/.test(value)) {
    return null;
  }
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    '=',
  );
  try {
    return Buffer.from(padded, 'base64');
  } catch {
    return null;
  }
}

const pushEndpointSchema = z
  .string()
  .url()
  .max(2048)
  .refine(
    (url) => {
      try {
        const parsed = new URL(url);
        if (parsed.protocol === 'https:') return true;
        if (
          parsed.protocol === 'http:' &&
          (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
        ) {
          return true;
        }
        return false;
      } catch {
        return false;
      }
    },
    { message: 'Push endpoint must use HTTPS (or localhost for development)' },
  );

const subscribePushSchema = z.object({
  endpoint: pushEndpointSchema,
  keys: z.object({
    p256dh: z.string().min(1).refine(
      (v) => {
        const buf = decodeBase64UrlBytes(v);
        return buf !== null && buf.length === 65;
      },
      { message: 'Invalid p256dh key: must decode to 65 bytes' },
    ),
    auth: z.string().min(1).refine(
      (v) => {
        const buf = decodeBase64UrlBytes(v);
        return buf !== null && buf.length === 16;
      },
      { message: 'Invalid auth key: must decode to 16 bytes' },
    ),
  }),
  userAgent: z.string().max(512).optional(),
});

const unsubscribePushSchema = z.object({
  endpoint: pushEndpointSchema,
});

@Controller()
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Get('notifications')
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(listNotificationsQuerySchema))
    query: z.infer<typeof listNotificationsQuerySchema>,
  ) {
    return this.service.list(
      user.id,
      query.unreadOnly,
      query.page,
      query.limit,
    );
  }

  @Post('notifications/read-all')
  async markAllRead(@CurrentUser() user: AuthenticatedUser) {
    return this.service.markAllRead(user.id);
  }

  @Post('notifications/:id/read')
  async markRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.service.markRead(user.id, id);
  }

  @Post('notifications/:id/action')
  async performAction(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(actionBodySchema))
    body: z.infer<typeof actionBodySchema>,
  ) {
    return this.service.performAction(user.id, id, body.action);
  }

  @Get('push/vapid-public-key')
  getVapidPublicKey() {
    return this.service.getVapidPublicKey();
  }

  @Get('push/subscriptions')
  async listPushSubscriptions(@CurrentUser() user: AuthenticatedUser) {
    return this.service.listPushSubscriptions(user.id);
  }

  @Post('push/subscribe')
  async subscribePush(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(subscribePushSchema))
    body: z.infer<typeof subscribePushSchema>,
  ) {
    return this.service.subscribePush(user.id, body);
  }

  @Delete('push/subscribe')
  async unsubscribePush(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(unsubscribePushSchema))
    body: z.infer<typeof unsubscribePushSchema>,
  ) {
    return this.service.unsubscribePush(user.id, body.endpoint);
  }
}
