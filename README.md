# Zapmattress.com — AI-Native E-Commerce Website + Admin Console

Full-stack Next.js e-commerce site for Zapmattress: multi-brand mattress catalogue, instant
delivery pincode checker, a checkout that offers Cash on Delivery / Pre-Payment / Call to
Order per product, order tracking, a logged-in Admin Console (Catalog Manager, Inventory,
Orders), and "Lira" — an AI voice agent UI shell present on every storefront page.

Built by ThinkMindLabs.

---

## Quick Start (local development)

This app is **PostgreSQL-backed**. You need a local Postgres instance before the first run:

```bash
# 1. Install dependencies
npm install

# 2. Point the app at a Postgres database — create .env.local:
cat > .env.local << 'EOF'
DATABASE_URL=postgresql://zapmattress:yourpassword@localhost:5432/zapmattress
EOF

# 3. Create the database/user (if you don't have one yet), then apply the schema
#    and load the seed data (one-time):
npm run db:schema
npm run db:migrate

# 4. Run the dev server
npm run dev
```

Visit `http://localhost:3000`. The catalog seed data lives in `db/catalog.json` — it's only
read by `npm run db:migrate` (a one-time load into Postgres), not by the running app.

## Build for production

```bash
npm run build
npm run start
```

See **`DEPLOYMENT.md`** for the full Hostinger VPS deployment walkthrough (PM2 + Nginx + SSL).

---

## Project Structure

```
app/                    Next.js App Router pages
  page.tsx              Home
  catalogue/             Product listing + filters
  product/[slug]/        Product detail page (PDP)
  cart/, checkout/, order-confirmation/, track-order/
  about/, faq/, delivery-check/
  admin/                Admin console: login + Catalog Manager / Inventory / Orders
  api/                   Route handlers (catalog, orders, delivery-check)
  api/admin/              Authenticated admin API (products, orders, bulk CSV upload)
  sitemap.ts, robots.ts, llms.txt/route.ts    SEO + AI-SEO

components/             Header, Footer, ProductCard, PDPClient,
                        DeliveryCheckWidget, LiraWidget (voice agent shell), SiteChrome
components/admin/       AdminShell, ProductFormModal, CatalogTab, InventoryTab, OrdersTab

lib/                    catalog-store.ts (Postgres data layer + CSV upsert + admin CRUD),
                        orders.ts (Postgres order store), order-types.ts, db.ts (pg Pool +
                        query helper), delivery.ts (pincode ETD engine), cart.ts,
                        admin-auth.ts (login/session), types.ts

proxy.ts                Gatekeeper (formerly middleware.ts) — redirects/blocks /admin and /api/admin/* without
                        a valid admin session cookie

scripts/
  run-schema.js         Applies db/schema.sql to DATABASE_URL (npm run db:schema)
  migrate-to-postgres.js One-time loader: db/catalog.json + db/orders.json → Postgres
                        (npm run db:migrate)

data/
  CATALOG_SCHEMA.md     Full column-by-column catalog schema reference
  sample-catalog.csv    Template file matching the schema (also at /public for in-app download)

db/
  schema.sql            PostgreSQL schema (products + orders tables) — the source of truth
                        for the data model
  catalog.json          Original seed data — one-time migration source only, not read by
                        the running app (see scripts/migrate-to-postgres.js)
  orders.json           Original seed data — same as above, orders are empty by default
```

---

## Key Docs

| Doc | What it covers |
|---|---|
| `data/CATALOG_SCHEMA.md` | Every catalog column, type, and upsert rule |
| `db/schema.sql` | PostgreSQL table definitions (products, orders) with design rationale |
| `DEPLOYMENT.md` | Hostinger VPS setup — Node/PM2/Nginx/SSL **and** PostgreSQL install (§1a) |
| `LIRA_INTEGRATION.md` | How to wire real STT/TTS/LLM into the Lira voice widget |
| `PROJECT_HANDOFF.md` | Full project summary for handing this codebase to another engineer/agent |

---

## Admin Console (`/admin`)

Go to `/admin` and sign in (default: **admin** / **zapmattress2026** — change this, see
"Admin login" below). Three modules:

1. **Catalog Manager** — add/edit products one at a time (full schema: identifiers, pricing,
   specs, delivery, payment options, media, SEO), or **Bulk upload CSV/.xlsx** from the same
   screen for large batches. Flip a product's Live/Draft/Pause status inline from the table.
2. **Inventory** — a flat list of every product's stock count, editable inline.
3. **Orders** — every order with customer + item details (click a row to expand), and a
   status dropdown for the 7-stage pipeline: Order Accepted → Packing → Shipping → In-transit
   → Payment Pending → Payment Completed → Order Delivered.

