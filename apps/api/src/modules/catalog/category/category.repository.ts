import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service.js';
import type { CategoryRow } from './category-tree.js';

@Injectable()
export class CategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  findVisible(): Promise<CategoryRow[]> {
    return this.prisma.category.findMany({
      where: { visible: true },
      select: { id: true, parentId: true, name: true, slug: true },
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
    });
  }
}
