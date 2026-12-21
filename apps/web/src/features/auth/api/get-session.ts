import 'server-only';
import type { SessionUser } from '@strideshop/api-client';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { ApiResponseError } from '@/lib/http/api-error';
import { readApi, serverApi } from '@/lib/http/server-api';

/** Chuyển tiếp cookie của người dùng tới API, chỉ dùng cho request của chính họ. */
export async function authHeaders() {
  return { cookie: (await cookies()).toString() };
}

/**
 * Người đang đăng nhập, hoặc null nếu chưa. Mỗi request chỉ hỏi API một lần.
 * Lỗi khác 401 vẫn được ném, để không nhầm "API đang lỗi" với "chưa đăng nhập".
 */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const headers = await authHeaders();
  if (!headers.cookie) return null;
  try {
    return await readApi(serverApi.GET('/auth/me', { headers }));
  } catch (error) {
    if (error instanceof ApiResponseError && error.status === 401) return null;
    throw error;
  }
});
