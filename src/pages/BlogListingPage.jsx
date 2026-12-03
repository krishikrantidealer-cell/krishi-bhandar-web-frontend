import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { storefrontApi } from '../lib/storefrontApi'

const PAGE_SIZE = 9

export default function BlogListingPage() {
  const [blogs, setBlogs] = useState([])
  const [categories, setCategories] = useState([])
  const [tags, setTags] = useState([])
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || ''
  const tag = params.get('tag') || ''
  const [featured, setFeatured] = useState(false)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [filterError, setFilterError] = useState(false)

  useEffect(() => {
    let active = true
    Promise.allSettled([storefrontApi.getBlogCategories(), storefrontApi.getBlogTags()]).then(([categoryResult, tagResult]) => {
      if (!active) return
      setFilterError(categoryResult.status === 'rejected' || tagResult.status === 'rejected')
      const categoryData = categoryResult.status === 'fulfilled' ? (categoryResult.value?.categories || categoryResult.value?.data || []) : []
      const tagData = tagResult.status === 'fulfilled' ? (tagResult.value?.tags || tagResult.value?.data || []) : []
      setCategories(Array.isArray(categoryData) ? categoryData : [])
      setTags(Array.isArray(tagData) ? tagData : [])
    })
    return () => { active = false }
  }, [retry])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    storefrontApi.getBlogs({ page, size: PAGE_SIZE, category: category || undefined, tag: tag || undefined, featured: featured || undefined })
      .then((response) => {
        if (!active) return
        const rows = Array.isArray(response?.blogs) ? response.blogs : []
        setBlogs(rows)
        setPages(Math.max(1, Number(response?.pages) || 1))
      })
      .catch((requestError) => { if (active) { setBlogs([]); setPages(1); setError(requestError.message || 'Could not load published articles.') } })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [page, category, tag, featured, retry])

  const updateFilter = (key) => (event) => {
    const next = new URLSearchParams(params)
    if (event.target.value) next.set(key, event.target.value)
    else next.delete(key)
    setPage(1)
    setParams(next)
  }

  return (
    <main className="min-h-[70vh] bg-[#fcfbf7] px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-6xl">
        <Link to="/#blog" className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B3B2B]"><ArrowLeft size={16} /> Home</Link>
        <header className="mt-6 flex flex-col gap-4 border-b border-[#e5e9df] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div><span className="text-xs font-bold uppercase tracking-[.14em] text-[#bd7b1d]">Knowledge for better harvests</span><h1 className="mt-2 text-3xl font-bold text-[#1B3B2B] sm:text-4xl">Farming Tips &amp; Blogs</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#667a69]">Articles published by Krishi Bhandar.</p></div>
          <div className="flex flex-wrap gap-2">
            <label className="sr-only" htmlFor="blog-category">Filter by category</label>
            <select id="blog-category" value={category} onChange={updateFilter('category')} className="rounded-lg border border-[#d8ddd2] bg-white px-3 py-2 text-sm text-[#1B3B2B]"><option value="">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
            <label className="sr-only" htmlFor="blog-tag">Filter by tag</label>
            <select id="blog-tag" value={tag} onChange={updateFilter('tag')} className="rounded-lg border border-[#d8ddd2] bg-white px-3 py-2 text-sm text-[#1B3B2B]"><option value="">All tags</option>{tags.map((item) => <option key={item}>{item}</option>)}</select>
            <label className="inline-flex items-center gap-2 rounded-lg border border-[#d8ddd2] bg-white px-3 py-2 text-sm text-[#1B3B2B]"><input type="checkbox" checked={featured} onChange={(event) => { setFeatured(event.target.checked); setPage(1) }} /> Featured</label>
          </div>
        </header>
        {error && <p className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}
        {filterError && <p role="status">Some article filters are temporarily unavailable.</p>}
        {(error || filterError) && <button type="button" className="mt-3 underline" onClick={() => setRetry((value) => value + 1)}>Try again</button>}
        {loading ? <p className="py-16 text-center text-[#667a69]" role="status">Loading published articles…</p> : blogs.length ? <>
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {blogs.map((blog) => <article key={blog.id || blog._id || blog.slug} className="overflow-hidden rounded-2xl border border-[#e1e6dc] bg-white shadow-sm">
              <Link to={`/blogs/${encodeURIComponent(blog.slug)}`} className="block aspect-[16/10] bg-[#edf1e9]"><img src={blog.featuredImage?.url || blog.image} alt={blog.featuredImage?.altText || ''} loading="lazy" className="h-full w-full object-cover" /></Link>
              <div className="p-4"><span className="text-xs font-bold uppercase tracking-wide text-[#bd7b1d]">{blog.category}</span><h2 className="mt-2 text-lg font-bold leading-snug text-[#1B3B2B]"><Link to={`/blogs/${encodeURIComponent(blog.slug)}`}>{blog.title}</Link></h2><p className="mt-2 line-clamp-3 text-sm leading-6 text-[#667a69]">{blog.summary}</p><div className="mt-4 flex items-center justify-between border-t border-[#edf0e9] pt-3 text-xs text-[#667a69]"><span>{blog.date || (blog.publishedAt ? new Date(blog.publishedAt).toLocaleDateString('en-IN') : '')}</span><span className="inline-flex items-center gap-1"><Clock size={13} />{blog.readTime}</span></div></div>
            </article>)}
          </div>
          <nav className="mt-8 flex items-center justify-center gap-5" aria-label="Blog pages"><button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} className="inline-flex items-center gap-2 rounded-lg border border-[#d8ddd2] px-4 py-2 text-sm font-semibold text-[#1B3B2B] disabled:opacity-40"><ArrowLeft size={15} /> Previous</button><span aria-live="polite" className="text-sm text-[#526658]">Page {page} of {pages}</span><button type="button" onClick={() => setPage((current) => Math.min(pages, current + 1))} disabled={page >= pages} className="inline-flex items-center gap-2 rounded-lg border border-[#d8ddd2] px-4 py-2 text-sm font-semibold text-[#1B3B2B] disabled:opacity-40">Next <ArrowRight size={15} /></button></nav>
        </> : !error && <p className="py-16 text-center text-[#667a69]">No articles match these filters.</p>}
      </div>
    </main>
  )
}
