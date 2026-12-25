// Turns the "Video URL" saved on a product into something the product page can play.
// Pure function, safe to import from client components.

export type VideoSource =
  | { type: 'embed'; src: string } // YouTube / Vimeo / Google Drive player in an iframe
  | { type: 'file'; src: string } // direct video file, played with <video>
  | { type: 'link'; src: string } // anything else: offer it as a link

export function parseVideoUrl(raw: string | null | undefined): VideoSource | null {
  let url: URL
  try {
    url = new URL((raw || '').trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null

  const host = url.hostname.replace(/^(www|m)\./, '')
  const parts = url.pathname.split('/').filter(Boolean)

  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const id =
      host === 'youtu.be'
        ? parts[0]
        : ['shorts', 'embed', 'live'].includes(parts[0])
          ? parts[1]
          : url.searchParams.get('v')
    if (id && /^[\w-]{11}$/.test(id)) {
      return { type: 'embed', src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` }
    }
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const i = parts.findIndex((p) => /^\d+$/.test(p))
    if (i >= 0) {
      // Unlisted videos carry a second "hash" segment that the player needs.
      const hash = parts[i + 1] || url.searchParams.get('h')
      return { type: 'embed', src: `https://player.vimeo.com/video/${parts[i]}${hash ? `?h=${encodeURIComponent(hash)}` : ''}` }
    }
  }

  if (host === 'drive.google.com') {
    const id = parts[0] === 'file' && parts[1] === 'd' ? parts[2] : url.searchParams.get('id')
    if (id && /^[\w-]+$/.test(id)) return { type: 'embed', src: `https://drive.google.com/file/d/${id}/preview` }
  }

  if (/\.(mp4|webm|ogg|ogv|mov|m4v)$/i.test(url.pathname)) return { type: 'file', src: url.href }

  return { type: 'link', src: url.href }
}
