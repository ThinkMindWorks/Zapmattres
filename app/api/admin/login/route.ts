import { NextRequest, NextResponse } from 'next/server'
import { limitOrRespond } from '@/lib/rate-limit'
import { ADMIN_COOKIE_NAME, createAdminSessionToken, verifyAdminCredentials } from '@/lib/admin-auth'

export async function POST(req: NextRequest) {
  const limited = limitOrRespond(req, 'admin:login', 8, 15 * 60 * 1000)
  if (limited) return limited

  const body = await req.json().catch(() => null)
  const username = body?.username || ''
  const password = body?.password || ''

  if (!verifyAdminCredentials(username, password)) {
    return NextResponse.json({ error: 'Incorrect username or password.' }, { status: 401 })
  }

  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_COOKIE_NAME, await createAdminSessionToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  })
  return res
}
