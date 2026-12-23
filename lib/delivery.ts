// Delivery rules (pure functions, safe to import from client components).
// Which areas are serviceable lives in the database, see lib/pincodes.ts and
// /admin → Pincodes.

export interface DeliveryResult {
  covered: boolean
  city?: string
  etaHours?: number
  message: string
  pickupAvailable: boolean
}

export const NOT_SERVICEABLE_MESSAGE = 'Pin code not serviceable'

/** Orders placed from this hour (IST, 24h clock) are delivered the next business day. */
export const CUTOFF_HOUR_IST = 16

/** Days we deliver on: 0 = Sunday … 6 = Saturday. */
const BUSINESS_DAYS = [1, 2, 3, 4, 5, 6]

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

export interface DeliveryPromise {
  sameDay: boolean
  /** e.g. "Thu, 24 Dec" */
  dateLabel: string
}

/** The delivery date promised for an order placed at `placedAt`. */
export function deliveryPromise(placedAt: Date = new Date()): DeliveryPromise {
  // Shift to IST, then read with the UTC getters so server timezone doesn't matter.
  const ist = new Date(placedAt.getTime() + IST_OFFSET_MS)
  const sameDay = BUSINESS_DAYS.includes(ist.getUTCDay()) && ist.getUTCHours() < CUTOFF_HOUR_IST
  let day = ist
  if (!sameDay) {
    do day = new Date(day.getTime() + DAY_MS)
    while (!BUSINESS_DAYS.includes(day.getUTCDay()))
  }
  const dateLabel = day.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
  return { sameDay, dateLabel }
}

/** Text for an order's delivery estimate. Orders from before the pincode rules keep their hours. */
export function orderEtaLabel(order: { created_at: string; eta_hours: number }): string {
  if (order.eta_hours > 24) return `within ${order.eta_hours} hours`
  return `by ${deliveryPromise(new Date(order.created_at)).dateLabel}`
}
