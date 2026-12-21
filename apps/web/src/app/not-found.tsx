import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-4 px-6 py-24">
      <h1 className="text-3xl font-bold">Không tìm thấy trang</h1>
      <p className="text-neutral-600">
        Đường dẫn không đúng hoặc nội dung không còn được hiển thị.
      </p>
      <Link href="/" className="underline underline-offset-4">
        Về trang chủ
      </Link>
    </div>
  );
}
