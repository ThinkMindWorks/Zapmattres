import { NextRequest, NextResponse } from 'next/server'
import { checkDeliveryByPincode } from '@/lib/pincodes'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const pincode = req.nextUrl.searchParams.get('pincode') || ''
  const result = await checkDeliveryByPincode(pincode)
  return NextResponse.json(result)
}
