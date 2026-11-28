import { useState } from 'react'
import { Gift, Package, Scroll, Sparkles } from 'lucide-react'

function StoryCopy({ text }) {
  if (!text) return null
  return text.split(/\n\n+/).filter(Boolean).map((paragraph, index) => (
    <p key={index}>{paragraph}</p>
  ))
}

export default function ProductTabs({ product }) {
  const [activeTab, setActiveTab] = useState('symbolism')
  const editorial = product.editorial || {}
  const expressionCopy = editorial.expression || editorial.intention?.split('\n\n')?.slice(-1)?.[0] || product.tagline

  return (
    <section className="livora-tabs-section" aria-label="Product details">
      <div className="livora-tabs-section__head">
        <span className="livora-kicker">01 / INSIDE THE PIECE</span>
        <h2>Designed with <em>quiet meaning.</em></h2>
      </div>

      <div className="livora-tabs">
        <div className="livora-tabs__nav" role="tablist" aria-label="Product chapters">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'symbolism'}
            className={activeTab === 'symbolism' ? 'is-active' : ''}
            onClick={() => setActiveTab('symbolism')}
          >
            What It Symbolises
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'closer-look'}
            className={activeTab === 'closer-look' ? 'is-active' : ''}
            onClick={() => setActiveTab('closer-look')}
          >
            A Closer Look
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'make-it-yours'}
            className={activeTab === 'make-it-yours' ? 'is-active' : ''}
            onClick={() => setActiveTab('make-it-yours')}
          >
            Make It Yours
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'expression'}
            className={activeTab === 'expression' ? 'is-active' : ''}
            onClick={() => setActiveTab('expression')}
          >
            The YOUNOYA Expression
          </button>
        </div>

        <div className="livora-tabs__content" role="tabpanel">
          {activeTab === 'symbolism' && (
            <div className="livora-tabs__panel">
              <h3>What It Symbolises</h3>
              <StoryCopy text={editorial.symbol} />
              <div className="livora-tabs__callout">
                <Sparkles size={20} />
                <p>{editorial.intention?.split('\n\n')?.slice(-1)?.[0] || product.tagline}</p>
              </div>
            </div>
          )}

          {activeTab === 'closer-look' && (
            <div className="livora-tabs__panel">
              <h3>A Closer Look</h3>
              <StoryCopy text={editorial.closerLook || editorial.intro} />

              {Array.isArray(editorial.designDetails) && editorial.designDetails.length > 0 && (
                <dl className="livora-specs-grid livora-specs-grid--details">
                  {editorial.designDetails.map(([label, val]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{val}</dd>
                    </div>
                  ))}
                </dl>
              )}

              <dl className="livora-specs-grid">
                {product.specs?.dimensions && (
                  <div>
                    <dt>Dimensions</dt>
                    <dd>{product.specs.dimensions}</dd>
                  </div>
                )}
                {product.specs?.weight && (
                  <div>
                    <dt>Weight</dt>
                    <dd>{product.specs.weight}</dd>
                  </div>
                )}
                <div>
                  <dt>Finish &amp; Palette</dt>
                  <dd>{product.specs?.color || 'Artisan Metalwork'}</dd>
                </div>
                <div>
                  <dt>Packaging</dt>
                  <dd>{product.specs?.pack || '1 Brooch'} · Presentation Case</dd>
                </div>
                <div>
                  <dt>Care Guide</dt>
                  <dd>Keep in its protective case when unworn. Wipe gently with a dry microfiber cloth.</dd>
                </div>
              </dl>
            </div>
          )}

          {activeTab === 'make-it-yours' && (
            <div className="livora-tabs__panel">
              <h3>Make It Yours</h3>
              <StoryCopy text={editorial.wear} />
              <div className="livora-unboxing-grid">
                <div className="livora-unboxing-card">
                  <Package size={24} />
                  <h4>Keepsake Case</h4>
                  <p>Delivered in YOUNOYA’s signature velvet-lined presentation box with suspended floating display.</p>
                </div>
                <div className="livora-unboxing-card">
                  <Gift size={24} />
                  <h4>Gifting Readiness</h4>
                  <p>Balanced pin clasp suited for blazer lapels, shirts, sarees, bandhgalas, coats, and structured bags.</p>
                </div>
                <div className="livora-unboxing-card">
                  <Scroll size={24} />
                  <h4>Personal Note Option</h4>
                  <p>Inscribe a private message or blessing at checkout for a meaningful handover.</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'expression' && (
            <div className="livora-tabs__panel">
              <h3>The YOUNOYA Expression</h3>
              <StoryCopy text={expressionCopy} />
              {editorial.astrology && (
                <div className="livora-tabs__callout">
                  <Sparkles size={20} />
                  <div>
                    <StoryCopy text={editorial.astrology} />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
