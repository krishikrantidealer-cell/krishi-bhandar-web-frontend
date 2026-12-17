import { useState, useMemo, useEffect } from 'react'
import ProductImage from '../features/products/components/ProductImage'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ShoppingCart,
  Share2,
  BookOpen,
  Sparkles,
  PhoneCall,
  Check,
} from 'lucide-react'
import { formatPrice } from '../features/products/formatPrice'
import { storefrontApi } from '../lib/storefrontApi'
import useBlogUpdates from '../features/blogs/useBlogUpdates'

function httpsUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined
  } catch {
    return undefined
  }
}

function renderBlogNode(node, key) {
  if (!node) return null
  const children = Array.isArray(node.content) ? node.content.map(renderBlogNode) : null
  switch (node.type) {
    case 'text': {
      if (typeof node.text !== 'string') return null
      const text = (Array.isArray(node.marks) ? node.marks : []).reduce((value, mark) => {
        switch (mark.type) {
          case 'bold': return <strong>{value}</strong>
          case 'italic': return <em>{value}</em>
          case 'strike': return <s>{value}</s>
          case 'underline': return <u>{value}</u>
          case 'code': return <code>{value}</code>
          case 'link': {
            const href = httpsUrl(mark.attrs?.href)
            return href ? <a href={href} rel="noopener noreferrer" className="underline">{value}</a> : value
          }
          default: return value
        }
      }, node.text)
      return <span key={key}>{text}</span>
    }
    case 'paragraph': return <p key={key}>{children}</p>
    case 'heading': {
      const Heading = Number.isInteger(node.attrs?.level) ? `h${Math.min(6, Math.max(2, node.attrs.level))}` : 'h2'
      return <Heading key={key} className="text-lg font-bold">{children}</Heading>
    }
    case 'bulletList': return <ul key={key} className="list-disc pl-5">{children}</ul>
    case 'orderedList': return <ol key={key} start={node.attrs?.start} className="list-decimal pl-5">{children}</ol>
    case 'listItem': return <li key={key}>{children}</li>
    case 'blockquote': return <blockquote key={key} className="border-l-2 pl-4">{children}</blockquote>
    case 'codeBlock': return <pre key={key} className="overflow-auto whitespace-pre-wrap"><code>{children}</code></pre>
    case 'horizontalRule': return <hr key={key} />
    case 'hardBreak': return <br key={key} />
    case 'image': {
      const src = httpsUrl(node.attrs?.src)
      return src ? <img key={key} src={src} alt={node.attrs?.alt || ''} loading="lazy" className="max-w-full rounded-lg" /> : null
    }
    default: return null
  }
}

function blogDateLabel(blog) {
  if (blog?.date) return blog.date
  const date = blog?.publishedAt ? new Date(blog.publishedAt) : null
  return date && !Number.isNaN(date.valueOf()) ? date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
}

