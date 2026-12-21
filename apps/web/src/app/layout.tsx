import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'StrideShop',
  description: 'Giày, thời trang thể thao và phụ kiện',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body className="bg-white text-neutral-950 antialiased">{children}</body>
    </html>
  );
}
