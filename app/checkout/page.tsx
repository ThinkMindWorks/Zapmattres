'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getCart, cartTotal, clearCart, type CartItem } from '@/lib/cart'
import { NOT_SERVICEABLE_MESSAGE, type DeliveryResult } from '@/lib/delivery'
import LocationPicker from '@/components/LocationPicker'
import type { DeliveryLocation } from '@/lib/order-types'
import type { PaymentOption } from '@/lib/types'
import { PAYMENT_OPTION_LABELS } from '@/lib/types'

const PAYMENT_MODE_BY_OPTION: Record<PaymentOption, 'Cash on Delivery' | 'Pre-Payment' | 'Call to Order'> = {
  cod: 'Cash on Delivery',
  prepay: 'Pre-Payment',
  call: 'Call to Order',
}

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartItem[]>([])
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', pincode: '' })
  const [location, setLocation] = useState<DeliveryLocation | null>(null)
  const [touched, setTouched] = useState(false)
  const [deliveryMode, setDeliveryMode] = useState<'instant_home' | 'store_pickup'>('instant_home')
  const [paymentOption, setPaymentOption] = useState<PaymentOption | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  useEffect(() => {
    setCart(getCart())
  }, [])

  // Red border only after the first submit attempt.
  const field = (empty: boolean) =>
    `rounded-lg border px-4 py-2.5 text-sm focus:border-primary focus:outline-none ${touched && empty ? 'border-danger' : 'border-border'}`

  const total = cartTotal(cart)
  // Serviceability is configured in /admin, so ask the server. The result is kept
  // with the pincode it belongs to, so a stale answer is never applied.
  const [checked, setChecked] = useState<{ pincode: string; result: DeliveryResult } | null>(null)
  useEffect(() => {
    const pincode = form.pincode
    if (pincode.length !== 6) return
    let cancelled = false
    fetch(`/api/delivery-check?pincode=${pincode}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((result) => !cancelled && result && setChecked({ pincode, result }))
      .catch(() => {}) // the server checks again when the order is placed
    return () => {
      cancelled = true
    }
  }, [form.pincode])
  const delivery = checked && checked.pincode === form.pincode ? checked.result : null
  const notServiceable = delivery !== null && !delivery.covered

  // Payment methods available for checkout = intersection of every cart item's
  // storefront payment_options (set per-product in the Catalog Manager).
  const availableOptions = useMemo<PaymentOption[]>(() => {
    if (cart.length === 0) return ['cod']
    const all: PaymentOption[][] = cart.map((c) => c.payment_options?.length ? c.payment_options : ['cod'])
    const intersection = all.reduce((acc, opts) => acc.filter((o) => opts.includes(o)))
    return intersection.length > 0 ? intersection : (['cod'] as PaymentOption[])
  }, [cart])

  useEffect(() => {
    if (!paymentOption || !availableOptions.includes(paymentOption)) {
      setPaymentOption(availableOptions[0] || 'cod')
    }
  }, [availableOptions, paymentOption])

  const mixedPaymentWarning =
    cart.length > 1 &&
    new Set(cart.map((c) => JSON.stringify([...(c.payment_options || ['cod'])].sort()))).size > 1 &&
    availableOptions.length < Math.max(...cart.map((c) => (c.payment_options || ['cod']).length))

  const handleSubmit = async () => {
    setError('')
    setTouched(true)
    if (!form.name.trim() || form.phone.length !== 10 || !form.email.trim() || !form.address.trim() || form.pincode.length !== 6 || !location) {
      setError('All fields are mandatory. Please fill in every field, including your location, a 10-digit phone number and a 6-digit pincode.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      setError('Please enter a valid email address.')
      return
    }
    if (notServiceable) {
      setError(NOT_SERVICEABLE_MESSAGE)
      return
    }
    if (cart.length === 0) {
      setError('Your cart is empty.')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((c) => ({
            product_id: c.product_id,
            size_label: c.size_label,
            quantity: c.quantity,
          })),
          customer_name: form.name,
          customer_phone: form.phone,
          customer_email: form.email.trim(),
          delivery_location: location,
          delivery_address: form.address,
          pincode: form.pincode,
          delivery_mode: deliveryMode,
          payment_mode: PAYMENT_MODE_BY_OPTION[paymentOption || 'cod'],
        }),
      })
      const data = await res.json()
      if (data.order) {
        // The confirmation page needs the phone number to look the order up.
        try {
          sessionStorage.setItem('zm_last_order', JSON.stringify({ order_id: data.order.order_id, phone: data.order.customer_phone }))
        } catch {}
        clearCart()
        router.push(`/order-confirmation?order_id=${data.order.order_id}`)
      } else {
        setError(data.error || 'Something went wrong. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (cart.length === 0) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-xl font-bold text-ink">Your cart is empty</h1>
        <p className="mt-2 text-sm text-ink-muted">Add a mattress to your cart before checking out.</p>
      </div>
    )
  }

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-bold text-ink">Checkout</h1>
      <div role="note" className="mt-4 flex gap-3 rounded-xl border border-warn bg-[#FEF7E0] p-4 text-sm text-ink">
        <span aria-hidden className="text-lg leading-none">📞</span>
        <p>
          <span className="font-bold">Please note:</span> you will receive a <span className="font-semibold">call or WhatsApp message</span> on
          the phone number you provide to confirm your order. Please enter accurate details and be ready to confirm.{' '}
          <span className="font-semibold">Your order will be shipped only after confirmation.</span>
        </p>
      </div>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <div className="rounded-xl border border-border p-5">
            <h2 className="text-sm font-semibold text-ink">Delivery Details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <input
                placeholder="Full Name *"
                required
                aria-required="true"
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={`${field(!form.name.trim())} sm:col-span-2`}
              />
              <input
                placeholder="Phone Number (WhatsApp) *"
                required
                aria-required="true"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                className={field(form.phone.length !== 10)}
              />
              <input
                placeholder="Email Address *"
                required
                aria-required="true"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={field(!form.email.trim())}
              />
              <input
                placeholder="Pincode *"
                required
                aria-required="true"
                inputMode="numeric"
                autoComplete="postal-code"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                className={`${field(form.pincode.length !== 6)} sm:col-span-2`}
              />
              {delivery && (
                <div
                  role={delivery.covered ? 'status' : 'alert'}
                  className={`rounded-lg p-3 sm:col-span-2 text-sm ${delivery.covered ? 'bg-accent-light text-accent' : 'border border-danger bg-danger/10 font-semibold text-danger'}`}
                >
                  {delivery.message}
                </div>
              )}
              <textarea
                placeholder="Full Delivery Address *"
                required
                aria-required="true"
                autoComplete="street-address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                rows={3}
                className={`${field(!form.address.trim())} sm:col-span-2`}
              />
              <div className="sm:col-span-2">
                <p className="mb-1.5 text-xs font-semibold text-ink-muted">Location on Google Maps *</p>
                <LocationPicker value={location} onChange={setLocation} invalid={touched && !location} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border p-5">
            <h2 className="text-sm font-semibold text-ink">Delivery Mode</h2>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <button
                onClick={() => setDeliveryMode('instant_home')}
                className={`flex-1 rounded-lg border px-4 py-3 text-left text-sm ${deliveryMode === 'instant_home' ? 'border-primary bg-primary-light' : 'border-border'}`}
              >
                <p className="font-semibold text-ink">Home Delivery</p>
                <p className="text-xs text-ink-muted">Instant delivery, where available</p>
              </button>
              <button
                onClick={() => setDeliveryMode('store_pickup')}
                className={`flex-1 rounded-lg border px-4 py-3 text-left text-sm ${deliveryMode === 'store_pickup' ? 'border-primary bg-primary-light' : 'border-border'}`}
              >
                <p className="font-semibold text-ink">Store Pickup</p>
                <p className="text-xs text-ink-muted">Pick up from your nearest hub</p>
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-border p-5">
            <h2 className="text-sm font-semibold text-ink">Payment Method</h2>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              {availableOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setPaymentOption(opt)}
                  className={`flex-1 rounded-lg border px-4 py-3 text-left text-sm ${
                    paymentOption === opt ? 'border-primary bg-primary-light' : 'border-border'
                  }`}
                >
                  <p className="font-semibold text-ink">{PAYMENT_OPTION_LABELS[opt]}</p>
                  <p className="text-xs text-ink-muted">
                    {opt === 'cod' && 'Pay in cash when your mattress arrives'}
                    {opt === 'prepay' && 'Our team will share a secure payment link to confirm the order'}
                    {opt === 'call' && 'Our sales specialist will call to confirm details and payment'}
                  </p>
                </button>
              ))}
            </div>
            {mixedPaymentWarning && (
              <p className="mt-3 text-xs text-ink-soft">
                Some payment methods aren&apos;t available across every item in your cart — showing only methods common to all items.
              </p>
            )}
          </div>

          {error && <p className="text-sm text-danger">{error}</p>}
        </div>

        <div className="h-fit rounded-xl border border-border p-5">
          <h2 className="text-sm font-semibold text-ink">Order Summary</h2>
          <div className="mt-4 space-y-2">
            {cart.map((item) => (
              <div key={`${item.product_id}-${item.size_label}`} className="flex justify-between text-sm text-ink-muted">
                <span className="line-clamp-1">{item.product_name} ({item.size_label}) × {item.quantity}</span>
                <span className="flex-shrink-0 pl-2">₹{(item.selling_price * item.quantity).toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between border-t border-border pt-3 text-base font-bold text-ink">
            <span>Total</span>
            <span>₹{total.toLocaleString('en-IN')}</span>
          </div>
          <button
            onClick={handleSubmit}
            disabled={submitting || notServiceable}
            className="mt-5 w-full rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
          >
            {submitting
              ? 'Placing Order…'
              : paymentOption === 'call'
              ? 'Request Callback to Confirm Order'
              : paymentOption === 'prepay'
              ? 'Confirm Order (Pre-Payment)'
              : 'Confirm Order (COD)'}
          </button>
        </div>
      </div>
    </div>
  )
}
