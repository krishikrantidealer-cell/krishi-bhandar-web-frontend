import { ArrowRight } from 'lucide-react'
import { cropCards } from '../../crops/data/crops'

export default function CropBand({ onSelectCrop, onViewAllCrops }) {
  return (
    <section className="crop-band">
      <div className="crop-band-inner">
        <div className="crop-intro">
          <span className="eyebrow">MADE FOR YOUR CROP</span>
          <h2>Start with<br /><em>what you grow.</em></h2>
          <p>Solutions selected around the crops you care for.</p>
          <button onClick={onViewAllCrops}>All crop guides <ArrowRight size={15} /></button>
        </div>
        <div className="crop-scroll">
          {cropCards.map(([name, image], index) => (
            <button className="crop-card" key={name} onClick={() => onSelectCrop(name)}>
              <img src={image} alt={`${name} crop`} />
              <span className="crop-card-shade" />
              <span className="crop-number">0{index + 1}</span>
              <span className="crop-name">{name}<ArrowRight size={14} /></span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
