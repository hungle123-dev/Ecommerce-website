import { execSync } from 'node:child_process';
import { ConfigService } from '@nestjs/config';
import { inject } from 'vitest';
import { seedDatabase } from '../../prisma/seed-data.js';
import type { Env } from '../../src/config/env.validation.js';
import { PrismaService } from '../../src/infrastructure/database/prisma.service.js';

describe('Database', () => {
  const databaseUrl = inject('databaseUrl');
  const prisma = new PrismaService(
    new ConfigService<Env, true>({ DATABASE_URL: databaseUrl }),
  );

  beforeAll(() => seedDatabase(prisma));
  afterAll(() => prisma.$disconnect());

  const stockOf = (code: string) =>
    prisma.stockItem.findFirstOrThrow({ where: { sku: { code } } });

  it('schema khớp với migration', () => {
    expect(() =>
      execSync(
        'pnpm exec prisma migrate diff --from-config-datasource --to-schema prisma --exit-code',
        {
          env: { ...process.env, DATABASE_URL: databaseUrl },
          stdio: 'pipe',
        },
      ),
    ).not.toThrow();
  }, 30_000);

  it('seed đúng bộ dữ liệu học và khớp sổ biến động', async () => {
    expect((await stockOf('V01-BLK-42')).onHand).toBe(0);
    expect((await stockOf('V01-WHT-42')).onHand).toBe(10);
    expect((await stockOf('V01-RED-42')).onHand).toBe(1);

    const stock = await prisma.stockItem.aggregate({ _sum: { onHand: true } });
    const moves = await prisma.stockMovement.aggregate({
      _sum: { deltaOnHand: true },
    });
    expect(moves._sum.deltaOnHand).toBe(stock._sum.onHand);
  });

  it('chạy lại seed không trả lại hàng đã bán và không đổi giá đã sửa', async () => {
    const { skuId } = await stockOf('V01-WHT-42');
    await prisma.stockItem.update({ where: { skuId }, data: { onHand: 8 } });
    await prisma.colorway.update({
      where: { slug: 'velocity-01-white' },
      data: { priceVnd: 1_900_000 },
    });
    const count = async () => [
      await prisma.category.count(),
      await prisma.product.count(),
      await prisma.colorway.count(),
      await prisma.sku.count(),
      await prisma.stockMovement.count(),
    ];
    const before = await count();

    await seedDatabase(prisma);

    expect(await count()).toEqual(before);
    expect((await stockOf('V01-WHT-42')).onHand).toBe(8);
    const color = await prisma.colorway.findUniqueOrThrow({
      where: { slug: 'velocity-01-white' },
    });
    expect(color.priceVnd).toBe(1_900_000);
  });

  it.each([
    ['tồn âm', { onHand: -1 }],
    ['giữ nhiều hơn tồn', { reserved: 1_000 }],
    ['lượng giữ âm', { reserved: -1 }],
  ])('chặn %s', async (_name, data) => {
    const { skuId } = await stockOf('V01-RED-42');
    await expect(
      prisma.stockItem.update({ where: { skuId }, data }),
    ).rejects.toThrow(/stock_items_balance_check/);
  });

  it('chặn giá bằng 0', async () => {
    await expect(
      prisma.colorway.update({
        where: { slug: 'velocity-01-red' },
        data: { priceVnd: 0 },
      }),
    ).rejects.toThrow(/colorways_price_check/);
  });

  it('chặn hai danh mục gốc trùng slug', async () => {
    await expect(
      prisma.category.create({ data: { name: 'Giày 2', slug: 'shoes' } }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('chặn ghi lặp cùng một phiếu nhập', async () => {
    const { skuId } = await stockOf('V01-RED-42');
    await expect(
      prisma.stockMovement.create({
        data: {
          skuId,
          deltaOnHand: 1,
          reason: 'RECEIPT',
          actor: 'test',
          operationRef: 'seed:initial',
        },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });
});
