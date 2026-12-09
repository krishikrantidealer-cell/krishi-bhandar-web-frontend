import React, { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import instagramIcon from '../../assets/icons/Instagram_logo.svg'
import facebookIcon from '../../assets/icons/Facebook_logo.svg'
import youtubeIcon from '../../assets/icons/Youtube_logo.svg'
import linkedinIcon from '../../assets/icons/Linkedin_logo.svg'
import './SiteFooter.css'
import PaymentBadges from './PaymentBadges'
import { safeMailtoHref, safeTelHref, safeWhatsappHref } from '../../lib/supportLinks'

export default function SiteFooter({
  scrollTo,
  categories = [],
  collections = [],
  products = [],
  supportContent = null,
  supportLoading = false,
  supportError = '',
}) {
  const discoveryGroups = categories
    .map((category) => {
      const ids = new Set([category.id, ...category.subCategories.map((item) => item.id)])
      return {
        title: category.name,
        categoryLink: { href: `/categories/${encodeURIComponent(category.slug)}` },
        items: products.filter((product) => product.slug && ids.has(product.categoryId)).slice(0, 3)
          .map((product) => ({ label: product.name, href: `/products/${encodeURIComponent(product.slug)}` })),
      }
    })
    .filter((group) => group.items.length > 0)
  // Mobile accordion state (collapsed by default, not persisted across reloads)
  const [openSections, setOpenSections] = useState({
    explore: false,
    help: false,
    office: false,
    discovery: false,
  })

  const toggleSection = (key) => {
    setOpenSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  const goTo = (id) => (event) => {
    if (event) event.preventDefault()
    if (typeof scrollTo === 'function') {
      scrollTo(id)
    } else {
      window.location.href = `/#${id}`
    }
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const currentYear = new Date().getFullYear()

  return (
    <footer id="contact" className="site-footer" role="contentinfo">
      <div className="footer-container">
        {/* Row 1: Main 4-Column Footer */}
        <div className="footer-main-row">
          {/* Column 1 — Brand (Always visible on mobile & desktop) */}
          <div className="footer-col footer-col-brand">
            <a
              href="/"
              onClick={goTo('home')}
              className="footer-brand-logo-wrap"
              aria-label="Krishi Bhandar - Home"
            >
              <img
                src="/krishi-bhandar-logo.svg"
                alt="Krishi Bhandar"
                className="footer-brand-logo"
                width="130"
                height="48"
                loading="lazy"
              />
            </a>
            <p className="footer-brand-desc">
              A trusted partner in agriculture and gardening across India. Better inputs and practical
              guidance for every growing season.
            </p>
            <p className="footer-brand-initiative">
              An initiative by <strong>Krishikranti Organics</strong>
            </p>
            <div className="footer-social-links" aria-label="Social media profiles">
              <a
                href="https://www.instagram.com/krishikranti_organics/"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-link"
                aria-label="Instagram (opens in new tab)"
              >
                <img
                  src={instagramIcon}
                  alt="Instagram"
                  width="24"
                  height="24"
                  className="footer-social-icon"
                />
              </a>
              <a
                href="https://www.facebook.com/krishikrantiorganics12/"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-link"
                aria-label="Facebook (opens in new tab)"
              >
                <img
                  src={facebookIcon}
                  alt="Facebook"
                  width="24"
                  height="24"
                  className="footer-social-icon"
                />
              </a>
              <a
                href="https://www.youtube.com/@krishikrantiorganics"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-link"
                aria-label="YouTube (opens in new tab)"
              >
                <img
                  src={youtubeIcon}
                  alt="YouTube"
                  width="28"
                  height="20"
                  className="footer-social-icon footer-social-icon-youtube"
                />
              </a>
              <a
                href="https://www.linkedin.com/company/krishikranti-organics/"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-link"
                aria-label="LinkedIn (opens in new tab)"
              >
                <img
                  src={linkedinIcon}
                  alt="LinkedIn"
                  width="24"
                  height="24"
                  className="footer-social-icon"
                />
              </a>
            </div>
          </div>

          {/* Column 2 — Explore & Shop (Collapsible on mobile) */}
          <div className="footer-col footer-col-accordion">
            <h4 className="footer-col-heading">Explore &amp; Shop</h4>
            <button
              type="button"
              id="footer-acc-explore-btn"
              className="footer-accordion-btn"
              onClick={() => toggleSection('explore')}
              aria-expanded={openSections.explore}
              aria-controls="footer-acc-explore-panel"
            >
              <span>Explore &amp; Shop</span>
              <ChevronDown className="footer-accordion-chevron" size={18} aria-hidden="true" />
            </button>
            <div
              id="footer-acc-explore-panel"
              role="region"
              aria-labelledby="footer-acc-explore-btn"
              className={`footer-accordion-panel ${openSections.explore ? 'is-open' : ''}`}
            >
              <ul className="footer-links-list">
                <li>
                  <a href="/#shop" onClick={goTo('shop')}>
                    All Products
                  </a>
                </li>
                <li>
                  <a href="/#categories">Browse categories</a>
                </li>
                {collections.map((item) => <li key={item.id}><a href={`/collections/${encodeURIComponent(item.slug)}`}>{item.name}</a></li>)}
                <li>
                  <a href="/#blog" onClick={goTo('blog')}>
                    Farming Tips &amp; Blogs
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Column 3 — Help & Support (Collapsible on mobile) */}
          <div className="footer-col footer-col-accordion">
            <h4 className="footer-col-heading">Help &amp; Support</h4>
            <button
              type="button"
              id="footer-acc-help-btn"
              className="footer-accordion-btn"
              onClick={() => toggleSection('help')}
              aria-expanded={openSections.help}
              aria-controls="footer-acc-help-panel"
            >
              <span>Help &amp; Support</span>
              <ChevronDown className="footer-accordion-chevron" size={18} aria-hidden="true" />
            </button>
            <div
              id="footer-acc-help-panel"
              role="region"
              aria-labelledby="footer-acc-help-btn"
              className={`footer-accordion-panel ${openSections.help ? 'is-open' : ''}`}
            >
              <ul className="footer-contact-list">
                {supportLoading && (
                  <li className="text-xs text-[#c8d2c5]">Loading published support details…</li>
                )}
                {!supportLoading && (supportError || !supportContent) && (
                  <li className="text-xs text-[#c8d2c5]">
                    Support details are currently unavailable.
                  </li>
                )}
                {!supportLoading && supportContent && (
                  <>
                    {(supportContent.phoneNumbers || []).map((entry) => {
                      const href = safeTelHref(entry.number)
                      if (!href) return null
                      return (
                        <li key={`${entry.label}-${entry.number}`}>
                          <span className="footer-contact-label">{entry.label}:</span>{' '}
                          <a href={href} className="footer-contact-link">
                            {entry.number}
                          </a>
                        </li>
                      )
                    })}
                    {(supportContent.contactEmails || []).map((email) => {
                      const href = safeMailtoHref(email)
                      if (!href) return null
                      return (
                        <li key={email}>
                          <span className="footer-contact-label">Email Support:</span>{' '}
                          <a href={href} className="footer-contact-link">
                            {email}
                          </a>
                        </li>
                      )
                    })}
                    {safeWhatsappHref(supportContent.whatsappLink, supportContent.whatsappNumber) && (
                      <li>
                        <span className="footer-contact-label">WhatsApp:</span>{' '}
                        <a
                          href={safeWhatsappHref(supportContent.whatsappLink, supportContent.whatsappNumber)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="footer-contact-link"
                        >
                          {supportContent.whatsappNumber || 'Chat on WhatsApp'}
                        </a>
                      </li>
                    )}
                  </>
                )}
                <li>
                  <a href="/about" className="footer-nav-link">
                    About Krishi Bhandar
                  </a>
                </li>
                <li>
                  <a href="/policies" className="footer-nav-link">
                    Cancellation, Returns &amp; Refunds
                  </a>
                </li>
                <li>
                  <a href="/contact" className="footer-nav-link">
                    Contact Support
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Column 4 — Head Office & Visit (Collapsible on mobile) */}
          <div className="footer-col footer-col-accordion">
            <h4 className="footer-col-heading">Head Office &amp; Visit</h4>
            <button
              type="button"
              id="footer-acc-office-btn"
              className="footer-accordion-btn"
              onClick={() => toggleSection('office')}
              aria-expanded={openSections.office}
              aria-controls="footer-acc-office-panel"
            >
              <span>Head Office &amp; Visit</span>
              <ChevronDown className="footer-accordion-chevron" size={18} aria-hidden="true" />
            </button>
            <div
              id="footer-acc-office-panel"
              role="region"
              aria-labelledby="footer-acc-office-btn"
              className={`footer-accordion-panel ${openSections.office ? 'is-open' : ''}`}
            >
              <address className="footer-address">
                G-2/197A, BISP Solutions,<br />
                Near Indian Coffee House,<br />
                Gulmohar Colony, Bhopal,<br />
                Madhya Pradesh, India
              </address>
              <div className="footer-maps-row">
                <a
                  href="https://maps.google.com/maps?q=Gulmohar+Colony,+Bhopal,+Madhya+Pradesh"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-maps-link"
                >
                  View on Google Maps →
                </a>
              </div>
              <p className="footer-hours">Mon – Sat: 9:00 AM – 7:00 PM IST</p>
              <div className="footer-payments-block">
                <span className="footer-payments-label">Payment Methods</span>
                <PaymentBadges />
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Popular Product Discovery (Collapsible parent accordion on mobile) */}
        <div className="footer-discovery-row">
          {/* Desktop Heading & Subtitle */}
          <div className="footer-discovery-header">
            <h4 className="footer-discovery-title">Popular Agri Formulations &amp; Crop Care</h4>
            <p className="footer-discovery-subtitle">
              Curated crop care essentials, formulations, and active solutions for growers across India.
            </p>
          </div>

          {/* Mobile Accordion Toggle */}
          <button
            type="button"
            id="footer-acc-discovery-btn"
            className="footer-accordion-btn footer-accordion-btn-discovery"
            onClick={() => toggleSection('discovery')}
            aria-expanded={openSections.discovery}
            aria-controls="footer-acc-discovery-panel"
          >
            <span>Popular Agri Formulations &amp; Crop Care</span>
            <ChevronDown className="footer-accordion-chevron" size={18} aria-hidden="true" />
          </button>

          {/* Collapsible Discovery Panel */}
          <div
            id="footer-acc-discovery-panel"
            role="region"
            aria-labelledby="footer-acc-discovery-btn"
            className={`footer-accordion-panel footer-discovery-panel ${openSections.discovery ? 'is-open' : ''}`}
          >
            <p className="footer-discovery-subtitle footer-discovery-subtitle-mobile">
              Curated crop care essentials, formulations, and active solutions for growers across India.
            </p>
            <div className="footer-discovery-grid">
              {discoveryGroups.map((group) => (
                <div key={group.title} className="footer-discovery-col">
                  <h5 className="footer-discovery-col-heading">
                    <a href={group.categoryLink.href} className="footer-discovery-heading-link">
                      {group.title}
                    </a>
                  </h5>
                  <ul className="footer-discovery-links">
                    {group.items.map((item) => (
                      <li key={item.href}>
                        <a href={item.href} className="footer-discovery-link">
                          {item.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Row 3: Copyright and Legal Links (Always visible) */}
        <div className="footer-bottom-row">
          <p className="footer-copyright">
            © {currentYear}, Krishi Bhandar Powered by Krishikranti Organics. All rights reserved.
          </p>
          <p className="footer-tagline">
            Made for the hands that feed us
          </p>
          <div className="footer-legal-links">
            <a href="/contact">Privacy Policy</a>
            <a href="/contact">Terms &amp; Conditions</a>
            <a href="/contact">Shipping Policy</a>
            <a href="/policies">Refund &amp; Return Policy</a>
            <button
              type="button"
              onClick={scrollToTop}
              className="footer-back-to-top-btn"
            >
              Back to top ↑
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
