import type { Order } from '../order-types'
import { INTERNAL_RECIPIENTS, sendMail } from './transport'
import { internalOrderEmail, orderConfirmationEmail, statusUpdateEmail } from './templates'

// Fire-and-forget senders. An email problem must never fail or slow down an
// order or an admin status change, so every failure is logged and swallowed.

function dispatch(label: string, orderId: string, p: Promise<void>) {
  p.catch((err) => console.error(`[email] ${label} for ${orderId} failed:`, err?.message || err))
}

/** New order: confirmation to the customer + alert to the internal team. */
export function notifyOrderPlaced(order: Order) {
  if (order.customer_email) {
    const m = orderConfirmationEmail(order)
    dispatch('customer confirmation', order.order_id, sendMail({ to: order.customer_email, ...m }))
  }
  if (INTERNAL_RECIPIENTS.length) {
    const m = internalOrderEmail(order)
    dispatch('internal alert', order.order_id, sendMail({ to: INTERNAL_RECIPIENTS, replyTo: order.customer_email || undefined, ...m }))
  }
}

/** Admin changed the order status: tell the customer. */
export function notifyStatusChanged(order: Order) {
  if (!order.customer_email) return // orders placed before email was collected
  const m = statusUpdateEmail(order)
  dispatch(`status "${order.status}" update`, order.order_id, sendMail({ to: order.customer_email, ...m }))
}
