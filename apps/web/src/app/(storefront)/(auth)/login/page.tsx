import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthPage, LoginForm } from '@/features/auth';
import { safeRedirectPath } from '@/lib/utils/safe-redirect';

export const metadata: Metadata = { title: 'Đăng nhập' };

export default function LoginPage({ searchParams }: PageProps<'/login'>) {
  return (
    <AuthPage title="Đăng nhập">
      <Suspense>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthPage>
  );
}

async function Form({
  searchParams,
}: Pick<PageProps<'/login'>, 'searchParams'>) {
  const { next } = await searchParams;
  return <LoginForm next={safeRedirectPath(next)} />;
}
