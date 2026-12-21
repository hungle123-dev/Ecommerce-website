'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { useFormRequest } from '@/lib/http/use-form-request';
import { browserApi, callApi } from '@/lib/http/browser-api';
import { ResendVerificationForm } from './resend-verification-form';

interface VerifyEmailPanelProps {
  token?: string;
}

/**
 * Xác minh bằng nút bấm, không tự chạy khi mở trang. Nhờ vậy trình quét email
 * hay việc tải trước trang không vô tình dùng mất token.
 */
export function VerifyEmailPanel({ token }: VerifyEmailPanelProps) {
  const { pending, error, submit } = useFormRequest();
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <div role="status" className="flex flex-col gap-3">
        <p>Email của bạn đã được xác minh.</p>
        <Link href="/login" className="underline underline-offset-4">
          Đăng nhập
        </Link>
      </div>
    );
  }

  async function verify() {
    if (!token) return;
    const result = await submit(
      callApi(browserApi.POST('/auth/verify-email', { body: { token } })),
    );
    if (result) setDone(true);
  }

  const failed = !token || error;
  return (
    <div className="flex flex-col gap-4">
      {token ? (
        <>
          <p>Nhấn nút bên dưới để hoàn tất xác minh email.</p>
          <FormError message={error} />
          <Button onClick={verify} disabled={pending}>
            {pending ? 'Đang xác minh…' : 'Xác minh email'}
          </Button>
        </>
      ) : (
        <FormError message="Liên kết không hợp lệ." />
      )}
      {failed && (
        <section className="flex flex-col gap-3 border-t border-neutral-200 pt-4">
          <h2 className="font-semibold">Cần liên kết mới?</h2>
          <ResendVerificationForm />
        </section>
      )}
    </div>
  );
}
