import Link from 'next/link';
import { Suspense } from 'react';
import { getCategoryTree } from '@/features/category/api/get-category-tree';
import { AccountLink } from './account-link';
import { MegaMenu } from './mega-menu';
import { MobileNavigation } from './mobile-navigation';

export function Header() {
  return (
    <header className="relative border-b border-neutral-200">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="text-xl font-black tracking-tight">
          StrideShop
        </Link>
        <Suspense>
          <Navigation />
        </Suspense>
        <Suspense fallback={<span className="w-20" />}>
          <AccountLink />
        </Suspense>
      </div>
    </header>
  );
}

async function Navigation() {
  // Menu lỗi thì chỉ ẩn menu, phần còn lại của trang vẫn dùng được.
  const categories = await getCategoryTree().catch(() => []);
  if (categories.length === 0) return null;

  return (
    <>
      <MegaMenu categories={categories} />
      <MobileNavigation categories={categories} />
    </>
  );
}
