import { NextRequest, NextResponse } from 'next/server'
import { getOrderForCustomer } from '@/lib/orders'
import { limitOrRespond } from '@/lib/rate-limit'

// Customer order lookup. Requires BOTH the order ID and the phone number on the
// order, so knowing one of them is not enough to read someone's name/address.
export async function GET(req: NextRequest) {
  const limited = limitOrRespond(req, 'orders:lookup', 20, 10 * 60 * 1000)
  if (limited) return limited

  const orderId = req.nextUrl.searchParams.get('order_id')?.trim()
  const phone = req.nextUrl.searchParams.get('phone')?.trim()

  if (!orderId || !phone) {
    return NextResponse.json({ error: 'Provide both order_id and the phone number used on the order.' }, { status: 400 })
  }

  const order = await getOrderForCustomer(orderId, phone)
  if (!order) {
    return NextResponse.json({ error: 'No order found for that order ID and phone number.' }, { status: 404 })
  }
  return NextResponse.json({ order })
}
