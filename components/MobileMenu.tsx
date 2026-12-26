'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Mic, X } from 'lucide-react'

const row = 'flex min-h-12 w-full items-center justify-between rounded-lg px-3 text-base font-medium text-ink hover:bg-surface-alt'

/**
 * Slide-in navigation drawer for phones and tablets. A native modal <dialog>
 * gives focus trapping, Escape to close and focus return to the menu button.
 */
export default function MobileMenu({
  open,
  onClose,
  categories,
}: {
  open: boolean
  onClose: () => void
  categories: string[]
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [shopOpen, setShopOpen] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!open) {
      dialog.close()
      return
    }
    if (!dialog.open) dialog.showModal()

    // Lock the page behind the drawer, and close it if the screen grows to desktop width.
    const previousOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    const desktop = window.matchMedia('(min-width: 1024px)')
    const onResize = () => desktop.matches && onClose()
    desktop.addEventListener('change', onResize)
    return () => {
      document.documentElement.style.overflow = previousOverflow
      desktop.removeEventListener('change', onResize)
    }
  }, [open, onClose])

  return (
    <dialog
      ref={ref}
      id="mobile-menu"
      aria-label="Site menu"
      onClose={onClose}
      onClick={(e) => {
        // A tap on the dimmed backdrop, or on any link, closes the drawer.
        const target = e.target as HTMLElement
        if (target === ref.current || target.closest('a')) onClose()
      }}
      className="m-0 ml-auto h-[100dvh] max-h-none w-[85%] max-w-sm overflow-hidden bg-surface p-0 text-ink shadow-elevated backdrop:bg-black/50 open:animate-drawer-in"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-16 flex-none items-center justify-between border-b border-border pl-5 pr-2">
          <span className="text-lg font-bold">
            Zap<span className="text-primary">mattress</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-alt"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto overscroll-contain px-2 py-3">
          <Link href="/catalogue" className={row}>All Mattresses</Link>

          {categories.length > 0 && (
            <div>
              <button
                type="button"
                className={row}
                aria-expanded={shopOpen}
                aria-controls="mobile-menu-categories"
                onClick={() => setShopOpen((v) => !v)}
              >
                Shop by category
                <ChevronDown className={`h-5 w-5 text-ink-muted transition-transform ${shopOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              <ul id="mobile-menu-categories" hidden={!shopOpen} className="ml-3 border-l border-border pl-2">
                {categories.map((cat) => (
                  <li key={cat}>
                    <Link href={`/catalogue?category=${encodeURIComponent(cat)}`} className={`${row} !text-sm !text-ink-muted`}>
                      {cat}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Link href="/delivery-check" className={row}>Check Delivery</Link>
          <Link href="/track-order" className={row}>Track Order</Link>
          <Link href="/cart" className={row}>Cart</Link>

          <div className="my-2 border-t border-border" />
          <Link href="/about" className={row}>About Us</Link>
          <Link href="/faq" className={row}>FAQs</Link>
        </nav>

        <div className="flex-none border-t border-border p-4">
          <button
            type="button"
            onClick={() => {
              onClose()
              window.dispatchEvent(new Event('open-lira'))
            }}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-white hover:bg-primary-hover"
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
            Talk to Lira
          </button>
        </div>
      </div>
    </dialog>
  )
}
