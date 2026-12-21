import Link from 'next/link';
import { getSession } from '@/lib/auth/get-session';

/** Liên kết tài khoản trên header. API lỗi thì coi như chưa đăng nhập, header vẫn dùng được. */
export async function AccountLink() {
  const session = await getSession().catch(() => null);

  return session ? (
    <Link href="/account" className="font-medium hover:underline">
      {session.fullName || 'Tài khoản'}
    </Link>
  ) : (
    <Link href="/login" className="font-medium hover:underline">
      Đăng nhập
    </Link>
  );
}
