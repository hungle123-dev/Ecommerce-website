import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FormPage } from '@/components/shared/form-page';
import { LoginForm } from '@/features/auth/components/login-form';
import { safeRedirectPath } from '@/lib/utils/safe-redirect';

export const metadata: Metadata = { title: 'Đăng nhập' };

export default function LoginPage({ searchParams }: PageProps<'/login'>) {
  return (
    <FormPage title="Đăng nhập">
      <Suspense>
        <Form searchParams={searchParams} />
      </Suspense>
    </FormPage>
  );
}

async function Form({
  searchParams,
}: Pick<PageProps<'/login'>, 'searchParams'>) {
  const { next } = await searchParams;
  return <LoginForm next={safeRedirectPath(next)} />;
}
