'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { getCart, cartCount } from '@/lib/cart'
import MobileMenu from './MobileMenu'

export default function Header({ categories }: { categories: string[] }) {
  const [count, setCount] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const pathname = usePathname()
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  useEffect(() => {
    const update = () => setCount(cartCount(getCart()))
    update()
    window.addEventListener('cart-updated', update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener('cart-updated', update)
      window.removeEventListener('storage', update)
    }
  }, [])

  // Back/forward and programmatic navigation also close the menu.
  useEffect(() => setMenuOpen(false), [pathname])

  const navLink = 'whitespace-nowrap text-sm font-medium text-ink-muted hover:text-primary'

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex h-11 items-center">
              <span className="text-xl font-bold tracking-tight text-ink">
                Zap<span className="text-primary">mattress</span>
              </span>
            </Link>
            {/* Full navigation only where it fits; below lg it lives in the drawer. */}
            <nav className="hidden items-center gap-5 lg:flex">
              <Link href="/catalogue" className={navLink}>All Mattresses</Link>
              {categories.slice(0, 4).map((cat) => (
                <Link key={cat} href={`/catalogue?category=${encodeURIComponent(cat)}`} className={navLink}>
                  {cat}
                </Link>
              ))}
              <Link href="/delivery-check" className={navLink}>Check Delivery</Link>
              <Link href="/about" className={navLink}>About</Link>
            </nav>
          </div>

          <div className="flex items-center gap-1 sm:gap-3">
            <Link href="/track-order" className={`hidden sm:block ${navLink}`}>
              Track Order
            </Link>
            <Link
              href="/cart"
              className="relative flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-alt"
              aria-label={count > 0 ? `Cart, ${count} item${count > 1 ? 's' : ''}` : 'Cart'}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
              </svg>
              {count > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                  {count}
                </span>
              )}
            </Link>
            <button
              type="button"
              className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-alt lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M3 12h18M3 6h18M3 18h18" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Outside <header>: its backdrop-blur would otherwise clip a fixed child. */}
      <MobileMenu open={menuOpen} onClose={closeMenu} categories={categories} />
    </>
  )
}
