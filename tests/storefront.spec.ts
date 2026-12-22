import { expect, test } from '@playwright/test'

const api = 'http://127.0.0.1:3101/api/v1'

test('GET /categories/tree returns the visible tree with paths', async ({ request }) => {
  const response = await request.get(api + '/categories/tree')
  expect(response.status()).toBe(200)
  const { items } = await response.json()
  const giay = items.find((item: { slug: string }) => item.slug === 'giay')
  expect(giay.path).toBe('giay')
  expect(giay.children.map((child: { path: string }) => child.path)).toContain('giay/running')
})

for (const width of [1366, 390]) {
  test('storefront menu and category page at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    const nav = page.getByRole('navigation', { name: 'Danh mục' })
    await expect(nav.getByRole('link', { name: 'Giày' })).toBeVisible()
    await nav.getByRole('link', { name: 'Giày' }).click()
    await expect(page).toHaveURL(/\/c\/giay$/)
    await expect(page.getByRole('heading', { name: 'Giày' })).toBeVisible()
    await page.getByRole('link', { name: 'Running' }).click()
    await expect(page.getByRole('heading', { name: 'Running' })).toBeVisible()
    await expect(page.getByText('Chưa có sản phẩm trong danh mục này.')).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    expect(overflow).toBe(false)
  })

  test('unknown category shows the 404 page at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const response = await page.goto('/c/khong-ton-tai')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { name: 'Không tìm thấy trang' })).toBeVisible()
  })
}
