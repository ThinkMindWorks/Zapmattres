import { NextRequest, NextResponse } from 'next/server'
import { getOrderById, updateOrderStatus, ORDER_STATUSES } from '@/lib/orders'
import type { OrderStatus } from '@/lib/orders'
import { notifyStatusChanged } from '@/lib/email/notify'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const body = await req.json()
    const status = body.status as OrderStatus
    if (!ORDER_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Invalid status.' }, { status: 400 })
    }
    const before = await getOrderById(id)
    if (!before) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })

    const order = await updateOrderStatus(id, status)
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })

    // Email the customer only when the status actually changed.
    if (before.status !== order.status) notifyStatusChanged(order)

    return NextResponse.json({ order })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Failed to update order.' }, { status: 500 })
  }
}
