import type { Order, OrderStatus } from '../order-types'
import { orderEtaLabel } from '../delivery'
import { SITE_URL } from './transport'

// ---------------------------------------------------------------------------
// Email templates. Inline-styled, table-based HTML (works in Gmail/Outlook/
// Apple Mail) plus a plain-text alternative for every message.
// All customer-supplied text goes through esc() before being placed in HTML.
// ---------------------------------------------------------------------------

const BRAND = '#1A73E8'
const INK = '#202124'
const MUTED = '#5F6368'
const BORDER = '#E8EAED'

export const SUPPORT_PHONE = process.env.SUPPORT_PHONE || '+91 12345 67890'

function esc(v: unknown): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const inr = (n: number) => '₹' + Number(n).toLocaleString('en-IN')

function mapsUrl(o: Order): string | null {
  const l = o.delivery_location
  if (!l) return null
  if (l.lat !== undefined && l.lng !== undefined) {
    return `https://www.google.com/maps/search/?api=1&query=${l.lat},${l.lng}`
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.label)}`
}

// --- layout pieces ----------------------------------------------------------

function layout(opts: { preheader: string; heading: string; intro?: string; body: string }): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(opts.heading)}</title></head>
<body style="margin:0;padding:0;background:#F8F9FA;font-family:Arial,Helvetica,sans-serif;color:${INK};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(opts.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F8F9FA;padding:24px 12px;"><tr><td align="center">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFFFF;border:1px solid ${BORDER};border-radius:12px;overflow:hidden;">
    <tr><td style="padding:20px 28px;border-bottom:1px solid ${BORDER};font-size:22px;font-weight:bold;color:${INK};">Zap<span style="color:${BRAND};">mattress</span></td></tr>
    <tr><td style="padding:28px 28px 8px 28px;">
      <h1 style="margin:0 0 8px 0;font-size:22px;line-height:1.3;color:${INK};">${esc(opts.heading)}</h1>
      ${opts.intro ? `<p style="margin:0;font-size:15px;line-height:1.6;color:${MUTED};">${opts.intro}</p>` : ''}
    </td></tr>
    <tr><td style="padding:8px 28px 28px 28px;">${opts.body}</td></tr>
    <tr><td style="padding:18px 28px;background:#F8F9FA;border-top:1px solid ${BORDER};font-size:12px;line-height:1.6;color:${MUTED};">
      Questions? Call or WhatsApp us on <strong>${esc(SUPPORT_PHONE)}</strong> or reply to this email.<br>
      Zapmattress · <a href="${SITE_URL}" style="color:${BRAND};text-decoration:none;">zapmattress.com</a>
    </td></tr>
  </table>
</td></tr></table></body></html>`
}

function notice(html: string, tone: 'info' | 'success' = 'info'): string {
  const bg = tone === 'success' ? '#E6F4EA' : '#FEF7E0'
  const bd = tone === 'success' ? '#34A853' : '#FBBC04'
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;"><tr><td style="background:${bg};border:1px solid ${bd};border-radius:10px;padding:14px 16px;font-size:14px;line-height:1.6;color:${INK};">${html}</td></tr></table>`
}

function button(label: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:18px 0 4px 0;"><tr><td style="background:${BRAND};border-radius:24px;"><a href="${href}" style="display:inline-block;padding:12px 26px;font-size:14px;font-weight:bold;color:#FFFFFF;text-decoration:none;">${esc(label)}</a></td></tr></table>`
}

function itemsTable(o: Order): string {
  const rows = o.items
    .map(
      (it) => `<tr>
  <td style="padding:10px 0;border-bottom:1px solid ${BORDER};font-size:14px;color:${INK};">${esc(it.product_name)}<br><span style="font-size:12px;color:${MUTED};">Size: ${esc(it.size_label)} · Qty: ${it.quantity}</span></td>
  <td align="right" style="padding:10px 0;border-bottom:1px solid ${BORDER};font-size:14px;color:${INK};white-space:nowrap;">${inr(it.selling_price * it.quantity)}</td></tr>`
    )
    .join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:6px;">${rows}
<tr><td style="padding:12px 0 0 0;font-size:15px;font-weight:bold;color:${INK};">Total</td><td align="right" style="padding:12px 0 0 0;font-size:15px;font-weight:bold;color:${INK};">${inr(o.total_amount)}</td></tr></table>`
}

function detailsBlock(o: Order, opts: { internal?: boolean } = {}): string {
  const map = mapsUrl(o)
  const line = (k: string, v: string) =>
    `<tr><td style="padding:4px 12px 4px 0;font-size:13px;color:${MUTED};vertical-align:top;white-space:nowrap;">${k}</td><td style="padding:4px 0;font-size:13px;color:${INK};">${v}</td></tr>`
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:14px;">
${line('Order ID', `<strong>${esc(o.order_id)}</strong>`)}
${line('Placed', esc(new Date(o.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })) + ' IST')}
${line('Payment', esc(o.payment_mode))}
${line('Delivery', o.delivery_mode === 'instant_home' ? 'Home delivery' : 'Store pickup')}
${line('Expected', esc(orderEtaLabel(o)))}
${opts.internal ? line('Customer', esc(o.customer_name)) : ''}
${line('Phone', esc(o.customer_phone))}
${o.customer_email ? line('Email', esc(o.customer_email)) : ''}
${line('Address', `${esc(o.delivery_address)}, ${esc(o.pincode)}`)}
${o.delivery_location ? line('Location', `${esc(o.delivery_location.label)}${map ? ` — <a href="${map}" style="color:${BRAND};text-decoration:none;">View on Google Maps</a>` : ''}`) : ''}
</table>`
}

