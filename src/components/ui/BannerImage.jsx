import { useState } from 'react'

function absoluteUrl(value) {
  try { return new URL(value, document.baseURI).href } catch { return '' }
}

function BannerSource({ full, medium, fallback, onError, ...props }) {
  const [failed, setFailed] = useState([])
  const ordered = [...new Set([full, medium, fallback].filter(Boolean))]
  const image = ordered.find(source => !failed.includes(source))
  return (
    <picture>
      {!failed.length && medium && full && medium !== full &&
        <source media="(max-width: 767px)" srcSet={medium} />}
      <img {...props} src={image} onError={(event) => {
        if (!image) return
        const attempted = ordered.find(source => absoluteUrl(source) === event.currentTarget.currentSrc) || image
        const next = [...failed, attempted]
        if (ordered.some(source => !next.includes(source))) setFailed(next)
        else {
          setFailed(next)
          onError?.(event)
        }
      }} />
    </picture>
  )
}

export default function BannerImage(props) {
  return <BannerSource key={JSON.stringify([props.full, props.medium, props.fallback])} {...props} />
}
