import type { ReactNode } from 'react';

interface AuthPageProps {
  title: string;
  children: ReactNode;
}

/** Khung cho các trang chỉ có một form, như đăng nhập và đăng ký. */
export function AuthPage({ title, children }: AuthPageProps) {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-8">
      <h1 className="text-3xl font-black tracking-tight">{title}</h1>
      {children}
    </div>
  );
}
