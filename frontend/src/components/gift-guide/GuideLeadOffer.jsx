import { ArrowUpRight, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import WhatIsInside from './WhatIsInside'
import { resolveCuratedItemLink } from '../../lib/rashiData'
import { destination, image, money, title } from './offerPresentation'

function deriveLeadPricing(lead, combination) {
  const leadNum = Number(lead?.price)
  if (Number.isFinite(leadNum) && leadNum > 0) {
    return {
      label: money(leadNum),
      status: lead.variantId ? 'Available now · In stock' : 'Edition priced · Release pending',
      hasLivePrice: true,
    }
  }
  const rawItems = [combination?.keepsake, combination?.ritual].filter(it => it?.name)
  const resolved = rawItems
    .map(it => resolveCuratedItemLink(it.name, it.slug || it.skuHandle || it.handle))
    .filter(it => it && Number(it.price) > 0)
  if (resolved.length === 1) {
    const p = Number(resolved[0].price)
    return {
      label: `From ₹${p.toLocaleString('en-IN')}`,
      status: 'Brooch available now · Set pricing soon',
      hasLivePrice: true,
    }
  }
  if (resolved.length > 1) {
    const total = resolved.reduce((sum, it) => sum + Number(it.price), 0)
    return {
      label: `₹${total.toLocaleString('en-IN')}`,
      status: 'Both pieces available now',
      hasLivePrice: true,
    }
  }
  return {
    label: 'Coming Soon',
    status: 'Atelier release pending',
    hasLivePrice: false,
  }
}

export default function GuideLeadOffer({ lead, result, onOrder }) {
  if (!lead) return null
  const href = destination(lead)
  const pricing = deriveLeadPricing(lead, result?.combination)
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
              <strong className="guide-result__price tabular-nums">{pricing.label}</strong>
              <span className="guide-selection__status">{pricing.status}</span>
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
                  <ShoppingBag size={15} strokeWidth={1.6} />
                  <span>{pricing.hasLivePrice ? 'Explore & Order Hamper' : 'View edition details'}</span>
                  <span className="guide-lead-cta__orb" aria-hidden="true"><ArrowUpRight size={14} strokeWidth={1.7} /></span>
                </Link>
              )}
              <Link className="guide-selection__inspect" to={href}>
                Explore hamper layers, how to use &amp; care <ArrowUpRight size={13} strokeWidth={1.6} />
              </Link>
            </div>
          </div>
        </div>
      </div>
      <div className="guide-selection__composition"><WhatIsInside combination={result.combination} offer={lead} /></div>
    </article>
  )
}
