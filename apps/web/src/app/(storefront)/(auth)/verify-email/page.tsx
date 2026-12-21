import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FormPage } from '@/components/shared/form-page';
import { VerifyEmailPanel } from '@/features/auth/components/verify-email-panel';

export const metadata: Metadata = {
  title: 'Xác minh email',
  // Địa chỉ chứa token, không để công cụ tìm kiếm lưu lại.
  robots: { index: false },
};

export default function VerifyEmailPage({
  searchParams,
}: PageProps<'/verify-email'>) {
  return (
    <FormPage title="Xác minh email">
      <Suspense>
        <Panel searchParams={searchParams} />
      </Suspense>
    </FormPage>
  );
}

async function Panel({
  searchParams,
}: Pick<PageProps<'/verify-email'>, 'searchParams'>) {
  const { token } = await searchParams;
  return (
    <VerifyEmailPanel token={typeof token === 'string' ? token : undefined} />
  );
}
