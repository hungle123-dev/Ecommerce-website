import type { Prisma } from '../../src/generated/prisma/client.js';

const INITIAL_STOCK: Record<string, number> = {
  'V01-BLK-40': 5,
  'V01-BLK-41': 5,
  'V01-BLK-42': 0,
  'V01-WHT-40': 5,
  'V01-WHT-41': 5,
  'V01-WHT-42': 10,
  'V01-RED-40': 5,
  'V01-RED-41': 5,
  'V01-RED-42': 1,
  'TEE-BLK-M': 20,
  'CAP-BLK-ONE': 20,
};

/** Chỉ nhập cho SKU chưa có tồn, để chạy lại không trả lại hàng đã bán. */
export async function seedInventory(tx: Prisma.TransactionClient) {
  const skus = await tx.sku.findMany({
    where: { code: { in: Object.keys(INITIAL_STOCK) }, stock: null },
  });

  for (const { id: skuId, code } of skus) {
    const onHand = INITIAL_STOCK[code];
    await tx.stockItem.create({ data: { skuId, onHand } });
    if (onHand === 0) continue;

    await tx.stockMovement.create({
      data: {
        skuId,
        deltaOnHand: onHand,
        reason: 'RECEIPT',
        actor: 'seed',
        operationRef: 'seed:initial',
      },
    });
  }
}
