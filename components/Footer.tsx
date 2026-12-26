import Link from 'next/link'
import TalkToLiraButton from './TalkToLiraButton'

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-surface-alt">
      <div className="container-page grid grid-cols-2 gap-8 py-12 sm:grid-cols-4">
        <div className="col-span-2 sm:col-span-1">
          <div className="text-lg font-bold">
            Zap<span className="text-primary">mattress</span>
          </div>
          <p className="mt-3 text-sm text-ink-muted">Same day mattress delivery.</p>
          <p className="mt-1 text-xs text-ink-soft">Founded 2026 · 5,000+ orders delivered</p>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-ink">Shop</h4>
          <ul className="mt-1 text-sm text-ink-muted">
            <li><Link href="/catalogue" className="flex min-h-11 items-center hover:text-primary sm:min-h-8">All Mattresses</Link></li>
            <li><Link href="/delivery-check" className="flex min-h-11 items-center hover:text-primary sm:min-h-8">Check Delivery</Link></li>
            <li><Link href="/track-order" className="flex min-h-11 items-center hover:text-primary sm:min-h-8">Track Order</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-ink">Company</h4>
          <ul className="mt-1 text-sm text-ink-muted">
            <li><Link href="/about" className="flex min-h-11 items-center hover:text-primary sm:min-h-8">About Us</Link></li>
            <li><Link href="/faq" className="flex min-h-11 items-center hover:text-primary sm:min-h-8">FAQs</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-ink">Support</h4>
          <ul className="mt-1 text-sm text-ink-muted">
            <li><a href="tel:+911234567890" className="flex min-h-11 items-center hover:text-primary sm:min-h-8">Call Us</a></li>
            <li>
              <TalkToLiraButton className="flex min-h-11 items-center text-left hover:text-primary sm:min-h-8">
                Talk to Lira
              </TalkToLiraButton>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border px-4 pb-24 pt-4 text-center text-xs text-ink-soft sm:pb-4">
        © {new Date().getFullYear()} Zapmattress. All rights reserved. Cash on Delivery available on all orders.
      </div>
    </footer>
  )
}
