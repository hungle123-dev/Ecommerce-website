import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'

import { API, loginAsAdmin } from './support/admin'

test('admin builds a draft product with a colorway and SKU, and a stale tab gets a conflict', async ({
  page,
  context,
}) => {
  const tag = randomUUID().slice(0, 8)
  const name = 'PW sản phẩm ' + tag
  await loginAsAdmin(page, '/admin/products')
  let productUrl = ''
  try {
    const create = page.locator('form', {
      has: page.getByRole('heading', { name: 'Thêm sản phẩm' }),
    })
    await create.getByLabel('Tên sản phẩm').fill(name)
    await create.getByRole('button', { name: 'Tạo bản nháp' }).click()
    await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
    productUrl = page.url()

    const colorway = page.locator('form', { has: page.getByRole('heading', { name: 'Thêm màu' }) })
    await colorway.getByLabel('Tên màu').fill('Xanh')
    await colorway.getByLabel('Nhóm màu').selectOption('blue')
    await colorway.getByLabel('Slug (URL)').fill('pw-' + tag + '-xanh')
    await colorway.getByLabel('Giá bán (đồng)').fill('1990000')
    await colorway.getByLabel('Giá gạch (đồng, để trống nếu không có)').fill('1000')
    await colorway.getByRole('button', { name: 'Thêm màu' }).click()
    await expect(colorway.getByText('Giá gạch phải lớn hơn giá bán.')).toBeVisible()
    await colorway.getByLabel('Giá gạch (đồng, để trống nếu không có)').fill('')
    await colorway.getByRole('button', { name: 'Thêm màu' }).click()
    const card = page.getByRole('region', { name: 'Màu Xanh' })
    await expect(card.getByRole('heading', { name: /1\.990\.000/ })).toBeVisible()

    await card.getByLabel('Mã SKU').fill('pw-' + tag + '-42')
    await card.getByLabel('Cỡ', { exact: true }).fill('42')
    await card.getByRole('button', { name: 'Thêm SKU' }).click()
    const sku = page.getByRole('listitem', { name: 'SKU PW-' + tag.toUpperCase() + '-42' })
    await expect(sku).toBeVisible()
    await sku.getByRole('button', { name: 'Ngừng bán' }).click()
    await expect(sku.getByText('Ngừng bán', { exact: true }).first()).toBeVisible()

    // Hai tab mở cùng phiên bản: tab sau lưu nhận thông báo xung đột
    const other = await context.newPage()
    await other.goto(productUrl)
    await page.reload()
    await page.getByLabel('Tên sản phẩm').fill(name + ' A')
    await page.getByRole('button', { name: 'Lưu sản phẩm' }).click()
    await expect(page.getByText('Đã lưu sản phẩm.')).toBeVisible()
    await other.getByLabel('Tên sản phẩm').fill(name + ' B')
    await other.getByRole('button', { name: 'Lưu sản phẩm' }).click()
    await expect(other.getByText(/Tải lại trang để lấy bản mới/)).toBeVisible()
    await other.reload()
    await expect(other.getByLabel('Tên sản phẩm')).toHaveValue(name + ' A')
  } finally {
    // Không xóa cứng sản phẩm (BR-P08): ngừng kinh doanh để không lẫn vào dữ liệu thật
    const id = productUrl.split('/').pop()
    if (id) {
      const detail = await page.request.get(API + '/admin/products/' + id)
      if (detail.ok()) {
        const { version } = (await detail.json()) as { version: number }
        await page.request.post(API + '/admin/products/' + id + '/archive', {
          headers: { 'if-match': '"' + version + '"' },
        })
      }
    }
  }
})

test('the product list filter lives in the URL', async ({ page }) => {
  await loginAsAdmin(page, '/admin/products')
  await page.getByLabel('Trạng thái').selectOption('DRAFT')
  await page.getByRole('button', { name: 'Lọc' }).click()
  await expect(page).toHaveURL(/status=DRAFT/)
  await page.goBack()
  await expect(page).toHaveURL(/\/admin\/products$/)
})
