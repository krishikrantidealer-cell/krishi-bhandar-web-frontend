import { useState } from 'react'
import SectionHeader from '../../../components/ui/SectionHeader'

export default function CategorySection({ categories = [], onSelectCategory }) {
  const visibleCategories = categories
  const [showAllOnMobile, setShowAllOnMobile] = useState(false)

  return (
    <section id="categories" className="section-shell category-section" aria-labelledby="category-heading">
      <SectionHeader
        as="header"
        headingId="category-heading"
        title="Categories"
        description="Healthy crops start with the right care."
        className="category-heading"
        copyClassName="category-heading-copy"
        action={
          <span className="category-result-count">
            {String(visibleCategories.length).padStart(2, '0')} categories
          </span>
        }
      />

      <div id="store-category-grid" className={`category-grid${showAllOnMobile ? ' is-expanded' : ''}`} aria-live="polite">
        {visibleCategories.map(({ name, slug, description, image }, index) => (
          <button
            type="button"
            className={`category-tile${index >= 6 ? ' category-tile--mobile-extra' : ''}`}
            key={slug || name}
            onClick={() => onSelectCategory(slug)}
            aria-label={`Shop ${name}`}
          >
            <span className="category-image-wrap">
              {image ? (
                <img className="category-photo" src={image} alt="" width="400" height="400" loading="lazy" />
              ) : (
                <span className="category-image-fallback" aria-hidden="true">
                  {String(name || 'C').trim().charAt(0).toUpperCase()}
                </span>
              )}
            </span>
            <span className="category-label">{name}</span>
            {description && <span className="sr-only">{description}</span>}
          </button>
        ))}
      </div>
      {visibleCategories.length > 8 && (
        <button
          type="button"
          className="category-show-all"
          aria-expanded={showAllOnMobile}
          aria-controls="store-category-grid"
          onClick={() => setShowAllOnMobile((expanded) => !expanded)}
        >
          {showAllOnMobile ? 'Show fewer categories' : 'Show all categories'}
        </button>
      )}
    </section>
  )
}
