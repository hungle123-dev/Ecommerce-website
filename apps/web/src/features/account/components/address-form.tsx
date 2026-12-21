'use client';

import type { Address } from '@strideshop/api-client';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { useFormRequest } from '@/lib/http/use-form-request';
import { browserApi, callApi } from '@/lib/http/browser-api';

interface AddressFormProps {
  /** Có địa chỉ thì là sửa, không có thì là thêm mới. */
  address?: Address;
  onDone: () => void;
  onCancel: () => void;
}

export function AddressForm({ address, onDone, onCancel }: AddressFormProps) {
  const { pending, error, fieldErrors, submit } = useFormRequest();
  const [values, setValues] = useState({
    fullName: address?.fullName ?? '',
    phone: address?.phone ?? '',
    province: address?.province ?? '',
    ward: address?.ward ?? '',
    streetLine: address?.streetLine ?? '',
  });
  const [isDefault, setIsDefault] = useState(false);

  const field = (
    name: keyof typeof values,
    label: string,
    autoComplete: string,
  ) => (
    <Input
      label={label}
      autoComplete={autoComplete}
      required
      value={values[name]}
      onChange={(event) => setValues({ ...values, [name]: event.target.value })}
      error={fieldErrors[name]}
    />
  );

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const request = address
      ? browserApi.PATCH('/me/addresses/{id}', {
          params: { path: { id: address.id } },
          body: values,
        })
      : browserApi.POST('/me/addresses', { body: { ...values, isDefault } });
    if (await submit(callApi(request))) onDone();
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex max-w-md flex-col gap-4"
      noValidate
    >
      <FormError message={error} />
      {field('fullName', 'Người nhận', 'name')}
      {field('phone', 'Số điện thoại', 'tel')}
      {field('province', 'Tỉnh / Thành phố', 'address-level1')}
      {field('ward', 'Phường / Xã', 'address-level2')}
      {field('streetLine', 'Số nhà, tên đường', 'street-address')}
      {!address && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(event) => setIsDefault(event.target.checked)}
          />
          Đặt làm địa chỉ mặc định
        </label>
      )}
      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? 'Đang lưu…' : 'Lưu địa chỉ'}
        </Button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 underline underline-offset-4"
        >
          Hủy
        </button>
      </div>
    </form>
  );
}
