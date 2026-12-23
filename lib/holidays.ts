import { query } from './db'
import { deliveryPromise, type DeliveryPromise } from './delivery'

export interface PublicHoliday {
  day: string // YYYY-MM-DD
  name: string
  enabled: boolean
}

export async function listHolidays(): Promise<PublicHoliday[]> {
  return query<PublicHoliday>(`SELECT day, name, enabled FROM public_holidays ORDER BY day`)
}

/** Returns null if the date is already listed. */
export async function addHoliday(day: string, name: string): Promise<PublicHoliday | null> {
  const rows = await query<PublicHoliday>(
    `INSERT INTO public_holidays (day, name) VALUES ($1, $2)
     ON CONFLICT (day) DO NOTHING RETURNING day, name, enabled`,
    [day, name]
  )
  return rows[0] ?? null
}

export async function setHolidayEnabled(day: string, enabled: boolean): Promise<PublicHoliday | null> {
  const rows = await query<PublicHoliday>(
    `UPDATE public_holidays SET enabled = $2 WHERE day = $1 RETURNING day, name, enabled`,
    [day, enabled]
  )
  return rows[0] ?? null
}

/** The delivery promise for an order placed now, taking holidays into account. */
export async function currentPromise(now: Date = new Date()): Promise<DeliveryPromise> {
  const rows = await query<{ day: string }>(`SELECT day FROM public_holidays WHERE enabled`)
  return deliveryPromise(now, new Set(rows.map((r) => r.day)))
}
