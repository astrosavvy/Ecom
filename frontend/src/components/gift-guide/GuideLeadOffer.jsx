import { ArrowUpRight, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import WhatIsInside from './WhatIsInside'
import { destination, image, money, title } from './offerPresentation'

export default function GuideLeadOffer({ lead, result, onOrder }) {
  if (!lead) return null
  const href = destination(lead)
  return (
    <article id="guide-selected-piece" className="guide-result__lead guide-selection" aria-labelledby="guide-selected-title">
      <div className="guide-selection__bezel">
        <div className="guide-selection__inner">
          {image(lead) && (
            <Link className="guide-result__image guide-selection__vitrine" to={href}>
              <img src={image(lead)} alt={lead.title} />
              <span className="guide-selection__vignette" aria-hidden="true" />
            </Link>
          )}
          <div className="guide-result__copy">
            <span className="guide-eyebrow">
              <span aria-hidden="true">✦</span> {lead.isHamper ? 'Your curated edition' : 'Your chosen piece'}
            </span>
            <h2 id="guide-selected-title">
              <Link to={href}>{title(lead.title)}</Link>
            </h2>
            {lead.story && <p className="guide-hamper-story">{lead.story}</p>}
            <div className="guide-selection__price-row">
              <strong className="guide-result__price tabular-nums">{money(lead.price)}</strong>
              <span className="guide-selection__status">
                {lead.variantId ? 'Available now · In stock' : 'Atelier release pending'}
              </span>
            </div>
            <div className="guide-selection__actions">
              {lead.variantId ? (
                <button className="guide-lead-cta" type="button" onClick={() => onOrder(lead)}>
                  <ShoppingBag size={15} strokeWidth={1.6} />
                  <span>Order this selection</span>
                  <span className="guide-lead-cta__orb" aria-hidden="true"><ArrowUpRight size={14} strokeWidth={1.7} /></span>
                </button>
              ) : (
                <Link className="guide-lead-cta" to={href}>
                  <span>View edition details — Coming Soon</span>
                  <span className="guide-lead-cta__orb" aria-hidden="true"><ArrowUpRight size={14} strokeWidth={1.7} /></span>
                </Link>
              )}
              <Link className="guide-selection__inspect" to={href}>
                Explore piece, how to use &amp; care <ArrowUpRight size={13} strokeWidth={1.6} />
              </Link>
            </div>
          </div>
        </div>
      </div>
      <div className="guide-selection__composition"><WhatIsInside combination={result.combination} offer={lead} /></div>
    </article>
  )
}
