'use client'

import { useState } from 'react'
import { ChevronDown, SlidersHorizontal } from 'lucide-react'

/** Filter sidebar on desktop; a collapsible panel behind a button on phones and tablets. */
export default function CatalogueFilters({ active, children }: { active?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)

  return (
    <aside className="min-w-0">
      <div className="flex items-center gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="catalogue-filters"
          className="flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold text-ink"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Filters
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        {active && (
          <a
            href="/catalogue"
            className="flex min-h-11 min-w-0 items-center gap-2 rounded-full bg-primary-light px-4 text-sm font-semibold text-primary"
            aria-label={`Remove filter ${active}`}
          >
            <span className="truncate">{active}</span>
            <span aria-hidden="true">✕</span>
          </a>
        )}
      </div>
      <div
        id="catalogue-filters"
        className={`space-y-5 lg:block lg:space-y-6 ${open ? 'mt-3 block rounded-xl border border-border p-4 lg:mt-0 lg:border-0 lg:p-0' : 'hidden'}`}
      >
        {children}
      </div>
    </aside>
  )
}
