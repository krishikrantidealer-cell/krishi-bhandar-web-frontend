import { ArrowRight, Sprout } from 'lucide-react'
import Button from '../../../components/ui/Button'

export default function AboutSection({ onGetToKnowUs }) {
  return (
    <section id="about" className="about-section">
      <div className="about-image">
        <img
          src="https://images.unsplash.com/photo-1523742815151-63bcddf96f3f?auto=format&fit=crop&w=1200&q=85"
          alt="Farmer walking through a green field"
        />
        <span>OUR ROOTS ARE IN THE FIELD</span>
      </div>
      <div className="about-copy">
        <span className="eyebrow">KRISHI BHANDAR · POWERED BY KRISHIKRANTI ORGANICS</span>
        <h2>For the people<br />who make <em>India grow.</em></h2>
        <p>From the first sowing to the final harvest, we’re here to help farmers find the inputs, information, and support they need to do what they do best.</p>
        <div className="about-signoff">
          <span className="signature-mark"><Sprout size={23} /></span>
          <div>
            <b>Rooted in real farms.</b>
            <small>Growing with you, season after season.</small>
          </div>
        </div>
        <Button variant="dark" onClick={onGetToKnowUs}>
          Get to know us <ArrowRight size={16} />
        </Button>
      </div>
    </section>
  )
}
