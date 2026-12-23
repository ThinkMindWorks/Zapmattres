// Pure types/constants for orders — safe to import from client components.
// Persistence (fs-backed) lives in lib/orders.ts, which is server-only.

export interface OrderItem {
  product_id: string
  product_name: string
  size_label: string
  selling_price: number
  quantity: number
}

export type OrderStatus =
  | 'Order Accepted'
  | 'Packing'
  | 'Shipping'
  | 'In-transit'
  | 'Payment Pending'
  | 'Payment Completed'
  | 'Order Delivered'

export const ORDER_STATUSES: OrderStatus[] = [
  'Order Accepted',
  'Packing',
  'Shipping',
  'In-transit',
  'Payment Pending',
  'Payment Completed',
  'Order Delivered',
]

export interface DeliveryLocation {
  /** What the customer picked/typed, e.g. "DLF Phase 3, Gurugram" */
  label: string
  address?: string
  lat?: number
  lng?: number
  place_id?: string
  /** 'google' = picked from Google Places search, 'manual' = typed (used when no Maps key is configured) */
  source: 'google' | 'manual'
}

export type PaymentMode = 'Cash on Delivery' | 'Pre-Payment' | 'Call to Order'

export interface Order {
  order_id: string
  items: OrderItem[]
  total_amount: number
  customer_name: string
  customer_phone: string
  customer_email?: string | null
  delivery_address: string
  pincode: string
  delivery_location?: DeliveryLocation | null
  delivery_mode: 'instant_home' | 'store_pickup'
  payment_mode: PaymentMode
  status: OrderStatus
  eta_hours: number
  /** Delivery date promised at checkout (YYYY-MM-DD); absent on older orders */
  promised_date?: string | null
  created_at: string
}
