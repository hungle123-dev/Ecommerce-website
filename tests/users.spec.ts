import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'

const endpoint = 'http://127.0.0.1:3101/api/v1/users'
test('API rejects invalid data, duplicate email and unknown ids', async ({ request }) => {
  const data = {
    name: 'Test API',
    email: randomUUID() + '@example.com',
    role: 'MEMBER',
    active: true,
  }
  expect((await request.post(endpoint, { data: { ...data, extra: true } })).status()).toBe(400)
  expect((await request.post(endpoint, { data: { ...data, email: 'invalid' } })).status()).toBe(400)
  expect((await request.get(endpoint + '/' + randomUUID())).status()).toBe(404)
  const created = await request.post(endpoint, { data })
  expect(created.status()).toBe(201)
  const { id } = await created.json()
  try {
    expect(
      (
        await request.post(endpoint, { data: { ...data, email: data.email.toUpperCase() } })
      ).status(),
    ).toBe(409)
  } finally {
    expect((await request.delete(endpoint + '/' + id)).status()).toBe(204)
  }
})
for (const width of [1366, 390]) {
  test('manage members at ' + width + 'px', async ({ page, request }) => {
    const email = randomUUID() + '@example.com'
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/users')
    await expect(page.getByRole('heading', { name: 'Thành viên' })).toBeVisible()
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width)
    if (process.env.PREVIEW_DIR)
      await page.screenshot({
        path: process.env.PREVIEW_DIR + '/' + width + '.png',
        fullPage: true,
      })
    const dialog = page.getByRole('dialog')
    const row = page.getByRole('row').filter({ hasText: email })
    try {
      await page.getByRole('button', { name: 'Thêm thành viên' }).click()
      await dialog.getByLabel('Họ và tên').fill('Đỗ Ánh Dương')
      await dialog.getByLabel('Email').fill(email)
      await dialog.getByRole('button', { name: 'Thêm thành viên' }).click()
      await expect(row).toBeVisible()
      await page.getByRole('searchbox').fill('do anh duong')
      await row.getByRole('button', { name: /Sửa/ }).click()
      await dialog.getByLabel('Vai trò').selectOption('EDITOR')
      await dialog.getByRole('checkbox').uncheck()
      await dialog.getByRole('button', { name: 'Lưu thay đổi' }).click()
      await expect(row).toContainText('Tạm ngưng')
      await page.getByLabel('Lọc vai trò').selectOption('ADMIN')
      await expect(row).toHaveCount(0)
      await page.getByLabel('Lọc vai trò').selectOption('EDITOR')
      await page.getByRole('button', { name: /Tạm ngưng/ }).click()
      await row.getByRole('button', { name: /Xóa/ }).click()
      await dialog.getByRole('button', { name: 'Xác nhận xóa' }).click()
      await expect(row).toHaveCount(0)
    } finally {
      const users = (await (await request.get(endpoint)).json()) as { id: string; email: string }[]
      const leftover = users.find((u) => u.email === email)
      if (leftover) await request.delete(endpoint + '/' + leftover.id)
    }
  })
}