// --- customer: order placed -------------------------------------------------

export function orderConfirmationEmail(o: Order) {
  const subject = `Order received: ${o.order_id} — Zapmattress`
  const html = layout({
    preheader: `Thank you ${o.customer_name}! We'll call you shortly to confirm order ${o.order_id}.`,
    heading: 'Thank you for your order!',
    intro: `Hi ${esc(o.customer_name)}, we've received your order <strong>${esc(o.order_id)}</strong>.`,
    body:
      notice(
        `<strong>What happens next</strong><br>
1. You will receive an <strong>order confirmation call</strong> (or WhatsApp message) from our Order Team on <strong>${esc(o.customer_phone)}</strong>.<br>
2. A <strong>₹500 payment link</strong> will then be sent to you to confirm <strong>same-day or 24-hour shipping</strong>. This is a <strong>refundable amount</strong> if you cancel.<br>
3. Your order will be shipped <strong>only after confirmation</strong> — please keep your phone handy.`
      ) +
      itemsTable(o) +
      detailsBlock(o) +
      button('Track your order', `${SITE_URL}/track-order`) +
      `<p style="margin:8px 0 0 0;font-size:12px;color:${MUTED};">To track, enter your order ID and the phone number above.</p>`,
  })
  const text = `Thank you for your order, ${o.customer_name}!

Order ID: ${o.order_id}
${o.items.map((i) => `- ${i.product_name} (${i.size_label}) x ${i.quantity}: ${inr(i.selling_price * i.quantity)}`).join('\n')}
Total: ${inr(o.total_amount)}   Payment: ${o.payment_mode}

WHAT HAPPENS NEXT
1. You will receive an order confirmation call / WhatsApp from our Order Team on ${o.customer_phone}.
2. A ₹500 payment link will then be sent to confirm same-day or 24-hour shipping. It is refundable if you cancel.
3. Your order is shipped only after confirmation.

Delivering to: ${o.delivery_address}, ${o.pincode}
Expected delivery: ${orderEtaLabel(o)}
Track: ${SITE_URL}/track-order (order ID + phone)
Questions? ${SUPPORT_PHONE}`
  return { subject, html, text }
}

// --- customer: status updates ----------------------------------------------

interface StatusCopy {
  subject: string
  heading: string
  message: string
  tone?: 'info' | 'success'
}

const STATUS_COPY: Record<OrderStatus, (o: Order) => StatusCopy> = {
  'Order Accepted': (o) => ({
    subject: `Order confirmed: ${o.order_id}`,
    heading: 'Your order is confirmed',
    message: 'Our team has confirmed your order. We are now getting it ready for dispatch.',
    tone: 'success',
  }),
  Packing: () => ({
    subject: 'We are packing your mattress',
    heading: 'Your order is being packed',
    message: 'Your mattress is being carefully packed at our warehouse. We will let you know as soon as it ships.',
  }),
  Shipping: () => ({
    subject: 'Your order is ready to ship',
    heading: 'Your order is ready to ship',
    message: 'Your order has been handed over for shipping. You will get another update when it is on its way.',
  }),
  'In-transit': (o) => ({
    subject: 'Your order is on its way',
    heading: 'Your order is on its way',
    message: `Your mattress is in transit to ${esc(o.pincode)}. Please keep your phone reachable so our delivery partner can contact you.`,
  }),
  'Payment Pending': (o) => ({
    subject: `Payment pending for order ${o.order_id}`,
    heading: 'Payment is pending',
    message:
      'We are waiting for your payment to proceed. If you have not received the payment link on your phone, or need help, call or WhatsApp us and we will resend it.',
  }),
  'Payment Completed': (o) => ({
    subject: `Payment received for order ${o.order_id}`,
    heading: 'Payment received — thank you!',
    message: 'We have received your payment. Your order will now move ahead for dispatch.',
    tone: 'success',
  }),
  'Order Delivered': () => ({
    subject: 'Your order has been delivered',
    heading: 'Delivered — enjoy your new mattress!',
    message:
      'Your order has been delivered. We hope you sleep wonderfully. If anything is not right, reply to this email or call us within your trial period and we will make it right.',
    tone: 'success',
  }),
}

