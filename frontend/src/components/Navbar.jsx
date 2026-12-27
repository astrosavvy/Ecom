import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react'
import { useCart } from '../context/CartContext'
import '../styles/Navbar.css'

const NAV_LINKS = [
  { to: '/', label: 'Home', match: (p) => p === '/' },
  { to: '/shop#pieces', label: 'Shop', match: (p) => p === '/shop' || p.startsWith('/product') },
  { to: '/find-a-gift', label: 'Gift guide', match: (p) => p === '/find-a-gift' },
  { to: '/founder', label: 'Founder', match: (p) => p === '/founder' },
  { to: '/blog', label: 'Journal', match: (p) => p.startsWith('/blog') },
  { to: '/contact', label: 'Contact', match: (p) => p === '/contact' },
]

export default function Navbar() {
  const { pathname } = useLocation()
  const { totalItems, setIsOpen } = useCart()
  const [menuOpen, setMenuOpen] = useState(false)
  const drawerRef = useRef(null)

  const isReveal = pathname.startsWith('/reveal') || pathname.startsWith('/unboxing')
  const guide = pathname === '/find-a-gift'
  const dark = pathname === '/' || pathname === '/founder' || guide || isReveal
  const light = !dark && !pathname.startsWith('/admin')
  const shop = pathname === '/shop'
  const checkout = pathname === '/checkout'
  const fullNavigation = !guide && !checkout && !isReveal

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    const dialog = drawerRef.current
    if (!dialog) return
    if (menuOpen) {
      if (!dialog.open) dialog.showModal()
      window.__lenis?.stop()
    } else {
      if (dialog.open) dialog.close()
      window.__lenis?.start()
    }
    return () => { window.__lenis?.start() }
  }, [menuOpen])

  return (
    <>
      <header className={`navbar${dark ? ' navbar--dark' : ''}${light ? ' navbar--light' : ''}${isReveal ? ' navbar--reveal' : ''}${shop ? ' navbar--shop' : ''}${guide ? ' navbar--guide' : ''}${checkout ? ' navbar--checkout' : ''}`}>
        <div className="navbar__left">
          <Link className="navbar__brand" to="/" aria-label="Younoya home">
            <img src="/brand-legacy.webp" alt="Younoya" width="115" height="60" />
          </Link>
        </div>

        {fullNavigation && (
          <nav className="navbar__center" aria-label="Main navigation">
            {NAV_LINKS.map((item) => {
              const active = item.match(pathname)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`navbar__nav-link${active ? ' is-active' : ''}`}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        )}

        <div className="navbar__right">
          {isReveal && <Link className="navbar__reveal-collection" to="/shop">Collection</Link>}
          {fullNavigation && (
            <>
              <Link to="/shop?search=1#pieces" className="navbar__icon-link" aria-label="Search collection">
                <Search size={18} strokeWidth={1.6} aria-hidden="true" />
              </Link>
              <Link to="/shop?saved=1#pieces" className="navbar__icon-link" aria-label="Saved pieces">
                <Heart size={18} strokeWidth={1.6} aria-hidden="true" />
              </Link>
            </>
          )}
          <button
            type="button"
            className="navbar__cart"
            onClick={() => setIsOpen(true)}
            aria-label={`Open shopping bag with ${totalItems} items`}
          >
            <ShoppingBag size={20} strokeWidth={1.6} aria-hidden="true" />
            {guide && <span className="navbar__cart-label">Bag</span>}
            {totalItems > 0 && <span className="navbar__cart-count tabular-nums">{totalItems}</span>}
          </button>
          {fullNavigation && (
            <>
              <Link to="/shop#pieces" className="navbar__cta-btn">
                Shop Now
              </Link>
              <button
                type="button"
                className="navbar__menu-btn"
                aria-label="Open navigation menu"
                aria-expanded={menuOpen}
                aria-controls="mobile-nav-drawer"
                onClick={() => setMenuOpen(true)}
              >
                <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </header>

      {fullNavigation && (
        <dialog
          ref={drawerRef}
          id="mobile-nav-drawer"
          className={`nav-drawer${dark ? ' nav-drawer--dark' : ''}`}
          aria-label="Mobile navigation"
          onClose={() => setMenuOpen(false)}
          onClick={(e) => { if (e.target === drawerRef.current) setMenuOpen(false) }}
        >
          <div className="nav-drawer__panel">
            <div className="nav-drawer__head">
              <Link to="/" className="nav-drawer__brand" onClick={() => setMenuOpen(false)} aria-label="Younoya home">
                <img src="/brand-legacy.webp" alt="Younoya" width="98" height="50" />
              </Link>
              <button
                type="button"
                className="nav-drawer__close"
                aria-label="Close navigation menu"
                onClick={() => setMenuOpen(false)}
                autoFocus
              >
                <X size={20} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <nav className="nav-drawer__links" aria-label="Mobile navigation links">
              {NAV_LINKS.map((item) => {
                const active = item.match(pathname)
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={`nav-drawer__link${active ? ' is-active' : ''}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>

            <div className="nav-drawer__foot">
              <Link to="/shop#pieces" className="nav-drawer__cta" onClick={() => setMenuOpen(false)}>
                Explore The Collection
              </Link>
              <Link to="/account/orders" className="nav-drawer__sublink" onClick={() => setMenuOpen(false)}>
                Your Orders &amp; Care
              </Link>
            </div>
          </div>
        </dialog>
      )}
    </>
  )
}
