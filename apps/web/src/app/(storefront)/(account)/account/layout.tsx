import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AccountSidebar } from '@/components/layout/account/account-sidebar';
import { getSession } from '@/lib/auth/get-session';

export default function AccountLayout({ children }: LayoutProps<'/account'>) {
  return (
    <Suspense>
      <SignedIn>{children}</SignedIn>
    </Suspense>
  );
}

/** Chưa đăng nhập thì chuyển tới trang đăng nhập. API vẫn kiểm tra lại ở từng yêu cầu. */
async function SignedIn({
  children,
}: Pick<LayoutProps<'/account'>, 'children'>) {
  if (!(await getSession())) redirect('/login?next=/account');

  return (
    <div className="grid gap-10 md:grid-cols-[12rem_1fr]">
      <AccountSidebar />
      <div>{children}</div>
    </div>
  );
}
