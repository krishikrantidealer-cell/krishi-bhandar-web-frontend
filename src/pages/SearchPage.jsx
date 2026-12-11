import { useState, useMemo, useEffect, useRef } from 'react'
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom'
import {
  Search,
  X,
  Package,
  FlaskConical,
  ChevronRight,
  Layers
} from 'lucide-react'
import ProductCard from '../features/products/components/ProductCard'
import { storefrontApi } from '../lib/storefrontApi'

const ALPHABET_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

export default function SearchPage({
  products,
  wishlist = [],
  onToggleWishlist,
  onAddToCart,
}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()

  // Tab mode: 'product' or 'technical'
  const tabParam = searchParams.get('tab')
  const initialTab = tabParam ? (tabParam === 'technical' ? 'technical' : 'product') : (location.pathname === '/technical-search' ? 'technical' : 'product')
  const [activeTab, setActiveTab] = useState(initialTab)

  // Search query
  const queryParam = searchParams.get('q') || ''
  const [searchQuery, setSearchQuery] = useState(queryParam)

  // Alphabet filter for titles in the live catalog.
  const [selectedLetter, setSelectedLetter] = useState(null)
  const searchInputRef = useRef(null)

  // Sync tab with URL
  useEffect(() => {
    if ((tabParam === 'technical' || (!tabParam && location.pathname === '/technical-search')) && activeTab !== 'technical') {
      setActiveTab('technical')
    } else if ((tabParam === 'product' || (!tabParam && location.pathname !== '/technical-search')) && activeTab !== 'product') {
      setActiveTab('product')
    }
  }, [tabParam, location.pathname])

  // Sync query from URL if changed externally
  useEffect(() => {
    if (queryParam !== searchQuery) {
      setSearchQuery(queryParam)
    }
  }, [queryParam])

  // Switch modes: clear inputs and reset state automatically per requirements
  const handleSwitchTab = (newTab) => {
    if (newTab === activeTab) return
    setActiveTab(newTab)
    setSearchQuery('')
    setSelectedLetter(null)
    navigate(`/search?tab=${newTab}`)
    // Focus search bar
    setTimeout(() => {
      searchInputRef.current?.focus()
    }, 100)
  }

  // Handle search input changes
  const handleSearchChange = (val) => {
    setSearchQuery(val)
    if (val.trim()) {
      setSearchParams({ tab: activeTab, q: val.trim() }, { replace: true })
    } else {
      setSearchParams({ tab: activeTab }, { replace: true })
    }
  }

  const handleClearSearch = () => {
    setSearchQuery('')
    setSearchParams({ tab: activeTab }, { replace: true })
    searchInputRef.current?.focus()
  }

  // Backend search is mode-specific: technical mode queries technical product text fields.
  const [backendProducts, setBackendProducts] = useState(null)
  const [isSearchingBackend, setIsSearchingBackend] = useState(false)
  const [searchError, setSearchError] = useState(false)
  const [resultPages, setResultPages] = useState(1)
  const [resultTotal, setResultTotal] = useState(0)
  const [retry, setRetry] = useState(0)
  const pageValue = Number(searchParams.get('page'))
  const page = Number.isSafeInteger(pageValue) && pageValue > 0 ? pageValue : 1

  useEffect(() => {
    const q = searchQuery.trim().slice(0, 200)
    setSearchError(false)
    setBackendProducts(null)
    if (!q) {
      setBackendProducts(null)
      setIsSearchingBackend(false)
      return
    }

    let active = true
    setIsSearchingBackend(true)
    const timer = setTimeout(() => {
      storefrontApi.getProducts({ search: q, page, limit: 24, status: 'active', technical: activeTab === 'technical' })
        .then((res) => {
          if (active && res && Array.isArray(res.products)) {
            setBackendProducts(res.products)
            setResultPages(res.pages)
            setResultTotal(res.total)
          }
        })
        .catch(() => {
          if (active) setSearchError(true)
        })
        .finally(() => {
          if (active) setIsSearchingBackend(false)
        })
    }, 250)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [searchQuery, activeTab, page, retry])

  const displayProducts = backendProducts !== null
    ? backendProducts
    : activeTab === 'technical' && !searchQuery.trim()
      ? (products || [])
      : []

  // Search backend catalog fields; do not maintain a parallel frontend product directory.
  const filteredFormulations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    if (q) return displayProducts
    return displayProducts.filter((product) => {
      const name = String(product.name || '')
      const initial = name.trim().charAt(0).toUpperCase()
      const letter = ALPHABET_LETTERS.includes(initial) ? initial : '#'
      return selectedLetter === letter
    })
  }, [displayProducts, searchQuery, selectedLetter])

  return (
    <main className="search-page-container min-h-[75vh] bg-[#fbfaf6] pb-24 text-[#2b3a2f]">
      {/* Top Search Controls Bar */}
      <section className="border-b border-[#e7e9df] bg-[#ffffff] pt-5 pb-5">
        <div className="mx-auto max-w-[1680px] px-[12px]">
          {/* DUAL-MODE SWITCHER (Two Prominent Segmented Buttons) */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-2xl bg-[#f0f2eb] p-1.5 sm:inline-flex border border-[#e2e7dc]">
            <button
              type="button"
              onClick={() => handleSwitchTab('product')}
              className={`flex items-center justify-center gap-2.5 rounded-xl px-5 py-3 text-xs sm:text-sm font-semibold transition-all duration-200 ${
                activeTab === 'product'
                  ? 'bg-[var(--color-brand-forest)] text-white shadow-sm ring-1 ring-[var(--color-brand-forest)]'
                  : 'bg-transparent text-[#4b584e] hover:bg-white/60 hover:text-[var(--color-brand-forest)]'
              }`}
              aria-pressed={activeTab === 'product'}
            >
              <Package size={17} className={activeTab === 'product' ? 'text-white' : 'text-[#5b6a5f]'} />
              <span>Search by Product Name</span>
              <span
                className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  activeTab === 'product'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#e2e7dc] text-[#556557]'
                }`}
              >
                Products
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchTab('technical')}
              className={`flex items-center justify-center gap-2.5 rounded-xl px-5 py-3 text-xs sm:text-sm font-semibold transition-all duration-200 ${
                activeTab === 'technical'
                  ? 'bg-[var(--color-brand-forest)] text-white shadow-sm ring-1 ring-[var(--color-brand-forest)]'
                  : 'bg-transparent text-[#4b584e] hover:bg-white/60 hover:text-[var(--color-brand-forest)]'
              }`}
              aria-pressed={activeTab === 'technical'}
            >
              <FlaskConical size={17} className={activeTab === 'technical' ? 'text-white' : 'text-[#5b6a5f]'} />
              <span>Search by Technical Name</span>
              <span
                className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  activeTab === 'technical'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#e2e7dc] text-[#556557]'
                }`}
              >
                Catalog A–Z
              </span>
            </button>
          </div>

          {/* SEARCH INPUT BAR */}
          <div className="mt-5">
            <div className="relative mx-auto flex w-full items-center rounded-full border border-[#d6ddd1] bg-white shadow-sm transition-all duration-200 focus-within:border-[var(--color-brand-forest)] focus-within:ring-2 focus-within:ring-[var(--color-brand-forest)]/15">
              <div className="pointer-events-none pl-4.5 sm:pl-5 text-[#6c7d70]">
                <Search size={19} />
              </div>

              <input
                ref={searchInputRef}
                type="text"
                maxLength={200}
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                style={{ outline: 'none', border: 'none', boxShadow: 'none' }}
                className="w-full bg-transparent py-3.5 pr-10 pl-3.5 text-base sm:text-sm font-medium text-[var(--color-brand-forest)] placeholder-[#8d9a8e] outline-none"
                placeholder={
                  activeTab === 'product'
                    ? 'Search by product or brand name (e.g., Azota, Asar, Emaan)...'
                    : 'Search by chemical active ingredient (e.g., Azoxystrobin, Atrazine, Abamectin)...'
                }
                autoFocus
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="mr-2 flex h-10 w-10 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-[#f0f3ed] text-[#556658] transition-colors hover:bg-[#e1e7dc] hover:text-[var(--color-brand-forest)]"
                  aria-label="Clear search input"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT AREA */}
      <div className="mx-auto max-w-[1680px] px-[12px] pt-8">
        {/* ============================================================== */}
        {/* MODE 1: SEARCH BY PRODUCT NAME                                */}
        {/* ============================================================== */}
        {activeTab === 'product' && (
          <section aria-label="Product Search Results">
            {/* Initial State: Empty search query */}
            {!searchQuery.trim() && (
              <div className="mx-auto my-8 max-w-xl rounded-[var(--radius-card)] border border-[var(--color-brand-border)] bg-white p-8 text-center shadow-[var(--shadow-card-rest)] sm:p-12">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[var(--radius-card)] bg-[var(--color-brand-mint)] text-[var(--color-brand-ink)]">
                  <Package size={32} />
                </div>
                <h2 className="mt-4 text-[length:var(--type-card)] leading-[var(--type-card-lh)] font-bold text-[var(--color-brand-ink)] sm:text-[length:var(--type-title-lg)] sm:leading-[var(--type-title-lg-lh)]">
                  Type a product or brand name above to start searching.
                </h2>
                <p className="mt-1.5 text-[length:var(--type-caption)] text-[var(--color-brand-muted)] sm:text-[length:var(--type-support)]">
                  Search across top-grade fertilizers, fungicides, insecticides, herbicides, and crop growth promoters.
                </p>
              </div>
            )}

            {/* Active State: Search query entered */}
            {searchQuery.trim() && backendProducts && !isSearchingBackend && (
              <div>
                {/* Result header */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-brand-border)] pb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-[length:var(--type-caption)] sm:text-[length:var(--type-support)] font-semibold text-[var(--color-brand-ink)]">
                      {resultTotal}{' '}
                      {resultTotal === 1 ? 'Product found' : 'Products found'} for{' '}
                      <span className="font-bold text-[var(--color-brand-ochre)]">"{searchQuery}"</span>
                    </span>
                    {isSearchingBackend && (
                      <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--color-brand-ink)] border-t-transparent" title="Searching catalogue..." />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="inline-flex items-center gap-1.5 text-[length:var(--type-caption)] font-semibold text-[var(--color-brand-muted)] hover:text-[var(--color-brand-ink)]"
                  >
                    <X size={14} /> Clear filter
                  </button>
                </div>

                {/* Products Grid */}
                {displayProducts.length > 0 ? (
                  <div className="product-grid">
                    {displayProducts.map((product, index) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        index={index}
                        onAdd={onAddToCart}
                        wishlist={wishlist}
                        onWishlist={(_, item) => onToggleWishlist(item)}
                      />
                    ))}
                  </div>
                ) : (
                  /* No results empty state */
                  <div className="my-10 rounded-[var(--radius-card)] border border-[var(--color-brand-border)] bg-white p-8 text-center shadow-[var(--shadow-card-rest)] sm:p-12">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[var(--radius-card)] bg-[var(--color-brand-error-bg)] text-[var(--color-brand-error)]">
                      <X size={28} />
                    </div>
                    <h3 className="mt-4 text-[length:var(--type-card)] font-bold text-[var(--color-brand-ink)]">
                      No products found matching "{searchQuery}"
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-md text-[length:var(--type-caption)] text-[var(--color-brand-muted)] sm:text-[length:var(--type-support)]">
                      Try searching with different keywords, check for spelling, or switch to the Technical Directory to search by chemical active ingredient.
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={handleClearSearch}
                        className="rounded-[var(--radius-control)] border border-[var(--color-brand-border-input)] bg-white px-4 py-2 text-[length:var(--type-caption)] font-semibold text-[var(--color-brand-ink)] hover:bg-[var(--color-brand-mint-tint)]"
                      >
                        Clear Search
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('technical')
                          setSearchParams({ tab: 'technical', q: searchQuery })
                        }}
                        className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-btn-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-btn-primary-hover)]"
                      >
                        <FlaskConical size={14} /> Search Technical Formulations
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ============================================================== */}
        {/* MODE 2: SEARCH BY TECHNICAL NAME (A–Z Formulation Directory)   */}
        {/* ============================================================== */}
        {activeTab === 'technical' && (
          <section aria-label="Technical Directory">
            {/* A to Z alphabet selector chips */}
            <div hidden={Boolean(searchQuery.trim())} className="mb-6 rounded-2xl border border-[#e2e7dc] bg-white p-3.5 shadow-sm sm:p-5">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--color-brand-forest)]">
                  <Layers size={14} /> Browse Catalog Products A–Z
                </span>
                {selectedLetter && (
                  <button
                    type="button"
                    onClick={() => setSelectedLetter(null)}
                    className="text-xs font-semibold text-[#8b988c] hover:text-[var(--color-brand-forest)]"
                  >
                    Clear Letter Filter
                  </button>
                )}
              </div>

              {/* Scrollable A–Z Chips Row */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedLetter(null)}
                  className={`flex h-9 min-w-[36px] items-center justify-center rounded-xl px-2.5 text-xs font-bold transition-all ${
                    selectedLetter === null && !searchQuery.trim()
                      ? 'bg-[var(--color-brand-forest)] text-white shadow-sm'
                      : 'bg-[#f4f6f1] text-[#4b5b4e] hover:bg-[#e4ebd0] hover:text-[var(--color-brand-forest)]'
                  }`}
                >
                  All
                </button>

                {ALPHABET_LETTERS.map((letter) => {
                  const isSelected = selectedLetter === letter

                  return (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => setSelectedLetter(isSelected ? null : letter)}
                      className={`relative flex h-9 min-w-[36px] items-center justify-center rounded-xl px-2 text-xs font-bold transition-all ${
                        isSelected
                          ? 'bg-[var(--color-brand-forest)] text-white shadow-sm ring-2 ring-[var(--color-brand-forest)]/20 scale-105'
                          : 'bg-[#f0f3eb] text-[#2c3d2f] hover:bg-[#e0e8db] hover:text-[var(--color-brand-forest)]'
                      }`}
                      title={`Letter ${letter}`}
                    >
                      {letter}
                    </button>
                  )
                })}

                {/* # for numbers like 2,4-D */}
                <button
                  type="button"
                  onClick={() => setSelectedLetter(selectedLetter === '#' ? null : '#')}
                  className={`relative flex h-9 min-w-[36px] items-center justify-center rounded-xl px-2 text-xs font-bold transition-all ${
                    selectedLetter === '#'
                      ? 'bg-[var(--color-brand-forest)] text-white shadow-sm ring-2 ring-[var(--color-brand-forest)]/20 scale-105'
                      : 'bg-[#f0f3eb] text-[#2c3d2f] hover:bg-[#e0e8db] hover:text-[var(--color-brand-forest)]'
                  }`}
                  title="Formulations starting with numbers"
                >
                  #
                </button>
              </div>
            </div>

            {/* Category Filter Pills in Technical Mode */}

            {/* Initial State: When no letter is chosen and search input is blank */}
            {!selectedLetter && !searchQuery.trim() && (
              <div className="mx-auto my-8 max-w-xl rounded-[var(--radius-card)] border border-[var(--color-brand-border)] bg-white p-8 text-center shadow-[var(--shadow-card-rest)] sm:p-12">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[var(--radius-card)] bg-[var(--color-brand-mint)] text-[var(--color-brand-ink)]">
                  <FlaskConical size={32} />
                </div>
                <h2 className="mt-4 text-[length:var(--type-card)] leading-[var(--type-card-lh)] font-bold text-[var(--color-brand-ink)] sm:text-[length:var(--type-title-lg)] sm:leading-[var(--type-title-lg-lh)]">
                  Select a letter above or type an active ingredient to explore technical formulations.
                </h2>
                <p className="mt-1.5 text-[length:var(--type-caption)] text-[var(--color-brand-muted)] sm:text-[length:var(--type-support)]">
                  Search the published product catalog by product name, brand, or active ingredient details provided by the backend.
                </p>
              </div>
            )}

            {(searchQuery.trim() ? backendProducts && !isSearchingBackend : selectedLetter) && (
              <div>
                {searchQuery.trim() && (
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-brand-border)] pb-4">
                    <span className="text-[length:var(--type-caption)] font-semibold text-[var(--color-brand-ink)] sm:text-[length:var(--type-support)]">
                      {resultTotal} catalog {resultTotal === 1 ? 'product' : 'products'} matching “{searchQuery}”
                    </span>
                    {isSearchingBackend && <span className="text-[length:var(--type-caption)] text-[var(--color-brand-muted)]">Searching catalog…</span>}
                  </div>
                )}
                {filteredFormulations.length ? (
                  <div className="product-grid">
                    {filteredFormulations.map((product, index) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        index={index}
                        onAdd={onAddToCart}
                        wishlist={wishlist}
                        onWishlist={(_, item) => onToggleWishlist(item)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="my-10 rounded-[var(--radius-card)] border border-[var(--color-brand-border)] bg-white p-8 text-center shadow-[var(--shadow-card-rest)] sm:p-12">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[var(--radius-card)] bg-[var(--color-brand-error-bg)] text-[var(--color-brand-error)]"><X size={28} /></div>
                    <h3 className="mt-4 text-[length:var(--type-card)] font-bold text-[var(--color-brand-ink)]">No catalog products found{searchQuery ? ` matching “${searchQuery}”` : ` under letter “${selectedLetter}”`}</h3>
                    <p className="mx-auto mt-1.5 max-w-md text-[length:var(--type-caption)] text-[var(--color-brand-muted)] sm:text-[length:var(--type-support)]">Results come from currently published product data. Ask the product team to add structured technical, crop, or dosage fields to the backend when those details need dedicated search.</p>
                    <button type="button" onClick={() => { handleClearSearch(); setSelectedLetter(null) }} className="mt-5 rounded-[var(--radius-control)] border border-[var(--color-brand-border-input)] bg-white px-4 py-2 text-[length:var(--type-caption)] font-semibold text-[var(--color-brand-ink)] hover:bg-[var(--color-brand-mint-tint)]">Reset search</button>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
        {searchQuery.trim() && isSearchingBackend && <p role="status">Searching catalog…</p>}
        {searchQuery.trim() && searchError && (
          <div><p role="alert">Could not search the catalog.</p><button type="button" onClick={() => setRetry((value) => value + 1)}>Try again</button></div>
        )}
        {searchQuery.trim() && backendProducts && !isSearchingBackend && (resultPages > 1 || page > 1) && (
          <nav className="product-pagination" aria-label="Search result pages">
            <button type="button" disabled={page === 1} onClick={() => setSearchParams({ tab: activeTab, q: searchQuery.trim(), page: String(page - 1) })}>Previous</button>
            <span aria-live="polite">Page {page} of {resultPages}</span>
            <button type="button" disabled={page >= resultPages} onClick={() => setSearchParams({ tab: activeTab, q: searchQuery.trim(), page: String(page + 1) })}>Next</button>
          </nav>
        )}
      </div>

    </main>
  )
}
