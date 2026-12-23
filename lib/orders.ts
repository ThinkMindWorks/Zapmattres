import { nanoid } from 'nanoid'
import { z } from 'zod'
import { query, withTransaction } from './db'
import { PAYMENT_OPTION_LABELS, type PaymentOption, type Product } from './types'
import type { Order, OrderStatus } from './order-types'

// Re-export so existing server-side imports of these from '@/lib/orders' keep working.
export type { OrderItem, OrderStatus, PaymentMode, Order } from './order-types'
export { ORDER_STATUSES } from './order-types'

// ---------------------------------------------------------------------------
// Postgres-backed order store (see db/schema.sql). All functions are async —
// callers must `await` them.
// ---------------------------------------------------------------------------

interface OrderRow {
  order_id: string
  items: Order['items']
  total_amount: string
  customer_name: string
  customer_phone: string
  customer_email: string | null
  delivery_address: string
  pincode: string
  delivery_location: Order['delivery_location'] | null
  delivery_mode: Order['delivery_mode']
  payment_mode: Order['payment_mode']
  status: OrderStatus
  eta_hours: number
  promised_date: string | null
  created_at: Date
}

function rowToOrder(row: OrderRow): Order {
  return {
    order_id: row.order_id,
    items: row.items,
    total_amount: Number(row.total_amount),
    customer_name: row.customer_name,
    customer_phone: row.customer_phone,
    customer_email: row.customer_email,
    delivery_address: row.delivery_address,
    pincode: row.pincode,
    delivery_location: row.delivery_location,
    delivery_mode: row.delivery_mode,
    payment_mode: row.payment_mode,
    status: row.status,
    eta_hours: row.eta_hours,
    promised_date: row.promised_date,
    created_at: new Date(row.created_at).toISOString(),
  }
}

// ---------------------------------------------------------------------------
// Checkout input. The browser only tells us WHAT is being bought (product,
// size, quantity) and WHO it is for. Prices, totals, stock and payment-mode
// eligibility are all decided here from the database, never from the client.
// ---------------------------------------------------------------------------

const PAYMENT_OPTION_BY_MODE: Record<string, PaymentOption> = Object.fromEntries(
  Object.entries(PAYMENT_OPTION_LABELS).map(([opt, label]) => [label, opt as PaymentOption])
)

export const CreateOrderSchema = z.object({
  items: z
    .array(
      z.object({
        product_id: z.string().trim().min(1).max(100),
        size_label: z.string().trim().min(1).max(100),
        quantity: z.number().int().min(1).max(10),
      })
    )
    .min(1)
    .max(20),
  customer_name: z.string().trim().min(2).max(100),
  customer_phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s\-()]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, ''))
    .pipe(z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')),
  customer_email: z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address')),
  delivery_address: z.string().trim().min(10).max(500),
  delivery_location: z
    .object({
      label: z.string().trim().min(3, 'Search and select your location').max(300),
      address: z.string().trim().max(500).optional(),
      lat: z.number().min(-90).max(90).optional(),
      lng: z.number().min(-180).max(180).optional(),
      place_id: z.string().trim().max(300).optional(),
      source: z.enum(['google', 'manual']),
    })
    .refine(
      // When Google Maps is configured the customer must pick a real place (coordinates).
      (l) => !process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || (l.lat !== undefined && l.lng !== undefined),
      { message: 'Select your location from the search suggestions' }
    ),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
  delivery_mode: z.enum(['instant_home', 'store_pickup']).default('instant_home'),
  payment_mode: z.enum(['Cash on Delivery', 'Pre-Payment', 'Call to Order']).default('Cash on Delivery'),
})
export type CreateOrderInput = z.infer<typeof CreateOrderSchema>

/** Thrown for problems the customer can fix (bad cart, out of stock, ...). */
export class OrderError extends Error {
  constructor(message: string, public status = 400) {
    super(message)
  }
}

/** Normalise a phone number to its last 10 digits for comparison. */
export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '').slice(-10)
}

