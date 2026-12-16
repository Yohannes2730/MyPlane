import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string) {
    return this.prisma.category.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
      include: { _count: { select: { activities: true } } },
    });
  }

  async create(userId: string, dto: { name: string; color?: string }) {
    const name = dto.name.trim();
    const existing = await this.prisma.category.findUnique({
      where: { userId_name: { userId, name } },
    });
    if (existing) {
      throw new ConflictException({
        code: 'CATEGORY_EXISTS',
        message: `Category '${name}' already exists`,
      });
    }
    return this.prisma.category.create({
      data: {
        userId,
        name,
        color: dto.color ?? '#2563eb',
      },
    });
  }

  async update(
    userId: string,
    id: string,
    dto: { name?: string; color?: string },
  ) {
    const category = await this.prisma.category.findFirst({
      where: { id, userId },
    });
    if (!category) {
      throw new NotFoundException({
        code: 'CATEGORY_NOT_FOUND',
        message: 'Category not found',
      });
    }
    if (dto.name && dto.name.trim() !== category.name) {
      const conflict = await this.prisma.category.findUnique({
        where: { userId_name: { userId, name: dto.name.trim() } },
      });
      if (conflict) {
        throw new ConflictException({
          code: 'CATEGORY_EXISTS',
          message: `Category '${dto.name.trim()}' already exists`,
        });
      }
    }
    return this.prisma.category.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.color !== undefined ? { color: dto.color } : {}),
      },
    });
  }

  async remove(userId: string, id: string) {
    const category = await this.prisma.category.findFirst({
      where: { id, userId },
    });
    if (!category) {
      throw new NotFoundException({
        code: 'CATEGORY_NOT_FOUND',
        message: 'Category not found',
      });
    }
    await this.prisma.category.delete({ where: { id } });
    return { deleted: true, id };
  }
}
