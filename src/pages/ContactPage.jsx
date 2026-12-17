import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { storefrontApi } from '../lib/storefrontApi'
import { safeMailtoHref, safeTelHref, safeWhatsappHref } from '../lib/supportLinks'
import './ContactPage.css'

export default function ContactPage({ supportContent = null, supportLoading = false, supportError = '' }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  })
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setSubmitError('')
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      message: formData.message.trim(),
    }
    if (!payload.name) {
      setSubmitError('Please enter your name.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      setSubmitError('Please enter a valid email address.')
      return
    }
    if (payload.phone && !/^[+\d\s()-]{7,20}$/.test(payload.phone)) {
      setSubmitError('Please enter a valid phone number.')
      return
    }
    if (payload.message.length < 10) {
      setSubmitError('Please enter a message of at least 10 characters.')
      return
    }

    setLoading(true)
    setSubmitError('')
    try {
      await storefrontApi.submitContactEnquiry(payload)
      setSubmitted(true)
      setFormData({ name: '', email: '', phone: '', message: '' })
    } catch (error) {
      setSubmitError(error?.message || 'Could not send your enquiry right now. Please try again or contact us via phone or WhatsApp.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="contact-page">
      <div className="contact-container">
        <div className="contact-grid">
          {/* Left Column: Contact Details + Banner */}
          <div className="contact-left-col">
            <div className="contact-info-card">
              <h1 className="contact-main-heading">Contact Us</h1>

              <div className="contact-channels">
                {supportLoading && <p className="text-xs text-[#4b5c56]">Loading published support contacts…</p>}
                {!supportLoading && (supportError || !supportContent) && (
                  <p className="text-xs text-[#4b5c56]">
                    {supportError || 'Published support contact details are currently unavailable.'}
                  </p>
                )}
                {!supportLoading && supportContent && (
                  <>
                    {(supportContent.phoneNumbers || []).map((entry) => {
                      const href = safeTelHref(entry.number)
                      if (!href) return null
                      return (
                        <a key={`${entry.label}-${entry.number}`} href={href} className="contact-item">
                          <span className="contact-icon-badge" aria-hidden="true">📞</span>
                          <div className="contact-item-text">
                            <span className="contact-item-label">{entry.label}</span>
                            <strong className="contact-item-value">{entry.number}</strong>
                          </div>
                        </a>
                      )
                    })}
                    {(supportContent.contactEmails || []).map((email) => {
                      const href = safeMailtoHref(email)
                      if (!href) return null
                      return (
                        <a key={email} href={href} className="contact-item">
                          <span className="contact-icon-badge" aria-hidden="true">📧</span>
                          <div className="contact-item-text">
                            <span className="contact-item-label">Email Address</span>
                            <strong className="contact-item-value">{email}</strong>
                          </div>
                        </a>
                      )
                    })}
                    {safeWhatsappHref(supportContent.whatsappLink, supportContent.whatsappNumber) && (
                      <a
                        href={safeWhatsappHref(supportContent.whatsappLink, supportContent.whatsappNumber)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="contact-item"
                      >
                        <span className="contact-icon-badge" aria-hidden="true">💬</span>
                        <div className="contact-item-text">
                          <span className="contact-item-label">WhatsApp Support</span>
                          <strong className="contact-item-value">
                            {supportContent.whatsappNumber || 'Chat on WhatsApp'}
                          </strong>
                        </div>
                      </a>
                    )}
                    <div className="mt-3 text-xs text-[#4b5c56]">
                      <Link to="/policies" className="font-semibold text-[var(--color-brand-ink)] underline">
                        View Cancellation, Return, Refund &amp; Payment Policies
                      </Link>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="contact-banner-wrap">
              <a
                href={safeTelHref(supportContent?.phoneNumbers?.[0]?.number) || "/contact"}
                className="contact-banner-link"
                aria-label="खेती से जुड़े हर सवाल का सही जवाब - एग्री डॉक्टर से बात करें"
              >
                <img
                  src="https://cdn.shopify.com/s/files/1/0627/9204/0601/files/Website_Contact_Us_Page_309012d9-a0f0-4cff-8747-fb9d059f8aea.png?v=1771590226"
                  alt="एग्री डॉक्टर से बात करें - कृषि भंडार"
                  className="contact-banner-img"
                  loading="lazy"
                />
              </a>
            </div>
          </div>

          {/* Right Column: Send us a Message Form + Find us on Map */}
          <div className="contact-right-col">
            <div className="contact-form-card">
              <h2 className="contact-card-heading">Send us a Message</h2>

              {submitted ? (
                <div className="contact-success-state">
                  <CheckCircle2 size={36} color="var(--color-brand-forest)" />
                  <h3>Thank you!</h3>
                  <p>Your message has been sent successfully. We will get back to you shortly.</p>
                  <button
                    type="button"
                    className="contact-btn-secondary"
                    onClick={() => setSubmitted(false)}
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="contact-form">
                  <div className="contact-form-group">
                    <label htmlFor="name">Your Name</label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      required
                      placeholder="Your Name"
                      value={formData.name}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="contact-form-group">
                    <label htmlFor="email">Your Email</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      required
                      placeholder="Your Email"
                      value={formData.email}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="contact-form-group">
                    <label htmlFor="phone">Your Phone Number</label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      placeholder="Your Phone Number"
                      value={formData.phone}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="contact-form-group">
                    <label htmlFor="message">Your Message</label>
                    <textarea
                      id="message"
                      name="message"
                      rows={4}
                      required
                      minLength={10}
                      maxLength={2000}
                      placeholder="Your Message"
                      value={formData.message}
                      onChange={handleChange}
                    />
                  </div>

                  {submitError && (
                    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                      {submitError}
                    </p>
                  )}

                  <button type="submit" className="contact-submit-btn" disabled={loading}>
                    {loading ? 'Submitting...' : 'Submit'}
                  </button>
                </form>
              )}
            </div>

            {/* Find us on Map */}
            <section className="contact-map-section">
              <h2 className="contact-map-heading">
                <span aria-hidden="true">📍</span> Find us on Map
              </h2>
              <div className="contact-map-frame-wrapper">
                <iframe
                  title="Find us on Map"
                  src="https://maps.google.com/maps?q=Gulmohar+Colony,+Bhopal,+Madhya+Pradesh&t=&z=15&ie=UTF8&iwloc=&output=embed"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  )
}
