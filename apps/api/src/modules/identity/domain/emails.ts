export interface EmailContent {
  subject: string
  text: string
}

export const VERIFY_TOKEN_TTL_MINUTES = 60 * 24

export function verifyEmailContent(link: string): EmailContent {
  return {
    subject: 'Xác minh email tài khoản StrideShop',
    text: [
      'Chào bạn,',
      '',
      'Mở liên kết dưới đây để xác minh email cho tài khoản StrideShop:',
      link,
      '',
      'Liên kết dùng được một lần và hết hạn sau 24 giờ.',
      'Nếu bạn không đăng ký, hãy bỏ qua email này.',
    ].join('\n'),
  }
}

/** Gửi khi có người đăng ký lại bằng email đã xác minh, phản hồi API vẫn giống hệt */
export function accountExistsContent(loginLink: string): EmailContent {
  return {
    subject: 'Email này đã có tài khoản StrideShop',
    text: [
      'Chào bạn,',
      '',
      'Có người vừa đăng ký StrideShop bằng email này, nhưng email đã có tài khoản.',
      'Bạn có thể đăng nhập tại: ' + loginLink,
      '',
      'Nếu không phải bạn, hãy bỏ qua email này.',
    ].join('\n'),
  }
}
