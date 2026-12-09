import {
  Check, ChevronDown, ChevronRight, CircleUserRound, Heart, Menu,
  ShoppingCart, Sprout, X,
} from 'lucide-react'
import IconButton from '../ui/IconButton'
import { useNavigate, useLocation } from 'react-router-dom'
import SearchForm from '../ui/SearchForm'
import { safeTelHref } from '../../lib/supportLinks'

const languages = [['EN', 'English'], ['HI', 'हिन्दी'], ['TE', 'తెలుగు'], ['KN', 'ಕನ್ನಡ'], ['MR', 'मराठी']]

function GooglePlayMark() {
  return (
    <a href="https://play.google.com/store/apps/details?id=com.snss.ebs.kisan_sewa_kendra&hl=en_IN" target="_blank" rel="noopener noreferrer" className="google-play-mark" aria-label="Get it on Google Play">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#00D6FF" d="M3.4 2.1c-.3.3-.4.8-.4 1.5v16.8c0 .7.1 1.2.4 1.5L13.8 12 3.4 2.1Z" />
        <path fill="#00D875" d="m3.9 1.8 12.8 7.1-3.4 3.1L3.4 2.1c.1-.2.3-.3.5-.3Z" />
        <path fill="#FF4053" d="m3.4 21.9 9.9-9.9 3.4 3.1-12.8 7.1c-.2 0-.4-.1-.5-.3Z" />
        <path fill="#FFD400" d="m16.7 8.9 3.7 2.1c.9.5.9 1.5 0 2l-3.7 2.1-3.4-3.1 3.4-3.1Z" />
      </svg>
    </a>
  )
}

