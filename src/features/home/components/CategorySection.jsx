import { useState } from 'react'

export default function CategorySection({ categories = [], onSelectCategory }) {
  const visibleCategories = categories
  const [showAllOnMobile, setShowAllOnMobile] = useState(false)

  return (
    <section id="categories" className="section-shell category-section" aria-labelledby="category-heading">
      <header className="category-heading">
        <div className="category-heading-copy">
          <h2 id="category-heading">Categories<span>.</span></h2>
          <p>Healthy crops start with the right care.</p>
        </div>
        <span className="category-result-count">{String(visibleCategories.length).padStart(2, '0')} categories</span>
      </header>

      <div id="store-category-grid" className={`category-grid${showAllOnMobile ? ' is-expanded' : ''}`} aria-live="polite">
        {visibleCategories.map(({ name, slug, description, image }, index) => (
          <button
            className={`category-tile${index >= 9 ? ' category-tile--mobile-extra' : ''}`}
            key={slug || name}
            onClick={() => onSelectCategory(slug)}
            aria-label={`Shop ${name}`}
          >
            <span className="category-image-wrap">
              {image ? <img className="category-photo" src={image} alt={name} width="400" height="400" loading="lazy" /> : <span>{name}</span>}
            </span>
            {description && <span className="sr-only">{description}</span>}
          </button>
        ))}
      </div>
      {visibleCategories.length > 9 && <button
        type="button"
        className="category-show-all"
        aria-expanded={showAllOnMobile}
        aria-controls="store-category-grid"
        onClick={() => setShowAllOnMobile((expanded) => !expanded)}
      >
        {showAllOnMobile ? 'Show fewer categories' : 'Show all categories'}
      </button>}
    </section>
  )
}
