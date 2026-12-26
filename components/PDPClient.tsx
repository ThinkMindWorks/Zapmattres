'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Product } from '@/lib/types'
import { PAYMENT_OPTION_LABELS } from '@/lib/types'
import { addToCart } from '@/lib/cart'
import DeliveryCheckWidget from './DeliveryCheckWidget'
import type { DeliveryPromise } from '@/lib/delivery'
import TalkToLiraButton from './TalkToLiraButton'
import { ProductGallery, ProductVideo } from './ProductMedia'

export default function PDPClient({ product, promise }: { product: Product; promise: DeliveryPromise }) {
  // Same-day products follow the 4 PM cutoff; slower ones keep their configured hours.
  const deliveryText =
    product.standard_eta_hours > 24
      ? `delivers in ${product.standard_eta_hours}h`
      : promise.sameDay
        ? 'delivers today'
        : `delivers on ${promise.dateLabel}`
  const [variantIdx, setVariantIdx] = useState(0)
  const [wishlisted, setWishlisted] = useState(false)
  const [added, setAdded] = useState(false)
  const router = useRouter()
  // Phones get a fixed buy bar once the main buttons have scrolled off the top.
  const ctaRef = useRef<HTMLDivElement>(null)
  const [showBuyBar, setShowBuyBar] = useState(false)

  useEffect(() => {
    const onScroll = () => setShowBuyBar((ctaRef.current?.getBoundingClientRect().bottom ?? 1) < 64)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const variant = product.variants[variantIdx]
  const available = variant.inventory_count > 0

  const handleAddToCart = () => {
    addToCart({
      product_id: product.product_id,
      slug: product.slug,
      product_name: product.product_name,
      brand: product.brand,
      size_label: variant.size_label,
      selling_price: variant.selling_price,
      image_url: product.image_urls[0] || '',
      payment_options: product.payment_options,
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  const handleBuyNow = () => {
    handleAddToCart()
    router.push('/checkout')
  }

  return (
    <div className="container-page py-4 sm:py-8">
      {/* Breadcrumb */}
      <nav className="mb-3 text-xs leading-6 text-ink-muted sm:mb-5">
        <a href="/catalogue" className="hover:text-primary">All Mattresses</a>
        <span className="mx-1.5">/</span>
        <a href={`/catalogue?category=${encodeURIComponent(product.category)}`} className="hover:text-primary">
          {product.category}
        </a>
        <span className="mx-1.5">/</span>
        <span className="text-ink">{product.product_name}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-10">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <ProductGallery product={product} />
        </div>

        {/* Buy box */}
        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-primary">{product.brand}</span>
          <h1 className="mt-1 text-2xl font-bold text-ink sm:text-3xl">{product.product_name}</h1>
          {product.series_tagline && (
            <p className="mt-1 text-sm text-ink-muted">{product.series_tagline}</p>
          )}
          {product.rating_avg && (
            <div className="mt-2 flex items-center gap-1.5 text-sm">
              <span className="rounded bg-accent px-1.5 py-0.5 text-xs font-bold text-white">
                {product.rating_avg} ★
              </span>
              <span className="text-ink-muted">{product.rating_count} ratings</span>
            </div>
          )}

          {/* Price */}
          <div className="mt-5 rounded-2xl border border-border p-4">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-ink">₹{variant.selling_price.toLocaleString('en-IN')}</span>
              {variant.discount_percent > 0 && (
                <>
                  <span className="text-sm text-ink-soft line-through">₹{variant.mrp.toLocaleString('en-IN')}</span>
                  <span className="text-sm font-semibold text-accent">{variant.discount_percent}% off</span>
                </>
              )}
            </div>
            {variant.bank_offer_price && (
              <p className="mt-1 text-xs text-ink-muted">
                With bank offer: <span className="font-semibold text-ink">₹{variant.bank_offer_price.toLocaleString('en-IN')}</span>
              </p>
            )}
            <p className="mt-1 text-xs text-ink-soft">Price inclusive of all taxes</p>
            {product.emi_available && (
              <p className="mt-1 text-xs text-ink-muted">No-Cost EMI available</p>
            )}
          </div>

          {/* Size selector */}
          <div className="mt-5">
            <h3 className="mb-2 text-sm font-semibold text-ink">
              Size: <span className="font-normal text-ink-muted">{variant.size_label} | {variant.dimensions_in}&quot;</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v, i) => (
                <button
                  key={v.size_label}
                  onClick={() => setVariantIdx(i)}
                  className={`min-h-11 rounded-full border px-4 py-2 text-sm font-medium ${
                    i === variantIdx
                      ? 'border-primary bg-primary-light text-primary'
                      : 'border-border text-ink-muted hover:border-primary'
                  }`}
                >
                  {v.size_label}
                </button>
              ))}
            </div>
          </div>

          {/* Stock status */}
          <div className="mt-4">
            {available ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-light px-3 py-1 text-xs font-semibold text-accent">
                ● In stock — {deliveryText}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-alt px-3 py-1 text-xs font-semibold text-ink-soft">
                Currently unavailable for instant delivery
              </span>
            )}
          </div>

          {/* Payment options */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {product.payment_options.map((opt) => (
              <span key={opt} className="rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
                {PAYMENT_OPTION_LABELS[opt]}
              </span>
            ))}
          </div>

          {/* CTAs */}
          <div ref={ctaRef} className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={handleBuyNow}
              disabled={!available}
              className="flex-1 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              Buy Now
            </button>
            <button
              onClick={handleAddToCart}
              disabled={!available}
              className="flex-1 rounded-full border border-primary px-6 py-3.5 text-sm font-semibold text-primary hover:bg-primary-light disabled:opacity-50"
            >
              {added ? 'Added ✓' : 'Add to Cart'}
            </button>
          </div>
          <div className="mt-3 flex gap-3">
            <button
              onClick={() => setWishlisted((v) => !v)}
              className="flex flex-1 items-center justify-center gap-2 rounded-full border border-border px-6 py-3 text-sm font-semibold text-ink hover:border-ink"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill={wishlisted ? '#EA4335' : 'none'} stroke={wishlisted ? '#EA4335' : 'currentColor'} strokeWidth="2">
                <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
              </svg>
              {wishlisted ? 'Wishlisted' : 'Wishlist'}
            </button>
            <TalkToLiraButton
              className="flex flex-1 items-center justify-center gap-2 rounded-full border border-primary bg-primary-light px-6 py-3 text-sm font-semibold text-primary hover:bg-primary/10"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
                <path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" />
              </svg>
              Talk to Lira
            </TalkToLiraButton>
          </div>

          {/* Trust badges */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              `${product.trial_period_days}-Day Trial`,
              `${product.warranty_years}-Year Warranty`,
              'Free Shipping',
              product.pickup_available ? 'Store Pickup' : 'Home Delivery',
            ].map((badge) => (
              <div key={badge} className="rounded-xl border border-border p-3 text-center text-xs font-medium text-ink-muted">
                {badge}
              </div>
            ))}
          </div>

          {/* Delivery check */}
          <div className="mt-6">
            <DeliveryCheckWidget compact />
          </div>
        </div>

        <ProductVideo product={product} className="min-w-0 lg:col-start-1 lg:row-start-2" />
      </div>

      {/* Specs */}
      <section className="mt-14 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="text-lg font-bold text-ink">Product Details</h2>
          <dl className="mt-4 divide-y divide-border rounded-xl border border-border">
            {[
              ['Brand', product.brand],
              ...(product.brand_sku ? [['Brand SKU', product.brand_sku]] : []),
              ['Category', product.category],
              ['Firmness', product.firmness],
              ['Material & Layers', product.material_layers],
              ['Cover Fabric', product.cover_fabric || '—'],
              ['Warranty', `${product.warranty_years} years`],
              ['Trial Period', `${product.trial_period_days} days`],
              ['Dimensions', `${variant.dimensions_in}" (L x W x H)`],
              ['Thickness', `${variant.thickness_in}"`],
              ['Recommended For', product.recommended_for.join(', ') || '—'],
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-2 gap-4 px-4 py-3 text-sm">
                <dt className="font-medium text-ink-muted">{label}</dt>
                <dd className="text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h2 className="text-lg font-bold text-ink">Description</h2>
          <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
            {product.long_description}
          </p>
        </div>
      </section>

      {/* FAQ */}
      {product.faq_block.length > 0 && (
        <section className="mt-14">
          <h2 className="text-lg font-bold text-ink">Frequently Asked Questions</h2>
          <div className="mt-4 divide-y divide-border rounded-xl border border-border">
            {product.faq_block.map((f, i) => (
              <details key={i} className="group">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 p-4 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="text-lg font-normal text-ink-muted transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="px-4 pb-4 text-sm text-ink-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {showBuyBar && available && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white shadow-elevated lg:hidden">
          <div className="container-page flex items-center gap-2 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-ink-muted">{variant.size_label}</p>
              <p className="text-base font-bold text-ink">₹{variant.selling_price.toLocaleString('en-IN')}</p>
            </div>
            <button
              onClick={handleAddToCart}
              className="min-h-11 flex-none rounded-full border border-primary px-4 text-sm font-semibold text-primary"
            >
              {added ? 'Added ✓' : 'Add to Cart'}
            </button>
            <button
              onClick={handleBuyNow}
              className="min-h-11 flex-none rounded-full bg-primary px-5 text-sm font-semibold text-white"
            >
              Buy Now
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
