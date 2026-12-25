'use client'

import { useState } from 'react'
import { parseVideoUrl } from '@/lib/video'
import type { Product } from '@/lib/types'

/** Image gallery plus, when the product has a video URL, a video player below it. */
export default function ProductMedia({ product }: { product: Product }) {
  const images = product.image_urls.filter(Boolean)
  const [selected, setSelected] = useState(0)
  const main = images[selected] ?? images[0]
  const video = parseVideoUrl(product.video_url)

  return (
    <div>
      <div className="aspect-square overflow-hidden rounded-2xl border border-border bg-surface-alt">
        {main ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={main} alt={product.product_name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-ink-soft">No image available</div>
        )}
      </div>

      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {images.map((url, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setSelected(i)}
              aria-label={`Show image ${i + 1}`}
              aria-pressed={i === selected}
              className={`h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border-2 ${i === selected ? 'border-primary' : 'border-border'}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {video && (
        <div className="mt-5">
          <h2 className="mb-2 text-sm font-semibold text-ink">Product video</h2>
          {video.type === 'link' ? (
            <a href={video.src} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-primary hover:underline">
              ▶ Watch product video
            </a>
          ) : (
            <div className="aspect-video overflow-hidden rounded-2xl border border-border bg-black">
              {video.type === 'embed' ? (
                <iframe
                  src={video.src}
                  title={`${product.product_name} video`}
                  loading="lazy"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="h-full w-full border-0"
                />
              ) : (
                <video src={video.src} controls playsInline preload="metadata" poster={images[0]} className="h-full w-full" />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
