import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { AccountLink } from '@/features/auth';
import { CategoryNavigation } from '@/features/catalog';

export default function StorefrontLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header navigation={<CategoryNavigation />} account={<AccountLink />} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
        {children}
      </main>
      <Footer />
    </div>
  );
}
