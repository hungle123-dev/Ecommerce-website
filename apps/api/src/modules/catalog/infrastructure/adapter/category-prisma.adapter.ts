import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service.js';
import type { CategoryRow } from '../../domain/model/category-tree.js';
import type { CategoryRepositoryPort } from '../../application/port/driven/category-repository.port.js';

@Injectable()
export class CategoryPrismaAdapter implements CategoryRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  findVisible(): Promise<CategoryRow[]> {
    return this.prisma.category.findMany({
      where: { visible: true },
      select: { id: true, parentId: true, name: true, slug: true },
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
    });
  }
}
