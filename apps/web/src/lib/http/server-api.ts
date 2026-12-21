import 'server-only';
import { ApiResponseError, ApiUnreachableError } from './api-error';

const TIMEOUT_MS = 3000;

/** Gọi API từ server của Next.js. Không cache, để dữ liệu riêng không bị dùng chung. */
export async function serverGet<T>(path: `/${string}`): Promise<T> {
  const baseUrl =
    process.env.API_INTERNAL_URL ?? 'http://localhost:3001/api/v1';

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new ApiUnreachableError(error);
  }

  if (!response.ok) throw new ApiResponseError(response.status);
  return (await response.json()) as T;
}
