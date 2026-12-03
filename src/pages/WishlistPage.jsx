import { Link } from 'react-router-dom'
import { extractProductImages } from '../lib/catalogAdapter'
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
      variants: { [item.variant.label]: variant },
    }, item.variant.label)
  }

  return (
    <main className="section-shell py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-[#203f2e]">Your wishlist</h1>
        {items.length > 0 && <button type="button" disabled={busy} className="rounded-lg border px-3 py-2 text-sm"
          onClick={clear}>Clear wishlist</button>}
      </div>
      {!signedIn && <p><Link className="underline" to="/login">Sign in</Link> to view saved products.</p>}
      {loading && <p role="status">Loading your wishlist…</p>}
      {error && <div><p role="alert">{error}</p><button type="button" className="underline" onClick={refresh}>Try again</button></div>}
      {signedIn && !loading && !error && items.length === 0 && <p>Your wishlist is empty. <Link className="underline" to="/#shop">Browse products</Link></p>}
      {Array.from(products, ([productId, rows]) => (
        <section key={productId} className="mb-4 rounded-xl border border-[#dce4d7] bg-white p-4">
          <div className="flex flex-wrap gap-4">
            <img className="size-16 rounded object-cover" src={extractProductImages(rows[0].product)[0]} alt="" loading="lazy" />
            <h2 className="min-w-0 flex-1 break-words font-semibold text-[#203f2e]">
              <Link to={`/products/${encodeURIComponent(rows[0].product.slug)}`}>{rows[0].product.title}</Link>
            </h2>
            <button type="button" className="text-sm text-red-800 underline" disabled={busy}
              onClick={() => removeProduct(productId)}>Remove product</button>
          </div>
          {rows.map((item) => <div key={item.variantId} className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
            <div><p className="font-medium">{item.variant.label} · {formatPrice(item.variant.displayRate)}</p>
              {item.variant.stock <= 0 && <p className="text-sm text-red-700">Out of stock</p>}</div>
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={busy} className="text-sm underline" onClick={() => removeItem(item)}>Remove pack</button>
              <button type="button" disabled={busy || cartLoading || !(item.variant.stock > 0)}
                className="rounded-lg bg-[#203f2e] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                onClick={() => addPack(item)}>Add pack to cart</button>
            </div>
          </div>)}
        </section>
      ))}
    </main>
  )
}
