import type { CategoryNode } from '@strideshop/api-client';
import Link from 'next/link';

interface CategoryListProps {
  categories: CategoryNode[];
}

export function CategoryList({ categories }: CategoryListProps) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((category) => (
        <li key={category.id}>
          <Link
            href={`/c/${category.path}`}
            className="flex h-36 items-end rounded-lg bg-neutral-100 p-5 text-xl font-semibold hover:bg-neutral-200"
          >
            {category.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
