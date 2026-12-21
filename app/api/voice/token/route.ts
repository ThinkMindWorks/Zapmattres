import { NextResponse } from 'next/server'
import { NextRequest } from 'next/server'
import { GoogleGenAI } from '@google/genai'
import { limitOrRespond } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  // Each token costs real Gemini Live minutes — keep per-IP minting modest.
  const limited = limitOrRespond(req, 'voice:token', 6, 10 * 60 * 1000)
  if (limited) return limited

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not configured on the server.' },
      { status: 500 }
    )
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: 'v1alpha' },
    })

    const now = Date.now()
    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime: new Date(now + 30 * 60 * 1000).toISOString(),
        newSessionExpireTime: new Date(now + 5 * 60 * 1000).toISOString(),
      },
    })

    return NextResponse.json({ token: token.name })
  } catch (err: any) {
    console.error('[api/voice/token] Failed to create ephemeral token:', err)
    return NextResponse.json(
      { error: err?.message || 'Failed to create voice session token.' },
      { status: 500 }
    )
  }
}