**Payment options drive the storefront checkout.** Each product's Catalog Manager form has a
"Payment options shown on site" selector (Cash on Delivery / Pre-Payment / Call to Order).
Checkout only offers the payment methods common to every item in the cart.

### Admin login

Auth is a single operator account behind a signed session cookie — enough to keep the console
off the public internet, not a multi-user system. **Before going live**, set real values as
environment variables on the server (e.g. in PM2's env or a `.env.production.local` file) rather
than relying on the code defaults:

```bash
ADMIN_USERNAME=youradminname
ADMIN_PASSWORD=a-strong-password
ADMIN_SESSION_SECRET=a-long-random-string
```

Restart the app (`pm2 restart zapmattress`) after changing these.

### Bulk CSV/Excel upload — still supported

From the Catalog Manager, click **Bulk upload CSV/Excel** and drop a file matching the schema
in `data/CATALOG_SCHEMA.md` (template downloadable from `/sample-catalog.csv`):
- Existing `product_id` → inventory, price, and all other fields are **updated in place**.
- New `product_id` → a **new product page is created** at `/product/{slug}` and it
  automatically appears in category navigation and the sitemap (both are derived live
  from the catalog, so there's no separate "publish" step).
- Rows missing required fields are **rejected individually** with a reason shown in the
  upload summary — the rest of the file still processes.

---

## What's Built vs. What's Next

See the table at the bottom of `DEPLOYMENT.md` — short version: the full site, commerce flow,
CMS, delivery engine, PostgreSQL data layer, and SEO are complete and tested. Lira is a
working UI shell; the voice brain (STT/LLM/TTS) is scoped in `LIRA_INTEGRATION.md` as the
next sprint.

---

## Security notes (order flow)

- `POST /api/orders` accepts only product IDs, sizes, quantities and customer details.
  Prices, totals, stock and payment-mode eligibility come from Postgres; stock is
  decremented in the same transaction as the order insert (row-locked, no overselling).
- `GET /api/orders/lookup` requires **both** `order_id` and the phone on the order.
- Rate limits (in-memory, per IP, see `lib/rate-limit.ts`): order create, order lookup,
  admin login, voice token. This assumes one Node process (current PM2 setup); use Redis
  if you ever run multiple instances. Nginx must pass `X-Real-IP` (see `DEPLOYMENT.md`).
- Next.js 16 / React 19. `next build` still needs `DATABASE_URL` (layout reads categories).

## Checkout: email + Google Maps location

- Checkout requires name, phone, email, pincode, address and a map location. The server
  enforces this too (`CreateOrderSchema` in `lib/orders.ts`).
- Location search uses Google Places. Set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` **before
  `npm run build`** (it is baked in at build time). Enable *Maps JavaScript API* and
  *Places API (New)* in Google Cloud and restrict the key to your domain (HTTP referrers).
  Without a key the field falls back to a plain required text box.
- Existing databases need the two new `orders` columns: run `npm run db:schema` once
  (idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`).

## Email notifications (Gmail SMTP)

Sent from `shop@zapmattress.com` via `lib/email/` (nodemailer):

- **New order** → confirmation to the customer + "action needed" alert to the internal team
  (`store85@emperorandco.com`, `info@emperorandco.com`, overridable with `ORDER_NOTIFY_TO`).
- **Status change in /admin** → an email to the customer for every status (Order Accepted,
  Packing, Shipping, In-transit, Payment Pending, Payment Completed, Order Delivered).
  Nothing is sent if the status didn't actually change, or for orders with no email on file.
- Email failures are logged (`pm2 logs`, prefix `[email]`) and never block orders.

Add to `.env.production.local` (server-side only), then `pm2 restart zapmattress --update-env`:

```bash
SMTP_USER=shop@zapmattress.com
SMTP_PASS=<Google App Password, 16 chars, no spaces>   # Google Account → Security → 2-Step Verification → App passwords
SUPPORT_PHONE=+91 XXXXX XXXXX                           # shown in email footers
# optional: SMTP_HOST=smtp.gmail.com SMTP_PORT=465 MAIL_FROM="Zapmattress <shop@zapmattress.com>" SITE_URL=https://zapmattress.com
```

`shop@zapmattress.com` must be a real Google Workspace mailbox (or Gmail account) with
2-Step Verification on. Without `SMTP_USER`/`SMTP_PASS` emails are skipped with a log warning.
Templates live in `lib/email/templates.ts`.

## Delivery areas and timing

- Serviceable areas are managed in **/admin → Pincodes** (first 3 digits + city, with an
  on/off switch). Other pincodes see "Pin code not serviceable" and cannot check out.
- We deliver all seven days. Orders placed from **4:00 PM IST** are promised for the next day.
- **Public holidays** (managed in the same admin tab) move delivery to the next day. Three
  national holidays for 2027 are pre-filled; add each year's dates there.
- Upgrading: run `npm run db:schema` once **before** restarting the app.
