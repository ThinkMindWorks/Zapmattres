'use client'

import { useState } from 'react'
import type { Order } from '@/lib/order-types'
import { ORDER_STATUSES } from '@/lib/order-types'

export default function TrackOrderPage() {
  const [orderId, setOrderId] = useState('')
  const [phone, setPhone] = useState('')
  const [orders, setOrders] = useState<Order[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSearch = async () => {
    setError('')
    setOrders([])
    if (!orderId.trim() || !phone.trim()) {
      setError('Enter both your order ID and the phone number used on the order.')
      return
    }
    setLoading(true)
    try {
      const res = await fetch(
        `/api/orders/lookup?order_id=${encodeURIComponent(orderId.trim())}&phone=${encodeURIComponent(phone.trim())}`
      )
      const data = await res.json()
      if (data.order) setOrders([data.order])
      else setError(data.error || 'No order found.')
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container-page max-w-xl py-10">
      <h1 className="text-2xl font-bold text-ink">Track Your Order</h1>
      <p className="mt-2 text-sm text-ink-muted">Enter your order ID and the phone number you ordered with.</p>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="Order ID, e.g. ZM1A2B3C4D"
          className="min-h-11 min-w-0 flex-1 rounded-full border border-border px-4 py-2.5 text-sm focus:border-primary focus:outline-none"
        />
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          inputMode="tel"
          placeholder="Phone number"
          className="min-h-11 min-w-0 flex-1 rounded-full border border-border px-4 py-2.5 text-sm focus:border-primary focus:outline-none"
        />
        <button
          onClick={handleSearch}
          disabled={loading}
          className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          {loading ? '...' : 'Track'}
        </button>
      </div>

      {error && <p className="mt-4 text-sm text-danger">{error}</p>}

      {orders.map((order) => (
        <div key={order.order_id} className="mt-6 rounded-xl border border-border p-5">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-ink">#{order.order_id}</p>
            <span className="text-xs text-ink-soft">{new Date(order.created_at).toLocaleDateString('en-IN')}</span>
          </div>

          <div className="mt-5 flex items-center overflow-x-auto pb-1">
            {ORDER_STATUSES.map((step, i) => {
              const currentIdx = ORDER_STATUSES.indexOf(order.status)
              const done = i <= currentIdx
              return (
                <div key={step} className="flex flex-1 items-center last:flex-none">
                  <div className="flex flex-col items-center">
                    <div className={`h-3 w-3 flex-none rounded-full ${done ? 'bg-primary' : 'bg-border'}`} />
                    <span className={`mt-1.5 w-20 whitespace-nowrap text-center text-[10px] ${done ? 'font-semibold text-ink' : 'text-ink-soft'}`}>
                      {step}
                    </span>
                  </div>
                  {i < ORDER_STATUSES.length - 1 && (
                    <div className={`mx-1 h-0.5 flex-1 ${i < currentIdx ? 'bg-primary' : 'bg-border'}`} />
                  )}
                </div>
              )
            })}
          </div>

          <div className="mt-5 border-t border-border pt-4 text-sm">
            <p className="text-ink-muted">Delivering to {order.delivery_address}, {order.pincode}</p>
            <p className="mt-1 font-semibold text-ink">
              Total: ₹{order.total_amount.toLocaleString('en-IN')} ({order.payment_mode})
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}
