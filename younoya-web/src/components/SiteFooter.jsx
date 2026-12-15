import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, Gift, Heart, MessageCircle, Sparkles } from 'lucide-react'
import PolicyLinks from './PolicyLinks'
import '../styles/Policies.css'
import '../styles/SiteFooter.css'

const BENEFITS = [
  { icon: Heart, title: 'Meaningful motifs', detail: 'A story in every piece' },
  { icon: Sparkles, title: 'Guided selection', detail: 'Led by your intention' },
  { icon: Gift, title: 'Personal gifting', detail: 'Add a note for someone' },
  { icon: MessageCircle, title: 'Atelier care', detail: 'Questions are welcome' },
]

function scrollToPageTop() {
  if (window.__lenis) {
    window.__lenis.scrollTo(0, { duration: 1.1 })
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

export default function SiteFooter({ variant = 'full', theme = 'light' }) {
  const [email, setEmail] = useState('')
  const isDark = theme === 'dark'

  function requestUpdates(event) {
    event.preventDefault()
    const address = email.trim()
    if (!address) return
    const subject = encodeURIComponent('Younoya atelier updates')
    const body = encodeURIComponent(`Please add ${address} to Younoya atelier updates.`)
    window.location.href = `mailto:support@younoya.com?subject=${subject}&body=${body}`
  }

  if (variant === 'minimal') {
    return (
      <footer className={`atelier-footer atelier-footer--minimal${isDark ? ' atelier-footer--dark' : ''}`}>
        <div className="atelier-footer__minimal-inner">
          <div className="atelier-footer__minimal-brand">
            <Link to="/" aria-label="Younoya home">
              <img src="/brand.webp" alt="Younoya" width="84" height="44" />
            </Link>
            <span>© {new Date().getFullYear()} Younoya Atelier.</span>
          </div>
          <PolicyLinks
            paths={['/terms-and-conditions', '/privacy-policy', '/shipping-policy', '/contact']}
            includeOrders={false}
            className="atelier-footer__minimal-links"
          />
          <div className="atelier-footer__minimal-contacts">
            <a className="atelier-footer__minimal-mail" href="tel:+919953312457">
              +91 9953312457
            </a>
            <a className="atelier-footer__minimal-mail" href="mailto:support@younoya.com">
              support@younoya.com
            </a>
          </div>
        </div>
      </footer>
    )
  }

  const newsletterImg = isDark
    ? '/media/younoya-hamper-macro-detail-16x9.jpg'
    : '/media/intentions/love-devotion-light.jpg'

  return (
    <footer className={`atelier-footer${isDark ? ' atelier-footer--dark' : ''}`}>
      <div className="atelier-footer__lead">
        <div className="atelier-footer__benefits" aria-label="The Younoya approach">
          <h2>Why Younoya<span>?</span></h2>
          {BENEFITS.map(({ icon: Icon, title, detail }) => (
            <div className="atelier-footer__benefit" key={title}>
              <Icon size={22} strokeWidth={1.5} aria-hidden="true" />
              <span><strong>{title}</strong><small>{detail}</small></span>
            </div>
          ))}
        </div>

        <section className="atelier-community" aria-labelledby="atelier-community-title">
          <div className="atelier-community__copy">
            <span className="atelier-community__eyebrow">LET MEANING FIND YOU</span>
            <h2 id="atelier-community-title">Notes from <em>the atelier.</em></h2>
            <p>New pieces, thoughtful stories, and occasions worth celebrating, sent with care.</p>
          </div>

          <div className="atelier-community__action">
            <form onSubmit={requestUpdates}>
              <label className="visually-hidden" htmlFor="atelier-community-email">Email address</label>
              <input
                id="atelier-community-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Your email address"
                autoComplete="email"
                required
              />
              <button type="submit">
                Request updates <span aria-hidden="true">↗</span>
              </button>
            </form>
            <small>Sent with care from our atelier concierge.</small>
          </div>

          <div className="atelier-community__visual" aria-hidden="true">
            <img src={newsletterImg} alt="" loading="lazy" />
          </div>
        </section>
      </div>

      <div className="atelier-footer__base">
        <div className="atelier-footer__main">
          <div className="atelier-footer__brand">
            <Link to="/" aria-label="Younoya home">
              <img src="/brand.webp" alt="Younoya" width="108" height="56" />
            </Link>
            <p>For every chapter.<br />Gifts chosen with intention.</p>
          </div>

          <nav aria-label="Footer navigation" className="atelier-footer__links">
            <div>
              <h3>Shop</h3>
              <Link to="/shop#pieces">The collection</Link>
              <Link to="/shop?saved=1#pieces">Saved pieces</Link>
              <Link to="/find-a-gift">Find your piece</Link>
            </div>
            <div>
              <h3>Explore</h3>
              <Link to="/founder">The founder</Link>
              <Link to="/blog">The journal</Link>
              <Link to="/find-a-gift">Gift guide</Link>
              <button type="button" className="atelier-footer__top-btn" onClick={scrollToPageTop}>
                <span>Back to top</span>
                <ArrowUp size={13} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <div className="atelier-footer__care">
              <h3>Here to help</h3>
              <Link to="/account/orders">Your orders</Link>
              <Link to="/shipping-policy">Shipping Policy</Link>
              <Link to="/cancellation-and-refunds">Cancellation and Refunds</Link>
              <Link to="/contact">Contact Us</Link>
              <a className="atelier-footer__email" href="tel:+919953312457">+91 9953312457</a>
              <a className="atelier-footer__email" href="mailto:support@younoya.com">support@younoya.com</a>
            </div>
          </nav>
        </div>

        <div className="atelier-footer__fineprint">
          <PolicyLinks
            paths={['/terms-and-conditions', '/privacy-policy']}
            includeOrders={false}
            className="atelier-footer__legal"
          />
          <div className="atelier-footer__bottom">
            <span>© {new Date().getFullYear()} Younoya Atelier. All rights reserved.</span>
            <span>Made for moments that stay.</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
