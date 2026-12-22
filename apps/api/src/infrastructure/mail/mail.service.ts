import { Injectable } from '@nestjs/common'
import { createTransport, type Transporter } from 'nodemailer'

import { log } from '../../common/logging/logger'
import { env } from '../../config/env'

export interface MailMessage {
  to: string
  subject: string
  text: string
}

type MailSink = (message: MailMessage) => void
let sink: MailSink | undefined

/** Test thay nơi nhận mail bằng hàm gom vào mảng, gọi không tham số để trả lại SMTP */
export function setMailSink(next?: MailSink) {
  sink = next
}

@Injectable()
export class MailService {
  private readonly transport: Transporter | undefined = env.SMTP_URL
    ? createTransport(env.SMTP_URL)
    : undefined

  async send(message: MailMessage): Promise<void> {
    if (sink) return sink(message)
    if (!this.transport) {
      log('warn', 'mail_skipped', { reason: 'SMTP_URL not set', subject: message.subject })
      return
    }
    await this.transport.sendMail({ from: env.MAIL_FROM, ...message })
  }
}
