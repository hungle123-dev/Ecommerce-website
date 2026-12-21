import Link from 'next/link';
import { Button } from '@/components/ui/button';

interface ErrorStateProps {
  /** Mã để đối chiếu với log của server. */
  digest?: string;
  onRetry: () => void;
}

export function ErrorState({ digest, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-xl flex-col items-start gap-4 px-6 py-24"
    >
      <h1 className="text-3xl font-bold">Chưa tải được trang</h1>
      <p className="text-neutral-600">
        Hệ thống đang gặp sự cố. Bạn thử lại sau ít phút nhé.
      </p>
      {digest && <p className="text-sm text-neutral-600">Mã lỗi: {digest}</p>}
      <div className="flex items-center gap-6">
        <Button onClick={onRetry}>Thử lại</Button>
        <Link href="/" className="underline underline-offset-4">
          Về trang chủ
        </Link>
      </div>
    </div>
  );
}