export default function SiteHeader({
  headerRef,
  searchInput,
  setSearchInput,
  submitSearch,
  technicalSearch,
  setTechnicalSearch,
  language,
  setLanguage,
  menu,
  setMenu,
  wishlist,
  cartCount,
  setCartOpen,
  mobileNavOpen,
  setMobileNavOpen,
  navGroups,
  cropNames,
  toggleNavMenu,
  toggleCropMenu,
  browseNavCategory,
  browseCrop,
  scrollTo,
  supportContent = null,
}) {
  const navigate = useNavigate()
  const location = useLocation()

  const handleHeaderSearchClick = () => {
    if (location.pathname !== '/search' && location.pathname !== '/technical-search') {
      const q = searchInput.trim()
      navigate(q ? `/search?tab=product&q=${encodeURIComponent(q)}` : '/search?tab=product')
    }
  }

  const renderLanguageMenu = () => (
    <div className="language-menu">
      {languages.map(([code, name]) => (
        <button key={code} onClick={() => { setLanguage(code); setMenu('') }}>
          {name}{language === code && <Check size={15} />}
        </button>
      ))}
    </div>
  )

  const showAccountMessage = () => {
    navigate('/account')
  }

  return (
    <>
      <div className="announcement px-3 py-2 text-center text-[11px] font-bold uppercase tracking-[.12em] leading-snug">
        <span>
          <Sprout size={14} className="mr-1.5 inline-block shrink-0 align-[-2px]" />
          Better inputs. Better harvests. Free delivery across India
        </span>
        {supportContent?.phoneNumbers?.[0]?.number && safeTelHref(supportContent.phoneNumbers[0].number) ? <><span className="hidden sm:inline mx-1.5">·</span><a className="hidden sm:inline" href={safeTelHref(supportContent.phoneNumbers[0].number)}>Questions? {supportContent.phoneNumbers[0].number}</a></> : null}
      </div>
      <header ref={headerRef} className="store-header sticky top-0 z-40 border-b border-[#e2e8df] bg-[#fbfaf6]/95 backdrop-blur-xl">
        <div className="store-header-main mx-auto grid max-w-[1680px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5 sm:px-5 lg:gap-6 lg:px-6">
          <IconButton onClick={() => { setMobileNavOpen((open) => !open); setMenu('') }} className="mobile-menu-toggle" aria-label={mobileNavOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={mobileNavOpen} aria-controls="store-navigation">
            {mobileNavOpen ? <X size={21} /> : <Menu size={21} />}
          </IconButton>
          <a href="/" onClick={(event) => { event.preventDefault(); scrollTo('home') }} className="brand-lockup shrink-0" aria-label="Krishi Bhandar home"><img className="brand-logo" src="/krishi-bhandar-logo.svg" alt="Krishi Bhandar" /></a>
          <SearchForm value={searchInput} onChange={setSearchInput} onSubmit={submitSearch} onClick={handleHeaderSearchClick} technicalSearch={technicalSearch} iconSize={17} />
          <div className="header-actions">
            <div className="language-wrap hidden sm:block">
              <IconButton onClick={() => setMenu(menu === 'language' ? '' : 'language')} aria-label="Choose language"><span className="language-code">{language}</span><ChevronDown size={12} /></IconButton>
              {menu === 'language' && renderLanguageMenu()}
            </div>
            <GooglePlayMark />
            <IconButton className="account-button" onClick={showAccountMessage} aria-label="Account"><CircleUserRound size={19} /><span>Account</span></IconButton>
            <IconButton className="wishlist-header" onClick={() => navigate('/wishlist')} aria-label="Wishlist"><Heart size={19} /><span>{wishlist.length > 0 && <b>{wishlist.length}</b>}</span></IconButton>
            <button className="cart-button" onClick={() => setCartOpen(true)} aria-label={`Shopping cart with ${cartCount} items`}><ShoppingCart size={18} /><span className="cart-label">Cart</span><b>{cartCount}</b></button>
          </div>
        </div>
        <div className="store-mobile-search"><SearchForm value={searchInput} onChange={setSearchInput} onSubmit={submitSearch} onClick={handleHeaderSearchClick} technicalSearch={technicalSearch} iconSize={16} /></div>
        <nav id="store-navigation" className={`store-navigation ${mobileNavOpen ? 'is-open' : ''}`} aria-label="Primary navigation">
          <div className="store-navigation-inner mx-auto max-w-[1680px] px-3 sm:px-5 lg:px-6">
            <div className="nav-mobile-utilities">
              <div className="language-wrap">
                <IconButton onClick={() => setMenu(menu === 'language' ? '' : 'language')} aria-label="Choose language" aria-expanded={menu === 'language'}><span className="language-code">{language}</span><ChevronDown size={12} /></IconButton>
                {menu === 'language' && renderLanguageMenu()}
              </div>
              <GooglePlayMark />
              <IconButton className="account-button" onClick={() => { setMenu(''); showAccountMessage(); setMobileNavOpen(false) }} aria-label="Account"><CircleUserRound size={19} /><span>Account</span></IconButton>
            </div>
            <button className="nav-link nav-home" onClick={() => { setMenu(''); scrollTo('home'); setMobileNavOpen(false) }}>Home</button>
            <button className={`nav-link nav-technical ${location.pathname === '/search' || location.pathname === '/technical-search' ? 'is-selected' : ''}`} onClick={() => { setMenu(''); setMobileNavOpen(false); navigate('/search?tab=technical') }}>Search by Technical Name</button>
            {navGroups.map((group) => (
              <div className={`nav-item ${menu === `nav:${group.label}` ? 'menu-open' : ''}`} key={group.label}>
                <button className="nav-link" aria-expanded={menu === `nav:${group.label}`} onPointerDown={() => { toggleNavMenu(`nav:${group.label}`); setTechnicalSearch(false) }} onClick={(event) => { if (event.detail === 0) { toggleNavMenu(`nav:${group.label}`); setTechnicalSearch(false) } }}>{group.label}<ChevronDown size={13} /></button>
                <div className="nav-dropdown">
                  <div className="nav-dropdown-heading"><span className="eyebrow">SHOP BY CATEGORY</span><b>{group.label}</b></div>
                  {group.items.map((item) => (
                    <button key={item.label} disabled={!item.path} onClick={() => browseNavCategory(item.path)}>
                      <span>{item.label}{!item.path && <small className="nav-coming-soon">Coming soon</small>}</span>
                      {item.path && <ChevronRight size={13} />}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {cropNames.length > 0 && <div className={`nav-item nav-crops ${menu === 'nav:crops' || menu.startsWith('crop:') ? 'menu-open' : ''}`}>
              <button className="nav-link" aria-expanded={menu === 'nav:crops' || menu.startsWith('crop:')} onPointerDown={toggleCropMenu} onClick={(event) => { if (event.detail === 0) toggleCropMenu() }}>Crops<ChevronDown size={13} /></button>
              <div className="crop-menu">
                <div className="nav-dropdown-heading"><span className="eyebrow">SHOP BY CROP</span><b>Choose a crop</b></div>
                <div className="crop-grid">
                  {cropNames.map((crop) => (
                    <button key={crop} onClick={() => browseCrop(crop, 'All products')}>{crop}<ChevronRight size={13} /></button>
                  ))}
                </div>
              </div>
            </div>}
            <div className="nav-page-links">
              <button className={`nav-link ${location.pathname === '/about' ? 'is-selected' : ''}`} onClick={() => { setMenu(''); setMobileNavOpen(false); navigate('/about') }}>About us</button>
              <button className="nav-link" onClick={() => { setMenu(''); scrollTo('blog'); setMobileNavOpen(false) }}>Blog</button>
              <button className={`nav-link ${location.pathname === '/contact' ? 'is-selected' : ''}`} onClick={() => { setMenu(''); setMobileNavOpen(false); navigate('/contact') }}>Contact us</button>
            </div>
          </div>
        </nav>
      </header>
    </>
  )
}



