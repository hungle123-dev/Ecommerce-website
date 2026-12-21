import { notFound } from 'next/navigation';
import { Breadcrumb } from '@/components/ui/breadcrumb';
import { EmptyState } from '@/components/ui/empty-state';
import {
  CategoryList,
  findCategoryTrail,
  getCategoryTree,
} from '@/features/catalog';

export default async function CategoryPage({
  params,
}: PageProps<'/c/[...path]'>) {
  const { path } = await params;
  const trail = findCategoryTrail(await getCategoryTree(), path.join('/'));
  const category = trail.at(-1);
  if (!category) notFound();

  return (
    <>
      <Breadcrumb
        items={[
          { href: '/', label: 'Trang chủ' },
          ...trail.map(({ path, name }) => ({
            href: `/c/${path}`,
            label: name,
          })),
        ]}
      />
      <h1 className="mt-4 mb-8 text-4xl font-black tracking-tight">
        {category.name}
      </h1>
      {category.children.length > 0 ? (
        <CategoryList categories={category.children} />
      ) : (
        <EmptyState message="Danh mục này chưa có sản phẩm." />
      )}
    </>
  );
}
