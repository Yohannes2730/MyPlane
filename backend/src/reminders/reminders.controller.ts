import { Controller, Get, Query } from '@nestjs/common';
import { ReminderStatus } from '@prisma/client';
import { z } from 'zod';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { RemindersService } from './reminders.service';

const listRemindersQuerySchema = z.object({
  status: z.nativeEnum(ReminderStatus).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

@Controller('reminders')
export class RemindersController {
  constructor(private readonly remindersService: RemindersService) {}

  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(listRemindersQuerySchema))
    query: z.infer<typeof listRemindersQuerySchema>,
  ) {
    return this.remindersService.listUserReminders(
      user.id,
      query.status,
      query.limit,
    );
  }
}
