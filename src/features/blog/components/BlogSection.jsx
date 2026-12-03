import { ArrowRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../../../components/ui/Button'

export default function BlogSection({ posts = [], error = '', loading = false, onVisitBlog }) {
  const navigate = useNavigate()

  const handleExploreAll = () => {
    navigate('/blogs')
  }

  return (
    <section id="blog" className="section-shell blog-section shop-section">
      <div className="section-heading shop-heading">
        <div>
          <h2>
            Farming Tips &amp; Blogs<span>.</span>
          </h2>
          <p>Farming articles and practical field notes shared by Krishi Bhandar.</p>
        </div>

        <div className="carousel-header-actions flex items-center gap-3">
          <Button variant="link" className="desktop-view-all" onClick={handleExploreAll}>
            Explore all blogs <ArrowRight size={16} />
          </Button>
        </div>
      </div>

      <div
        className="blog-strip"
        tabIndex={0}
        aria-label="Farming Tips & Blogs collection"
      >
        {error && <p className="col-span-full py-8 text-center text-sm text-amber-800" role="alert">{error}</p>}
        {loading && <p className="col-span-full py-8 text-center text-sm text-[#667a69]" role="status">Loading published articles…</p>}
        {!loading && !error && posts.length === 0 && <p className="col-span-full py-8 text-center text-sm text-[#667a69]">No articles are currently published.</p>}
        {posts.map((post, index) => {
          const blogUrl = `/blogs/${post.slug || post.id}`
          return (
            <article className="blog-card" key={post.slug || post.title}>
              <Link
                to={blogUrl}
                className="blog-image"
                aria-label={`Read article: ${post.title}`}
              >
                <img src={post.featuredImage?.url || post.image} alt={post.featuredImage?.altText || post.title} width="600" height="410" loading="lazy" />
          <span className="blog-index">0{index + 1}</span>
                <span className="blog-read-button">
                  Read <ArrowRight size={14} />
                </span>
              </Link>
              <div className="blog-info">
                <span>{post.category}</span>
                <Link to={blogUrl} className="blog-title-link">
                  <h3>{post.title}</h3>
                </Link>
                <div className="blog-card-meta flex items-center justify-between mt-2 pt-2 border-t border-[#f0f3eb] text-xs">
                  <small className="text-[#788879]">{post.date || (post.publishedAt ? new Date(post.publishedAt).toLocaleDateString('en-IN') : '')}</small>
                  <span className="text-[#69796b] text-xs font-medium">{post.readTime || ''}</span>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <div className="mobile-view-all-row sm:hidden mt-3 text-right">
        <button
          type="button"
          onClick={onVisitBlog}
          className="inline-flex items-center gap-1.5 font-bold text-xs text-[#1B3B2B] hover:text-[#288e51] transition-colors"
        >
          Explore all blogs <ArrowRight size={14} />
        </button>
      </div>
    </section>
  )
}
