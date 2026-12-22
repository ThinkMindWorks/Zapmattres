import nodemailer, { type Transporter } from 'nodemailer'

// ---------------------------------------------------------------------------
// SMTP transport (Gmail / Google Workspace by default).
//
// Required env vars (server-side only, never NEXT_PUBLIC_):
//   SMTP_USER   shop@zapmattress.com (the mailbox that sends)
//   SMTP_PASS   a Google "App password" for that mailbox (needs 2-Step Verification)
// Optional:
//   SMTP_HOST   default smtp.gmail.com
//   SMTP_PORT   default 465 (SSL). Use 587 for STARTTLS.
//   MAIL_FROM   default "Zapmattress <SMTP_USER>"
//   ORDER_NOTIFY_TO  comma-separated internal recipients for new-order alerts
//   SITE_URL    default https://zapmattress.com (used for links in emails)
// ---------------------------------------------------------------------------

declare global {
  // eslint-disable-next-line no-var
  var __zmMailer: Transporter | undefined
}

export const SITE_URL = (process.env.SITE_URL || 'https://zapmattress.com').replace(/\/$/, '')

export const INTERNAL_RECIPIENTS = (
  process.env.ORDER_NOTIFY_TO || 'store85@emperorandco.com,info@emperorandco.com'
)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

export function emailConfigured(): boolean {
  return !!(process.env.SMTP_USER && process.env.SMTP_PASS)
}

export function fromAddress(): string {
  return process.env.MAIL_FROM || `Zapmattress <${process.env.SMTP_USER || 'shop@zapmattress.com'}>`
}

function getMailer(): Transporter {
  if (!global.__zmMailer) {
    const port = Number(process.env.SMTP_PORT || 465)
    global.__zmMailer = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  }
  return global.__zmMailer
}

export interface MailMessage {
  to: string | string[]
  subject: string
  html: string
  text: string
  replyTo?: string
}

/** Sends one email. Throws on failure; callers in notify.ts catch and log. */
export async function sendMail(msg: MailMessage): Promise<void> {
  if (!emailConfigured()) {
    console.warn(`[email] SMTP_USER/SMTP_PASS not set — skipped "${msg.subject}"`)
    return
  }
  await getMailer().sendMail({ from: fromAddress(), ...msg })
}
