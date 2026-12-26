import { getAllProducts, getCategories, getBrands } from '@/lib/catalog-store'
import ProductCard from '@/components/ProductCard'
import CatalogueFilters from '@/components/CatalogueFilters'
import { currentPromise } from '@/lib/holidays'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Shop Mattresses Online',
  description: 'Browse our multi-brand mattress catalogue. Filter by size, firmness, and brand. Instant delivery available in select cities.',
}

// Catalog is edited live from /admin — never cache/pre-render this page.
export const dynamic = 'force-dynamic'

export default async function CataloguePage(props: {
  searchParams: Promise<{ category?: string; brand?: string; firmness?: string }>
}) {
  const searchParams = await props.searchParams
  const promise = await currentPromise()
  const [allProducts, categories, brands] = await Promise.all([
    getAllProducts({ activeOnly: true }),
    getCategories(),
    getBrands(),
  ])
  let products = allProducts

  if (searchParams.category) {
    products = products.filter((p) => p.category === searchParams.category)
  }
  if (searchParams.brand) {
    products = products.filter((p) => p.brand === searchParams.brand)
  }
  if (searchParams.firmness) {
    products = products.filter((p) => p.firmness === searchParams.firmness)
  }

  const firmnessOptions = Array.from(new Set(allProducts.map((p) => p.firmness)))

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">All Mattresses</h1>
      <p className="mt-1 text-sm text-ink-muted">{products.length} products available</p>

      <div className="mt-4 grid gap-4 sm:mt-6 lg:grid-cols-[220px_1fr] lg:gap-8">
        <CatalogueFilters
          active={searchParams.category || searchParams.brand || searchParams.firmness}
        >
          <FilterGroup
            title="Category"
            paramKey="category"
            options={categories}
            current={searchParams.category}
          />
          <FilterGroup title="Brand" paramKey="brand" options={brands} current={searchParams.brand} />
          <FilterGroup
            title="Firmness"
            paramKey="firmness"
            options={firmnessOptions}
            current={searchParams.firmness}
          />
        </CatalogueFilters>

        {/* Grid */}
        <div className="grid min-w-0 grid-cols-2 content-start gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.product_id} product={p} promise={promise} />
          ))}
          {products.length === 0 && (
            <p className="col-span-full py-10 text-center text-sm text-ink-muted">
              No products match these filters.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function FilterGroup({
  title,
  paramKey,
  options,
  current,
}: {
  title: string
  paramKey: string
  options: string[]
  current?: string
}) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold text-ink">{title}</h3>
      <ul className="flex flex-wrap gap-2 lg:block lg:space-y-1.5">
        {[{ label: 'All', value: '' }, ...options.map((o) => ({ label: o, value: o }))].map(({ label, value }) => {
          const selected = (current ?? '') === value
          return (
            <li key={label}>
              <a
                href={value ? `/catalogue?${paramKey}=${encodeURIComponent(value)}` : '/catalogue'}
                aria-current={selected ? 'true' : undefined}
                className={`flex min-h-10 items-center rounded-full border px-4 text-sm lg:min-h-0 lg:border-0 lg:px-0 ${
                  selected
                    ? 'border-primary bg-primary-light font-semibold text-primary lg:bg-transparent'
                    : 'border-border text-ink-muted hover:text-primary'
                }`}
              >
                {label}
              </a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
