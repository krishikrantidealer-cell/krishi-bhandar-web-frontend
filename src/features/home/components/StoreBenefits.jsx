import { Fragment } from 'react'
import { CircleHelp, CreditCard, ShieldCheck, Truck } from 'lucide-react'

const benefits = [
  { Icon: Truck, title: 'Delivery across India', detail: 'To your doorstep, with care' },
  { Icon: ShieldCheck, title: 'Genuine products', detail: 'Quality assured, always' },
  { Icon: CreditCard, title: 'Secure payments', detail: 'Safe checkout every time' },
  { Icon: CircleHelp, title: 'Real farmer support', detail: 'Here when you need us' },
]

export default function StoreBenefits() {
  return (
    <section className="benefit-strip" aria-label="Store benefits">
      <div className="benefit-inner">
        {benefits.map(({ Icon, title, detail }, index) => (
          <Fragment key={title}>
            <div>
              <span><Icon size={20} /></span>
              <p><b>{title}</b><small>{detail}</small></p>
            </div>
            {index < benefits.length - 1 && <i aria-hidden="true" />}
          </Fragment>
        ))}
      </div>
    </section>
  )
}
