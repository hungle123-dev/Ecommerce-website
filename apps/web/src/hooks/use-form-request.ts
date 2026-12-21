'use client';

import type { Problem } from '@strideshop/api-client';
import { useState } from 'react';

type Result<T> = { ok: true; data: T } | { ok: false; problem: Problem };

const MESSAGES: Record<string, string> = {
  DEPENDENCY_UNAVAILABLE: 'Hệ thống đang bận, bạn thử lại sau ít phút nhé.',
  TOO_MANY_REQUESTS: 'Bạn thao tác quá nhanh, hãy thử lại sau ít phút.',
  SESSION_REQUIRED: 'Phiên đăng nhập đã hết hạn, bạn đăng nhập lại nhé.',
};

/** Trạng thái chung của form gửi lên API: đang gửi, lỗi chung và lỗi theo từng ô. */
export function useFormRequest() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  /** Trả dữ liệu khi thành công, `undefined` khi lỗi (lỗi đã được ghi vào state). */
  async function submit<T>(request: Promise<Result<T>>) {
    setPending(true);
    setError(undefined);
    setFieldErrors({});
    const result = await request;
    setPending(false);
    if (result.ok) return { data: result.data };

    const { problem } = result;
    setFieldErrors(
      Object.fromEntries(
        (problem.errors ?? []).map(({ field, message }) => [field, message]),
      ),
    );
    setError(
      problem.errors?.length
        ? 'Vui lòng kiểm tra lại các ô bên dưới.'
        : (MESSAGES[problem.code] ??
            problem.detail ??
            'Có lỗi xảy ra, bạn thử lại nhé.'),
    );
    return undefined;
  }

  return { pending, error, fieldErrors, submit };
}