/** Progress strip showing where the order is in the pipeline. */
function progress(status: OrderStatus): string {
  const steps: OrderStatus[] = ['Order Accepted', 'Packing', 'Shipping', 'In-transit', 'Order Delivered']
  // Payment statuses sit outside the physical pipeline; show nothing for them.
  const idx = steps.indexOf(status)
  if (idx < 0) return ''
  const cells = steps
    .map((s, i) => {
      const done = i <= idx
      return `<td align="center" style="width:20%;padding:0 2px;"><div style="height:6px;border-radius:3px;background:${done ? BRAND : BORDER};"></div><div style="margin-top:6px;font-size:10px;color:${done ? INK : MUTED};font-weight:${i === idx ? 'bold' : 'normal'};">${esc(s)}</div></td>`
    })
    .join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0 6px 0;"><tr>${cells}</tr></table>`
}

export function statusUpdateEmail(o: Order) {
  const c = STATUS_COPY[o.status](o)
  const html = layout({
    preheader: `${c.heading} — order ${o.order_id}`,
    heading: c.heading,
    intro: `Hi ${esc(o.customer_name)}, here is an update on order <strong>${esc(o.order_id)}</strong>.`,
    body:
      notice(`<strong>Status: ${esc(o.status)}</strong><br>${c.message}`, c.tone ?? 'info') +
      progress(o.status) +
      itemsTable(o) +
      detailsBlock(o) +
      button('Track your order', `${SITE_URL}/track-order`),
  })
  const text = `Hi ${o.customer_name},

Update on order ${o.order_id}
Status: ${o.status}

${c.message.replace(/&[a-z#0-9]+;/g, '')}

Total: ${inr(o.total_amount)} (${o.payment_mode})
Track: ${SITE_URL}/track-order (order ID + phone)
Questions? ${SUPPORT_PHONE}`
  return { subject: `${c.subject} — Zapmattress`, html, text }
}

// --- internal: new order alert ----------------------------------------------

export function internalOrderEmail(o: Order) {
  const subject = `New order ${o.order_id} — ${inr(o.total_amount)} — ${o.payment_mode} — ${o.customer_name}`
  const callTodo = notice(
    `<strong>Action needed:</strong> call / WhatsApp <strong>${esc(o.customer_name)}</strong> on <strong><a href="tel:+91${esc(o.customer_phone)}" style="color:${BRAND};text-decoration:none;">${esc(o.customer_phone)}</a></strong> to confirm the order, then send the ₹500 payment link. Ship only after confirmation.`
  )
  const html = layout({
    preheader: `New order ${o.order_id}: ${inr(o.total_amount)} (${o.payment_mode}) from ${o.customer_name}`,
    heading: `New order ${o.order_id}`,
    intro: `${inr(o.total_amount)} · ${esc(o.payment_mode)} · ${o.delivery_mode === 'instant_home' ? 'Home delivery' : 'Store pickup'} · Deliver ${orderEtaLabel(o)}`,
    body:
      callTodo +
      itemsTable(o) +
      detailsBlock(o, { internal: true }) +
      button('Open admin orders', `${SITE_URL}/admin`),
  })
  const text = `NEW ORDER ${o.order_id}

ACTION: call/WhatsApp ${o.customer_name} on ${o.customer_phone} to confirm, then send the ₹500 payment link. Ship only after confirmation.

${o.items.map((i) => `- ${i.product_name} (${i.size_label}) x ${i.quantity}: ${inr(i.selling_price * i.quantity)}`).join('\n')}
Total: ${inr(o.total_amount)}   Payment: ${o.payment_mode}   Delivery: ${o.delivery_mode}

Customer: ${o.customer_name}
Phone: ${o.customer_phone}
Email: ${o.customer_email ?? '-'}
Address: ${o.delivery_address}, ${o.pincode}
Location: ${o.delivery_location ? `${o.delivery_location.label} ${mapsUrl(o) ?? ''}` : '-'}
Admin: ${SITE_URL}/admin`
  return { subject, html, text }
}
