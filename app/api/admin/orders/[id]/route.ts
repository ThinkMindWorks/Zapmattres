import { NextRequest, NextResponse } from 'next/server'
import { updateOrderStatus } from '@/lib/orders'
import type { OrderStatus } from '@/lib/orders'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const body = await req.json()
    const order = await updateOrderStatus(id, body.status as OrderStatus)
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
    return NextResponse.json({ order })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Failed to update order.' }, { status: 500 })
  }
}
