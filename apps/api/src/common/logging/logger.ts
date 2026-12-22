import { currentRequestId } from '../request-context/request-context'
import { redact } from './redact'

export type LogLevel = 'info' | 'warn' | 'error'
type LogSink = (line: string) => void

const stdoutSink: LogSink = (line) => {
  process.stdout.write(line + '\n')
}
let sink: LogSink = stdoutSink

/** Đổi nơi ghi log, dùng trong test. Gọi không đối số để về stdout */
export function setLogSink(next?: LogSink): void {
  sink = next ?? stdoutSink
}

/** Mỗi lần gọi ghi một dòng JSON, tự gắn requestId của request hiện tại */
export function log(level: LogLevel, message: string, fields: Record<string, unknown> = {}): void {
  const entry = {
    time: new Date().toISOString(),
    level,
    message,
    requestId: currentRequestId(),
    ...(redact(fields) as Record<string, unknown>),
  }
  sink(JSON.stringify(entry))
}

/** Chuyển lỗi thành dữ liệu log phía server, gồm stack, không bao giờ gửi cho client */
export function describeError(error: unknown): Record<string, unknown> {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      ...(error.cause ? { cause: describeError(error.cause) } : {}),
    }
  }
  return { message: String(error) }
}
