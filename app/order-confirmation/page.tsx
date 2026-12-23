'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import type { Order } from '@/lib/orders'
import { orderEtaLabel } from '@/lib/delivery'
import { mapsLink } from '@/components/LocationPicker'

export default function OrderConfirmationPage() {
  return (
    <Suspense fallback={<div className="container-page py-20 text-center text-sm text-ink-muted">Loading…</div>}>
      <OrderConfirmationContent />
    </Suspense>
  )
}

function OrderConfirmationContent() {
  const params = useSearchParams()
  const orderId = params.get('order_id')
  const [order, setOrder] = useState<Order | null>(null)

  useEffect(() => {
    if (!orderId) return
    let phone = ''
    try {
      const saved = JSON.parse(sessionStorage.getItem('zm_last_order') || 'null')
      if (saved?.order_id === orderId) phone = saved.phone || ''
    } catch {}
    if (!phone) return // details are only shown to the browser that placed the order
    fetch(`/api/orders/lookup?order_id=${encodeURIComponent(orderId)}&phone=${encodeURIComponent(phone)}`)
      .then((r) => r.json())
      .then((data) => setOrder(data.order || null))
      .catch(() => {})
  }, [orderId])

  if (!orderId) {
    return <div className="container-page py-20 text-center text-sm text-ink-muted">No order specified.</div>
  }

  return (
    <div className="container-page max-w-xl py-16 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent-light">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#34A853" strokeWidth="3" strokeLinecap="round">
          <path d="M20 6L9 17l-5-5" />
        </svg>
      </div>
      <h1 className="mt-5 text-2xl font-bold text-ink">Order Confirmed!</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Order ID <span className="font-semibold text-ink">#{orderId}</span>
        {order && <> · {order.payment_mode}</>}
      </p>

      <div role="note" className="mt-6 rounded-xl border border-warn bg-[#FEF7E0] p-4 text-left text-sm text-ink">
        <p className="font-bold">Thank you for your order!</p>
        <p className="mt-1">
          You will receive an <span className="font-semibold">order confirmation call</span> from our Order Team. A{' '}
          <span className="font-semibold">₹500 payment link</span> will then be sent to you to confirm same-day or 24-hour shipping. This
          is a <span className="font-semibold">refundable amount</span> if you cancel.
        </p>
      </div>

      {order && (
        <div className="mt-8 rounded-xl border border-border p-5 text-left">
          <div className="flex justify-between text-sm">
            <span className="text-ink-muted">Status</span>
            <span className="font-semibold text-ink">{order.status}</span>
          </div>
          <div className="mt-2 flex justify-between text-sm">
            <span className="text-ink-muted">Estimated delivery</span>
            <span className="font-semibold text-ink">{orderEtaLabel(order)}</span>
          </div>
          <div className="mt-2 flex justify-between text-sm">
            <span className="text-ink-muted">Delivery mode</span>
            <span className="font-semibold text-ink">{order.delivery_mode === 'instant_home' ? 'Home Delivery' : 'Store Pickup'}</span>
          </div>
          <div className="mt-2 flex justify-between text-sm">
            <span className="text-ink-muted">Total</span>
            <span className="font-semibold text-ink">₹{order.total_amount.toLocaleString('en-IN')}</span>
          </div>
          {order.payment_mode === 'Call to Order' && (
            <p className="mt-3 rounded-lg bg-primary-light p-3 text-xs text-primary">
              Our sales specialist will call you shortly on {order.customer_phone} to confirm this order.
            </p>
          )}
          {order.payment_mode === 'Pre-Payment' && (
            <p className="mt-3 rounded-lg bg-primary-light p-3 text-xs text-primary">
              We&apos;ll share a secure payment link on {order.customer_phone} shortly to complete this order.
            </p>
          )}
          <div className="mt-4 border-t border-border pt-4">
            <p className="text-xs font-semibold text-ink-muted">Delivering to</p>
            <p className="mt-1 text-sm text-ink">{order.delivery_address}, {order.pincode}</p>
            {order.delivery_location && (
              <p className="mt-1 text-xs text-ink-muted">
                📍 {order.delivery_location.label}{' '}
                <a href={mapsLink(order.delivery_location)} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">View on map</a>
              </p>
            )}
            {order.customer_email && <p className="mt-1 text-xs text-ink-muted">✉️ {order.customer_email}</p>}
          </div>
        </div>
      )}

      <div className="mt-8 flex justify-center gap-3">
        <Link href="/track-order" className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-ink hover:border-primary">
          Track Order
        </Link>
        <Link href="/catalogue" className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover">
          Continue Shopping
        </Link>
      </div>
    </div>
  )
}
