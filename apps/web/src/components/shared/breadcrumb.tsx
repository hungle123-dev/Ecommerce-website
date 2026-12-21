import Link from 'next/link';

interface BreadcrumbItem {
  href: string;
  label: string;
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Vị trí hiện tại">
      <ol className="flex flex-wrap gap-2 text-sm text-neutral-600">
        {items.map(({ href, label }, index) => {
          const isCurrent = index === items.length - 1;
          return (
            <li key={href} className="flex gap-2">
              {index > 0 && <span aria-hidden="true">/</span>}
              {isCurrent ? (
                <span aria-current="page">{label}</span>
              ) : (
                <Link href={href} className="hover:underline">
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
