import { Link } from 'react-router-dom'
import { ArrowUpRight, Sparkles, Compass, Feather } from 'lucide-react'
import { resolveCuratedItemLink } from '../../lib/rashiData'

function ItemCard({ item, badgeIcon: BadgeIcon, badgeLabel, fallbackRole, className }) {
  if (!item?.name) return null
  const linked = resolveCuratedItemLink(item.name, item.slug || item.skuHandle || item.handle)
  const href = linked?.slug ? `/product/${linked.slug}` : null
  const priceLabel = linked?.priceLabel || item.priceLabel || 'Coming Soon'
  const desc = item.description || linked?.description || null
  const photo = linked?.photo || item.photo || null

  const body = (
    <>
      {photo && (
        <div style={{ width: 56, height: 56, borderRadius: 10, overflow: 'hidden', marginBottom: 10, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.04)' }}>
          <img src={photo} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} loading="lazy" />
        </div>
      )}
      <div className="what-is-inside__badge">
        <BadgeIcon size={13} /> {badgeLabel} • {item.role || fallbackRole}
      </div>
      <h4 className="what-is-inside__item-name" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span>{item.name}</span>
        {href && <ArrowUpRight size={14} style={{ flexShrink: 0, opacity: 0.75 }} />}
      </h4>
      <span className="what-is-inside__price-note" style={{ display: 'inline-block', marginBottom: desc ? 6 : 0, fontSize: '0.78rem', opacity: 0.85 }}>
        {priceLabel}
      </span>
      {desc && (
        <p className="what-is-inside__item-desc">{desc}</p>
      )}
    </>
  )

  if (href) {
    return (
      <Link to={href} className={`what-is-inside__card ${className}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
        {body}
      </Link>
    )
  }
  return <div className={`what-is-inside__card ${className}`}>{body}</div>
}

export default function WhatIsInside({ combination, offer }) {
  const keepsake = combination?.keepsake || (offer?.keepsake ? offer.keepsake : null)
  const ritual = combination?.ritual || (offer?.ritual ? offer.ritual : null)
  const luxury = combination?.luxuryAddOn || (offer?.luxuryAddOn ? offer.luxuryAddOn : null)
  const vastu = combination?.vastuPlacement || (offer?.vastuPlacement ? offer.vastuPlacement : null)

  if (!keepsake && !ritual && !vastu) return null

  return (
    <div className="what-is-inside">
      <div className="what-is-inside__header">
        <span className="what-is-inside__eyebrow">
          <Sparkles size={13} /> Sacred Composition
        </span>
        <h3 className="what-is-inside__title">What’s Inside Your Curated Set</h3>
      </div>

      <div className="what-is-inside__grid">
        <ItemCard
          item={keepsake}
          badgeIcon={Compass}
          badgeLabel="Primary Heirloom"
          fallbackRole="Sacred Keepsake Anchor"
          className="keepsake-card"
        />

        <ItemCard
          item={ritual}
          badgeIcon={Feather}
          badgeLabel="Secondary Companion"
          fallbackRole="Sensory Daily Ritual"
          className="ritual-card"
        />

        {luxury?.title && (
          <div className="what-is-inside__card luxury-card">
            <div className="what-is-inside__badge">
              <Sparkles size={13} /> Optional Atelier Signature Add-On
            </div>
            <h4 className="what-is-inside__item-name">{luxury.title}</h4>
            <span className="what-is-inside__price-note">{luxury.priceRange || 'Coming Soon'}</span>
          </div>
        )}

        {vastu?.direction && (
          <div className="what-is-inside__card vastu-card">
            <div className="what-is-inside__badge">
              <Compass size={13} /> Sanctuary Direction (Vastu) • {vastu.direction}
            </div>
            <h4 className="what-is-inside__item-name">Sacred Spatial Alignment</h4>
            {vastu.instructions && (
              <p className="what-is-inside__item-desc">{vastu.instructions}</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
