import { ArrowRight } from 'lucide-react'
import Button from '../../../components/ui/Button'

export default function TrustSection({ onAbout }) {
  return (
    <section className="trust-section">
      <div className="trust-inner">
        <div className="trust-copy">
          <span className="eyebrow">ROOTED IN TRUST</span>
          <h2>Every field deserves<br /><em>a fair chance.</em></h2>
          <p>We work to make dependable crop care easier to find, easier to understand, and easier to bring home.</p>
          <Button variant="link" onClick={onAbout}>
            A little about us <ArrowRight size={16} />
          </Button>
        </div>
        <div className="trust-stats">
          <div><b>20<span>k+</span></b><p>growers served<br />across India</p></div>
          <div><b>250<span>+</span></b><p>farm essentials<br />in our catalogue</p></div>
          <div><b>24<span>k+</span></b><p>pin codes<br />we deliver to</p></div>
          <div><b>100<span>%</span></b><p>care in every<br />order we pack</p></div>
        </div>
      </div>
    </section>
  )
}
