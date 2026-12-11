import HomePage from "./pages/HomePage";
import SiteFooter from "./components/layout/SiteFooter";
import SiteHeader from "./components/layout/SiteHeader";
import ProductCard from "./features/products/components/ProductCard";
import CartDrawer from "./features/cart/components/CartDrawer";
import useCart from "./features/cart/hooks/useCart";
import useWishlist from "./features/wishlist/hooks/useWishlist";
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { Navigate, Route, Routes, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { storefrontApi } from "./lib/storefrontApi";
import { setCategoryLookup } from "./lib/catalogAdapter";
import { buildCatalogNavigation } from "./lib/catalogNavigation";

const WishlistPage = lazy(() => import("./pages/WishlistPage"));
const CategoryPage = lazy(() => import("./pages/CategoryPage"));
const HomeSectionPage = lazy(() => import("./pages/HomeSectionPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const ProductDetailPage = lazy(() => import("./pages/ProductDetailPage"));
const BlogDetailPage = lazy(() => import("./pages/BlogDetailPage"));
const SearchPage = lazy(() => import("./pages/SearchPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const PoliciesPage = lazy(() => import("./pages/PoliciesPage"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage"));
const CustomerAccountPage = lazy(() => import("./pages/CustomerAccountPage"));
const OrderDetailPage = lazy(() => import("./pages/OrderDetailPage"));
const BlogListingPage = lazy(() => import("./pages/BlogListingPage"));

function BugIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M12 8v13M8 11h8M8 16h8M5 8l3 2m11-2-3 2M5 16l3-1m11 1-3-1M9 5l3 3 3-3" />
      <path d="M8 13a4 4 0 0 1 8 0v4a4 4 0 0 1-8 0zM9 5l3-3 3 3" />
    </svg>
  );
}

function RouteScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const firstLocation = useRef(true);

  useEffect(() => {
    const isInitialLocation = firstLocation.current;
    firstLocation.current = false;
    let frame = 0;
    let attempts = 0;

    if (location.hash) {
      const requestedId = decodeURIComponent(location.hash.slice(1));
      if (requestedId === "home" || !requestedId) {
        window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
        return;
      }

      const findTarget = () => {
        const target = document.getElementById(requestedId);
        if (target) {
          const header = document.querySelector('.store-header');
          const headerHeight = header ? header.offsetHeight : 80;
          const rect = target.getBoundingClientRect();
          const targetY = rect.top + window.pageYOffset - headerHeight - 16;
          window.scrollTo({
            top: Math.max(0, targetY),
            behavior: "smooth"
          });
          return;
        }
        if (attempts++ < 30) {
          frame = requestAnimationFrame(findTarget);
        }
      };

      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(findTarget);
      });
    } else if (isInitialLocation || navigationType !== "POP") {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [location.key, location.hash, navigationType]);

  useEffect(() => {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "auto";
  }, []);

  return null;
}

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All products");
  const [products, setProducts] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [homeBanners, setHomeBanners] = useState([]);
  const [categoryBanners, setCategoryBanners] = useState([]);
  const [exclusiveBanners, setExclusiveBanners] = useState([]);
  const [promotionalBanners, setPromotionalBanners] = useState([]);
  const [homeFooterBanners, setHomeFooterBanners] = useState([]);
  const [blogPosts, setBlogPosts] = useState([]);
  const [blogsLoading, setBlogsLoading] = useState(true);
  const [blogError, setBlogError] = useState('');
  const [catalogMetadataLoading, setCatalogMetadataLoading] = useState(true);
  const [catalogMetadataError, setCatalogMetadataError] = useState("");
  const [supportContent, setSupportContent] = useState(null);
  const [supportLoading, setSupportLoading] = useState(true);
  const [supportError, setSupportError] = useState("");
  const cropNames = collections.find((collection) => collection.slug === "shop-by-crop")?.subCollections
    ?.filter((crop) => crop.isActive !== false)
    .map((crop) => crop.name) || [];
  const cartState = useCart((product) => {
    setToast(`${product.name} added to your cart`);
    window.setTimeout(() => setToast(""), 2600);
  }, products);
  const {
    cart,
    count: cartCount,
    total: cartTotal,
    totalSavings: cartTotalSavings,
    isOpen: cartOpen,
    setIsOpen: setCartOpen,
    add: addToCart,
    changeQuantity,
    subtotal: cartSubtotal,
    discountAmount: cartDiscount,
    couponCode: cartCoupon,
    loading: cartLoading,
    error: cartError,
    applyCoupon,
    removeCoupon,
    clear: clearCart,
    guestMigrationPending,
    guestMigrationCanEdit,
    guestMigrationError,
    retryGuestMigration,
  } = cartState;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [menu, setMenu] = useState("");
  const [toast, setToast] = useState("");
  const [language, setLanguage] = useState("EN");
  const wishlistState = useWishlist();
  const { wishlist, toggle: toggleWishlist } = wishlistState;
  const [technicalSearch, setTechnicalSearch] = useState(false);

  useEffect(() => {
    const handleOpenCart = () => setCartOpen(true);
    const handleToast = (event) => {
      setToast(String(event.detail || ''));
      window.setTimeout(() => setToast(''), 2600);
    };
    window.addEventListener("krishi:open-cart", handleOpenCart);
    window.addEventListener('krishi:toast', handleToast);
    return () => {
      window.removeEventListener("krishi:open-cart", handleOpenCart);
      window.removeEventListener('krishi:toast', handleToast);
    };
  }, [setCartOpen]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setTechnicalSearch(location.pathname === '/technical-search' || params.get('tab') === 'technical');
  }, [location.pathname, location.search]);

  useEffect(() => {
    let isCurrent = true;
    storefrontApi.getProducts()
      .then((items) => {
        if (!isCurrent) return;
        setProducts(items);
        setCatalogError(items.length ? "" : "The catalogue API returned no products.");
      })
      .catch((error) => {
        if (isCurrent) setCatalogError(error.message || "Could not load products.");
      })
      .finally(() => {
        if (isCurrent) setCatalogLoading(false);
      });
    return () => { isCurrent = false; };
  }, []);

  useEffect(() => {
    let isCurrent = true;
    storefrontApi.getBlogs({ page: 1, size: 6 })
      .then((response) => {
        if (!isCurrent) return;
        setBlogPosts(Array.isArray(response?.blogs) ? response.blogs : []);
      })
      .catch(() => { if (isCurrent) { setBlogPosts([]); setBlogError('Published articles are temporarily unavailable.'); } })
      .finally(() => { if (isCurrent) setBlogsLoading(false); });
    return () => { isCurrent = false; };
  }, []);

  useEffect(() => {
    let isCurrent = true;
    storefrontApi.getSupportAndPolicies()
      .then((response) => {
        if (!isCurrent) return;
        setSupportContent(response?.data || null);
      })
      .catch(() => {
        if (isCurrent) {
          setSupportContent(null);
          setSupportError("Published support details are currently unavailable.");
        }
      })
      .finally(() => {
        if (isCurrent) setSupportLoading(false);
      });
    return () => { isCurrent = false; };
  }, []);

  useEffect(() => {
    let isCurrent = true;
    const track = (promise, onSuccess) => promise.then((value) => {
      if (isCurrent) onSuccess(value);
      return value;
    });

    Promise.allSettled([
      track(storefrontApi.getCategories(), (items) => {
        setCategoryLookup(items);
        setCategories(items);
        setProducts((prev) => prev.map((p) => {
          const cat = items.find((c) => c.id === p.categoryId || c.subCategories?.some((s) => s.id === p.categoryId));
          return cat ? { ...p, category: cat.name } : p;
        }));
      }),
      track(storefrontApi.getCollections(), setCollections),
      track(storefrontApi.getBanners("home"), setHomeBanners),
      track(storefrontApi.getBanners("category"), setCategoryBanners),
      track(storefrontApi.getBanners("exclusive"), setExclusiveBanners),
      track(storefrontApi.getBanners("promotional"), setPromotionalBanners),
      track(storefrontApi.getBanners("PROMOTIONAL_HOME_FOOTER"), setHomeFooterBanners),
    ]).then((results) => {
      if (!isCurrent) return;
      if (results.some((result) => result.status === "rejected")) {
        setCatalogMetadataError("Some category, collection, or banner data could not be loaded.");
      }
    }).finally(() => { if (isCurrent) setCatalogMetadataLoading(false); });
    return () => { isCurrent = false; };
  }, []);

  useEffect(() => {
    const closeMenus = (event) => {
      if (event.type === "keydown" && event.key !== "Escape") return;
      if (
        event.type === "pointerdown" &&
        event.target instanceof Element &&
        event.target.closest(".store-navigation, .mobile-menu-toggle, .language-wrap")
      )
        return;
      setMenu("");
      setMobileNavOpen(false);
    };

    document.addEventListener("pointerdown", closeMenus);
    document.addEventListener("keydown", closeMenus);
    return () => {
      document.removeEventListener("pointerdown", closeMenus);
      document.removeEventListener("keydown", closeMenus);
    };
  }, []);

  const filteredProducts = useMemo(
    () => {
      const bestSellers = collections.find((item) => item.slug === "best-sellers");
      const ids = new Set(bestSellers ? [bestSellers.id, ...bestSellers.subCollections.map((item) => item.id)] : []);
      return products.filter((p) => {
        const categoryMatches =
          activeCategory === "All products" || p.category.toLowerCase() === activeCategory.toLowerCase();
        const term = query.trim().toLowerCase();
        const searchMatches =
          !term ||
          `${p.name} ${p.detail} ${p.category}`.toLowerCase().includes(term);
        const homeFeatureMatches = activeCategory !== "All products" || p.assignedCollections?.some((id) => ids.has(String(id)));
        return categoryMatches && searchMatches && homeFeatureMatches;
      });
    },
    [products, collections, query, activeCategory],
  );

  const scrollTo = (id) => {
    if (id === 'home' || !id) {
      if (location.pathname === '/') {
        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        if (location.hash) {
          navigate('/', { replace: true });
        }
      } else {
        navigate('/');
      }
      return;
    }
    navigate(`/#${id}`);
  };

  function submitSearch(event) {
    if (event) event.preventDefault();
    const q = searchInput.trim();
    const params = new URLSearchParams(location.search);
    const tab = location.pathname === '/technical-search' || params.get('tab') === 'technical'
      ? 'technical'
      : 'product';
    if (q) {
      navigate(`/search?tab=${tab}&q=${encodeURIComponent(q)}`);
    } else {
      navigate(`/search?tab=${tab}`);
    }
  }

  function browseNavCategory(path) {
    setQuery("");
    setSearchInput("");
    setMenu("");
    setMobileNavOpen(false);
    navigate(path);
  }

  function browseCrop(crop, type) {
    const cropSlug = collections.find((item) => item.slug === "shop-by-crop")
      ?.subCollections.find((item) => item.name === crop)?.slug;
    if (!cropSlug) return;
    const category = categories.find((item) => item.name.toLowerCase().includes(type.toLowerCase()));
    const slug = cropSlug;
    setQuery("");
    setSearchInput("");
    setMenu("");
    setMobileNavOpen(false);
    navigate(`/collections/${slug}${type === "All products" ? "" : `?category=${encodeURIComponent(category?.slug || "")}`}`);
  }

  function openBanner(banner) {
    if (!banner) return;
    const externalUrl = String(banner.externalUrl || '').trim();
    if (/^https:\/\//i.test(externalUrl)) {
      window.open(externalUrl, "_blank", "noopener,noreferrer");
      return;
    }
    const target = encodeURIComponent(banner.linkValue || "");
    if (banner.linkType === "product" && target) navigate(`/products/${target}`);
    else if (banner.linkType === "category" && target) navigate(`/categories/${target}`);
    else if (banner.linkType === "collection" && target) navigate(`/collections/${target}`);
    else if (banner.linkType === "url" && /^https:\/\//i.test(banner.linkValue)) window.open(banner.linkValue, "_blank", "noopener,noreferrer");
    else scrollTo("shop");
  }

  const toggleNavMenu = (key) =>
    setMenu((current) => (current === key ? "" : key));
  const toggleCropMenu = () =>
    setMenu((current) =>
      current === "nav:crops" || current.startsWith("crop:") ? "" : "nav:crops",
    );

  return (
    <div className="min-h-screen [overflow-x:clip] bg-[#fbfaf6] text-[#4b5c56]">
      <RouteScrollManager />
      <SiteHeader
        searchInput={searchInput}
        setSearchInput={setSearchInput}
        submitSearch={submitSearch}
        technicalSearch={technicalSearch}
        setTechnicalSearch={setTechnicalSearch}
        language={language}
        setLanguage={setLanguage}
        menu={menu}
        setMenu={setMenu}
        wishlist={wishlist}
        cartCount={cartCount}
        setCartOpen={setCartOpen}
        mobileNavOpen={mobileNavOpen}
        setMobileNavOpen={setMobileNavOpen}
        navGroups={buildCatalogNavigation(categories, collections)}
        cropNames={cropNames}
        toggleNavMenu={toggleNavMenu}
        toggleCropMenu={toggleCropMenu}
        browseNavCategory={browseNavCategory}
        browseCrop={browseCrop}
        scrollTo={scrollTo}
        supportContent={supportContent}
      />

      <Suspense fallback={<div className="section-shell py-12 text-center text-sm text-[var(--color-brand-muted)]" role="status">Loading page…</div>}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/account" element={<CustomerAccountPage />} />
          <Route path="/checkout" element={<CheckoutPage cartState={cartState} />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route
            path="/"
          element={
            <HomePage
              products={products}
              categories={categories}
              collections={collections}
              banners={homeBanners}
              exclusiveBanners={exclusiveBanners}
              promotionalBanners={promotionalBanners}
              homeFooterBanners={homeFooterBanners}
              onOpenBanner={openBanner}
              blogPosts={blogPosts}
              blogError={blogError}
              blogsLoading={blogsLoading}
              filteredProducts={filteredProducts}
              catalogLoading={catalogLoading}
              catalogError={catalogError}
              catalogMetadataLoading={catalogMetadataLoading}
              catalogMetadataError={catalogMetadataError}
              activeCategory={activeCategory}
              setActiveCategory={setActiveCategory}
              scrollTo={scrollTo}
              setSearchInput={setSearchInput}
              setQuery={setQuery}
              setToast={setToast}
              addToCart={addToCart}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              onOpenCategory={(slug) => navigate(`/categories/${encodeURIComponent(slug)}`)}
            />
          }
        />
        <Route path="/sections/:sectionKey" element={
          <HomeSectionPage products={products} catalogLoading={catalogLoading}
            catalogError={catalogError} ProductCard={ProductCard} wishlist={wishlist}
            onToggleWishlist={toggleWishlist} onAddToCart={addToCart} />
        } />
        <Route
          path="/collections/:slug"
          element={
            <CategoryPage
              products={products}
              categories={categories}
              collections={collections}
              banners={categoryBanners}
              catalogLoading={catalogLoading}
              catalogError={catalogError}
              metadataLoading={catalogMetadataLoading}
              ProductCard={ProductCard}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              onAddToCart={addToCart}
            />
          }
        />
        <Route
          path="/categories/:slug"
          element={
            <CategoryPage
              products={products}
              categories={categories}
              collections={collections}
              banners={categoryBanners}
              catalogLoading={catalogLoading}
              catalogError={catalogError}
              metadataLoading={catalogMetadataLoading}
              ProductCard={ProductCard}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              onAddToCart={addToCart}
            />
          }
        />
        <Route path="/wishlist" element={<WishlistPage state={wishlistState} onAddToCart={addToCart} cartLoading={cartLoading} />} />
          <Route path="/products/:slug" element={<ProductDetailPage key={location.pathname} products={products} categories={categories} collections={collections} wishlist={wishlist} onToggleWishlist={toggleWishlist} onAddToCart={addToCart} onBuyNow={(buyNowItem) => navigate('/checkout?mode=buy-now', { state: { buyNowItem } })} />} />
        <Route path="/search" element={<SearchPage products={products} wishlist={wishlist} onToggleWishlist={toggleWishlist} onAddToCart={addToCart} />} />
        <Route path="/technical-search" element={<SearchPage products={products} wishlist={wishlist} onToggleWishlist={toggleWishlist} onAddToCart={addToCart} />} />
        <Route path="/blogs" element={<BlogListingPage />} />
        <Route path="/blogs/:slug" element={<BlogDetailPage products={products} onAddToCart={addToCart} />} />
        <Route path="/blog/:slug" element={<BlogDetailPage products={products} onAddToCart={addToCart} />} />
        <Route path="/contact" element={<ContactPage supportContent={supportContent} supportLoading={supportLoading} supportError={supportError} />} />
        <Route path="/policies" element={<PoliciesPage supportContent={supportContent} loading={supportLoading} error={supportError} />} />
        <Route path="/about" element={<AboutPage supportContent={supportContent} supportLoading={supportLoading} supportError={supportError} />} />
        <Route path="/pages/about-us" element={<Navigate to="/about" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

      {location.pathname === "/" && (
        <SiteFooter
          categories={categories}
          collections={collections}
          products={products}
          supportContent={supportContent}
          supportLoading={supportLoading}
          supportError={supportError}
          onSearchTerm={(term) => {
            setSearchInput(term);
            setQuery(term);
          }}
          scrollTo={scrollTo}
        />
      )}

      <AnimatePresence>
        {cartOpen && (
          <CartDrawer
            cart={cart}
            subtotal={cartSubtotal}
            total={cartTotal}
            totalSavings={cartTotalSavings}
            discountAmount={cartDiscount}
            couponCode={cartCoupon}
            error={cartError}
            loading={cartLoading}
            guestMigrationPending={guestMigrationPending}
            guestMigrationCanEdit={guestMigrationCanEdit}
            guestMigrationError={guestMigrationError}
            onRetryGuestMigration={retryGuestMigration}
            signedIn={cartState.isRemote}
            onClose={() => setCartOpen(false)}
            onQuantity={changeQuantity}
            onClear={clearCart}
            onApplyCoupon={applyCoupon}
            onRemoveCoupon={removeCoupon}
            onCheckout={() => { setCartOpen(false); navigate('/checkout') }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {toast && !cartOpen && (
          <motion.div
            className="toast-message"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
          >
            <span>
              <Check size={16} />
            </span>
            {toast}
            <button aria-label="Dismiss" onClick={() => setToast("")}>
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;



