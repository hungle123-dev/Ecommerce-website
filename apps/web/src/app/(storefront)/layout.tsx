import { Footer } from '@/components/layout/storefront/footer';
import { Header } from '@/components/layout/storefront/header';

export default function StorefrontLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
        {children}
      </main>
      <Footer />
    </div>
  );
}
