'use client'

import { useEffect, useRef, useState } from 'react'
import type { DeliveryLocation } from '@/lib/order-types'

// ---------------------------------------------------------------------------
// Searchable Google Maps location field.
//
// With NEXT_PUBLIC_GOOGLE_MAPS_API_KEY set (Maps JavaScript API + Places API
// (New) enabled, key restricted to this site's domain), the customer searches
// and picks a place from Google's suggestions; we keep its name, address and
// coordinates. Without a key (or if Google fails to load) it falls back to a
// plain text field so checkout still works.
// ---------------------------------------------------------------------------

const MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY

let mapsLoader: Promise<any> | null = null
function loadPlaces(): Promise<any> {
  if (mapsLoader) return mapsLoader
  mapsLoader = new Promise((resolve, reject) => {
    const w = window as any
    if (w.google?.maps?.importLibrary) return resolve(w.google.maps.importLibrary('places'))
    const s = document.createElement('script')
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(MAPS_KEY || '')}&loading=async&v=weekly`
    s.async = true
    s.onload = () => resolve(w.google.maps.importLibrary('places'))
    s.onerror = () => {
      mapsLoader = null
      reject(new Error('Google Maps failed to load'))
    }
    document.head.appendChild(s)
  })
  return mapsLoader
}

export function mapsLink(loc: DeliveryLocation): string {
  if (loc.lat !== undefined && loc.lng !== undefined) {
    return `https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}${loc.place_id ? `&query_place_id=${encodeURIComponent(loc.place_id)}` : ''}`
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.label)}`
}

export default function LocationPicker({
  value,
  onChange,
  invalid,
}: {
  value: DeliveryLocation | null
  onChange: (v: DeliveryLocation | null) => void
  invalid?: boolean
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const [useGoogle, setUseGoogle] = useState(!!MAPS_KEY)

  useEffect(() => {
    if (!useGoogle) return
    let cancelled = false
    let el: HTMLElement | null = null

    loadPlaces()
      .then(({ PlaceAutocompleteElement }: any) => {
        if (cancelled || !hostRef.current) return
        el = new PlaceAutocompleteElement({ includedRegionCodes: ['in'] })
        el!.setAttribute('placeholder', 'Search your location on Google Maps')
        const handle = async (ev: any) => {
          try {
            const place = ev.place ?? ev.placePrediction?.toPlace()
            if (!place) return
            await place.fetchFields({ fields: ['id', 'displayName', 'formattedAddress', 'location'] })
            const loc = place.location
            onChangeRef.current({
              label: [place.displayName, place.formattedAddress].filter(Boolean).join(', ').slice(0, 300),
              address: place.formattedAddress || undefined,
              lat: loc ? Number(loc.lat()) : undefined,
              lng: loc ? Number(loc.lng()) : undefined,
              place_id: place.id || undefined,
              source: 'google',
            })
          } catch {
            /* leave the field empty; checkout will ask the customer to pick again */
          }
        }
        el!.addEventListener('gmp-select', handle) // current event name
        el!.addEventListener('gmp-placeselect', handle) // older versions
        hostRef.current.appendChild(el!)
      })
      .catch(() => !cancelled && setUseGoogle(false))

    return () => {
      cancelled = true
      el?.remove()
    }
  }, [useGoogle])

  if (!useGoogle) {
    return (
      <input
        placeholder="Landmark or Google Maps link"
        aria-label="Location or nearby landmark"
        value={value?.label ?? ''}
        onChange={(e) =>
          onChange(e.target.value.trim() ? { label: e.target.value.slice(0, 300), source: 'manual' } : null)
        }
        className={`w-full rounded-lg border px-4 py-2.5 text-sm focus:border-primary focus:outline-none ${invalid ? 'border-danger' : 'border-border'}`}
      />
    )
  }

  return (
    <div>
      <div ref={hostRef} className={`overflow-hidden rounded-lg border ${invalid ? 'border-danger' : 'border-border'}`} />
      {value && (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-ink-muted">
          <span className="text-accent">✓</span>
          <span>
            {value.label}{' '}
            <a href={mapsLink(value)} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">
              View on map
            </a>
          </span>
        </p>
      )}
    </div>
  )
}
