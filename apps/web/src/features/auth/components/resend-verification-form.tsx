'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { useFormRequest } from '@/lib/http/use-form-request';
import { browserApi, callApi } from '@/lib/http/browser-api';

/** Xin gửi lại liên kết xác minh. Phản hồi luôn giống nhau nên không lộ email nào đã đăng ký. */
export function ResendVerificationForm({
  initialEmail = '',
}: {
  initialEmail?: string;
}) {
  const { pending, error, fieldErrors, submit } = useFormRequest();
  const [email, setEmail] = useState(initialEmail);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = await submit(
      callApi(
        browserApi.POST('/auth/verify-email/resend', { body: { email } }),
      ),
    );
    if (result) setSent(true);
  }

  if (sent) {
    return (
      <p role="status">
        Nếu email chưa được xác minh, chúng tôi đã gửi liên kết mới. Hãy kiểm
        tra hộp thư.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
      <FormError message={error} />
      <Input
        label="Email"
        type="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={fieldErrors.email}
      />
      <Button type="submit" disabled={pending}>
        {pending ? 'Đang gửi…' : 'Gửi lại liên kết'}
      </Button>
    </form>
  );
}
