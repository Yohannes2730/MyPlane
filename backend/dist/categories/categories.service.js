"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CategoriesService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../database/prisma.service");
let CategoriesService = class CategoriesService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(userId) {
        return this.prisma.category.findMany({
            where: { userId },
            orderBy: { name: 'asc' },
            include: { _count: { select: { activities: true } } },
        });
    }
    async create(userId, dto) {
        const name = dto.name.trim();
        const existing = await this.prisma.category.findUnique({
            where: { userId_name: { userId, name } },
        });
        if (existing) {
            throw new common_1.ConflictException({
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
    async update(userId, id, dto) {
        const category = await this.prisma.category.findFirst({
            where: { id, userId },
        });
        if (!category) {
            throw new common_1.NotFoundException({
                code: 'CATEGORY_NOT_FOUND',
                message: 'Category not found',
            });
        }
        if (dto.name && dto.name.trim() !== category.name) {
            const conflict = await this.prisma.category.findUnique({
                where: { userId_name: { userId, name: dto.name.trim() } },
            });
            if (conflict) {
                throw new common_1.ConflictException({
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
    async remove(userId, id) {
        const category = await this.prisma.category.findFirst({
            where: { id, userId },
        });
        if (!category) {
            throw new common_1.NotFoundException({
                code: 'CATEGORY_NOT_FOUND',
                message: 'Category not found',
            });
        }
        await this.prisma.category.delete({ where: { id } });
        return { deleted: true, id };
    }
};
exports.CategoriesService = CategoriesService;
exports.CategoriesService = CategoriesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], CategoriesService);
//# sourceMappingURL=categories.service.js.map