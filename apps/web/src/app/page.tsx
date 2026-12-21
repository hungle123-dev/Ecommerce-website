import { Suspense } from 'react';
import { ApiStatus } from './api-status';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-6">
      <h1 className="text-4xl font-bold tracking-tight">StrideShop</h1>
      <p className="text-neutral-600">
        Khung dự án M07. Trang này gọi API từ server để kiểm tra kết nối.
      </p>
      <Suspense fallback={<p role="status">Đang kiểm tra API…</p>}>
        <ApiStatus />
      </Suspense>
    </main>
  );
}
