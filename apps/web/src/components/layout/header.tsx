import Link from 'next/link';
import { Suspense } from 'react';
import type { ReactNode } from 'react';

interface HeaderProps {
  /** Menu danh mục, do tính năng catalog cung cấp. */
  navigation: ReactNode;
  /** Nút đăng nhập hoặc tên người dùng, do tính năng auth cung cấp. */
  account: ReactNode;
}

export function Header({ navigation, account }: HeaderProps) {
  return (
    <header className="relative border-b border-neutral-200">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="text-xl font-black tracking-tight">
          StrideShop
        </Link>
        <Suspense>{navigation}</Suspense>
        <Suspense fallback={<span className="w-20" />}>{account}</Suspense>
      </div>
    </header>
  );
}
