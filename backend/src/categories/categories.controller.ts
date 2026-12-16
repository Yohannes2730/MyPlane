import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { z } from 'zod';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { CategoriesService } from './categories.service';

const hexColorRegex = /^#[0-9a-fA-F]{6}$/;

const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(60),
  color: z.string().regex(hexColorRegex).optional(),
});

const updateCategorySchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  color: z.string().regex(hexColorRegex).optional(),
});

@Controller('categories')
export class CategoriesController {
  constructor(private readonly service: CategoriesService) {}

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser) {
    return this.service.list(user.id);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createCategorySchema))
    body: z.infer<typeof createCategorySchema>,
  ) {
    return this.service.create(user.id, body);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateCategorySchema))
    body: z.infer<typeof updateCategorySchema>,
  ) {
    return this.service.update(user.id, id, body);
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.service.remove(user.id, id);
  }
}
