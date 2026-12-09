import React from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, CreditCard, Mail, MessageCircle, Phone, RotateCcw, ShieldCheck, XCircle } from 'lucide-react'
import { safeMailtoHref, safeTelHref, safeWhatsappHref } from '../lib/supportLinks'

export default function PoliciesPage({ supportContent, loading = false, error = '' }) {
  if (loading) {
    return (
      <main className="section-shell py-14" role="status">
        <div className="mx-auto max-w-4xl rounded-[var(--radius-card)] border border-[var(--color-brand-border)] bg-white p-8 text-center">
          <p className="text-[length:var(--type-support)] font-semibold text-[var(--color-brand-ink)]">Loading published store policies…</p>
        </div>
      </main>
    )
  }

  if (error || !supportContent) {
    return (
      <main className="section-shell py-14">
        <div className="mx-auto max-w-3xl rounded-[var(--radius-card)] border border-[var(--color-brand-border)] bg-white p-8 text-center shadow-[var(--shadow-card-rest)]">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-brand-warning-bg)] text-[var(--color-brand-warning)]">
            <AlertCircle size={24} />
          </div>
          <h1 className="text-[length:var(--type-title-lg)] leading-[var(--type-title-lg-lh)] font-bold text-[var(--color-brand-ink)]">Support &amp; Store Policies Unavailable</h1>
          <p className="mt-2 text-[length:var(--type-support)] text-[var(--color-brand-muted)]">
            {error || 'Published support contact details and policy content are not available right now.'}
          </p>
          <div className="mt-5">
            <Link to="/" className="inline-flex rounded-full bg-[var(--color-brand-forest)] px-5 py-2.5 text-[length:var(--type-button)] font-bold !text-white hover:bg-[var(--color-brand-forest-hover)]">
              Return to Store
            </Link>
          </div>
        </div>
      </main>
    )
  }

  const emails = Array.isArray(supportContent.contactEmails) ? supportContent.contactEmails : []
  const phones = Array.isArray(supportContent.phoneNumbers) ? supportContent.phoneNumbers : []
  const waHref = safeWhatsappHref(supportContent.whatsappLink, supportContent.whatsappNumber)
  const cancel = supportContent.cancellationPolicy || {}
  const ret = supportContent.returnAndExchangePolicy || {}
  const refund = supportContent.refundPolicy || {}
  const payment = supportContent.paymentPolicy || {}

  return (
    <main className="section-shell py-10 sm:py-14">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="rounded-[var(--radius-card)] border border-[var(--color-brand-border)] bg-white p-6 sm:p-8 shadow-[var(--shadow-card-rest)]">
          <span className="text-[length:var(--type-label)] font-bold uppercase tracking-[var(--type-eyebrow-ls)] text-[var(--color-brand-ochre)]">Krishi Bhandar Support</span>
          <h1 className="mt-1 text-[length:var(--type-section)] leading-[var(--type-section-lh)] tracking-[var(--type-section-ls)] font-bold text-[var(--color-brand-ink)]">
            Cancellation, Return, Refund &amp; Payment Policies
          </h1>
          <p className="mt-2 text-[length:var(--type-support)] leading-[var(--type-support-lh)] text-[var(--color-brand-muted)]">
            All cancellation, return, exchange, and refund requests are handled directly by our support team.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            {phones.map((item) => {
              const href = safeTelHref(item.number)
              if (!href) return null
              return (
                <a
                  key={`${item.label}-${item.number}`}
                  href={href}
                  className="inline-flex items-center gap-2 rounded-[var(--radius-panel)] border border-[var(--color-brand-border-input)] bg-[var(--color-brand-mint-tint)] px-4 py-2 text-[length:var(--type-caption)] font-semibold text-[var(--color-brand-ink)] hover:bg-[var(--color-brand-mint)]"
                >
                  <Phone size={14} />
                  <span>{item.label}: {item.number}</span>
                </a>
              )
            })}
            {emails.map((email) => {
              const href = safeMailtoHref(email)
              if (!href) return null
              return (
                <a
                  key={email}
                  href={href}
                  className="inline-flex items-center gap-2 rounded-[var(--radius-panel)] border border-[var(--color-brand-border-input)] bg-[var(--color-brand-mint-tint)] px-4 py-2 text-[length:var(--type-caption)] font-semibold text-[var(--color-brand-ink)] hover:bg-[var(--color-brand-mint)]"
                >
                  <Mail size={14} />
                  <span>{email}</span>
                </a>
              )
            })}
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-[var(--radius-panel)] bg-[var(--color-brand-forest)] px-4 py-2 text-[length:var(--type-caption)] font-semibold text-white hover:bg-[var(--color-brand-forest-hover)]"
              >
                <MessageCircle size={14} />
                <span>WhatsApp Support</span>
              </a>
            )}
          </div>
        </header>

        <section className="rounded-[var(--radius-card)] border border-[var(--color-brand-border)] bg-white p-6 shadow-[var(--shadow-card-rest)] space-y-2">
          <h2 className="flex items-center gap-2 text-[length:var(--type-title-lg)] leading-[var(--type-title-lg-lh)] font-bold text-[var(--color-brand-ink)]">
            <XCircle size={18} />
            Order Cancellation
          </h2>
          {cancel.summary && <p className="text-[length:var(--type-support)] font-medium text-[var(--color-brand-ink)]">{cancel.summary}</p>}
          {cancel.instructions && <p className="text-[length:var(--type-support)] text-[var(--color-brand-muted)]">{cancel.instructions}</p>}
          {cancel.gatewayFeeNote && <p className="text-[length:var(--type-caption)] text-[var(--color-brand-muted)]">{cancel.gatewayFeeNote}</p>}
        </section>

        <section className="rounded-[var(--radius-card)] border border-[var(--color-brand-border)] bg-white p-6 shadow-[var(--shadow-card-rest)] space-y-2">
          <h2 className="flex items-center gap-2 text-[length:var(--type-title-lg)] leading-[var(--type-title-lg-lh)] font-bold text-[var(--color-brand-ink)]">
            <RotateCcw size={18} />
            Returns &amp; Exchanges
          </h2>
          {ret.summary && <p className="text-[length:var(--type-support)] font-medium text-[var(--color-brand-ink)]">{ret.summary}</p>}
          {ret.instructions && <p className="text-[length:var(--type-support)] text-[var(--color-brand-muted)]">{ret.instructions}</p>}
          {ret.conditionRequirements && <p className="text-[length:var(--type-support)] text-[var(--color-brand-muted)]">{ret.conditionRequirements}</p>}
          {ret.exclusionsNote && <p className="text-[length:var(--type-caption)] font-semibold text-[var(--color-brand-warning)]">{ret.exclusionsNote}</p>}
          {ret.hubInspectionNote && <p className="text-[length:var(--type-caption)] text-[var(--color-brand-muted)]">{ret.hubInspectionNote}</p>}
        </section>

        <section className="rounded-[var(--radius-card)] border border-[var(--color-brand-border)] bg-white p-6 shadow-[var(--shadow-card-rest)] space-y-2">
          <h2 className="flex items-center gap-2 text-[length:var(--type-title-lg)] leading-[var(--type-title-lg-lh)] font-bold text-[var(--color-brand-ink)]">
            <ShieldCheck size={18} />
            Refunds &amp; Offline Verification
          </h2>
          {refund.summary && <p className="text-[length:var(--type-support)] font-medium text-[var(--color-brand-ink)]">{refund.summary}</p>}
          {refund.instructions && <p className="text-[length:var(--type-support)] text-[var(--color-brand-muted)]">{refund.instructions}</p>}
          {refund.manualTransferNote && <p className="text-[length:var(--type-caption)] text-[var(--color-brand-muted)]">{refund.manualTransferNote}</p>}
          {refund.kycNote && <p className="text-[length:var(--type-caption)] text-[var(--color-brand-muted)]">{refund.kycNote}</p>}
        </section>

        <section className="rounded-[var(--radius-card)] border border-[var(--color-brand-border)] bg-white p-6 shadow-[var(--shadow-card-rest)] space-y-2">
          <h2 className="flex items-center gap-2 text-[length:var(--type-title-lg)] leading-[var(--type-title-lg-lh)] font-bold text-[var(--color-brand-ink)]">
            <CreditCard size={18} />
            Payment Modes (COD, Partial Payment &amp; Prepaid)
          </h2>
          {payment.codExplanation && <p className="text-[length:var(--type-support)] text-[var(--color-brand-muted)]">{payment.codExplanation}</p>}
          {payment.partialPaymentExplanation && <p className="text-[length:var(--type-support)] text-[var(--color-brand-muted)]">{payment.partialPaymentExplanation}</p>}
          {payment.prepaidExplanation && <p className="text-[length:var(--type-support)] text-[var(--color-brand-muted)]">{payment.prepaidExplanation}</p>}
        </section>
      </div>
    </main>
  )
}
