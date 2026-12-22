import { expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'

const api = 'http://127.0.0.1:3101/api/v1'
// Tài khoản do `pnpm --filter @repo/api admin:create` tạo từ apps/api/.env
const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@strideshop.local'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'doi-mat-khau-nay'

async function loginAsAdmin(page: Page) {
  await page.goto('/login?next=/admin/categories')
  await page.getByLabel('Email').fill(ADMIN_EMAIL)
  await page.getByLabel('Mật khẩu').fill(ADMIN_PASSWORD)
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page.getByRole('heading', { name: 'Danh mục', exact: true })).toBeVisible()
}

/** Dọn danh mục test qua API, dùng cookie phiên của trình duyệt (cookie theo host, không theo cổng) */
async function removeBySlug(page: Page, slug: string) {
  const list = await page.request.get(api + '/admin/categories')
  if (!list.ok()) return
  const { items } = (await list.json()) as {
    items: Array<{ id: string; slug: string; version: number; depth: number }>
  }
  for (const item of items
    .filter((row) => row.slug.startsWith(slug))
    .sort((a, b) => b.depth - a.depth)) {
    await page.request.delete(api + '/admin/categories/' + item.id, {
      headers: { 'if-match': '"' + item.version + '"' },
    })
  }
}

test('anonymous visitors are sent to login from the admin area', async ({ page }) => {
  await page.goto('/admin/categories')
  await expect(page).toHaveURL(/\/login\?next=/)
})

for (const width of [1366, 390]) {
  test('admin creates, hides and deletes a category at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const slug = 'pw-' + randomUUID().slice(0, 8)
    const name = 'PW ' + slug
    await loginAsAdmin(page)
    try {
      const create = page.locator('form', {
        has: page.getByRole('heading', { name: 'Thêm danh mục' }),
      })
      await create.getByLabel('Tên').fill(name)
      await create.getByLabel('Slug').fill('Sai Slug')
      await create.getByRole('button', { name: 'Thêm danh mục' }).click()
      await expect(create.getByText('Slug chỉ gồm chữ thường')).toBeVisible()
      await create.getByLabel('Slug').fill(slug)
      await create.getByRole('button', { name: 'Thêm danh mục' }).click()
      const row = page.getByRole('listitem', { name: 'Danh mục ' + slug })
      await expect(row).toBeVisible()
      const menu = page.getByRole('navigation', { name: 'Danh mục' })
      await expect(menu.getByRole('link', { name })).toBeVisible()

      await row.getByText('Sửa').click()
      await row.getByLabel('Hiển thị').uncheck()
      await row.getByRole('button', { name: 'Lưu' }).click()
      await expect(
        page.getByRole('listitem', { name: 'Danh mục ' + slug }).getByText('Ẩn', { exact: true }),
      ).toBeVisible()
      await expect(menu.getByRole('link', { name })).toHaveCount(0)
      expect((await page.goto('/c/' + slug))?.status()).toBe(404)

      await page.goto('/admin/categories')
      await page
        .getByRole('listitem', { name: 'Danh mục ' + slug })
        .getByRole('button', { name: 'Xóa' })
        .click()
      await expect(page.getByRole('listitem', { name: 'Danh mục ' + slug })).toHaveCount(0)

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      )
      expect(overflow).toBe(false)
    } finally {
      await removeBySlug(page, slug)
    }
  })
}
