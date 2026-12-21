import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/persistence/prisma.service.js';
import type { CategoryRow } from '../../../domain/model/category/category-tree.js';
import type { CategoryReadPort } from '../../../application/port/driven/category/category-read.port.js';

@Injectable()
export class CategoryReadPrismaAdapter implements CategoryReadPort {
  constructor(private readonly prisma: PrismaService) {}

  findVisible(): Promise<CategoryRow[]> {
    return this.prisma.category.findMany({
      where: { visible: true },
      select: { id: true, parentId: true, name: true, slug: true },
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
    });
  }
}
