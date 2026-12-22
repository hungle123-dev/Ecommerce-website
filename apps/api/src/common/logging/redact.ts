const SENSITIVE_KEY = /pass(word)?|token|authorization|cookie|secret|api[-_]?key/i
const MAX_DEPTH = 6
export const REDACTED = '[REDACTED]'

/** Sao chép giá trị và che các trường nhạy cảm trước khi ghi log */
export function redact(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return '[TRUNCATED]'
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1))
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        SENSITIVE_KEY.test(key) ? REDACTED : redact(item, depth + 1),
      ]),
    )
  }
  return value
}
