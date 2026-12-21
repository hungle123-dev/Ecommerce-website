'use client';

import type { Address } from '@strideshop/api-client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { EmptyState } from '@/components/shared/empty-state';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { browserApi, callApi } from '@/lib/http/browser-api';
import { AddressForm } from './address-form';

const MAX_ADDRESSES = 10;

/** Đang mở form nào: thêm mới, sửa một địa chỉ, hoặc không có. */
type Editing = 'new' | string | null;

interface AddressBookProps {
  addresses: Address[];
}

export function AddressBook({ addresses }: AddressBookProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<Editing>(null);
  const [error, setError] = useState<string>();

  const finish = () => {
    setEditing(null);
    router.refresh();
  };

  /** Chạy một thao tác trên địa chỉ rồi tải lại danh sách. */
  async function act(request: ReturnType<typeof callApi>) {
    setError(undefined);
    const result = await request;
    if (result.ok) router.refresh();
    else
      setError(
        result.problem.detail ?? 'Không thực hiện được, bạn thử lại nhé.',
      );
  }

  return (
    <div className="flex flex-col gap-6">
      <FormError message={error} />
      {addresses.length === 0 && editing !== 'new' && (
        <EmptyState message="Bạn chưa lưu địa chỉ nào." />
      )}
      <ul className="flex flex-col gap-4">
        {addresses.map((address) => (
          <li
            key={address.id}
            className="rounded-lg border border-neutral-200 p-5"
          >
            {editing === address.id ? (
              <AddressForm
                address={address}
                onDone={finish}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <AddressCard
                address={address}
                onEdit={() => setEditing(address.id)}
                onMakeDefault={() =>
                  act(
                    callApi(
                      browserApi.PATCH('/me/addresses/{id}', {
                        params: { path: { id: address.id } },
                        body: { isDefault: true },
                      }),
                    ),
                  )
                }
                onDelete={() =>
                  act(
                    callApi(
                      browserApi.DELETE('/me/addresses/{id}', {
                        params: { path: { id: address.id } },
                      }),
                    ),
                  )
                }
              />
            )}
          </li>
        ))}
      </ul>
      {editing === 'new' ? (
        <AddressForm onDone={finish} onCancel={() => setEditing(null)} />
      ) : addresses.length < MAX_ADDRESSES ? (
        <Button className="self-start" onClick={() => setEditing('new')}>
          Thêm địa chỉ
        </Button>
      ) : (
        <p className="text-sm text-neutral-600">
          Bạn đã lưu tối đa {MAX_ADDRESSES} địa chỉ.
        </p>
      )}
    </div>
  );
}

interface AddressCardProps {
  address: Address;
  onEdit: () => void;
  onMakeDefault: () => void;
  onDelete: () => void;
}

function AddressCard({
  address,
  onEdit,
  onMakeDefault,
  onDelete,
}: AddressCardProps) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="font-semibold">
          {address.fullName}
          {address.isDefault && (
            <span className="ml-2 rounded-full bg-neutral-900 px-2 py-0.5 text-xs font-medium text-white">
              Mặc định
            </span>
          )}
        </p>
        <p className="text-sm text-neutral-600">{address.phone}</p>
        <p className="text-sm">
          {address.streetLine}, {address.ward}, {address.province}
        </p>
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <button
          type="button"
          onClick={onEdit}
          className="underline underline-offset-4"
        >
          Sửa
        </button>
        {!address.isDefault && (
          <button
            type="button"
            onClick={onMakeDefault}
            className="underline underline-offset-4"
          >
            Đặt làm mặc định
          </button>
        )}
        {confirming ? (
          <>
            <button
              type="button"
              onClick={onDelete}
              className="font-medium text-red-700 underline underline-offset-4"
            >
              Xác nhận xóa
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="underline underline-offset-4"
            >
              Giữ lại
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="underline underline-offset-4"
          >
            Xóa
          </button>
        )}
      </div>
    </div>
  );
}
