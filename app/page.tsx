import Link from 'next/link'
import { getAllProducts } from '@/lib/catalog-store'
import ProductCard from '@/components/ProductCard'
import { currentPromise } from '@/lib/holidays'
import DeliveryCheckWidget from '@/components/DeliveryCheckWidget'
import TalkToLiraButton from '@/components/TalkToLiraButton'

// Catalog is edited live from /admin — never cache/pre-render this page.
export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const allProducts = await getAllProducts({ activeOnly: true })
  const promise = await currentPromise()
  const products = allProducts.slice(0, 8)

  return (
    <div>
      {/* HERO */}
      <section className="bg-gradient-to-b from-primary-light to-white">
        <div className="container-page grid gap-8 py-8 sm:py-20 lg:grid-cols-2 lg:items-center lg:gap-x-10">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full bg-accent-light px-3 py-1 text-xs font-semibold text-accent">
              ⚡ Live in your city today
            </span>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl">
              Same Day Mattress Delivery
            </h1>
            <p className="mt-4 max-w-md text-base text-ink-muted sm:text-lg">
              Browse top mattress brands, check instant availability in your area, and get it
              delivered to your door within 24 hours. Or just ask Lira — our AI voice assistant does
              the shopping for you.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/catalogue"
                className="rounded-full bg-primary px-6 py-3.5 text-center text-sm font-semibold text-white shadow-fab hover:bg-primary-hover"
              >
                Shop Mattresses
              </Link>
              <Link
                href="/delivery-check"
                className="rounded-full border border-border bg-white px-6 py-3.5 text-center text-sm font-semibold text-ink hover:border-primary"
              >
                Check Delivery Near Me
              </Link>
            </div>
          </div>
          <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <DeliveryCheckWidget />
            <div className="mt-4 rounded-2xl border border-dashed border-primary/40 bg-primary-light/40 p-4 text-sm text-ink-muted">
              💬 Not sure what you need?{' '}
              <span className="font-semibold text-primary">Tap &quot;Talk to Lira&quot;</span> in the
              corner — tell her your budget, bed size, or back pain and she&apos;ll shortlist the
              right mattress for you.
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm sm:flex sm:gap-8 lg:col-start-1">
            <div>
              <p className="text-xl font-bold text-ink sm:text-2xl">5,000+</p>
              <p className="text-ink-muted">Orders delivered</p>
            </div>
            <div>
              <p className="text-xl font-bold text-ink sm:text-2xl">24 hrs</p>
              <p className="text-ink-muted">Avg. delivery time</p>
            </div>
            <div>
              <p className="text-xl font-bold text-ink sm:text-2xl">Multi-brand</p>
              <p className="text-ink-muted">Catalogue</p>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="container-page py-14">
        <h2 className="text-center text-2xl font-bold text-ink sm:text-3xl">How it works</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {[
            { step: '1', title: 'Choose', desc: 'Browse the multi-brand catalogue or ask Lira to recommend a mattress for you.' },
            { step: '2', title: 'Confirm', desc: 'Check instant delivery availability for your pincode and confirm your order — Cash on Delivery.' },
            { step: '3', title: 'Delivered', desc: 'Get your mattress delivered to your door, or pick it up in-store, within 24 hours.' },
          ].map((s) => (
            <div key={s.step} className="rounded-2xl border border-border bg-white p-6 text-center shadow-card">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                {s.step}
              </div>
              <h3 className="mt-4 font-semibold text-ink">{s.title}</h3>
              <p className="mt-2 text-sm text-ink-muted">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="container-page py-10">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-2xl font-bold text-ink sm:text-3xl">Popular right now</h2>
          <Link href="/catalogue" className="flex min-h-11 flex-none items-center text-sm font-semibold text-primary hover:underline">
            View all →
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.product_id} product={p} promise={promise} />
          ))}
          {products.length === 0 && (
            <p className="col-span-full text-sm text-ink-muted">
              No products yet — upload your catalogue from the <Link href="/admin" className="text-primary underline">admin panel</Link>.
            </p>
          )}
        </div>
      </section>

      {/* CTA STRIP */}
      <section className="container-page py-14 text-center">
        <h2 className="text-2xl font-bold text-ink sm:text-3xl">Let Lira find your perfect mattress</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-ink-muted">
          Tell our AI voice assistant your sleep position, budget, and any back or joint concerns —
          she&apos;ll match you to the right mattress in seconds.
        </p>
        <TalkToLiraButton className="mt-5 inline-flex min-h-12 items-center rounded-full bg-primary px-6 text-sm font-semibold text-white hover:bg-primary-hover">
          Talk to Lira
        </TalkToLiraButton>
      </section>
    </div>
  )
}
