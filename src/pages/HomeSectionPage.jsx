import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Button from '../components/ui/Button'
import ProductGrid from '../features/products/components/ProductGrid'
import { storefrontApi } from '../lib/storefrontApi'

export default function HomeSectionPage({
  products, catalogLoading, catalogError, ProductCard, wishlist, onToggleWishlist, onAddToCart,
}) {
  const { sectionKey } = useParams()
  const [sections, setSections] = useState(null)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    storefrontApi.getHomeSections(controller.signal).then((response) => {
      if (!Array.isArray(response?.data?.sections)) throw new Error('Invalid sections response')
      if (!controller.signal.aborted) setSections(response.data.sections)
    }).catch(() => {
      if (!controller.signal.aborted) setError(true)
    })
    return () => controller.abort()
  }, [retry])

  const section = sections?.find((row) => row.enabled && row.key === sectionKey)
  const productsById = new Map(products.map((product) => [String(product.apiId), product]))
  const sectionProducts = section?.productIds.map((id) => productsById.get(String(id))).filter(Boolean) ?? []

  return (
    <main className="collection-page">
      <section className="section-shell collection-shell" aria-labelledby="home-section-heading">
        <Link className="collection-back" to="/#shop"><ArrowLeft size={17} /> Back to homepage</Link>
        <header className="collection-heading">
          <h1 id="home-section-heading">{section?.title ?? 'Homepage section'}<span>.</span></h1>
        </header>
        {error ? (
          <div className="collection-empty">
            <p role="alert">Could not load this section.</p>
            <Button onClick={() => { setError(false); setRetry((value) => value + 1) }}>Try again</Button>
          </div>
        ) : sections && !section ? (
          <p className="collection-empty">This section is unavailable.</p>
        ) : catalogError ? (
          <p className="collection-empty" role="alert">{catalogError}</p>
        ) : !sections || catalogLoading ? (
          <p className="collection-empty" role="status">Loading products…</p>
        ) : sectionProducts.length ? (
          <ProductGrid key={sectionKey} products={sectionProducts} pageSize={20}
            ProductCard={ProductCard} wishlist={wishlist} onToggleWishlist={onToggleWishlist}
            onAddToCart={onAddToCart} className="collection-product-grid" />
        ) : (
          <p className="collection-empty">No products are currently available in this section.</p>
        )}
      </section>
    </main>
  )
}
