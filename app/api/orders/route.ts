import { NextRequest, NextResponse } from 'next/server'
import { createOrder, CreateOrderSchema, OrderError } from '@/lib/orders'
import { checkDeliveryByPincode } from '@/lib/pincodes'
import { notifyOrderPlaced } from '@/lib/email/notify'
import { limitOrRespond } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  const limited = limitOrRespond(req, 'orders:create', 10, 10 * 60 * 1000)
  if (limited) return limited

  const body = await req.json().catch(() => null)
  const parsed = CreateOrderSchema.safeParse(body)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    const field = first?.path.join('.') || 'request'
    return NextResponse.json({ error: `Invalid ${field}: ${first?.message ?? 'bad value'}` }, { status: 400 })
  }

  try {
    const delivery = await checkDeliveryByPincode(parsed.data.pincode)
    if (!delivery.covered) {
      return NextResponse.json({ error: delivery.message }, { status: 400 })
    }
    const order = await createOrder(parsed.data, delivery.etaHours || 24, delivery.promisedDate!)
    notifyOrderPlaced(order) // async, never blocks or fails the order
    return NextResponse.json({ order })
  } catch (err) {
    if (err instanceof OrderError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    console.error('[api/orders] createOrder failed:', err)
    return NextResponse.json({ error: 'Could not place your order. Please try again.' }, { status: 500 })
  }
}
