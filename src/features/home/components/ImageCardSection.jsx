import { Link } from 'react-router-dom'
import './CollectionsSection.css'

export default function ImageCardSection({ id, title, description, items = [] }) {
  if (!items.length) return null
  return (
    <section id={id} className="section-shell shop-section home-collections" aria-labelledby={`${id}-heading`}>
      <header className="section-heading shop-heading">
        <div>
          <h2 id={`${id}-heading`}>{title}<span>.</span></h2>
          {description && <p>{description}</p>}
        </div>
      </header>
      <div className="home-collections-grid">
        {items.map(({ id: itemId, name, image, href, external }) => {
          const content = <>
            <div className="home-collection-image">
              <img src={image} alt={name} width="1024" height="1024" loading="lazy" decoding="async" />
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
