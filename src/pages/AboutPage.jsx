import React from 'react'
import { safeMailtoHref, safeTelHref, safeWhatsappHref } from '../lib/supportLinks'
import { useNavigate, Link } from 'react-router-dom'
import './AboutPage.css'
import {
  Truck,
  ShieldCheck,
  BadgePercent,
  PackageCheck,
  GraduationCap,
  Headphones,
  Layers,
  Wallet,
  Sprout,
  ArrowRight,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  Sparkles,
} from 'lucide-react'

export default function AboutPage({ supportContent, supportLoading = false, supportError = "" }) {
  const navigate = useNavigate()

  const whyChooseUsPillars = [
    {
      icon: Wallet,
      title: 'Cash on Delivery (COD)',
      description:
        'Enjoy the convenience of paying safely at your doorstep with our Cash on Delivery service, ensuring a completely hassle-free and trusted shopping experience.',
      tag: 'Safe & Easy',
    },
    {
      icon: Truck,
      title: 'Doorstep Delivery Across India',
      description:
        'Our extensive logistics network ensures prompt, reliable delivery of your farm inputs to every corner of India, directly to your village or farm gate.',
      tag: 'Pan-India Reach',
    },
    {
      icon: PackageCheck,
      title: 'Free Shipping on Orders',
      description:
        'We believe quality farming essentials should be easily accessible. We offer free shipping on our orders so you save more on every harvest cycle.',
      tag: 'Zero Extra Cost',
    },
    {
      icon: BadgePercent,
      title: 'Affordable Direct Pricing',
      description:
        'As direct manufacturers and input specialists, we eliminate middleman markups to provide superior agricultural inputs at honest, farmer-friendly rates.',
      tag: 'Factory Direct',
    },
    {
      icon: GraduationCap,
      title: 'Expert Agri Advisors',
      description:
        'Our dedicated team of agricultural doctors and agronomists offers free, personalized crop advice for disease management, dosage, and yield optimization.',
      tag: 'Free Doctor Advice',
    },
    {
      icon: Layers,
      title: 'Comprehensive Product Range',
      description:
        'From high-efficacy bio-pesticides and organic fertilizers to plant growth promoters, fungicides, and micronutrients—we cater to all crop care needs.',
      tag: 'All-in-One Catalog',
    },
    {
      icon: ShieldCheck,
      title: 'Rigorous Quality Assurance',
      description:
        'Quality is at the heart of our mission. Every formulation undergoes stringent batch testing and meets strict standards to promote healthy, sustainable agriculture.',
      tag: '100% Certified',
    },
    {
      icon: Headphones,
      title: 'Continuous Customer Commitment',
      description:
        'We provide continuous and kind service to our growers. Our support team is always just a phone call or message away to ensure your total satisfaction.',
      tag: 'Dedicated Care',
    },
  ]

  const stats = [
    { label: 'Happy Farmers Served', value: '50,000+' },
    { label: 'Pan-India Pin Codes', value: '19,000+' },
    { label: 'Quality Assured Inputs', value: '100%' },
    { label: 'Continuous Farmer Care', value: '24/7' },
  ]

  return (
    <main className="about-page">
      <div className="about-container">
        {/* Breadcrumb / Back Link */}
        <nav className="about-breadcrumb" aria-label="Breadcrumb">
          <Link to="/" className="about-breadcrumb-link">
            Home
          </Link>
          <span className="about-breadcrumb-separator">/</span>
          <span className="about-breadcrumb-current">About Us</span>
        </nav>

        {/* Hero Banner */}
        <header className="about-hero">
          <div className="about-hero-badge">
            <Sprout size={15} className="about-hero-badge-icon" />
            <span>KRISHI BHANDAR · CENTRAL INDIA</span>
          </div>

          <h1 className="about-hero-heading">
            We Provide Continuous &amp; Kind Service for Farmers
          </h1>

          <p className="about-hero-lead">
            Welcome to <strong>Krishi Bhandar</strong>, your trusted partner in agriculture
            and Agri-input solutions. Based in central India, we specialize in Agriculture,
            Biofuels, Agri-Input manufacturing, and trading. Our commitment to excellence
            and innovation drives us to deliver top-notch products and services across India
            and beyond.
          </p>

          {/* Quick Highlight Pills */}
          <div className="about-highlights-grid">
            {stats.map((stat) => (
              <div key={stat.label} className="about-stat-card">
                <span className="about-stat-value">{stat.value}</span>
                <span className="about-stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        </header>

        {/* Story / Mission Narrative Box */}
        <section className="about-mission-card" aria-labelledby="about-mission-title">
          <div className="about-mission-content">
            <div className="about-mission-badge">
              <Sparkles size={14} />
              <span>OUR HERITAGE &amp; MISSION</span>
            </div>
            <h2 id="about-mission-title" className="about-mission-heading">
              Empowering Growers with Direct, Science-Backed Agriculture
            </h2>
            <div className="about-mission-text">
              <p>
                Founded with a deep commitment to Bharat&apos;s farming community, Krishi
                Bhandar was created to eliminate the traditional challenges farmers face:
                overpriced inputs, counterfeit products, and lack of genuine agronomy advice.
              </p>
              <p>
                By connecting scientific manufacturing directly with grassroots cultivators,
                we supply premium organic raw materials, specialized crop protection,
                bio-fertilizers, and high-performance plant nutrition at accessible prices.
                Every product is formulated to protect crop health, preserve soil fertility,
                and generate maximum yield for a prosperous future.
              </p>
            </div>
          </div>
        </section>

        {/* 8 Pillars / Why Choose Us */}
        <section className="about-pillars-section" aria-labelledby="about-pillars-title">
          <div className="about-section-header">
            <span className="about-section-eyebrow">WHY CHOOSE US</span>
            <h2 id="about-pillars-title" className="about-section-title">
              Why Farmers Across India Rely on Krishi Bhandar
            </h2>
            <p className="about-section-subtitle">
              We stand beside you at every stage of the growing season—from seed treatment
              to bountiful harvest.
            </p>
          </div>

          <div className="about-pillars-grid">
            {whyChooseUsPillars.map((pillar) => {
              const IconComponent = pillar.icon
              return (
                <article key={pillar.title} className="about-pillar-card">
                  <div className="about-pillar-header">
                    <div className="about-pillar-icon-box" aria-hidden="true">
                      <IconComponent size={22} />
                    </div>
                    <span className="about-pillar-tag">{pillar.tag}</span>
                  </div>
                  <h3 className="about-pillar-title">{pillar.title}</h3>
                  <p className="about-pillar-desc">{pillar.description}</p>
                </article>
              )
            })}
          </div>
        </section>

        {/* Sustainable Agriculture Banner / CTA */}
        <section className="about-cta-card" aria-labelledby="about-cta-title">
          <div className="about-cta-inner">
            <span className="about-cta-eyebrow">TOWARDS A GREENER FUTURE</span>
            <h2 id="about-cta-title" className="about-cta-heading">
              Join Us on the Journey Towards Sustainable Agriculture &amp; Prosperity
            </h2>
            <p className="about-cta-desc">
              At Krishi Bhandar, we are committed to your success in agriculture. Explore our
              range of products and services designed to elevate your farming experience.
            </p>

            <div className="about-cta-actions">
              <button
                type="button"
                className="about-btn-primary"
                onClick={() => navigate('/')}
              >
                <span>Explore Products</span>
                <ArrowRight size={17} />
              </button>

              <button
                type="button"
                className="about-btn-secondary"
                onClick={() => navigate('/contact')}
              >
                <span>Contact Agri Doctors</span>
              </button>
            </div>
          </div>
        </section>

        {/* Support channels are managed through the published storefront revision. */}
        <section className="about-contact-bar" aria-labelledby="about-contact-heading">
          <div className="about-contact-bar-header">
            <h3 id="about-contact-heading" className="about-contact-title">
              Have Questions or Need Crop Advice?
            </h3>
            <p className="about-contact-subtitle">
              Contact details are taken from the currently published support information.
            </p>
          </div>
          <div className="about-contact-methods">
            {supportLoading && <p role="status">Loading published support contacts…</p>}
            {!supportLoading && !supportContent && (
              <p role="status">{supportError || 'Published support contacts are unavailable.'} <Link to="/contact">View contact options</Link></p>
            )}
            {!supportLoading && supportContent && (supportContent.phoneNumbers || []).map((entry) => {
              const href = safeTelHref(entry.number)
              return href ? (
                <a key={`${entry.label}-${entry.number}`} href={href} className="about-contact-item">
                  <div className="about-contact-item-icon"><Phone size={18} /></div>
                  <div className="about-contact-item-info">
                    <span className="about-contact-item-label">{entry.label}</span>
                    <strong className="about-contact-item-value">{entry.number}</strong>
                  </div>
                </a>
              ) : null
            })}
            {!supportLoading && supportContent && (supportContent.contactEmails || []).map((email) => {
              const href = safeMailtoHref(email)
              return href ? (
                <a key={email} href={href} className="about-contact-item">
                  <div className="about-contact-item-icon"><Mail size={18} /></div>
                  <div className="about-contact-item-info">
                    <span className="about-contact-item-label">Email Support</span>
                    <strong className="about-contact-item-value">{email}</strong>
                  </div>
                </a>
              ) : null
            })}
            {!supportLoading && supportContent && safeWhatsappHref(supportContent.whatsappLink, supportContent.whatsappNumber) && (
              <a href={safeWhatsappHref(supportContent.whatsappLink, supportContent.whatsappNumber)} target="_blank" rel="noopener noreferrer" className="about-contact-item">
                <div className="about-contact-item-icon"><Headphones size={18} /></div>
                <div className="about-contact-item-info">
                  <span className="about-contact-item-label">WhatsApp Support</span>
                  <strong className="about-contact-item-value">{supportContent.whatsappNumber}</strong>
                </div>
              </a>
            )}
            <Link to="/policies" className="about-contact-item">View support and store policies</Link>
          </div>
        </section>
        {/* Subtle Copyright signoff */}
        <footer className="about-simple-footer">
          <p>© 2026 Krishi Bhandar · A Krishikranti Organics Initiative. All rights reserved.</p>
        </footer>
      </div>
    </main>
  )
}
