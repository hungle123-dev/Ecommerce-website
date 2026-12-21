'use client';

import type { Profile } from '@strideshop/api-client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { useFormRequest } from '@/lib/http/use-form-request';
import { browserApi, callApi } from '@/lib/http/browser-api';

interface ProfileFormProps {
  profile: Profile;
}

export function ProfileForm({ profile }: ProfileFormProps) {
  const router = useRouter();
  const { pending, error, fieldErrors, submit } = useFormRequest();
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [saved, setSaved] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaved(false);
    const result = await submit(
      callApi(
        browserApi.PATCH('/me', {
          body: { fullName, phone: phone.trim() === '' ? null : phone },
        }),
      ),
    );
    if (!result) return;
    setSaved(true);
    router.refresh();
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex max-w-md flex-col gap-4"
      noValidate
    >
      <FormError message={error} />
      {saved && (
        <p
          role="status"
          className="rounded-md bg-green-50 px-4 py-3 text-sm text-green-900"
        >
          Đã lưu thông tin.
        </p>
      )}
      <Input label="Email" value={profile.email} readOnly />
      <Input
        label="Họ và tên"
        autoComplete="name"
        required
        value={fullName}
        onChange={(event) => setFullName(event.target.value)}
        error={fieldErrors.fullName}
      />
      <Input
        label="Số điện thoại"
        type="tel"
        autoComplete="tel"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        error={fieldErrors.phone}
      />
      <Button type="submit" disabled={pending}>
        {pending ? 'Đang lưu…' : 'Lưu thay đổi'}
      </Button>
    </form>
  );
}
