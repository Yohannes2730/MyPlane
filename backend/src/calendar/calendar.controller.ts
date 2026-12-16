import { Controller, Get, Query } from '@nestjs/common';
import { z } from 'zod';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { CalendarService } from './calendar.service';

const calendarQuerySchema = z.object({
  view: z.enum(['daily', 'weekly', 'monthly', 'annual']).default('weekly'),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

@Controller('calendar')
export class CalendarController {
  constructor(private readonly service: CalendarService) {}

  @Get()
  async getCalendar(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(calendarQuerySchema))
    query: z.infer<typeof calendarQuerySchema>,
  ) {
    return this.service.getCalendarData(
      user.id,
      user.timezone,
      query.view,
      query.date,
    );
  }
}
