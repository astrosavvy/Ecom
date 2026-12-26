import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { ArrowUpRight, ShoppingBag, Sparkles } from 'lucide-react'
import '../styles/HomeHero.css'

const DESKTOP_QUERY = '(min-width: 760px) and (min-aspect-ratio: 4/3)'
const FILMS = {
  desktop: {
    src: '/media/younoya-diorama-film-desktop.mp4',
    poster: '/media/diorama-arrival-desktop.webp',
  },
  mobile: {
    src: '/media/younoya-diorama-film-mobile.mp4',
    poster: '/media/diorama-arrival.webp',
  },
}

function useStillExperience() {
  const [still, setStill] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(navigator.connection?.saveData),
  )

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setStill(query.matches || Boolean(navigator.connection?.saveData))
    query.addEventListener('change', update)
    navigator.connection?.addEventListener('change', update)
    return () => {
      query.removeEventListener('change', update)
      navigator.connection?.removeEventListener('change', update)
    }
  }, [])

  return still
}

function useFilmVariant() {
  const [variant, setVariant] = useState(() => (window.matchMedia(DESKTOP_QUERY).matches ? 'desktop' : 'mobile'))

  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY)
    const update = () => setVariant(query.matches ? 'desktop' : 'mobile')
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return variant
}

function FloatingHeroPill({ to, variantClass = '', eyebrow, title, icon: Icon, index = 0 }) {
  const reducedMotion = useReducedMotion()
  const ref = useRef(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const x = useSpring(rawX, { stiffness: 240, damping: 18, mass: 0.45 })
  const y = useSpring(rawY, { stiffness: 240, damping: 18, mass: 0.45 })

  const handlePointerMove = (event) => {
    if (reducedMotion || event.pointerType === 'touch' || window.matchMedia('(pointer: coarse)').matches) return
    const bounds = ref.current?.getBoundingClientRect()
    if (!bounds) return
    const dx = (event.clientX - (bounds.left + bounds.width / 2)) / (bounds.width / 2)
    const dy = (event.clientY - (bounds.top + bounds.height / 2)) / (bounds.height / 2)
    rawX.set(dx * 10)
    rawY.set(dy * 8)
  }

  const handlePointerLeave = () => {
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <div className={`home-hero__float-wrap${variantClass ? ` home-hero__float-wrap--${variantClass}` : ''}`}>
      <motion.div
        ref={ref}
        className="home-hero__magnetic"
        style={reducedMotion ? undefined : { x, y }}
        initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: reducedMotion ? 0 : 0.72, delay: reducedMotion ? 0 : 0.14 + index * 0.1, ease: [0.22, 1, 0.36, 1] }}
        whileHover={reducedMotion ? undefined : { scale: 1.03 }}
        whileTap={reducedMotion ? undefined : { scale: 0.96 }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <Link className={`home-hero__pill${variantClass ? ` home-hero__pill--${variantClass}` : ''}`} to={to}>
          <span className="home-hero__pill-lead">
            <span className="home-hero__pill-orb" aria-hidden="true">
              <Icon size={18} strokeWidth={1.7} />
            </span>
            <span className="home-hero__pill-copy">
              <small className="home-hero__pill-eyebrow">{eyebrow}</small>
              <span className="home-hero__pill-title">{title}</span>
            </span>
          </span>
          <span className="home-hero__pill-arrow" aria-hidden="true">
            <ArrowUpRight size={18} strokeWidth={1.8} />
          </span>
        </Link>
      </motion.div>
    </div>
  )
}

export default function Home() {
  const still = useStillExperience()
  const variant = useFilmVariant()
  const reducedMotion = useReducedMotion()
  const [videoReady, setVideoReady] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)
  const videoRef = useRef(null)
  const film = FILMS[variant]

  useEffect(() => {
    setVideoReady(false)
    setVideoFailed(false)
    const video = videoRef.current
    if (!video || still) return
    video.play()?.catch(() => {
      /* Autoplay can resume safely after media buffers or user gesture; poster remains visible cleanly. */
    })
  }, [variant, still])

  return (
    <section className="home-hero" aria-label="Younoya interactive sanctuary">
      <div className={`home-hero__media${videoReady && !videoFailed && !still ? ' is-ready' : ''}`} aria-hidden="true">
        <img
          src={film.poster}
          alt=""
          className="home-hero__poster"
          fetchPriority="high"
        />
        {!still && !videoFailed && (
          <video
            key={variant}
            ref={videoRef}
            className="home-hero__video"
            src={film.src}
            poster={film.poster}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            onLoadedData={() => setVideoReady(true)}
            onCanPlay={() => setVideoReady(true)}
            onError={() => setVideoFailed(true)}
          />
        )}
      </div>

      <div className="home-hero__scrim" aria-hidden="true" />

      <div className="home-hero__content">
        <motion.div
          className="home-hero__eyebrow"
          initial={reducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="home-hero__crest" aria-hidden="true">✦</span>
          <span>YOUNOYA • ASTROLOGY-BACKED GIFTING</span>
        </motion.div>

        <motion.h1
          className="home-hero__title"
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.75, delay: reducedMotion ? 0 : 0.06, ease: [0.22, 1, 0.36, 1] }}
        >
          Keepsakes aligned with <em>every chapter.</em>
        </motion.h1>

        <motion.p
          className="home-hero__subtitle"
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.75, delay: reducedMotion ? 0 : 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          Step inside the collection or begin a personalized Vedic birth reading for considered gift curation.
        </motion.p>

        <nav className="home-hero__dock" aria-label="Primary homepage actions">
          <FloatingHeroPill
            to="/shop"
            eyebrow="Browse all 19 keepsakes"
            title="Explore the Shop"
            icon={ShoppingBag}
            index={0}
          />
          <FloatingHeroPill
            to="/find-a-gift?mode=prosperity"
            variantClass="prosperity"
            eyebrow="Name & birth chart curation"
            title="Prosperity Guide"
            icon={Sparkles}
            index={1}
          />
        </nav>

        <footer className="home-hero__trust" aria-label="Younoya information and contact">
          <Link to="/about">About</Link>
          <span aria-hidden="true">·</span>
          <Link to="/founder">Founder</Link>
          <span aria-hidden="true">·</span>
          <Link to="/blog">Journal</Link>
          <span aria-hidden="true">·</span>
          <Link to="/contact">Contact</Link>
          <span aria-hidden="true">·</span>
          <Link to="/shipping-policy">Shipping</Link>
          <span aria-hidden="true">·</span>
          <Link to="/privacy-policy">Privacy</Link>
          <span aria-hidden="true">·</span>
          <Link to="/terms-and-conditions">Terms</Link>
          <span aria-hidden="true">·</span>
          <a href="mailto:support@younoya.com">support@younoya.com</a>
        </footer>
      </div>
    </section>
  )
}
