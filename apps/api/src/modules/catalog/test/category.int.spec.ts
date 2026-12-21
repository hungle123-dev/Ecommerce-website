import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { useTestInfrastructure } from '../../../../test/setup/test-environment.js';
import { PrismaService } from '../../../shared/persistence/prisma.service.js';
import type { CategoryTree } from '../application/dto/category-tree.dto.js';

describe('GET /categories/tree', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    useTestInfrastructure();
    // AppModule đọc biến môi trường ngay khi được import, nên chỉ import sau khi đặt biến.
    const { createTestApp } =
      await import('../../../../test/setup/create-test-app.js');
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await prisma.category.create({
      data: {
        name: 'Ngoài trời',
        slug: 'outdoor',
        children: { create: { name: 'Leo núi', slug: 'climbing' } },
      },
    });
  });

  afterAll(async () => {
    await app.close();
    vi.unstubAllEnvs();
  });

  const findOutdoor = async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/categories/tree')
      .expect(200);
    const { items } = res.body as CategoryTree;
    return {
      node: items.find((item) => item.slug === 'outdoor'),
      text: res.text,
    };
  };

  it('trả con lồng trong cha kèm đường dẫn', async () => {
    const { node } = await findOutdoor();
    expect(node?.children).toMatchObject([
      { name: 'Leo núi', path: 'outdoor/climbing' },
    ]);
  });

  it('ẩn cha thì cả nhánh biến mất, con giữ nguyên cài đặt', async () => {
    await prisma.category.updateMany({
      where: { slug: 'outdoor' },
      data: { visible: false },
    });

    const { node, text } = await findOutdoor();

    expect(node).toBeUndefined();
    expect(text).not.toContain('climbing');
    const child = await prisma.category.findFirstOrThrow({
      where: { slug: 'climbing' },
    });
    expect(child.visible).toBe(true);
  });
});
