import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Check, Compass, Minus, Plus, Share2, ShoppingBag, Sparkles } from 'lucide-react'
import { getRevealEdition, getRevealShareData } from '../lib/giftReveal.js'
import { getProductByHandle } from '../data/products'
import { useCart } from '../context/CartContext'
import GiftHamperStage3D from '../components/gift-reveal/GiftHamperStage3D'
import Tilt3DBlock from '../components/gift-reveal/Tilt3DBlock'
import SocialShareModal from '../components/gift-guide/SocialShareModal'
import SiteFooter from '../components/SiteFooter'
import '../styles/GiftReveal.css'

export default function GiftReveal() {
  const { category, rashi } = useParams()
  const [searchParams] = useSearchParams()
  const dasha = searchParams.get('dasha')
  const exp = searchParams.get('exp')
  const { addToCart } = useCart()

  const edition = getRevealEdition(category, rashi, { dasha, experience: exp })
  const [sharing, setSharing] = useState(false)
  const [qty, setQty] = useState(1)
  const [addedKey, setAddedKey] = useState('')

  useEffect(() => {
    setSharing(false)
    setQty(1)
    setAddedKey('')
  }, [category, rashi, dasha, exp])

  const enrichedItems = useMemo(() => {
    if (edition.status !== 'ready') return []
    return (edition.items || []).map(item => {
      const liveHandle = item.skuHandle || item.slug || null
      const liveProduct = liveHandle ? getProductByHandle(liveHandle) : null
      const priceNum = liveProduct?.priceNum || (Number(item.price) > 0 ? Number(item.price) : null)
      return {
        ...item,
        liveProduct,
        isPurchasable: Boolean(liveProduct && priceNum > 0),
        priceNum,
        priceLabel: priceNum ? `₹${priceNum.toLocaleString('en-IN')}` : (item.priceLabel || 'Coming Soon'),
        photo: item.photo || liveProduct?.primaryImage || item.media?.src || null,
        href: item.href || (liveProduct ? `/product/${liveProduct.handle}` : null),
      }
    })
  }, [edition])

  const purchasableItems = enrichedItems.filter(it => it.isPurchasable)
  const leadPurchasable = purchasableItems[0] || null
  const heroItem = enrichedItems[0]?.photo ? enrichedItems[0] : edition.heroItem
  const companionItem = enrichedItems.length > 1 && enrichedItems[1]?.photo ? enrichedItems[1] : null

  const pricingSummary = useMemo(() => {
    const editionPrice = Number(edition.price)
    if (Number.isFinite(editionPrice) && editionPrice > 0) {
      return {
        label: `₹${editionPrice.toLocaleString('en-IN')}`,
        sub: purchasableItems.length >= 2 ? 'Complete 2-piece hamper price' : 'Curated edition price',
      }
    }
    if (purchasableItems.length === 1) {
      return {
        label: `From ₹${purchasableItems[0].priceNum.toLocaleString('en-IN')}`,
        sub: 'Live piece ready to ship · Full hamper bundle pricing soon',
      }
    }
    if (purchasableItems.length >= 2) {
      const total = purchasableItems.reduce((sum, it) => sum + it.priceNum, 0)
      return {
        label: `₹${total.toLocaleString('en-IN')}`,
        sub: 'Both pieces available to order together',
      }
    }
    return {
      label: 'Coming Soon',
      sub: 'Atelier release pending',
    }
  }, [edition.price, purchasableItems])

  function handleAddPiece(item, count = 1) {
    if (!item?.liveProduct) return
    addToCart(item.liveProduct, count)
    setAddedKey(item.id)
    setTimeout(() => setAddedKey(''), 1800)
  }

  function handleAddAvailableBundle() {
    if (!purchasableItems.length) return
    purchasableItems.forEach(item => addToCart(item.liveProduct, qty))
    setAddedKey('__hero__')
    setTimeout(() => setAddedKey(''), 1800)
  }

  if (edition.status !== 'ready') {
    return (
      <article className="hamper-page hamper-page--unavailable">
        <div className="hamper-page__inner">
          <span className="hamper-eyebrow">✦ Younoya · Curated Hampers</span>
          <h1>This gift hamper is unavailable.</h1>
          <p>Please verify the link on your card, or explore the active collection below.</p>
          <div className="hamper-unavailable__links">
            <Link className="hamper-cta-gold" to="/shop">
              <span>Explore the collection</span>
              <span className="hamper-cta-gold__orb"><ArrowRight size={15} /></span>
            </Link>
            <Link className="hamper-cta-ghost" to="/find-a-gift">Find your gift</Link>
          </div>
        </div>
      </article>
    )
  }

  const isDasha = Boolean(edition.isDashaEdition)
  const eyebrowText = isDasha
    ? `${edition.rashi.name} Moon · ${edition.dasha} Dasha`
    : edition.category.label

  const storyBlocks = [
    edition.chapterText && {
      num: '01',
      eyebrow: edition.chapterTitle || 'The Chapter You’re In',
      title: edition.heading || 'Where you stand today',
      body: edition.chapterText,
    },
    edition.whyChosen && {
      num: '02',
      eyebrow: 'Why This Pairing',
      title: 'Why this hamper was chosen',
      body: edition.whyChosen,
    },
    edition.meaning && {
      num: '03',
      eyebrow: 'Inside the Box',
      title: 'What this gift means',
      body: edition.meaning,
      quote: edition.intentionStatement || null,
      quoteLabel: edition.intentionHeading || 'Intention',
    },
    edition.vastu?.direction && {
      num: '04',
      eyebrow: 'Sanctuary Direction',
      title: `Sacred placement · ${edition.vastu.direction}`,
      body: edition.vastu.instructions || `Keep your primary piece in the ${edition.vastu.direction} zone of your space.`,
      meta: edition.vastu.room ? `Recommended space: ${edition.vastu.room}` : null,
      accent: 'vastu',
    },
    edition.howToUse && {
      num: '05',
      eyebrow: 'Ritual & Care',
      title: 'How to use your hamper',
      body: edition.howToUse,
    },
    edition.contemplationPrompt && {
      num: '06',
      eyebrow: 'Quiet Reflection',
      title: 'A thought to sit with',
      body: edition.contemplationPrompt,
    },
  ].filter(Boolean)

  return (
    <article className="hamper-page" aria-labelledby="gift-edition-title" data-edition={edition.key}>
      <div className="hamper-page__ambient" aria-hidden="true" />
      <div className="hamper-page__inner">
        {/* Breadcrumb */}
        <nav className="hamper-crumb" aria-label="Breadcrumb">
          <Link to="/shop">Collection</Link>
          <span aria-hidden="true">/</span>
          <Link to="/find-a-gift">Gift Guide</Link>
          <span aria-hidden="true">/</span>
          <span>{eyebrowText}</span>
        </nav>

        {/* Top Evolved Product Hero: Interactive 3D Layered Stage + Hamper Buy Box */}
        <section className="hamper-hero">
          <GiftHamperStage3D
            heroItem={heroItem}
            companionItem={companionItem}
            signLabel={edition.rashi.name}
            dashaLabel={edition.dasha || ''}
            vastuDirection={edition.vastu?.direction || ''}
            displayPrice={pricingSummary.label}
            title={edition.title}
          />

          <div className="hamper-buybox">
            <span className="hamper-eyebrow">
              <Sparkles size={12} aria-hidden="true" />
              <span>{edition.collection || (isDasha ? 'Curated Gift Hamper' : 'Signature Edition')}</span>
            </span>

            <p className="hamper-buybox__sign">
              {edition.rashi.name} <span aria-hidden="true">·</span> {edition.rashi.sanskrit}
              {edition.dasha ? ` · ${edition.dasha} Chapter` : ''}
            </p>

            <h1 id="gift-edition-title" className="hamper-buybox__title">
              {edition.title}
            </h1>

            {edition.leadLine && <p className="hamper-buybox__lead">{edition.leadLine}</p>}
            {edition.intro && <p className="hamper-buybox__intro">{edition.intro}</p>}

            {/* Small 3D Keyword Blocks */}
            {(edition.keywords?.length > 0 || edition.reflection?.length > 0) && (
              <div className="hamper-chip-grid" aria-label="Hamper qualities">
                {(edition.keywords?.length ? edition.keywords : edition.reflection).slice(0, 6).map((kw, idx) => (
                  <Tilt3DBlock key={idx} className="hamper-chip-3d" maxTilt={8}>
                    <span>{kw}</span>
                  </Tilt3DBlock>
                ))}
              </div>
            )}

            {/* Price & Availability Panel */}
            <div className="hamper-price-panel">
              <div className="hamper-price-panel__top">
                <strong className="hamper-price-panel__amount tabular-nums">{pricingSummary.label}</strong>
                <span className={`hamper-status-pill${purchasableItems.length ? ' is-live' : ''}`}>
                  {purchasableItems.length ? 'Ready to order' : 'Atelier release pending'}
                </span>
              </div>
              <p className="hamper-price-panel__sub">{pricingSummary.sub}</p>

              {/* Piece breakdown lines */}
              <div className="hamper-piece-lines">
                {enrichedItems.map((item, idx) => (
                  <div key={item.id} className="hamper-piece-line">
                    <span className="hamper-piece-line__num">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="hamper-piece-line__name">{item.name}</span>
                    <span className={`hamper-piece-line__price tabular-nums${item.isPurchasable ? ' is-live' : ''}`}>
                      {item.priceLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Purchase Controls */}
            <div className="hamper-buy-actions">
              {purchasableItems.length > 0 ? (
                <>
                  <div className="hamper-buy-row">
                    <div className="hamper-qty" role="group" aria-label="Quantity">
                      <button type="button" aria-label="Decrease quantity" onClick={() => setQty(q => Math.max(1, q - 1))}>
                        <Minus size={14} />
                      </button>
                      <span className="tabular-nums">{qty}</span>
                      <button type="button" aria-label="Increase quantity" onClick={() => setQty(q => Math.min(10, q + 1))}>
                        <Plus size={14} />
                      </button>
                    </div>
                    <button type="button" className="hamper-cta-gold" onClick={handleAddAvailableBundle}>
                      {addedKey === '__hero__' ? <Check size={16} /> : <ShoppingBag size={16} strokeWidth={1.7} />}
                      <span>
                        {addedKey === '__hero__'
                          ? 'Added to your bag'
                          : purchasableItems.length > 1
                            ? `Add Both to Bag — ₹${(purchasableItems.reduce((s, i) => s + i.priceNum, 0) * qty).toLocaleString('en-IN')}`
                            : `Add Piece to Bag — ₹${(leadPurchasable.priceNum * qty).toLocaleString('en-IN')}`}
                      </span>
                      <span className="hamper-cta-gold__orb" aria-hidden="true"><ArrowUpRight size={15} /></span>
                    </button>
                  </div>
                </>
              ) : (
                <a className="hamper-cta-gold" href="#hamper-pieces">
                  <span>Explore pieces inside this hamper</span>
                  <span className="hamper-cta-gold__orb" aria-hidden="true"><ArrowRight size={15} /></span>
                </a>
              )}

              <div className="hamper-secondary-actions">
                <button type="button" className="hamper-cta-ghost" onClick={() => setSharing(true)}>
                  <Share2 size={14} />
                  <span>Share this hamper</span>
                </button>
                <a className="hamper-cta-ghost" href="#hamper-pieces">
                  <span>Inspect all pieces</span>
                  <ArrowRight size={14} />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Small 3D Text Blocks — Hamper Story & Alignment */}
        {storyBlocks.length > 0 && (
          <section className="hamper-blocks-section" aria-labelledby="hamper-story-heading">
            <header className="hamper-section-head">
              <span className="hamper-eyebrow">✦ Inside the Curation</span>
              <h2 id="hamper-story-heading">Crafted for <em>meaning &amp; daily ritual.</em></h2>
            </header>

            <div className="hamper-blocks-grid">
              {storyBlocks.map(block => (
                <Tilt3DBlock
                  key={block.num}
                  className={`hamper-story-block${block.quote ? ' hamper-story-block--wide' : ''}${block.accent === 'vastu' ? ' hamper-story-block--vastu' : ''}`}
                  maxTilt={4.5}
                >
                  <div className="hamper-story-block__head">
                    <span className="hamper-story-block__num">{block.num}</span>
                    <span className="hamper-story-block__eyebrow">{block.eyebrow}</span>
                    {block.accent === 'vastu' && <Compass size={15} className="hamper-story-block__icon" aria-hidden="true" />}
                  </div>
                  <h3>{block.title}</h3>
                  <p>{block.body}</p>
                  {block.quote && (
                    <blockquote className="hamper-story-block__quote">
                      <small><Sparkles size={11} aria-hidden="true" /> {block.quoteLabel}</small>
                      “{block.quote}”
                    </blockquote>
                  )}
                  {block.meta && <p className="hamper-story-block__meta">{block.meta}</p>}
                </Tilt3DBlock>
              ))}
            </div>
          </section>
        )}

        {/* Evolved "What's Inside This Hamper" Buyable Piece Cards */}
        <section className="hamper-pieces-section" id="hamper-pieces" aria-labelledby="hamper-pieces-heading">
          <header className="hamper-section-head">
            <span className="hamper-eyebrow">✦ Hamper Contents</span>
            <h2 id="hamper-pieces-heading">The pieces <em>in this hamper.</em></h2>
          </header>

          <div className="hamper-pieces-grid">
            {enrichedItems.map((item, idx) => (
              <Tilt3DBlock key={item.id} className="hamper-piece-card" maxTilt={4}>
                <div className="hamper-piece-card__media">
                  {item.photo ? (
                    <img src={item.photo} alt={item.name} loading="lazy" />
                  ) : (
                    <div className="hamper-layer__fallback"><Sparkles size={24} /></div>
                  )}
                  <span className="hamper-piece-card__badge">{String(idx + 1).padStart(2, '0')} · {item.role || 'Piece'}</span>
                </div>
                <div className="hamper-piece-card__body">
                  <div className="hamper-piece-card__title-row">
                    <h3>{item.href ? <Link to={item.href}>{item.name}</Link> : item.name}</h3>
                    <strong className={`tabular-nums${item.isPurchasable ? ' is-live' : ''}`}>{item.priceLabel}</strong>
                  </div>
                  <p>{item.description}</p>
                  {item.howToUse && (
                    <p className="hamper-piece-card__usage"><strong>How to use:</strong> {item.howToUse}</p>
                  )}
                  <div className="hamper-piece-card__actions">
                    {item.isPurchasable ? (
                      <button type="button" className="hamper-piece-buy" onClick={() => handleAddPiece(item, 1)}>
                        {addedKey === item.id ? <Check size={14} /> : <ShoppingBag size={14} />}
                        <span>{addedKey === item.id ? 'Added to bag' : 'Add to bag'}</span>
                      </button>
                    ) : (
                      <span className="hamper-piece-soon">Coming Soon</span>
                    )}
                    {item.href && (
                      <Link className="hamper-piece-link" to={item.href}>
                        <span>Open piece page</span>
                        <ArrowUpRight size={14} />
                      </Link>
                    )}
                  </div>
                </div>
              </Tilt3DBlock>
            ))}
          </div>
        </section>

        {/* Quiet Disclaimer */}
        {edition.disclaimer && (
          <aside className="hamper-disclaimer" aria-label="Disclaimer">
            <p><strong>Note:</strong> {edition.disclaimer}</p>
          </aside>
        )}

        {/* Closing Strip */}
        <section className="hamper-closing">
          <div>
            <span className="hamper-eyebrow">✦ Keep the intention</span>
            <h2>Ready for <em>another chapter?</em></h2>
            <p>Share this curated hamper or return to the guided experience.</p>
          </div>
          <div className="hamper-closing__actions">
            <button type="button" className="hamper-cta-ghost" onClick={() => setSharing(true)}>
              <Share2 size={15} />
              <span>Share this hamper</span>
            </button>
            <Link className="hamper-cta-gold" to="/find-a-gift">
              <span>Find another gift</span>
              <span className="hamper-cta-gold__orb"><ArrowRight size={15} /></span>
            </Link>
          </div>
        </section>

        <SiteFooter variant="minimal" theme="dark" />
      </div>

      {/* Mobile Sticky Bottom Buy Bar */}
      <div className="hamper-mobile-bar" role="region" aria-label="Quick purchase bar">
        <div className="hamper-mobile-bar__price">
          <small>{edition.title}</small>
          <strong className="tabular-nums">{pricingSummary.label}</strong>
        </div>
        {purchasableItems.length > 0 ? (
          <button type="button" className="hamper-cta-gold" onClick={handleAddAvailableBundle}>
            <ShoppingBag size={14} />
            <span>{addedKey === '__hero__' ? 'Added' : 'Add to bag'}</span>
          </button>
        ) : (
          <Link className="hamper-cta-gold" to="/shop">
            <span>Explore shop</span>
          </Link>
        )}
      </div>

      {sharing && (
        <SocialShareModal
          data={getRevealShareData(edition)}
          presentation="gift"
          onClose={() => setSharing(false)}
        />
      )}
    </article>
  )
}
