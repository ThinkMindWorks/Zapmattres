import { NextRequest, NextResponse } from 'next/server'
import { setHolidayEnabled } from '@/lib/holidays'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ day: string }> }) {
  const { day } = await params
  const body = await req.json().catch(() => null)
  if (typeof body?.enabled !== 'boolean') {
    return NextResponse.json({ error: 'enabled must be true or false.' }, { status: 400 })
  }
  const holiday = await setHolidayEnabled(day, body.enabled)
  if (!holiday) return NextResponse.json({ error: 'Holiday not found.' }, { status: 404 })
  return NextResponse.json({ holiday })
}
