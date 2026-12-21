'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { browserApi, callApi } from '@/lib/http/browser-api';

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    await callApi(browserApi.POST('/auth/logout'));
    router.push('/');
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={pending}
      className="py-2 text-left hover:underline disabled:opacity-50"
    >
      Đăng xuất
    </button>
  );
}
