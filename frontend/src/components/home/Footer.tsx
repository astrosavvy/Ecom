import { Link } from 'react-router-dom'

const FOOTER_LINKS = [
  { label: 'About', to: '/about' },
  { label: 'Founder', to: '/founder' },
  { label: 'Journal', to: '/blog' },
  { label: 'Shop', to: '/shop' },
  { label: 'Contact', to: '/contact' },
  { label: 'Terms', to: '/terms-and-conditions' },
  { label: 'Privacy', to: '/privacy-policy' },
  { label: 'Shipping', to: '/shipping-policy' },
  { label: 'Refunds', to: '/cancellation-and-refunds' },
] as const

export default function Footer() {
  return (
    <footer className="yn-footer" aria-label="Younoya information and links">
      <div className="yn-footer__inner">
        <div className="yn-footer__brand">
          <span className="yn-footer__wordmark">Younoya</span>
          <span className="yn-footer__legal">
            &copy; {new Date().getFullYear()} YOUNOYA HOUSE OF ASTRO PRIVATE LIMITED
          </span>
        </div>

        <nav className="yn-footer__nav" aria-label="Footer navigation">
          {FOOTER_LINKS.map((item) => (
            <Link key={item.to} to={item.to} className="yn-footer__link">
              {item.label}
            </Link>
          ))}
          <a
            href="mailto:support@younoya.com"
            className="yn-footer__link yn-footer__link--email"
          >
            support@younoya.com
          </a>
        </nav>
      </div>
    </footer>
  )
}
