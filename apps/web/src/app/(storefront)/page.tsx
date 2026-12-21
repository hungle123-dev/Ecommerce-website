import { Suspense } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import {
  CategoryList,
  CategoryListSkeleton,
  getCategoryTree,
} from '@/features/catalog';

export default function HomePage() {
  return (
    <>
      <h1 className="max-w-2xl text-5xl font-black tracking-tight text-balance">
        Giày và đồ thể thao cho mỗi ngày vận động
      </h1>
      <section aria-labelledby="categories" className="mt-16">
        <h2 id="categories" className="mb-6 text-2xl font-bold">
          Danh mục
        </h2>
        <Suspense fallback={<CategoryListSkeleton />}>
          <Categories />
        </Suspense>
      </section>
    </>
  );
}

async function Categories() {
  const categories = await getCategoryTree();
  if (categories.length === 0) {
    return <EmptyState message="Cửa hàng chưa có danh mục nào." />;
  }
  return <CategoryList categories={categories} />;
}
