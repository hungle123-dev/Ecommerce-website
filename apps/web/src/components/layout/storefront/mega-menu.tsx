import type { CategoryNode } from '@strideshop/api-client';
import Link from 'next/link';

interface MegaMenuProps {
  categories: CategoryNode[];
}

/** Menu cho màn hình rộng. Danh mục con mở khi rê chuột hoặc đi tới bằng phím Tab. */
export function MegaMenu({ categories }: MegaMenuProps) {
  return (
    <nav aria-label="Danh mục" className="hidden md:block">
      <ul className="flex gap-8">
        {categories.map((category) => (
          <li key={category.id} className="group relative">
            <Link
              href={`/c/${category.path}`}
              className="block py-5 font-medium hover:underline"
            >
              {category.name}
            </Link>
            {category.children.length > 0 && (
              <ul className="invisible absolute top-full left-0 z-10 min-w-48 rounded-b-lg border border-neutral-200 bg-white py-2 opacity-0 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                {category.children.map((child) => (
                  <li key={child.id}>
                    <Link
                      href={`/c/${child.path}`}
                      className="block px-4 py-2 hover:bg-neutral-100"
                    >
                      {child.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
