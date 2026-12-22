import type { NextRequest } from 'next/server'

// ---------------------------------------------------------------------------
// Small in-memory fixed-window rate limiter.
//
// State lives in this Node process only. That is correct for the current
// deployment (a single PM2 process behind Nginx). If the app is ever run with
// several instances/cluster mode, move the counters to Redis or Postgres.
// ---------------------------------------------------------------------------

interface Bucket {
  count: number
  resetAt: number
}

declare global {
  // eslint-disable-next-line no-var
  var __zmRateBuckets: Map<string, Bucket> | undefined
}

const buckets: Map<string, Bucket> = (global.__zmRateBuckets ??= new Map())

export interface RateLimitResult {
  ok: boolean
  retryAfterSec: number
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now()
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k)
  }
  const b = buckets.get(key)
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, retryAfterSec: 0 }
  }
  b.count += 1
  if (b.count > limit) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((b.resetAt - now) / 1000)) }
  }
  return { ok: true, retryAfterSec: 0 }
}

/** Client IP as set by Nginx (`X-Real-IP` / `X-Forwarded-For`, see DEPLOYMENT.md). */
export function clientIp(req: NextRequest | Request): string {
  const h = req.headers
  const real = h.get('x-real-ip')
  if (real) return real.trim()
  const fwd = h.get('x-forwarded-for')
  if (fwd) return fwd.split(',').pop()!.trim() // last hop = the one Nginx appended
  return 'unknown'
}

/** Returns a 429 response if the caller is over the limit, otherwise null. */
export function limitOrRespond(
  req: NextRequest | Request,
  name: string,
  limit: number,
  windowMs: number
): Response | null {
  const r = rateLimit(`${name}:${clientIp(req)}`, limit, windowMs)
  if (r.ok) return null
  return Response.json(
    { error: 'Too many requests. Please wait a bit and try again.' },
    { status: 429, headers: { 'Retry-After': String(r.retryAfterSec) } }
  )
}
