'use client';

import { ErrorState } from '@/components/shared/error-state';
import './globals.css';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  retry: () => void;
}

/** Dùng khi chính layout gốc bị lỗi, nên phải tự có html và body. */
export default function GlobalError({ error, retry }: GlobalErrorProps) {
  return (
    <html lang="vi">
      <body>
        <title>Lỗi | StrideShop</title>
        <ErrorState digest={error.digest} onRetry={retry} />
      </body>
    </html>
  );
}
