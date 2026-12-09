import { useState } from 'react'

export function productImageSource(image, fallback, usage = 'responsive') {
  const { low, mid, original, widths } = image || {}
  const urls = usage === 'zoom' ? [original, mid, low]
    : usage === 'thumbnail' || usage === 'card' ? [low, mid, original] : [mid, low, original]
  const sources = [...new Set([...urls, fallback].filter(url => url && url !== '/placeholder.svg'))]
  const measured = (usage === 'responsive' || usage === 'card') && low && mid && low !== mid
    && Number.isInteger(widths?.low) && widths.low > 0
    && Number.isInteger(widths?.mid) && widths.mid > widths.low
  return { sources, srcSet: measured ? `${low} ${widths.low}w, ${mid} ${widths.mid}w` : undefined }
}

function ImageWithFallback({ sources, srcSet, sizes, alt, ...props }) {
  const [failed, setFailed] = useState([])
  const src = sources.find(url => !failed.includes(url))
  return <img {...props} alt={alt} src={src}
    srcSet={failed.length ? undefined : srcSet} sizes={failed.length || !srcSet ? undefined : sizes}
    onError={(event) => {
      const url = event.currentTarget.currentSrc
      const attempted = sources.find(source => {
        try { return new URL(source, document.baseURI).href === url } catch { return false }
      })
      if (src) setFailed(previous => [...previous, attempted && !previous.includes(attempted) ? attempted : src])
    }}
  />
}

export default function ProductImage({ image, fallback, usage, ...props }) {
  const { sources, srcSet } = productImageSource(image, fallback, usage)
  return <ImageWithFallback key={JSON.stringify([sources, srcSet])} sources={sources} srcSet={srcSet} {...props} />
}
