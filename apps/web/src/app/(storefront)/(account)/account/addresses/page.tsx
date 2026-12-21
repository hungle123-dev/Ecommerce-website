import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { getAddresses } from '@/features/account/api/get-account';
import { AddressBook } from '@/features/account/components/address-book';

export const metadata: Metadata = { title: 'Địa chỉ' };

export default function AddressesPage() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-black tracking-tight">Địa chỉ</h1>
      <Suspense fallback={<Skeleton className="h-40 max-w-md" />}>
        <Addresses />
      </Suspense>
    </>
  );
}

async function Addresses() {
  await connection();
  return <AddressBook addresses={await getAddresses()} />;
}
