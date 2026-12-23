import { query } from './db'
import { currentPromise } from './holidays'
import { NOT_SERVICEABLE_MESSAGE, type DeliveryResult } from './delivery'

export interface ServiceablePincode {
  prefix: string
  city: string
  enabled: boolean
}

export async function listPincodes(): Promise<ServiceablePincode[]> {
  return query<ServiceablePincode>(`SELECT prefix, city, enabled FROM serviceable_pincodes ORDER BY prefix`)
}

/** Returns null if the prefix already exists. */
export async function addPincode(prefix: string, city: string): Promise<ServiceablePincode | null> {
  const rows = await query<ServiceablePincode>(
    `INSERT INTO serviceable_pincodes (prefix, city) VALUES ($1, $2)
     ON CONFLICT (prefix) DO NOTHING RETURNING prefix, city, enabled`,
    [prefix, city]
  )
  return rows[0] ?? null
}

export async function setPincodeEnabled(prefix: string, enabled: boolean): Promise<ServiceablePincode | null> {
  const rows = await query<ServiceablePincode>(
    `UPDATE serviceable_pincodes SET enabled = $2, updated_at = now() WHERE prefix = $1
     RETURNING prefix, city, enabled`,
    [prefix, enabled]
  )
  return rows[0] ?? null
}

export async function checkDeliveryByPincode(pincode: string, now: Date = new Date()): Promise<DeliveryResult> {
  const clean = pincode.trim()
  if (!/^\d{6}$/.test(clean)) {
    return { covered: false, message: 'Please enter a valid 6-digit pincode.', pickupAvailable: false }
  }
  const rows = await query<{ city: string }>(
    `SELECT city FROM serviceable_pincodes WHERE prefix = $1 AND enabled LIMIT 1`,
    [clean.slice(0, 3)]
  )
  if (!rows[0]) {
    return { covered: false, message: NOT_SERVICEABLE_MESSAGE, pickupAvailable: false }
  }
  const { city } = rows[0]
  const p = await currentPromise(now)
  return {
    covered: true,
    city,
    etaHours: 24,
    promisedDate: p.date,
    message: p.sameDay
      ? `Great news! We deliver to ${city}. Order before 4 PM for delivery today (${p.dateLabel}).`
      : `Great news! We deliver to ${city}. Orders placed now are delivered on ${p.dateLabel}.`,
    pickupAvailable: true,
  }
}