export default function BlogDetailPage({ products = [], onAddToCart }) {
  const blogRevision = useBlogUpdates()
  const { slug } = useParams()
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)
  const [openFaq, setOpenFaq] = useState(0)
  const [post, setPost] = useState(null)
  const [relatedPosts, setRelatedPosts] = useState([])
  const [blogLoading, setBlogLoading] = useState(true)
  const [blogError, setBlogError] = useState('')

  useEffect(() => {
    let active = true
    setBlogLoading(true)
    setBlogError('')
    storefrontApi.getBlog(slug)
      .then((response) => {
        if (!active) return
        setPost(response?.blog || null)
        setRelatedPosts(Array.isArray(response?.relatedBlogs) ? response.relatedBlogs : [])
      })
      .catch((error) => { if (active) { setPost(null); setBlogError(error.message || 'Could not load this article.') } })
      .finally(() => { if (active) setBlogLoading(false) })
    return () => { active = false }
  }, [slug, blogRevision])

  useEffect(() => {
    if (!post) return
    const previousTitle = document.title
    const description = document.querySelector('meta[name="description"]')
    const previousDescription = description?.getAttribute('content')
    document.title = post.metaTitle || post.title
    if (description) description.setAttribute('content', post.metaDescription || post.summary || '')
    return () => {
      document.title = previousTitle
      if (description && previousDescription !== null) description.setAttribute('content', previousDescription)
    }
  }, [post])

  // Get recommended store products
  const recommendedProducts = useMemo(() => {
    if (!post?.recommendedProductIds?.length) return []
    return products.filter((p) => post.recommendedProductIds.includes(String(p.apiId || p.id)))
  }, [post, products])

  // Get related blog posts
  const visibleRelatedPosts = relatedPosts.filter((related) => related.slug !== post?.slug).slice(0, 3)

  const handleShare = () => {
    if (!post) return
    if (navigator.share) {
      navigator.share({
        title: post.title,
        url: window.location.href,
      }).catch(() => {})
    } else {
      navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  if (blogLoading) return <main className="min-h-[55vh] grid place-items-center text-[#123b2a]" role="status">Loading article…</main>
  if (!post) return <main className="min-h-[55vh] grid place-items-center px-5 text-center"><div><h1 className="text-2xl font-bold text-[#123b2a]">{blogError ? 'Article unavailable' : 'Article not found'}</h1><p className="mt-2 text-[#4b5c56]">{blogError || 'This article may have been unpublished or moved.'}</p><Link className="mt-5 inline-flex text-[#123b2a] underline" to="/blogs">Browse published articles</Link></div></main>

  return (
    <main className="blog-detail-page bg-[#fbfaf6] min-h-screen text-[#1b2b20]">
      {/* Top Breadcrumb & Navigation Bar */}
      <nav className="border-b border-[#e8ebe3] bg-white/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between text-xs sm:text-sm">
          <Link
            to="/#blog"
            className="inline-flex items-center gap-1.5 text-[#123b2a] font-semibold hover:text-[#288e51] transition-colors"
          >
            <ArrowLeft size={16} /> सभी ब्लॉग एवं सलाह (All Blogs)
          </Link>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#c8d3ca] bg-white text-[#2D4836] font-medium text-xs hover:bg-[#eff5ee] transition-all"
              aria-label="Share article"
            >
              {copied ? <Check size={14} className="text-green-600" /> : <Share2 size={14} />}
              {copied ? 'लिंक कॉपी हुआ' : 'शेयर करें'}
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7">
        {/* Article Header (Title First, then meta, then image) */}
        <header className="mb-5 sm:mb-6">
          <div className="flex flex-wrap items-center gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#eff5ee] text-[#123b2a] text-[11px] font-bold tracking-wide uppercase border border-[#d2dfd0]">
              <Sparkles size={12} className="text-[#bd7b1d]" />
              <Link to={`/blogs?category=${encodeURIComponent(post.category)}`}>{post.category}</Link>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#fef8eb] text-[#bd7b1d] text-[11px] font-semibold border border-[#f5dfb8]">
              <Clock size={12} />
              {post.readTime}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#637063]">
              <Calendar size={12} />
              {blogDateLabel(post)}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#123b2a] leading-tight sm:leading-tight mb-2 tracking-tight">
            {post.title}
          </h1>

          {(post.englishTitle || post.author) && (
            <p className="text-xs sm:text-sm text-[#5d685c] font-medium mb-3">
              {[post.englishTitle, post.author && `By ${post.author}`].filter(Boolean).join(' · ')}
            </p>
          )}

          {/* Featured Image with Curvy Corners */}
          {httpsUrl(post.featuredImage?.url || post.image) && <div className="relative w-full rounded-2xl overflow-hidden shadow-md border border-[#e1e6db] bg-[#eef2eb] aspect-[16/9] sm:aspect-[21/9] max-h-[360px]">
            <img
              src={httpsUrl(post.featuredImage?.url || post.image)}
              alt={post.featuredImage?.altText || post.title}
              className="w-full h-full object-cover"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-10 flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-[#123b2a]/90 backdrop-blur text-white text-xs font-bold tracking-wide shadow-sm">
                फसल: {post.crop}
              </span>
            </div>
          </div>}
          {post.tags?.length > 0 && <nav aria-label="Article topics" className="mt-3 flex flex-wrap gap-2 text-sm">
            {post.tags.map((tag) => <Link key={tag} className="rounded-full border px-3 py-1" to={`/blogs?tag=${encodeURIComponent(tag)}`}>{tag}</Link>)}
          </nav>}
        </header>

        {/* Space-Optimized 2-Column Grid (Main Article 70% / Sidebar 30%) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Main Article Content */}
          <div className="lg:col-span-8 space-y-5 sm:space-y-6">
            {post.content?.format === 'TIPTAP_JSON' && post.content.version === 1 && post.content.body?.type === 'doc'
              && post.content.body.content?.length > 0 && (
                <section className="space-y-4 leading-relaxed">{post.content.body.content.map(renderBlogNode)}</section>
              )}
            {/* Quick Takeaway / सारांश Callout */}
            {post.summary && (
              <section className="rounded-xl p-4 sm:p-5 bg-gradient-to-br from-[#f6f9f3] to-[#fbf7ee] border border-[#dce6d6] shadow-sm">
                <div className="flex items-center gap-2 mb-2 text-[#123b2a] font-bold text-sm sm:text-base">
                  <BookOpen size={18} className="text-[#bd7b1d]" />
                  <span>मुख्य सारांश एवं तुरंत सलाह (Quick Summary)</span>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-[#2f3d32] mb-3">
                  {post.summary}
                </p>
                {post.keyPoints && (
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#e2ebd9]/80">
                    {post.keyPoints.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-[#243527]">
                        <CheckCircle2 size={14} className="text-[#288e51] shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {/* Symptoms & Identification */}
            {post.symptoms?.length > 0 && (
              <section className="bg-white rounded-xl p-4 sm:p-5 border border-[#e5e9de] shadow-sm">
                <h2 className="text-lg sm:text-xl font-bold text-[#123b2a] mb-3 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#eff5ee] text-[#288e51] text-xs font-black">
                    1
                  </span>
                  लक्षण: खेत में कैसे पहचानें? (Identification Symptoms)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {post.symptoms.map((sym, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 p-3 rounded-lg bg-[#fafbf8] border border-[#ebeee5] text-xs sm:text-sm text-[#2f3a31]"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e8f1e5] text-[#288e51] text-[11px] font-bold">
                        ✓
                      </span>
                      <span className="leading-snug">{sym}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Structured Table: Deficiency & Symptoms Diagnosis */}
            {post.deficiencyTable && (
              <section className="bg-white rounded-xl p-4 sm:p-5 border border-[#e5e9de] shadow-sm overflow-hidden">
                <h2 className="text-lg sm:text-xl font-bold text-[#123b2a] mb-1.5 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#eff5ee] text-[#288e51] text-xs font-black">
                    2
                  </span>
                  {post.deficiencyTable.title}
                </h2>
                <p className="text-xs text-[#637063] mb-3.5">
                  लक्षणों के आधार पर सटीक समस्या पहचानें और तदनुसार उपचार करें:
                </p>

                <div className="overflow-x-auto rounded-lg border border-[#d8e0d4]">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#123b2a] text-white">
                        {post.deficiencyTable.headers.map((h, i) => (
                          <th key={i} className="p-2.5 sm:p-3 font-semibold text-xs tracking-wider">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8eee4]">
                      {post.deficiencyTable.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className={rIdx % 2 === 0 ? 'bg-white hover:bg-[#f6f9f3]' : 'bg-[#fcfdfa] hover:bg-[#f6f9f3]'}
                        >
                          <td className="p-2.5 sm:p-3 font-bold text-[#123b2a] align-top whitespace-nowrap">
                            {row[0]}
                          </td>
                          <td className="p-2.5 sm:p-3 text-[#334235] align-top">
                            {row[1]}
                          </td>
                          <td className="p-2.5 sm:p-3 text-[#874b0c] font-medium align-top">
                            {row[2]}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Causes Breakdown */}
            {post.causes?.length > 0 && (
              <section className="bg-white rounded-xl p-4 sm:p-5 border border-[#e5e9de] shadow-sm">
                <h2 className="text-lg sm:text-xl font-bold text-[#123b2a] mb-3 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#eff5ee] text-[#288e51] text-xs font-black">
                    3
                  </span>
                  इस समस्या के मुख्य कारण (Primary Causes)
                </h2>
                <div className="space-y-3">
                  {post.causes.map((c, i) => (
                    <div key={i} className="p-3 rounded-lg bg-[#fbfcf9] border border-[#eaede4]">
                      <h3 className="font-bold text-sm text-[#123b2a] mb-1">{c.title}</h3>
                      <p className="text-xs sm:text-sm text-[#38483b] leading-relaxed">{c.desc}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Treatment & Recommended Sprays Table */}
            {post.treatmentTable && (
              <section className="bg-white rounded-xl p-4 sm:p-5 border border-[#e5e9de] shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h2 className="text-lg sm:text-xl font-bold text-[#123b2a] flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#eff5ee] text-[#288e51] text-xs font-black">
                      4
                    </span>
                    {post.treatmentTable.title}
                  </h2>
                  <span className="text-[11px] font-bold text-[#bd7b1d] bg-[#fdf5e7] px-2.5 py-0.5 rounded-full border border-[#f5dfb8]">
                    अनुशंसित मात्रा
                  </span>
                </div>
                <p className="text-xs text-[#637063] mb-3.5">
                  नीचे दी गई दवाओं का प्रयोग 150-200 लीटर पानी प्रति एकड़ में घोलकर करें:
                </p>

                <div className="overflow-x-auto rounded-lg border border-[#d8e0d4]">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#2D4836] text-white">
                        {post.treatmentTable.headers.map((h, i) => (
                          <th key={i} className="p-2.5 sm:p-3 font-semibold text-xs tracking-wider">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8eee4]">
                      {post.treatmentTable.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className={rIdx % 2 === 0 ? 'bg-white hover:bg-[#f6f9f3]' : 'bg-[#fafcf7] hover:bg-[#f6f9f3]'}
                        >
                          <td className="p-2.5 sm:p-3 font-bold text-[#123b2a] align-middle whitespace-nowrap">
                            {row[0]}
                          </td>
                          <td className="p-2.5 sm:p-3 text-[#38483b] align-middle">
                            {row[1]}
                          </td>
                          <td className="p-2.5 sm:p-3 font-bold text-[#bd7b1d] align-middle whitespace-nowrap">
                            {row[2]}
                          </td>
                          <td className="p-2.5 sm:p-3 text-[#58685b] align-middle text-xs">
                            {row[3]}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Important Precautions */}
            {post.precautions?.length > 0 && (
              <section className="rounded-xl p-4 sm:p-5 bg-[#fff8f5] border border-[#f4cfc4] shadow-sm">
                <div className="flex items-center gap-2 mb-2 text-[#9C412B] font-bold text-sm sm:text-base">
                  <AlertTriangle size={18} />
                  <span>जरूरी सावधानियां (Expert Advisory &amp; Precautions)</span>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#4d281e]">
                  {post.precautions.map((p, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#9C412B] font-bold mt-0.5">•</span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Interactive FAQ Accordion */}
            {post.faqs?.length > 0 && (
              <section className="bg-white rounded-xl p-4 sm:p-5 border border-[#e5e9de] shadow-sm">
                <h2 className="text-lg sm:text-xl font-bold text-[#123b2a] mb-3 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#eff5ee] text-[#288e51] text-xs font-black">
                    5
                  </span>
                  अक्सर पूछे जाने वाले सवाल (FAQs)
                </h2>
                <div className="divide-y divide-[#ebefe4] border border-[#e2e7dc] rounded-lg overflow-hidden">
                  {post.faqs.map((faq, index) => {
                    const isOpen = openFaq === index
                    return (
                      <div key={index} className="bg-white">
                        <button
                          type="button"
                          onClick={() => setOpenFaq(isOpen ? null : index)}
                          className="w-full text-left p-3.5 sm:p-4 flex items-center justify-between gap-3 text-xs sm:text-sm font-bold text-[#123b2a] hover:bg-[#fafcf8] transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <span className="text-[#bd7b1d] font-bold">प्र.</span>
                            {faq.q}
                          </span>
                          <ChevronDown
                            size={16}
                            className={`shrink-0 text-[#607062] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-3.5 sm:px-4 pb-3.5 pt-1 text-xs sm:text-sm text-[#3b4b3e] bg-[#fbfdf9] border-t border-[#edf2e9] leading-relaxed">
                            <strong className="text-[#288e51] mr-1.5">उत्तर:</strong>
                            {faq.a}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Sticky Sidebar (High Utility, Zero Space Wastage) */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-14">
            {/* Quick Crop Fact Sheet */}
            <div className="bg-white rounded-xl p-4 border border-[#e4e9dd] shadow-sm">
              <h3 className="font-bold text-sm text-[#123b2a] mb-3 pb-2 border-b border-[#edf1e8] flex items-center justify-between">
                <span>फसल त्वरित जानकारी</span>
                <span className="text-[11px] font-normal text-[#6f7e71]">Fact Sheet</span>
              </h3>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-[#f4f7f1]">
                  <dt className="text-[#6c7b6e]">प्रभावित फसल:</dt>
                  <dd className="font-bold text-[#123b2a]">{post.crop}</dd>
                </div>
                <div className="flex justify-between py-1 border-b border-[#f4f7f1]">
                  <dt className="text-[#6c7b6e]">श्रेणी:</dt>
                  <dd className="font-semibold text-[#bd7b1d]">{post.category}</dd>
                </div>
                <div className="flex justify-between py-1 border-b border-[#f4f7f1]">
                  <dt className="text-[#6c7b6e]">अध्ययन समय:</dt>
                  <dd className="font-semibold text-[#123b2a]">{post.readTime}</dd>
                </div>
                <div className="flex justify-between py-1">
                  <dt className="text-[#6c7b6e]">सत्यापन:</dt>
                  <dd className="font-semibold text-[#288e51]">100% परीक्षित</dd>
                </div>
              </dl>
            </div>

            {/* Recommended Products Available in Store */}
            {recommendedProducts.length > 0 && (
              <div className="bg-white rounded-xl p-4 border border-[#e4e9dd] shadow-sm">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#edf1e8]">
                  <h3 className="font-bold text-sm text-[#123b2a] flex items-center gap-1.5">
                    <ShoppingCart size={15} className="text-[#288e51]" />
                    <span>अनुशंसित दवाएं व उत्पाद</span>
                  </h3>
                  <span className="text-[10px] font-bold text-[#9C412B] bg-[#fbf0ee] px-2 py-0.5 rounded-full">
                    स्पेशल छूट
                  </span>
                </div>

                <div className="space-y-3">
                  {recommendedProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="flex items-center gap-3 p-2.5 rounded-lg border border-[#edf1e8] hover:border-[#c5d5c0] transition-colors bg-[#fafcf9]"
                    >
                      <ProductImage
                        image={prod.imageVariants?.[0]}
                        fallback={prod.image}
                        usage="thumbnail"
                        loading="lazy"
                        alt={prod.name}
                        className="w-14 h-14 object-cover rounded-lg bg-white border border-[#e6ebe0] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <Link
                          to={`/products/${prod.id}`}
                          className="font-bold text-xs text-[#123b2a] hover:text-[#288e51] truncate block"
                        >
                          {prod.name}
                        </Link>
                        <p className="text-[10px] text-[#69796b] truncate">{prod.detail}</p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="font-bold text-xs text-[#123b2a]">{formatPrice(prod.price)}</span>
                          {prod.mrp > prod.price && (
                            <span className="text-[10px] text-[#8e998f] line-through">
                              {formatPrice(prod.mrp)}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onAddToCart?.(prod, prod.size)}
                        className="p-2 rounded-full bg-[#123b2a] text-white hover:bg-[#288e51] transition-transform active:scale-95 shrink-0"
                        title="Add to cart"
                        aria-label={`Add ${prod.name} to cart`}
                      >
                        <ShoppingCart size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Helpline / Advisory CTA */}
            <div className="rounded-xl p-4 bg-gradient-to-br from-[#123b2a] to-[#274533] text-white shadow-sm">
              <div className="flex items-center gap-2 mb-2 text-[#d9b15c] font-bold text-xs uppercase tracking-wider">
                <PhoneCall size={14} />
                <span>कृषि विशेषज्ञ हेल्पलाइन</span>
              </div>
              <h4 className="font-bold text-sm mb-1.5">क्या आपकी फसल में यह समस्या है?</h4>
              <p className="text-xs text-[#dce4dc] leading-relaxed mb-3">
                हमारे विशेषज्ञ वैज्ञानिकों से सीधे बात करें या अपनी फसल की फोटो भेजकर सही दवा का सुझाव पाएं।
              </p>
              <a
                href="https://wa.me/919999999999?text=Namaste,%20I%20need%20help%20with%20crop%20disease"
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-xs transition-colors shadow"
              >
                व्हाट्सएप पर फोटो भेजें
              </a>
            </div>
          </aside>
        </div>

        {/* Related Articles Section (Curvy Cards with "Read ->" button) */}
        {visibleRelatedPosts.length > 0 && (
          <section className="mt-10 sm:mt-12 pt-8 border-t border-[#e2e7dc]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-xs font-bold text-[#bd7b1d] uppercase tracking-wider">
                  अन्य महत्वपूर्ण विषय
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-[#123b2a]">
                  संबंधित फसल सलाह एवं ब्लॉग
                </h3>
              </div>
              <Link
                to="/#blog"
                className="text-xs sm:text-sm font-bold text-[#123b2a] hover:text-[#288e51] flex items-center gap-1"
              >
                सभी ब्लॉग देखें <ArrowRight size={15} />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {visibleRelatedPosts.map((relPost, index) => (
                <article
                  key={relPost.slug}
                  className="blog-card bg-white rounded-2xl border border-[#e5e9de] overflow-hidden shadow-sm hover:-translate-y-1 hover:shadow-md transition-all duration-200 flex flex-col"
                  style={{ borderRadius: 'var(--radius-card, 16px)' }}
                >
                  <Link
                    to={`/blogs/${relPost.slug}`}
                    className="relative block w-full h-44 overflow-hidden bg-[#e6eadf]"
                  >
                    <img
                      src={httpsUrl(relPost.featuredImage?.url || relPost.image)}
                      alt={relPost.title}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                      loading="lazy"
                    />
                    <span className="absolute top-2.5 left-3 text-white text-[10px] font-bold bg-black/40 backdrop-blur px-2 py-0.5 rounded-full">
                      0{index + 1}
                    </span>
                    <span className="blog-read-button">
                      Read <ArrowRight size={13} />
                    </span>
                  </Link>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-[#bd7b1d] uppercase tracking-wide block mb-1">
                        {relPost.category}
                      </span>
                      <Link
                        to={`/blogs/${relPost.slug}`}
                        className="font-bold text-sm text-[#123b2a] hover:text-[#288e51] line-clamp-2 leading-snug"
                      >
                        {relPost.title}
                      </Link>
                    </div>
                    <div className="mt-3 pt-2 border-t border-[#f0f3eb] flex items-center justify-between text-[11px] text-[#788879]">
                      <span>{blogDateLabel(relPost)}</span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#69796b]">
                        <Clock size={12} className="text-[#849586]" /> {relPost.readTime || ''}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
