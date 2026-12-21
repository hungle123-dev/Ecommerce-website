import 'server-only';
import { createApiClient } from '@strideshop/api-client';
import type { Problem } from '@strideshop/api-client';
import {
  ApiInvalidBodyError,
  ApiResponseError,
  ApiUnreachableError,
} from '@/lib/http/api-error';

const TIMEOUT_MS = 3000;

/** Gọi API từ server của Next.js. Không cache, để dữ liệu riêng không bị dùng chung. */
export const serverApi = createApiClient({
  baseUrl: process.env.API_INTERNAL_URL ?? 'http://localhost:3001/api/v1',
  fetch: (request) =>
    fetch(request, {
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
});

interface ApiResult<T> {
  data?: T;
  error?: Problem;
  response: Response;
}

/** Trả dữ liệu, hoặc ném lỗi cho biết API từ chối, trả sai hay không phản hồi. */
export async function readApi<T>(request: Promise<ApiResult<T>>): Promise<T> {
  let result: ApiResult<T>;
  try {
    result = await request;
  } catch (error) {
    if (error instanceof SyntaxError) throw new ApiInvalidBodyError(error);
    throw new ApiUnreachableError(error);
  }

  const { data, error, response } = result;
  if (!response.ok) {
    throw new ApiResponseError(
      response.status,
      error?.code,
      response.headers.get('X-Request-Id'),
    );
  }
  return data as T;
}
