import type { SeedDb } from './ids'
import { catalog, skuId } from './products.seed'

const INITIAL_STOCK = 'INITIAL_STOCK'

// Nhập tồn đầu kỳ bằng StockMovement có operation_ref ổn định (seed:<mã SKU>).
// Dòng lịch sử và số dư cùng nằm trong một transaction. Lần chạy sau thấy movement
// đã có thì bỏ qua, nên không ghi đè số tồn đã đổi sau khi bán hay điều chỉnh.
export async function seedInventory(db: SeedDb) {
  let imported = 0
  for (const sku of catalog.flatMap((p) => p.colorways.flatMap((c) => c.skus))) {
    const id = skuId(sku.code)
    await db.$transaction(async (tx) => {
      await tx.stockItem.createMany({ skipDuplicates: true, data: [{ skuId: id }] })
      // Tồn 0 không có gì để nhập: số dư mặc định 0 đã khớp tổng biến động
      if (sku.stock === 0) return
      const movement = await tx.stockMovement.createMany({
        skipDuplicates: true,
        data: [
          {
            skuId: id,
            deltaOnHand: sku.stock,
            reason: INITIAL_STOCK,
            actor: 'system:seed',
            operationRef: 'seed:' + sku.code,
          },
        ],
      })
      if (movement.count === 1) {
        await tx.stockItem.update({
          where: { skuId: id },
          data: { onHand: { increment: sku.stock }, version: { increment: 1 } },
        })
        imported += 1
      }
    })
  }
  console.log('Imported initial stock for ' + imported + ' skus')
}
