import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { addHoliday, listHolidays } from '@/lib/holidays'

export const dynamic = 'force-dynamic'

const NewHoliday = z.object({
  day: z.iso.date('Pick a date'),
  name: z.string().trim().min(2, 'Enter the holiday name').max(60),
})

export async function GET() {
  return NextResponse.json({ holidays: await listHolidays() })
}

export async function POST(req: NextRequest) {
  const parsed = NewHoliday.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid input.' }, { status: 400 })
  }
  const holiday = await addHoliday(parsed.data.day, parsed.data.name)
  if (!holiday) return NextResponse.json({ error: 'That date is already in the list.' }, { status: 409 })
  return NextResponse.json({ holiday })
}
