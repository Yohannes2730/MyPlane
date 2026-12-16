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

const subscribePushSchema = z.object({
  endpoint: z.string().url().max(2048),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
  userAgent: z.string().max(512).optional(),
});

const unsubscribePushSchema = z.object({
  endpoint: z.string().url().max(2048),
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
