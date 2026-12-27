import { Link } from 'react-router-dom'
import SiteFooter from '../components/SiteFooter'

export default function NotFound() {
  return <>
    <section className="not-found" style={{ minHeight: 'calc(100dvh - var(--header-height))', display: 'grid', placeContent: 'center', gap: 24, padding: '120px 8vw', background: 'var(--bg-ivory)', color: 'var(--text-charcoal)', textAlign: 'center' }}>
      <span style={{ fontSize: 11, letterSpacing: '.22em', color: 'var(--text-gold)' }}>YOUNOYA / A MOMENT TO REORIENT</span>
      <h1 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 'clamp(42px, 7vw, 84px)', fontWeight: 400, lineHeight: 1 }}>This path has wandered.</h1>
      <p style={{ margin: 0 }}>Let’s find the right way back.</p>
      <Link to="/shop" style={{ color: 'var(--text-espresso)', textDecoration: 'underline', textUnderlineOffset: 6 }}>Explore the collection</Link>
    </section>
    <SiteFooter variant="full" />
  </>
}
