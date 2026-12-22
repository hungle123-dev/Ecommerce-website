// Kiểu tối thiểu của request/response Express mà phần common cần dùng
export interface HttpRequest {
  method: string
  originalUrl: string
  headers: Record<string, string | string[] | undefined>
}
export interface HttpResponse {
  statusCode: number
  setHeader(name: string, value: string): unknown
  status(code: number): HttpResponse
  json(body: unknown): unknown
  on(event: 'finish', listener: () => void): unknown
}
export type NextFunction = (error?: unknown) => void

/** Đường dẫn không kèm query string, tránh ghi dữ liệu nhạy cảm vào log và `instance` */
export function pathOf(request: Pick<HttpRequest, 'originalUrl'>): string {
  const [path] = request.originalUrl.split('?')
  return path || '/'
}
