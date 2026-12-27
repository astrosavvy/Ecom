import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { Sparkles, Check } from 'lucide-react'
import '../styles/ComingSoon.css'
function BubblyRepelButton({ to, children }) {
  const [offset, setOffset] = useState({ x: 0, y: 0 })

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    const distPercentX = (e.clientX - centerX) / (rect.width / 2)
    const distPercentY = (e.clientY - centerY) / (rect.height / 2)

    // Repel cursor in opposite direction
    const maxRepel = 16
    setOffset({
      x: -distPercentX * maxRepel,
      y: -distPercentY * maxRepel
    })
  }

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 })
  }

  return (
    <motion.div
      className="coming-soon__bubbly-wrap"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={{ x: offset.x, y: offset.y }}
      transition={{ type: 'spring', stiffness: 350, damping: 16, mass: 0.5 }}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.94 }}
    >
      <Link className="coming-soon__collection coming-soon__collection--bubbly" to={to}>
        {children}
      </Link>
    </motion.div>
  )
}

export default function ComingSoon() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (email.trim()) {
      window.location.href = `mailto:support@younoya.com?subject=Younoya%20preview%20request&body=${encodeURIComponent(`Please contact me about the Younoya launch at ${email.trim()}.`)}`
      setSubmitted(true)
    }
  }

  return (
    <div className="coming-soon">
      {/* Background Boutique Facade Imagery with Responsive Picture */}
      <div className="coming-soon__media" aria-hidden="true">
        <picture>
          <source media="(min-width: 768px)" srcSet="/media/diorama-arrival-desktop.webp" />
          <img
            src="/media/diorama/scene_1_start.jpg"
            alt="Younoya luxury boutique facade at night"
            className="coming-soon__image"
          />
        </picture>
        {/* Half-bottom darker shading gradient */}
        <div className="coming-soon__gradient-scrim" />
      </div>

      {/* Luxury Editorial Content Layer */}
      <div className="coming-soon__content">
        <motion.div
          className="coming-soon__inner"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Sacred Brand Mark */}
          <div className="coming-soon__brand">
            <span className="coming-soon__crest" aria-hidden="true">✦</span>
            <span className="coming-soon__logotype">YOUNOYA</span>
          </div>

          {/* Main Coming Soon Headline */}
          <h1 className="coming-soon__title">
            COMING <em>SOON</em>
          </h1>

          {/* Private VIP Access Form */}
          <div className="coming-soon__action-box">
            {!submitted ? (
              <form onSubmit={handleSubmit} className="coming-soon__notify-form">
                <input
                  type="email"
                  required
                  placeholder="Enter your email for private preview..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="coming-soon__input"
                  aria-label="Email address for launch invitation"
                />
                <button type="submit" className="coming-soon__btn">
                  <span>Request an invitation</span>
                  <Sparkles size={14} />
                </button>
              </form>
            ) : (
              <div className="coming-soon__subscribed">
                <Check size={18} className="text-[#D6B06A]" />
                <span>Your email app has opened. Send the request there to contact the atelier.</span>
              </div>
            )}
          </div>
          <BubblyRepelButton to="/shop">
            <span>Explore the collection</span>
            <span className="coming-soon__collection-arrow" aria-hidden="true">↗</span>
          </BubblyRepelButton>
        </motion.div>
      </div>
    </div>
  )
}
