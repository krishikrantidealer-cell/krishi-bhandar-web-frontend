import { Award, Headset, ShieldCheck, Truck } from 'lucide-react'

const TRUST_ITEMS = [
  {
    id: 'free-shipping',
    label: 'Free Shipping',
    Icon: Truck,
  },
  {
    id: 'secure-payments',
    label: 'Secure Payments',
    Icon: ShieldCheck,
  },
  {
    id: 'premium-quality',
    label: 'Premium Quality',
    Icon: Award,
  },
  {
    id: 'agri-support',
    label: 'Agri Support',
    Icon: Headset,
  },
]

export default function HorizontalTrustBanner() {
  return (
    <section
      aria-label="Krishi Bhandar service guarantees"
      className="mx-auto mt-8 mb-6 max-w-[1680px] px-3 sm:mt-12 sm:mb-8 lg:mt-16 lg:mb-10"
    >
      <div className="relative overflow-hidden rounded-[16px] border border-[#2d5b42] bg-gradient-to-r from-[#143323] via-[#1d422f] to-[#163827] shadow-[0_10px_28px_rgba(18,59,42,0.14)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 right-1/4 h-44 w-72 rounded-full bg-[#e2b969]/10 blur-2xl"
        />
        <div className="relative grid grid-cols-2 divide-x divide-y divide-white/10 md:grid-cols-4 md:divide-y-0">
          {TRUST_ITEMS.map(({ id, label, Icon }) => (
            <div
              key={id}
              className="flex items-center gap-2.5 px-3 py-3.5 sm:gap-3.5 sm:px-6 sm:py-7 lg:justify-center lg:py-11"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e2b969]/35 bg-white/10 text-[#e2b969] sm:h-12 sm:w-12">
                <Icon size={18} strokeWidth={2} aria-hidden="true" className="sm:h-[22px] sm:w-[22px]" />
              </div>
              <div className="min-w-0">
                <p className="m-0 font-sans text-[12.5px] font-bold leading-tight tracking-[-0.16px] text-white sm:text-[16px] sm:leading-[21px]">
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
