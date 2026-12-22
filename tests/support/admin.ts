import { expect, type Page } from '@playwright/test'

export const API = 'http://127.0.0.1:3101/api/v1'
// Tài khoản do `pnpm --filter @repo/api admin:create` tạo từ apps/api/.env
const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@strideshop.local'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'doi-mat-khau-nay'

export async function loginAsAdmin(page: Page, next: string) {
  await page.goto('/login?next=' + encodeURIComponent(next))
  await page.getByLabel('Email').fill(ADMIN_EMAIL)
  await page.getByLabel('Mật khẩu').fill(ADMIN_PASSWORD)
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).toHaveURL(new RegExp(next.replace(/[/?]/g, '\\$&')))
}
