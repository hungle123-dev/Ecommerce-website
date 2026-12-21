import Link from 'next/link';
import { LogoutButton } from '@/features/auth/components/logout-button';

export function AccountSidebar() {
  return (
    <nav aria-label="Tài khoản" className="flex flex-col md:w-48">
      <Link href="/account" className="py-2 hover:underline">
        Hồ sơ
      </Link>
      <Link href="/account/addresses" className="py-2 hover:underline">
        Địa chỉ
      </Link>
      <LogoutButton />
    </nav>
  );
}
