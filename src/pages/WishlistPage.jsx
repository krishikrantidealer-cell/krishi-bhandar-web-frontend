import { Link } from 'react-router-dom'
import { extractProductImages, extractProductImageVariants } from '../lib/catalogAdapter'
import ProductImage from '../features/products/components/ProductImage'
import { formatPrice } from '../features/products/formatPrice'

export default function WishlistPage({ state, onAddToCart, cartLoading }) {
  const { items, busy, loading, signedIn, error, refresh, removeItem, removeProduct, clear } = state
  const products = new Map()
  for (const item of items) {
    const packs = products.get(item.productId) || []
    packs.push(item)
    products.set(item.productId, packs)
  }

  function addPack(item) {
    const variant = { id: item.variantId, sku: item.variant.sku, stock: item.variant.stock, price: item.variant.displayRate }
    onAddToCart({
      id: item.product.slug, apiId: item.productId, name: item.product.title,
      image: extractProductImages(item.product)[0], inStock: item.variant.stock > 0,
      imageVariants: extractProductImageVariants(item.product),
      variants: { [item.variant.label]: variant },
    }, item.variant.label)
  }

  return (
    <main className="section-shell py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[length:var(--type-section)] leading-[var(--type-section-lh)] tracking-[var(--type-section-ls)] font-bold text-[var(--color-brand-ink)]">Your wishlist</h1>
        {items.length > 0 && <button type="button" disabled={busy} className="rounded-[var(--radius-control)] border border-[var(--color-brand-border-input)] bg-white px-3.5 py-2 text-[length:var(--type-support)] font-semibold text-[var(--color-brand-ink)] hover:bg-[var(--color-brand-mint)]"
          onClick={clear}>Clear wishlist</button>}
      </div>
      {!signedIn && <p className="text-[length:var(--type-body)] text-[var(--color-brand-muted)]"><Link className="font-semibold text-[var(--color-brand-forest)] underline" to="/login">Sign in</Link> to view saved products.</p>}
      {loading && <p className="text-[length:var(--type-support)] text-[var(--color-brand-muted)]" role="status">Loading your wishlist…</p>}
      {error && <div><p className="text-[length:var(--type-support)] text-[var(--color-brand-error)]" role="alert">{error}</p><button type="button" className="text-[length:var(--type-support)] font-semibold text-[var(--color-brand-forest)] underline" onClick={refresh}>Try again</button></div>}
      {signedIn && !loading && !error && items.length === 0 && <p className="text-[length:var(--type-body)] text-[var(--color-brand-muted)]">Your wishlist is empty. <Link className="font-semibold text-[var(--color-brand-forest)] underline" to="/#shop">Browse products</Link></p>}
      {Array.from(products, ([productId, rows]) => (
        <section key={productId} className="mb-4 rounded-[var(--radius-card)] border border-[var(--color-brand-border)] bg-white p-4 shadow-[var(--shadow-card-rest)]">
          <div className="flex flex-wrap items-center gap-4">
            <ProductImage className="size-16 rounded-[var(--radius-control)] border border-[var(--color-brand-border)] object-contain p-1" image={extractProductImageVariants(rows[0].product)[0]} usage="thumbnail" alt="" loading="lazy" />
            <h2 className="min-w-0 flex-1 break-words text-[length:var(--type-card)] leading-[var(--type-card-lh)] font-bold text-[var(--color-brand-ink)]">
              <Link className="hover:text-[var(--color-brand-leaf)]" to={`/products/${encodeURIComponent(rows[0].product.slug)}`}>{rows[0].product.title}</Link>
            </h2>
            <button type="button" className="text-[length:var(--type-support)] font-medium text-[var(--color-brand-error)] underline" disabled={busy}
              onClick={() => removeProduct(productId)}>Remove product</button>
          </div>
          {rows.map((item) => <div key={item.variantId} className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-brand-border)] pt-3">
            <div><p className="text-[length:var(--type-support)] font-semibold text-[var(--color-brand-ink)]">{item.variant.label} · {formatPrice(item.variant.displayRate)}</p>
              {item.variant.stock <= 0 && <p className="text-[length:var(--type-caption)] font-medium text-[var(--color-brand-error)]">Out of stock</p>}</div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" disabled={busy} className="text-[length:var(--type-support)] text-[var(--color-brand-muted)] underline hover:text-[var(--color-brand-ink)]" onClick={() => removeItem(item)}>Remove pack</button>
              <button type="button" disabled={busy || cartLoading || !(item.variant.stock > 0)}
                className="rounded-full bg-[var(--color-brand-forest)] px-4 py-2 text-[length:var(--type-button)] font-bold text-white transition-colors hover:bg-[var(--color-brand-forest-hover)] disabled:opacity-50"
                onClick={() => addPack(item)}>Add pack to cart</button>
            </div>
          </div>)}
        </section>
      ))}
    </main>
  )
}
