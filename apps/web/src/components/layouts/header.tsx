import Link from 'next/link'
import type { ReactNode } from 'react'

export function Header({ nav, account }: { nav: ReactNode; account: ReactNode }) {
  return (
    <header>
      <div className="wrap flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/" className="brand">
            <svg width="33" height="33" viewBox="0 0 36 36" aria-hidden>
              <rect width="36" height="36" rx="10" fill="currentColor" />
              <path d="M9 10Q9 8 11 8H28L23 14H9ZM9 17H22L17 23H9ZM9 26H15L9 32Z" fill="white" />
            </svg>
            StrideShop
          </Link>
          {nav}
        </div>
        {account}
      </div>
    </header>
  )
}
