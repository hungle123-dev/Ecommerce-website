import { connection } from 'next/server';
import {
  ApiInvalidBodyError,
  ApiResponseError,
  ApiUnreachableError,
} from '@/lib/http/api-error';
import { serverGet } from '@/lib/http/server-api';

async function readStatus(): Promise<{ ok: boolean; message: string }> {
  try {
    await serverGet<{ status: 'ok' }>('/health');
    return { ok: true, message: 'API đang hoạt động' };
  } catch (error) {
    if (error instanceof ApiUnreachableError) {
      return { ok: false, message: 'Không kết nối được tới API' };
    }
    if (error instanceof ApiResponseError) {
      return { ok: false, message: `API báo lỗi ${error.status}` };
    }
    if (error instanceof ApiInvalidBodyError) {
      return { ok: false, message: 'API trả dữ liệu không hợp lệ' };
    }
    throw error;
  }
}

export async function ApiStatus() {
  await connection(); // Kiểm tra theo từng request, không chạy lúc build.
  const { ok, message } = await readStatus();

  return (
    <p
      role="status"
      className={`flex items-center gap-2 ${ok ? 'text-green-700' : 'text-red-700'}`}
    >
      <span aria-hidden="true">{ok ? '●' : '▲'}</span>
      {message}
    </p>
  );
}
