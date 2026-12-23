import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { addPincode, listPincodes } from '@/lib/pincodes'

export const dynamic = 'force-dynamic'

const NewPincode = z.object({
  prefix: z.string().trim().regex(/^[1-9]\d{2}$/, 'Enter the first 3 digits of the pincode'),
  city: z.string().trim().min(2, 'Enter the city name').max(60),
})

export async function GET() {
  return NextResponse.json({ pincodes: await listPincodes() })
}

export async function POST(req: NextRequest) {
  const parsed = NewPincode.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid input.' }, { status: 400 })
  }
  const pincode = await addPincode(parsed.data.prefix, parsed.data.city)
  if (!pincode) {
    return NextResponse.json({ error: `${parsed.data.prefix} is already in the list.` }, { status: 409 })
  }
  return NextResponse.json({ pincode })
}
