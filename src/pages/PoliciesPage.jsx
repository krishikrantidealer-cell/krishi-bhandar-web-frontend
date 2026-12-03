import React from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, CreditCard, Mail, MessageCircle, Phone, RotateCcw, ShieldCheck, XCircle } from 'lucide-react'
import { safeMailtoHref, safeTelHref, safeWhatsappHref } from '../lib/supportLinks'

export default function PoliciesPage({ supportContent, loading = false, error = '' }) {
  if (loading) {
    return (
      <main className="section-shell py-14" role="status">
        <div className="mx-auto max-w-4xl rounded-2xl border border-[#e7e9df] bg-white p-8 text-center">
          <p className="text-sm font-semibold text-[#203f2e]">Loading published store policies…</p>
        </div>
      </main>
    )
  }

  if (error || !supportContent) {
    return (
      <main className="section-shell py-14">
        <div className="mx-auto max-w-3xl rounded-2xl border border-[#e7e9df] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
            <AlertCircle size={24} />
          </div>
          <h1 className="text-xl font-bold text-[#203f2e]">Support &amp; Store Policies Unavailable</h1>
          <p className="mt-2 text-sm text-[#68798b]">
            {error || 'Published support contact details and policy content are not available right now.'}
          </p>
          <div className="mt-5">
            <Link to="/" className="inline-flex rounded-xl bg-[#203f2e] px-5 py-2.5 text-sm font-semibold text-white">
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
        <header className="rounded-2xl border border-[#e7e9df] bg-white p-6 sm:p-8 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[#68798b]">Krishi Bhandar Support</span>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#203f2e]">
            Cancellation, Return, Refund &amp; Payment Policies
          </h1>
          <p className="mt-2 text-sm text-[#68798b]">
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
                  className="inline-flex items-center gap-2 rounded-xl border border-[#d6dacb] bg-[#f8faf6] px-4 py-2 text-xs font-semibold text-[#203f2e] hover:bg-[#eef1e8]"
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
                  className="inline-flex items-center gap-2 rounded-xl border border-[#d6dacb] bg-[#f8faf6] px-4 py-2 text-xs font-semibold text-[#203f2e] hover:bg-[#eef1e8]"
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
                className="inline-flex items-center gap-2 rounded-xl bg-[#203f2e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2b533d]"
              >
                <MessageCircle size={14} />
                <span>WhatsApp Support</span>
              </a>
            )}
          </div>
        </header>

        <section className="rounded-2xl border border-[#e7e9df] bg-white p-6 shadow-sm space-y-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#203f2e]">
            <XCircle size={18} />
            Order Cancellation
          </h2>
          {cancel.summary && <p className="text-sm font-medium text-[#203f2e]">{cancel.summary}</p>}
          {cancel.instructions && <p className="text-sm text-[#475569]">{cancel.instructions}</p>}
          {cancel.gatewayFeeNote && <p className="text-xs text-[#68798b]">{cancel.gatewayFeeNote}</p>}
        </section>

        <section className="rounded-2xl border border-[#e7e9df] bg-white p-6 shadow-sm space-y-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#203f2e]">
            <RotateCcw size={18} />
            Returns &amp; Exchanges
          </h2>
          {ret.summary && <p className="text-sm font-medium text-[#203f2e]">{ret.summary}</p>}
          {ret.instructions && <p className="text-sm text-[#475569]">{ret.instructions}</p>}
          {ret.conditionRequirements && <p className="text-sm text-[#475569]">{ret.conditionRequirements}</p>}
          {ret.exclusionsNote && <p className="text-xs font-semibold text-amber-800">{ret.exclusionsNote}</p>}
          {ret.hubInspectionNote && <p className="text-xs text-[#68798b]">{ret.hubInspectionNote}</p>}
        </section>

        <section className="rounded-2xl border border-[#e7e9df] bg-white p-6 shadow-sm space-y-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#203f2e]">
            <ShieldCheck size={18} />
            Refunds &amp; Offline Verification
          </h2>
          {refund.summary && <p className="text-sm font-medium text-[#203f2e]">{refund.summary}</p>}
          {refund.instructions && <p className="text-sm text-[#475569]">{refund.instructions}</p>}
          {refund.manualTransferNote && <p className="text-xs text-[#68798b]">{refund.manualTransferNote}</p>}
          {refund.kycNote && <p className="text-xs text-[#68798b]">{refund.kycNote}</p>}
        </section>

        <section className="rounded-2xl border border-[#e7e9df] bg-white p-6 shadow-sm space-y-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#203f2e]">
            <CreditCard size={18} />
            Payment Modes (COD, Partial Payment &amp; Prepaid)
          </h2>
          {payment.codExplanation && <p className="text-sm text-[#475569]">{payment.codExplanation}</p>}
          {payment.partialPaymentExplanation && <p className="text-sm text-[#475569]">{payment.partialPaymentExplanation}</p>}
          {payment.prepaidExplanation && <p className="text-sm text-[#475569]">{payment.prepaidExplanation}</p>}
        </section>
      </div>
    </main>
  )
}
