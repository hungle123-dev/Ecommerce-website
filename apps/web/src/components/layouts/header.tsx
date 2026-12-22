import { ArrowUpRight, BookOpen, Layers } from 'lucide-react'
import Link from 'next/link'

export function Header() {
  return (
    <header>
      <div className="wrap flex items-center justify-between">
        <div className="flex items-center gap-5">
          <Link href="/users" className="brand">
            <svg width="33" height="33" viewBox="0 0 36 36" aria-hidden>
              <rect width="36" height="36" rx="10" fill="currentColor" />
              <path d="M9 10Q9 8 11 8H28L23 14H9ZM9 17H22L17 23H9ZM9 26H15L9 32Z" fill="white" />
            </svg>
            StrideShop
          </Link>
          <span className="workspace hidden sm:flex items-center gap-2">
            <Layers size={16} />
            Không gian làm việc
          </span>
        </div>
        <a
          className="docs"
          href={process.env.NEXT_PUBLIC_DOCS_URL ?? 'http://127.0.0.1:3101/docs'}
          target="_blank"
          rel="noreferrer"
        >
          <BookOpen size={17} /> Tài liệu API <ArrowUpRight size={15} />
        </a>
      </div>
    </header>
  )
}
