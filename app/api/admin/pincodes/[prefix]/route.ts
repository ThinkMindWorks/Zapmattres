import { NextRequest, NextResponse } from 'next/server'
import { setPincodeEnabled } from '@/lib/pincodes'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ prefix: string }> }) {
  const { prefix } = await params
  const body = await req.json().catch(() => null)
  if (typeof body?.enabled !== 'boolean') {
    return NextResponse.json({ error: 'enabled must be true or false.' }, { status: 400 })
  }
  const pincode = await setPincodeEnabled(prefix, body.enabled)
  if (!pincode) return NextResponse.json({ error: 'Pincode not found.' }, { status: 404 })
  return NextResponse.json({ pincode })
}
