import { ArrowRight } from 'lucide-react'
import Button from '../../../components/ui/Button'

export default function OfferBanner({ onShopBioProducts }) {
  return (
    <section className="offer-banner">
      <div className="offer-art">
        <span className="offer-sun" />
        <span className="offer-leaf leaf-one">✳</span>
        <span className="offer-leaf leaf-two">✳</span>
        <span className="offer-stamp">FIELD<br />FAVOURITE</span>
      </div>
      <div className="offer-copy">
        <span className="eyebrow">A LITTLE MORE FOR YOUR FIELD</span>
        <h2>Good things come<br />in <em>pairs.</em></h2>
        <p>Stock up on selected bio solutions and give your next season a stronger start.</p>
        <Button onClick={onShopBioProducts}>
          Shop bio products <ArrowRight size={16} />
        </Button>
      </div>
      <div className="offer-image">
        <img src="https://images.unsplash.com/photo-1497250681960-ef046c08a56e?auto=format&fit=crop&w=900&q=85" alt="Healthy leafy green plants" />
        <div className="offer-tag">SELECTED<br />FIELD DEALS</div>
      </div>
    </section>
  )
}
