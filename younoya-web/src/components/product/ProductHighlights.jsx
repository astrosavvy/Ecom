import { Package, Scroll, ShieldCheck, Sparkles } from 'lucide-react'

export default function ProductHighlights({ product }) {
  const finish = product?.specs?.color || 'Artisan Metalwork & Crystal Pavé'
  const proportion = [product?.specs?.dimensions, product?.specs?.weight].filter(Boolean).join(' · ') || product?.specs?.pack || 'Signature Statement Size'

  return (
    <section className="livora-highlights">
      <div className="livora-highlights__box">
        <div className="livora-highlights__item">
          <ShieldCheck size={20} />
          <div>
            <strong>{finish}</strong>
            <small>{proportion}</small>
          </div>
        </div>
        <div className="livora-highlights__item">
          <Sparkles size={20} />
          <div>
            <strong>Intentional Craft</strong>
            <small>Symbolism backed by curation</small>
          </div>
        </div>
        <div className="livora-highlights__item">
          <Package size={20} />
          <div>
            <strong>Signature Gift Box</strong>
            <small>Protective satin &amp; floating frame</small>
          </div>
        </div>
        <div className="livora-highlights__item">
          <Scroll size={20} />
          <div>
            <strong>Gift-Ready Enclosure</strong>
            <small>Optional personalized note card</small>
          </div>
        </div>
      </div>
    </section>
  )
}
