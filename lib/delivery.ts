// Delivery rules (pure functions, safe to import from client components).
// Which areas are serviceable lives in the database, see lib/pincodes.ts and
// /admin → Pincodes.

export interface DeliveryResult {
  covered: boolean
  city?: string
  etaHours?: number
  promisedDate?: string
  message: string
  pickupAvailable: boolean
}

export const NOT_SERVICEABLE_MESSAGE = 'Pin code not serviceable'

/** Orders placed from this hour (IST, 24h clock) are delivered the next day. */
export const CUTOFF_HOUR_IST = 16

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

export interface DeliveryPromise {
  sameDay: boolean
  /** YYYY-MM-DD */
  date: string
  /** e.g. "Thu, 24 Dec" */
  dateLabel: string
}

export function formatDeliveryDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
}

/**
 * The delivery date promised for an order placed at `placedAt`. We deliver every day:
 * before the cutoff it is today, after it tomorrow, and a public holiday moves it on a day.
 */
export function deliveryPromise(placedAt: Date = new Date(), holidays: ReadonlySet<string> = new Set()): DeliveryPromise {
  // Shift to IST, then read with the UTC getters so server timezone doesn't matter.
  const ist = new Date(placedAt.getTime() + IST_OFFSET_MS)
  const iso = (d: Date) => d.toISOString().slice(0, 10)
  let day = ist.getUTCHours() < CUTOFF_HOUR_IST ? ist : new Date(ist.getTime() + DAY_MS)
  while (holidays.has(iso(day))) day = new Date(day.getTime() + DAY_MS)
  const date = iso(day)
  return { sameDay: date === iso(ist), date, dateLabel: formatDeliveryDate(date) }
}

/** Text for an order's delivery estimate. Orders from before the pincode rules keep their hours. */
export function orderEtaLabel(order: { created_at: string; eta_hours: number; promised_date?: string | null }): string {
  if (order.promised_date) return `by ${formatDeliveryDate(order.promised_date)}`
  if (order.eta_hours > 24) return `within ${order.eta_hours} hours`
  return `by ${deliveryPromise(new Date(order.created_at)).dateLabel}`
}
