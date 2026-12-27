import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Compass, Sparkles } from 'lucide-react'
import SiteFooter from '../components/SiteFooter'
import '../styles/StorefrontPrimitives.css'
import '../styles/ProductDetail.css'

export default function CuratedItemDetail({ item }) {
  const [imgFailed, setImgFailed] = useState(false)
  const hasPhoto = Boolean(item.photo) && !imgFailed
  const firstEdition = item.editions?.[0]?.split(':') || null
  const revealLink = firstEdition
    ? `/reveal/wealth-prosperity/${firstEdition[0]}?dasha=${firstEdition[1]}&exp=other`
    : '/find-a-gift'

  return (
    <div className="livora-detail">
      <div className="livora-detail__shell">
        <nav className="livora-crumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/shop">The Collection</Link>
          <span>/</span>
          <span className="livora-crumb__current">{item.name}</span>
        </nav>

        <div className="livora-stage">
          <div className="livora-gallery">
            <div className="livora-gallery__main" style={{ display: 'grid', placeItems: 'center' }}>
              {hasPhoto ? (
                <img
                  src={item.photo}
                  alt={item.name}
                  className="livora-gallery__image"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <div style={{ textAlign: 'center', padding: '40px 28px', color: '#73675C' }}>
                  <Sparkles size={28} strokeWidth={1.3} style={{ color: '#A37B24', marginBottom: 14 }} />
                  <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem', color: '#1F1914', marginBottom: 8 }}>
                    {item.name}
                  </p>
                  <p style={{ fontSize: '0.88rem', lineHeight: 1.55 }}>
                    Atelier studio photography is being prepared for this curated edition.
                  </p>
                </div>
              )}
              <div className="livora-gallery__tag">
                <span>{(item.category || 'keepsake').toUpperCase()}</span>
                <span>{item.priceLabel}</span>
              </div>
            </div>
          </div>

          <article className="livora-buybox">
            <div className="livora-buybox__kicker">
              <span className="livora-kicker">
                <Sparkles size={13} /> {item.role || 'CURATED EDITION PIECE'}
              </span>
            </div>

            <h1 className="livora-buybox__title">{item.name}</h1>
            <p className="livora-buybox__subtitle">
              {item.category ? `Curated ${item.category} companion` : 'Part of a YOUNOYA astrological edit'}
            </p>

            <div className="livora-buybox__price-box">
              <div className="livora-buybox__price-row">
                <strong className="livora-buybox__price tabular-nums">{item.priceLabel}</strong>
                <span className="livora-buybox__badge">
                  {item.price ? 'Catalog Price' : 'Coming Soon'}
                </span>
              </div>
              <small className="livora-buybox__delivery-note">
                {item.price
                  ? 'Standalone catalog pricing confirmed.'
                  : 'This piece is currently curated exclusively inside personalized gift edits. Individual release pricing is coming soon.'}
              </small>
            </div>

            <div className="livora-buybox__intro">
              <div className="livora-buybox__intention-head" style={{ marginBottom: 8 }}>
                <Compass size={15} />
                <span>ABOUT THIS PIECE</span>
              </div>
              <p>{item.description || 'Crafted as part of YOUNOYA’s astrology-guided gifting collection.'}</p>
            </div>

            <div className="livora-buybox__actions" style={{ gridTemplateColumns: '1fr' }}>
              <Link to="/find-a-gift" className="livora-btn livora-btn--dark livora-btn--full">
                Consult Aster for Your Edit <ArrowRight size={16} />
              </Link>
              <Link to={revealLink} className="livora-btn livora-btn--full" style={{ border: '1px solid #D8CFC2', color: '#1F1914', background: '#FAF7F2' }}>
                Explore Collection Context
              </Link>
            </div>
          </article>
        </div>

        <section className="livora-tabs-section" aria-label="Ritual guide and disclaimer">
          <div className="livora-tabs-section__head">
            <span className="livora-kicker">01 / RITUAL &amp; CARE</span>
            <h2>How to live with <em>this piece.</em></h2>
          </div>

          <div className="livora-tabs">
            <div className="livora-tabs__content">
              <div className="livora-tabs__panel">
                <h3>How to Use</h3>
                <p>
                  {item.howToUse ||
                    'Display or wear this piece with intention as part of your everyday routine. Follow any printed care note included in your presentation box.'}
                </p>

                {item.careNote && (
                  <div className="livora-tabs__callout">
                    <Sparkles size={18} />
                    <p><strong>Care Note:</strong> {item.careNote}</p>
                  </div>
                )}

                <aside
                  style={{
                    marginTop: 28,
                    padding: '18px 22px',
                    borderRadius: 14,
                    background: '#FAF7F2',
                    border: '1px solid #E8E2D8',
                    fontSize: '0.84rem',
                    lineHeight: 1.6,
                    color: '#5B4F45',
                  }}
                  aria-label="Disclaimer note"
                >
                  <strong style={{ color: '#1F1914', letterSpacing: '0.06em', textTransform: 'uppercase', fontSize: '0.72rem' }}>
                    Disclaimer Note:{' '}
                  </strong>
                  {item.disclaimer}
                </aside>
              </div>
            </div>
          </div>
        </section>
      </div>

      <SiteFooter variant="full" />
    </div>
  )
}
