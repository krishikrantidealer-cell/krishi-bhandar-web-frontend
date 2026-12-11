import { ArrowRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import SectionHeader from '../../../components/ui/SectionHeader'

export default function BlogSection({ posts = [], error = '', loading = false, onVisitBlog }) {
  const navigate = useNavigate()

  const handleExploreAll = () => {
    navigate('/blogs')
  }

  return (
    <section id="blog" className="section-shell blog-section shop-section">
      <SectionHeader
        title="Farming Tips & Blogs"
        description="Farming articles and practical field notes shared by Krishi Bhandar."
        className="shop-heading"
        action={
          <div className="carousel-header-actions flex shrink-0 items-center">
            <button
              type="button"
              className="section-view-all-btn inline-flex items-center justify-center gap-1.5 rounded-full bg-btn-primary font-semibold !text-white whitespace-nowrap transition-colors duration-150 hover:bg-btn-primary-hover"
              onClick={handleExploreAll}
            >
              View all <ArrowRight size={14} />
            </button>
          </div>
        }
      />

      <div
        className="blog-strip"
        tabIndex={0}
        aria-label="Farming Tips & Blogs collection"
      >
        {error && <p className="col-span-full py-8 text-center text-sm text-amber-800" role="alert">{error}</p>}
        {loading && <p className="col-span-full py-8 text-center text-sm text-[#4b5c56]" role="status">Loading published articles…</p>}
        {!loading && !error && posts.length === 0 && <p className="col-span-full py-8 text-center text-sm text-[#4b5c56]">No articles are currently published.</p>}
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
                <div className="blog-card-meta mt-auto flex items-center justify-between pt-2.5 border-t border-[#cde2cf] text-xs">
                  <small className="text-[#4b5c56] font-medium">{post.date || (post.publishedAt ? new Date(post.publishedAt).toLocaleDateString('en-IN') : '')}</small>
                  <span className="text-[#224d33] text-xs font-semibold">{post.readTime || ''}</span>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}