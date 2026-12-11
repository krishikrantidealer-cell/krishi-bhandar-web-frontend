const STATS_ITEMS = [
  {
    id: 'happy-farmers',
    value: '20L+',
    label: 'Happy Farmers',
  },
  {
    id: 'products',
    value: '250+',
    label: 'Products',
  },
  {
    id: 'pincode-delivery',
    value: '24K+',
    label: 'Pincode Delivery',
  },
  {
    id: 'quality-assured',
    value: '100%',
    label: 'Quality Assured',
  },
]

export default function HorizontalStatsBanner() {
  return (
    <section
      aria-label="Krishi Bhandar impact numbers"
      className="mx-auto mt-0 mb-10 max-w-[1680px] px-3 sm:mb-12 lg:mb-14"
    >
      <div className="relative overflow-hidden rounded-[16px] border border-[#2d5b42] bg-gradient-to-r from-[#143323] via-[#1d422f] to-[#163827] shadow-[0_10px_28px_rgba(18,59,42,0.14)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 right-1/4 h-44 w-72 rounded-full bg-[#e2b969]/10 blur-2xl"
        />
        <div className="relative grid grid-cols-2 divide-x divide-y divide-white/10 md:grid-cols-4 md:divide-y-0">
          {STATS_ITEMS.map(({ id, value, label }) => (
            <div
              key={id}
              className="flex flex-col items-center justify-center px-3 py-4 text-center sm:px-6 sm:py-9 lg:py-10"
            >
              <p className="m-0 font-sans text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-[#e2b969] sm:text-[32px]">
                {value}
              </p>
              <p className="mt-0.5 mb-0 font-sans text-[12.5px] font-semibold leading-[18px] text-white sm:mt-1 sm:text-[15px] sm:leading-[20px]">
                {label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
