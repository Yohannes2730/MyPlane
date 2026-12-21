import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { z } from 'zod';
import { Roles } from '../common/decorators/auth.decorator';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AdministrationService } from './administration.service';

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

const auditEventsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

const updateUserSchema = z.object({
  role: z.enum(['user', 'admin']).optional(),
  banned: z.boolean().optional(),
  banReason: z.string().max(300).nullable().optional(),
});

const addLanguageSchema = z.object({
  code: z.string().trim().min(2).max(16),
  name: z.string().trim().min(1).max(80),
  nativeName: z.string().trim().min(1).max(80),
  enabled: z.boolean().optional(),
});

const updateLanguageSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  nativeName: z.string().trim().min(1).max(80).optional(),
  enabled: z.boolean().optional(),
});

@Roles('admin')
@Controller('admin')
export class AdministrationController {
  constructor(private readonly service: AdministrationService) {}

  @Get('overview')
  async overview() {
    return this.service.getPlatformOverview();
  }

  @Get('users')
  async users(
    @Query(new ZodValidationPipe(paginationSchema))
    query: z.infer<typeof paginationSchema>,
  ) {
    return this.service.listUsers(query.page, query.limit);
  }

  @Patch('users/:id')
  async updateUser(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') targetUserId: string,
    @Body(new ZodValidationPipe(updateUserSchema))
    body: z.infer<typeof updateUserSchema>,
  ) {
    return this.service.updateUserAccount(actor.id, targetUserId, body);
  }

  @Get('languages')
  async languages() {
    return this.service.listLanguages();
  }

  @Post('languages')
  async addLanguage(
    @Body(new ZodValidationPipe(addLanguageSchema))
    body: z.infer<typeof addLanguageSchema>,
  ) {
    return this.service.addLanguage(body);
  }

  @Patch('languages/:code')
  async updateLanguage(
    @Param('code') code: string,
    @Body(new ZodValidationPipe(updateLanguageSchema))
    body: z.infer<typeof updateLanguageSchema>,
  ) {
    return this.service.updateLanguage(code, body);
  }

  @Get('audit-events')
  async auditEvents(
    @Query(new ZodValidationPipe(auditEventsQuerySchema))
    query: z.infer<typeof auditEventsQuerySchema>,
  ) {
    return this.service.listAuditEvents(query.limit);
  }
}
