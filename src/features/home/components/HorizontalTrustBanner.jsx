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
        <div className="relative grid grid-cols-4 divide-x divide-white/10">
          {TRUST_ITEMS.map(({ id, label, Icon }) => (
            <div
              key={id}
              className="flex flex-col items-center justify-center gap-1.5 px-1 py-3 text-center sm:px-2 sm:py-4 md:flex-row md:gap-2 md:px-2.5 md:py-6 md:text-left lg:justify-center lg:gap-3.5 lg:px-6 lg:py-11"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#e2b969]/35 bg-white/10 text-[#e2b969] sm:h-9 sm:w-9 lg:h-12 lg:w-12">
                <Icon size={14} strokeWidth={2} aria-hidden="true" className="sm:h-[18px] sm:w-[18px] lg:h-[22px] lg:w-[22px]" />
              </div>
              <div className="min-w-0">
                <p className="m-0 whitespace-nowrap font-sans text-[clamp(8.2px,2.2vw,10.5px)] font-bold leading-tight tracking-[-0.02em] text-white sm:text-[11.5px] lg:text-[16px] lg:leading-[21px]">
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
