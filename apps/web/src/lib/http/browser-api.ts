import { createApiClient } from '@strideshop/api-client';
import type { Problem } from '@strideshop/api-client';

/** Gọi API từ trình duyệt qua cùng origin, nên cookie phiên tự được gửi kèm. */
export const browserApi = createApiClient({ baseUrl: '/api/v1' });

interface FetchResult {
  data?: unknown;
  error?: unknown;
  response: Response;
}

/**
 * Chuẩn hóa kết quả để form chỉ xử lý hai nhánh. Mất mạng hay phản hồi lạ (như trang lỗi của proxy)
 * cũng thành một Problem, nên form luôn có thông báo để hiện.
 */
export async function callApi<T>(
  request: Promise<FetchResult & { data?: T }>,
): Promise<{ ok: true; data: T } | { ok: false; problem: Problem }> {
  let result: FetchResult;
  try {
    result = await request;
  } catch {
    return { ok: false, problem: unreachable };
  }
  if (result.response.ok) return { ok: true, data: result.data as T };

  const { error, response } = result;
  const isProblem =
    typeof error === 'object' && error !== null && 'code' in error;
  return {
    ok: false,
    problem: isProblem
      ? (error as Problem)
      : { ...unreachable, status: response.status },
  };
}

const unreachable: Problem = {
  type: 'about:blank',
  title: 'Unreachable',
  status: 503,
  code: 'DEPENDENCY_UNAVAILABLE',
};
