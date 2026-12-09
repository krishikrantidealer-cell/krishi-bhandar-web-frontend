import { Award, Headset, ShieldCheck, Truck } from 'lucide-react'

const TRUST_ITEMS = [
  {
    id: 'free-shipping',
    label: 'Free Shipping',
    Icon: Truck,
    effect: 'truck',
  },
  {
    id: 'secure-payments',
    label: 'Secure Payments',
    Icon: ShieldCheck,
    effect: 'pulse',
  },
  {
    id: 'premium-quality',
    label: 'Premium Quality',
    Icon: Award,
    effect: 'seal',
  },
  {
    id: 'agri-support',
    label: 'Agri Support',
    Icon: Headset,
    effect: 'pulse',
  },
]

export default function HorizontalTrustBanner() {
  return (
    <section
      aria-label="Krishi Bhandar service guarantees"
      className="mx-auto mt-10 mb-6 max-w-[1680px] px-3 sm:mt-12 sm:mb-8 lg:mt-16 lg:mb-10"
    >
      <div className="relative overflow-hidden rounded-[16px] border border-[#2d5b42] bg-gradient-to-r from-[#143323] via-[#1d422f] to-[#163827] shadow-[0_10px_28px_rgba(18,59,42,0.14)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 right-1/4 h-44 w-72 rounded-full bg-[#e2b969]/10 blur-2xl"
        />
        <div className="relative grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4">
          {TRUST_ITEMS.map(({ id, label, Icon, effect }) => (
            <div
              key={id}
              className="group flex items-center gap-3.5 px-5 py-7 sm:px-6 sm:py-9 lg:justify-center lg:py-11"
            >
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#e2b969]/35 bg-white/10 text-[#e2b969] transition-transform duration-150 group-hover:scale-105">
                  {effect === 'pulse' && (
                    <span
                      aria-hidden="true"
                      className="kb-pulse-ring pointer-events-none absolute inset-0 rounded-full border border-[#e2b969]/70"
                    />
                  )}
                  {effect === 'seal' && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 40 40"
                      fill="none"
                      className="kb-seal-ring pointer-events-none absolute inset-0.5 h-11 w-11 text-[#e2b969] opacity-60"
                    >
                      <circle
                        cx="20"
                        cy="20"
                        r="18"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                      />
                    </svg>
                  )}
                  <Icon
                    size={22}
                    strokeWidth={2}
                    aria-hidden="true"
                    className={
                      effect === 'truck'
                        ? 'kb-truck'
                        : effect === 'seal'
                          ? 'kb-float'
                          : ''
                    }
                  />
                </div>
                <div className="min-w-0">
                  <p className="m-0 font-sans text-[16px] font-bold leading-[21px] tracking-[-0.16px] text-white">
                    {label}
                  </p>
                </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
