import { AsyncLocalStorage } from 'node:async_hooks'

export interface RequestContext {
  requestId: string
}

const storage = new AsyncLocalStorage<RequestContext>()

export function runWithRequestContext<T>(context: RequestContext, callback: () => T): T {
  return storage.run(context, callback)
}

/** ID của request đang xử lý, undefined nếu chạy ngoài request (job, script) */
export function currentRequestId(): string | undefined {
  return storage.getStore()?.requestId
}