export async function createOrder(
  input: CreateOrderInput,
  etaHours: number,
  promisedDate: string
): Promise<Order> {
  // Merge duplicate lines (same product + size) so stock is checked once.
  const wanted = new Map<string, { product_id: string; size_label: string; quantity: number }>()
  for (const it of input.items) {
    const key = `${it.product_id}\u0000${it.size_label}`
    const prev = wanted.get(key)
    wanted.set(key, { ...it, quantity: (prev?.quantity ?? 0) + it.quantity })
  }
  const lines = [...wanted.values()]

  return withTransaction(async (q) => {
    // Lock the product rows so concurrent checkouts can't oversell.
    const ids = [...new Set(lines.map((l) => l.product_id))].sort()
    const rows = await q<{ product_id: string; product_name: string; status: string; variants: Product['variants']; payment_options: PaymentOption[]; pickup_available: boolean }>(
      `SELECT product_id, product_name, status, variants, payment_options, pickup_available
         FROM products WHERE product_id = ANY($1::text[]) ORDER BY product_id FOR UPDATE`,
      [ids]
    )
    const byId = new Map(rows.map((r) => [r.product_id, r]))

    const orderItems: Order['items'] = []
    let total = 0
    let common: PaymentOption[] | null = null

    for (const line of lines) {
      const p = byId.get(line.product_id)
      if (!p || p.status !== 'live') {
        throw new OrderError('One of the products in your cart is no longer available.', 409)
      }
      const variantIdx = p.variants.findIndex((v) => v.size_label === line.size_label)
      if (variantIdx < 0) {
        throw new OrderError(`${p.product_name} is not available in size ${line.size_label}.`, 409)
      }
      const v = p.variants[variantIdx]
      if (v.inventory_count < line.quantity) {
        throw new OrderError(
          v.inventory_count > 0
            ? `Only ${v.inventory_count} of ${p.product_name} (${v.size_label}) left in stock.`
            : `${p.product_name} (${v.size_label}) is out of stock.`,
          409
        )
      }
      if (input.delivery_mode === 'store_pickup' && !p.pickup_available) {
        throw new OrderError(`Store pickup is not available for ${p.product_name}.`, 400)
      }
      const opts = p.payment_options?.length ? p.payment_options : (['cod'] as PaymentOption[])
      common = common ? common.filter((o) => opts.includes(o)) : [...opts]

      v.inventory_count -= line.quantity
      total += v.selling_price * line.quantity
      orderItems.push({
        product_id: p.product_id,
        product_name: p.product_name,
        size_label: v.size_label,
        selling_price: v.selling_price,
        quantity: line.quantity,
      })
    }

    const chosen = PAYMENT_OPTION_BY_MODE[input.payment_mode]
    if (!common || common.length === 0) {
      throw new OrderError('These items cannot be bought together with a single payment method. Please order them separately.')
    }
    if (!common.includes(chosen)) {
      throw new OrderError(`${input.payment_mode} is not available for the items in your cart.`)
    }

    // Persist the decremented stock.
    for (const id of ids) {
      const p = byId.get(id)!
      await q(`UPDATE products SET variants = $2, updated_at = now() WHERE product_id = $1`, [
        id,
        JSON.stringify(p.variants),
      ])
    }

    // Orders paid online start in "Payment Pending" until confirmed; COD / call orders start "Order Accepted".
    const status: OrderStatus = input.payment_mode === 'Pre-Payment' ? 'Payment Pending' : 'Order Accepted'
    const order: Order = {
      order_id: `ZM${nanoid(8).toUpperCase()}`,
      items: orderItems,
      total_amount: total,
      customer_name: input.customer_name,
      customer_phone: input.customer_phone,
      customer_email: input.customer_email,
      delivery_address: input.delivery_address,
      pincode: input.pincode,
      delivery_location: input.delivery_location,
      delivery_mode: input.delivery_mode,
      payment_mode: input.payment_mode,
      status,
      eta_hours: etaHours,
      promised_date: promisedDate,
      created_at: new Date().toISOString(),
    }
    await q(
      `INSERT INTO orders (
        order_id, items, total_amount, customer_name, customer_phone, customer_email, delivery_address,
        pincode, delivery_location, delivery_mode, payment_mode, status, eta_hours, created_at, promised_date
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [
        order.order_id,
        JSON.stringify(order.items),
        order.total_amount,
        order.customer_name,
        order.customer_phone,
        order.customer_email,
        order.delivery_address,
        order.pincode,
        JSON.stringify(order.delivery_location),
        order.delivery_mode,
        order.payment_mode,
        order.status,
        order.eta_hours,
        order.created_at,
        order.promised_date,
      ]
    )
    return order
  })
}

export async function getOrderById(orderId: string): Promise<Order | undefined> {
  const rows = await query<OrderRow>(`SELECT * FROM orders WHERE order_id = $1 LIMIT 1`, [orderId])
  return rows[0] ? rowToOrder(rows[0]) : undefined
}

/**
 * Customer-facing lookup: the order ID alone is not enough, the phone number on
 * the order must match too. Returns undefined for both "no such order" and
 * "wrong phone" so callers can't tell the two apart.
 */
export async function getOrderForCustomer(orderId: string, phone: string): Promise<Order | undefined> {
  const order = await getOrderById(orderId)
  if (!order) return undefined
  const given = normalizePhone(phone)
  if (given.length < 10 || normalizePhone(order.customer_phone) !== given) return undefined
  return order
}

export async function getAllOrders(): Promise<Order[]> {
  const rows = await query<OrderRow>(`SELECT * FROM orders ORDER BY created_at DESC`)
  return rows.map(rowToOrder)
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order | null> {
  const rows = await query<OrderRow>(
    `UPDATE orders SET status = $2 WHERE order_id = $1 RETURNING *`,
    [orderId, status]
  )
  return rows[0] ? rowToOrder(rows[0]) : null
}
