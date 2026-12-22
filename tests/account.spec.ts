import { expect, type Page, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'

const mailpit = 'http://127.0.0.1:8054/api/v1'
const PASSWORD = 'mat-khau-du-dai'

/** Đọc liên kết xác minh trong Mailpit, thử lại vì mail gửi bất đồng bộ */
async function verifyLink(page: Page, email: string): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const search = await page.request.get(mailpit + '/search', {
      params: { query: 'to:"' + email + '"' },
    })
    const { messages } = (await search.json()) as { messages: Array<{ ID: string }> }
    if (messages.length > 0) {
      const message = await page.request.get(mailpit + '/message/' + messages[0].ID)
      const { Text } = (await message.json()) as { Text: string }
      const match = /(http\S+\/verify-email\?token=\S+)/.exec(Text)
      if (match) return match[1]
    }
    await page.waitForTimeout(250)
  }
  throw new Error('Không thấy email xác minh cho ' + email)
}

async function cleanup(page: Page, email: string) {
  const search = await page.request.get(mailpit + '/search', {
    params: { query: 'to:"' + email + '"' },
  })
  const { messages } = (await search.json()) as { messages: Array<{ ID: string }> }
  if (messages.length > 0) {
    await page.request.delete(mailpit + '/messages', { data: { IDs: messages.map((m) => m.ID) } })
  }
}

for (const width of [1366, 390]) {
  test(
    'register, verify email, manage addresses and log out at ' + width + 'px',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      const email = 'pw-' + randomUUID() + '@example.com'
      try {
        await page.goto('/register')
        await page.getByLabel('Email').fill(email)
        await page.getByLabel('Mật khẩu', { exact: true }).fill(PASSWORD)
        await page.getByLabel('Nhập lại mật khẩu').fill(PASSWORD + 'x')
        await page.getByRole('button', { name: 'Đăng ký' }).click()
        await expect(page.getByText('Mật khẩu nhập lại không khớp.')).toBeVisible()
        // Email được điền lại, mật khẩu thì không
        await expect(page.getByLabel('Email')).toHaveValue(email)
        await page.getByLabel('Mật khẩu', { exact: true }).fill(PASSWORD)
        await page.getByLabel('Nhập lại mật khẩu').fill(PASSWORD)
        await page.getByRole('button', { name: 'Đăng ký' }).click()
        await expect(page.getByRole('heading', { name: 'Kiểm tra hộp thư' })).toBeVisible()

        // Mở liên kết (GET) chưa tiêu thụ token, phải bấm xác nhận
        const link = new URL(await verifyLink(page, email))
        await page.goto(link.pathname + link.search)
        await page.getByRole('button', { name: 'Xác nhận email' }).click()
        await expect(page.getByText('Email đã được xác minh.')).toBeVisible()

        await page.goto('/account')
        await expect(page).toHaveURL(/\/login\?next=%2Faccount|\/login\?next=\/account/)
        await page.getByLabel('Email').fill(email)
        await page.getByLabel('Mật khẩu').fill('sai-mat-khau-roi')
        await page.getByRole('button', { name: 'Đăng nhập' }).click()
        await expect(page.getByText('Email hoặc mật khẩu không đúng.')).toBeVisible()
        await expect(page.getByLabel('Email')).toHaveValue(email)
        await page.getByLabel('Mật khẩu').fill(PASSWORD)
        await page.getByRole('button', { name: 'Đăng nhập' }).click()
        await expect(page.getByRole('heading', { name: 'Tài khoản của tôi' })).toBeVisible()
        await expect(page.getByText('chưa được xác minh')).toHaveCount(0)

        await page.getByLabel('Họ tên').fill('Nguyễn Văn An')
        await page.getByRole('button', { name: 'Lưu hồ sơ' }).click()
        await expect(page.getByText('Đã lưu hồ sơ.')).toBeVisible()
        await page.reload()
        await expect(page.getByLabel('Họ tên')).toHaveValue('Nguyễn Văn An')

        await expect(page.getByText('Chưa có địa chỉ nào.', { exact: false })).toBeVisible()
        const addAddress = async (street: string) => {
          await page.getByLabel('Người nhận').fill('Nguyễn Văn An')
          await page.getByLabel('Số điện thoại').last().fill('0901234567')
          await page.getByLabel('Mã tỉnh, thành').fill('79')
          await page.getByLabel('Mã phường, xã').fill('26734')
          await page.getByLabel('Số nhà, tên đường').fill(street)
          await page.getByRole('button', { name: 'Thêm địa chỉ' }).click()
          await expect(page.getByRole('listitem', { name: 'Địa chỉ ' + street })).toBeVisible()
        }
        await addAddress('12 Nguyễn Huệ')
        await addAddress('34 Lê Lợi')
        const first = page.getByRole('listitem', { name: 'Địa chỉ 12 Nguyễn Huệ' })
        const second = page.getByRole('listitem', { name: 'Địa chỉ 34 Lê Lợi' })
        await expect(first.getByText('Mặc định', { exact: true })).toBeVisible()
        await second.getByRole('button', { name: 'Đặt mặc định' }).click()
        await expect(second.getByText('Mặc định', { exact: true })).toBeVisible()
        await expect(first.getByText('Mặc định', { exact: true })).toHaveCount(0)

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        )
        expect(overflow).toBe(false)

        await page.getByRole('button', { name: 'Đăng xuất' }).click()
        await expect(page.getByRole('link', { name: 'Đăng nhập' })).toBeVisible()
        await page.goto('/account')
        await expect(page).toHaveURL(/\/login/)
      } finally {
        await cleanup(page, email)
      }
    },
  )
}
