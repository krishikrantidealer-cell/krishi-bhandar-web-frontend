import { useState } from 'react'
import { Link } from 'react-router-dom'
import SectionHeader from '../../../components/ui/SectionHeader'
import BannerImage from '../../../components/ui/BannerImage'
import './CollectionsSection.css'

export default function ImageCardSection({ id, title, description, items = [] }) {
  const [failedImages, setFailedImages] = useState({})
  if (!items.length) return null
  return (
    <section id={id} className="section-shell shop-section home-collections" aria-labelledby={`${id}-heading`}>
      <SectionHeader
        as="header"
        headingId={`${id}-heading`}
        title={title}
        description={description}
        className="shop-heading"
      />
      <div className="home-collections-grid">
        {items.map(({ id: itemId, name, image, imageMedium, href, external }) => {
          const showImage = Boolean(image && !failedImages[itemId])
          const content = <>
            <div className="home-collection-image">
              {showImage ? (
                <BannerImage
                  full={image}
                  medium={imageMedium}
                  alt={name}
                  width="1024"
                  height="1024"
                  loading="lazy"
                  decoding="async"
                  onError={() => setFailedImages((prev) => ({ ...prev, [itemId]: true }))}
                />
              ) : (
                <span className="category-image-fallback" aria-hidden="true">{String(name || 'C').slice(0, 2).toUpperCase()}</span>
              )}
            </div>
            <h3 className="category-card-name">{name}</h3>
          </>
          const props = { className: 'home-collection-card', 'aria-label': `Explore ${name}` }
          return external
            ? <a key={itemId} href={href} {...props} target="_blank" rel="noopener noreferrer">{content}</a>
            : <Link key={itemId} to={href} {...props}>{content}</Link>
        })}
      </div>
    </section>
  )
}
