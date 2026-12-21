'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { useFormRequest } from '@/lib/http/use-form-request';
import { browserApi, callApi } from '@/lib/http/browser-api';

export function RegisterForm() {
  const { pending, error, fieldErrors, submit } = useFormRequest();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sentTo, setSentTo] = useState<string>();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = await submit(
      callApi(
        browserApi.POST('/auth/register', {
          body: { fullName, email, password },
        }),
      ),
    );
    if (result) setSentTo(email);
  }

  if (sentTo) {
    return (
      <div role="status" className="flex flex-col gap-3">
        <p>
          Nếu địa chỉ <strong>{sentTo}</strong> chưa đăng ký, chúng tôi đã gửi
          một email có liên kết xác minh. Liên kết có hiệu lực trong 24 giờ.
        </p>
        <Link href="/login" className="underline underline-offset-4">
          Đi tới đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <FormError message={error} />
      <Input
        label="Họ và tên"
        autoComplete="name"
        required
        value={fullName}
        onChange={(event) => setFullName(event.target.value)}
        error={fieldErrors.fullName}
      />
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={fieldErrors.email}
      />
      <Input
        label="Mật khẩu (từ 8 ký tự)"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={fieldErrors.password}
      />
      <Button type="submit" disabled={pending}>
        {pending ? 'Đang gửi…' : 'Đăng ký'}
      </Button>
      <p className="text-sm text-neutral-600">
        Đã có tài khoản?{' '}
        <Link href="/login" className="underline underline-offset-4">
          Đăng nhập
        </Link>
      </p>
    </form>
  );
}
