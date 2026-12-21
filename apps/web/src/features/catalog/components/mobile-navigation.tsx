'use client';

import type { CategoryNode } from '@strideshop/api-client';
import Link from 'next/link';
import { useState } from 'react';

export function MobileNavigation({
  categories,
}: {
  categories: CategoryNode[];
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div
      className="md:hidden"
      onKeyDown={(event) => event.key === 'Escape' && close()}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(!open)}
        className="h-11 px-2 font-medium"
      >
        {open ? 'Đóng' : 'Menu'}
      </button>
      <nav
        id="mobile-menu"
        aria-label="Danh mục"
        hidden={!open}
        className="absolute inset-x-0 top-full z-10 border-b border-neutral-200 bg-white px-6 py-4"
      >
        <ul className="flex flex-col">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                href={`/c/${category.path}`}
                onClick={close}
                className="block py-3 text-lg font-medium"
              >
                {category.name}
              </Link>
              {category.children.map((child) => (
                <Link
                  key={child.id}
                  href={`/c/${child.path}`}
                  onClick={close}
                  className="block py-3 pl-4 text-neutral-600"
                >
                  {child.name}
                </Link>
              ))}
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
