import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion'
import {
  ArrowUpRight,
  Award,
  Compass,
  Globe2,
  Mail,
  MessageCircle,
  Pause,
  Play,
  Phone,
  Sparkles,
  Tv,
} from 'lucide-react'

function InstagramGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

function YouTubeGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
      <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
    </svg>
  )
}
import {
  FOUNDER_AWARDS,
  FOUNDER_CONNECT,
  FOUNDER_EXPERTISE,
  FOUNDER_MEDIA,
  FOUNDER_PHOTOS,
  FOUNDER_PROCESS_STEPS,
  FOUNDER_PROFILE,
  FOUNDER_STATS,
} from '../data/founder'
import ShopFooter from '../components/shop/ShopFooter'
import '../styles/ShopFooter.css'
import '../styles/Founder.css'

const AWARD_YEARS = ['All', '2025', '2024', '2023', '2022', '2021']

const REVEAL_EASE = [0.16, 1, 0.3, 1]

function PhotoFrame({ photo, eager = false, sizes, className = '' }) {
  return (
    <img
      src={photo.src1200 || photo.src}
      srcSet={`${photo.src600} 600w, ${photo.src1200} 1200w`}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={photo.alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : 'auto'}
      className={className}
    />
  )
}

function MagneticAction({ href, to, variant = 'primary', external = false, children }) {
  const reducedMotion = useReducedMotion()
  const ref = useRef(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const x = useSpring(rawX, { stiffness: 320, damping: 22 })
  const y = useSpring(rawY, { stiffness: 320, damping: 22 })

  const handlePointerMove = (e) => {
    if (reducedMotion || e.pointerType !== 'mouse' || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const dx = ((e.clientX - (rect.left + rect.width / 2)) / rect.width) * 14
    const dy = ((e.clientY - (rect.top + rect.height / 2)) / rect.height) * 10
    rawX.set(dx)
    rawY.set(dy)
  }

  const reset = () => {
    rawX.set(0)
    rawY.set(0)
  }

  const className = `founder-btn founder-btn--${variant}`

  return (
    <motion.div
      ref={ref}
      className="founder-btn-wrap"
      style={reducedMotion ? undefined : { x, y }}
      onPointerMove={handlePointerMove}
      onPointerLeave={reset}
    >
      {to ? (
        <Link to={to} className={className}>
          {children}
        </Link>
      ) : (
        <a
          href={href}
          className={className}
          target={external ? '_blank' : undefined}
          rel={external ? 'noopener noreferrer' : undefined}
        >
          {children}
        </a>
      )}
    </motion.div>
  )
}

function ExpertiseBentoCard({ item, index, isFinePointer }) {
  const reducedMotion = useReducedMotion()
  const mouseX = useMotionValue(-300)
  const mouseY = useMotionValue(-300)
  const spotlight = useMotionTemplate`radial-gradient(380px circle at ${mouseX}px ${mouseY}px, rgba(240, 208, 143, 0.16), transparent 72%)`

  const handlePointerMove = (e) => {
    if (reducedMotion || !isFinePointer) return
    const rect = e.currentTarget.getBoundingClientRect()
    mouseX.set(e.clientX - rect.left)
    mouseY.set(e.clientY - rect.top)
  }

  const handlePointerLeave = () => {
    mouseX.set(-300)
    mouseY.set(-300)
  }

  return (
    <motion.article
      className={`founder-bento-card${item.featured ? ' founder-bento-card--featured' : ''}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      initial={reducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.75, delay: index * 0.08, ease: REVEAL_EASE }}
    >
      {!reducedMotion && isFinePointer && (
        <motion.div
          className="founder-bento-card__spotlight"
          aria-hidden="true"
          style={{ background: spotlight }}
        />
      )}
      <div className="founder-bento-card__inner">
        <div className="founder-bento-card__head">
          <span className="founder-bento-card__code">{item.code}</span>
          <Sparkles size={16} strokeWidth={1.5} className="founder-bento-card__spark" aria-hidden="true" />
        </div>
        <h3>{item.title}</h3>
        <p>{item.summary}</p>
        <ul className="founder-bento-card__tags">
          {item.highlights.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </div>
    </motion.article>
  )
}

export default function Founder() {
  const reducedMotion = useReducedMotion()
  const [selectedYear, setSelectedYear] = useState('All')
  const [marqueePaused, setMarqueePaused] = useState(false)
  const [isFinePointer, setIsFinePointer] = useState(false)

  const cursorX = useMotionValue(0)
  const cursorY = useMotionValue(0)
  const auroraX = useSpring(cursorX, { stiffness: 120, damping: 26, mass: 0.7 })
  const auroraY = useSpring(cursorY, { stiffness: 120, damping: 26, mass: 0.7 })

  useEffect(() => {
    const media = window.matchMedia('(pointer: fine)')
    const sync = () => setIsFinePointer(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  const handleStageMove = (e) => {
    if (reducedMotion || !isFinePointer) return
    const xOffset = ((e.clientX / window.innerWidth) - 0.5) * 140
    const yOffset = ((e.clientY / window.innerHeight) - 0.5) * 110
    cursorX.set(xOffset)
    cursorY.set(yOffset)
  }

  const visibleAwards = useMemo(
    () =>
      selectedYear === 'All'
        ? FOUNDER_AWARDS
        : FOUNDER_AWARDS.filter((award) => award.year === selectedYear),
    [selectedYear],
  )

  return (
    <div className="founder-page" onPointerMove={handleStageMove}>
      {/* Ambient Celestial Obsidian Canvas + Cursor-Tracked Aurora */}
      <div className="founder-aurora" aria-hidden="true">
        <div className="founder-aurora__grid" />
        <motion.div
          className="founder-aurora__orb founder-aurora__orb--gold"
          style={reducedMotion || !isFinePointer ? undefined : { x: auroraX, y: auroraY }}
        />
        <div className="founder-aurora__orb founder-aurora__orb--plum" />
      </div>

      {/* 1. Hero Section */}
      <section className="founder-hero" aria-labelledby="founder-hero-heading">
        <div className="founder-shell founder-hero__grid">
          <motion.div
            className="founder-hero__copy"
            initial={reducedMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, ease: REVEAL_EASE }}
          >
            <div className="founder-kicker-pill">
              <span className="founder-kicker-pill__dot" aria-hidden="true">✦</span>
              <span>{FOUNDER_PROFILE.eyebrow}</span>
            </div>

            <h1 id="founder-hero-heading" className="founder-hero__title">
              <span className="founder-hero__name">{FOUNDER_PROFILE.name}</span>
              <span className="founder-hero__display">
                {FOUNDER_PROFILE.headlineLead}{' '}
                <em>{FOUNDER_PROFILE.headlineAccent}</em>
              </span>
            </h1>

            <p className="founder-hero__role">{FOUNDER_PROFILE.roleTitle}</p>
            <p className="founder-hero__summary">{FOUNDER_PROFILE.summary}</p>

            <div className="founder-hero__regions" aria-label="Global client presence">
              <Globe2 size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>India · Dubai · USA · UK · Finland · Estonia · Canada</span>
            </div>

            <div className="founder-hero__actions">
              <MagneticAction href={FOUNDER_CONNECT.consultationUrl} external variant="primary">
                <span>Book a Consultation</span>
                <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </MagneticAction>
              <MagneticAction to="/find-a-gift" variant="ghost">
                <span>Let Younoya Choose a Gift</span>
              </MagneticAction>
            </div>
          </motion.div>

          <motion.figure
            className="founder-hero__portrait-card"
            initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.95, delay: 0.1, ease: REVEAL_EASE }}
          >
            <div className="founder-hero__arch">
              <PhotoFrame
                photo={FOUNDER_PHOTOS.heroPortrait}
                eager
                sizes="(max-width: 960px) 92vw, 460px"
                className="founder-hero__img"
              />
              <div className="founder-hero__arch-vignette" aria-hidden="true" />
            </div>
            <figcaption className="founder-hero__plaque">
              <div>
                <strong>{FOUNDER_PROFILE.moniker}</strong>
                <span>6+ Years Global Advisory &amp; Space Strategy</span>
              </div>
              <span className="founder-hero__badge">London · New York · India</span>
            </figcaption>
          </motion.figure>
        </div>

        {/* Stat Strip */}
        <div className="founder-shell founder-stats">
          {FOUNDER_STATS.map((stat) => (
            <div className="founder-stat" key={stat.label}>
              <span className="founder-stat__value">{stat.value}</span>
              <strong className="founder-stat__label">{stat.label}</strong>
              <p className="founder-stat__detail">{stat.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Kinetic Broadcast & International Accolades Ticker */}
      <section className="founder-marquee-band" aria-label="Broadcast networks and international forums">
        <div className="founder-marquee-band__bar">
          <span className="founder-marquee-band__tag">FEATURED ACROSS GLOBAL FORUMS &amp; NATIONAL BROADCAST</span>
          <button
            type="button"
            className="founder-marquee-band__toggle"
            onClick={() => setMarqueePaused((prev) => !prev)}
          >
            {marqueePaused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
            <span>{marqueePaused ? 'Play' : 'Pause'}</span>
          </button>
        </div>
        <div className={`founder-marquee${marqueePaused ? ' is-paused' : ''}`}>
          <div className="founder-marquee__track">
            {[0, 1].map((dupIndex) => (
              <div className="founder-marquee__group" key={dupIndex} aria-hidden={dupIndex === 1}>
                {FOUNDER_MEDIA.marqueeItems.map((item) => (
                  <span className="founder-marquee__item" key={`${dupIndex}-${item}`}>
                    <span className="founder-marquee__star" aria-hidden="true">✦</span>
                    <span lang={item.includes('कुंडली') ? 'hi' : undefined}>{item}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Holistic Philosophy & 4-Step Methodology */}
      <section className="founder-section founder-philosophy" aria-labelledby="founder-philosophy-heading">
        <div className="founder-shell founder-philosophy__grid">
          <div className="founder-philosophy__editorial founder-scroll-reveal">
            <span className="founder-eyebrow">HOLISTIC METHODOLOGY</span>
            <h2 id="founder-philosophy-heading">
              Scientific Vaastu meets <em>modern cosmic strategy.</em>
            </h2>
            <p className="founder-lead-copy">{FOUNDER_PROFILE.experienceLead}</p>
            <blockquote className="founder-motive">
              <span className="founder-motive__label">HER MOTIVE</span>
              <p>“{FOUNDER_PROFILE.motiveQuote}”</p>
            </blockquote>

            <div className="founder-philosophy__frame">
              <PhotoFrame
                photo={FOUNDER_PHOTOS.atelierPoise}
                sizes="(max-width: 960px) 92vw, 440px"
              />
            </div>
          </div>

          <div className="founder-process-list">
            {FOUNDER_PROCESS_STEPS.map((item) => (
              <article className="founder-process-card founder-scroll-reveal" key={item.step}>
                <span className="founder-process-card__num">{item.step}</span>
                <div className="founder-process-card__body">
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Interactive Cursor-Spotlight Bento Grid — Areas of Expertise */}
      <section className="founder-section founder-expertise" aria-labelledby="founder-expertise-heading">
        <div className="founder-shell">
          <div className="founder-section-head founder-scroll-reveal">
            <span className="founder-eyebrow">AREAS OF EXPERTISE</span>
            <h2 id="founder-expertise-heading">
              Three disciplines, calibrated as <em>one integrated counsel.</em>
            </h2>
          </div>

          <div className="founder-bento-grid">
            {FOUNDER_EXPERTISE.map((item, idx) => (
              <ExpertiseBentoCard
                key={item.id}
                item={item}
                index={idx}
                isFinePointer={isFinePointer}
              />
            ))}

            <motion.article
              className="founder-bento-card founder-bento-card--anchor"
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.75, delay: 0.22, ease: REVEAL_EASE }}
            >
              <div className="founder-bento-card__inner founder-bento-card__inner--split">
                <div>
                  <span className="founder-bento-card__code">CLIENT FOOTPRINT</span>
                  <h3>Built on measurable trust across 7 countries.</h3>
                  <p>
                    From executive residences in Dubai and London to spiritual gifting chapters at Younoya,
                    every recommendation honours scientific precision over superstition.
                  </p>
                </div>
                <div className="founder-bento-anchor__cta">
                  <div className="founder-country-chips">
                    {FOUNDER_PROFILE.regions.map((country) => (
                      <span key={country}>{country}</span>
                    ))}
                  </div>
                  <a
                    href={FOUNDER_CONNECT.consultationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="founder-inline-link"
                  >
                    <span>Explore Personalised Advisory</span>
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </motion.article>
          </div>
        </div>
      </section>

      {/* 5. Sticky Scrollytelling Honours Ledger + Felicitation Gallery */}
      <section className="founder-section founder-awards" aria-labelledby="founder-awards-heading">
        <div className="founder-shell founder-awards__layout">
          <div className="founder-awards__sticky">
            <span className="founder-eyebrow">AWARDS &amp; RECOGNITIONS</span>
            <h2 id="founder-awards-heading">
              Honoured across <em>global stages.</em>
            </h2>
            <p>
              Recognised at the British Parliament’s House of Lords, Times Square New York, Oslo, and Zürich
              for young excellence and prediction accuracy.
            </p>

            <div className="founder-year-filters" role="group" aria-label="Filter honours by year">
              {AWARD_YEARS.map((year) => (
                <button
                  key={year}
                  type="button"
                  className={`founder-year-pill${selectedYear === year ? ' is-active' : ''}`}
                  onClick={() => setSelectedYear(year)}
                >
                  {year === 'All' ? 'All Years (11)' : year}
                </button>
              ))}
            </div>
          </div>

          <div className="founder-awards__ledger" role="list" aria-label="Awards timeline">
            {visibleAwards.map((award, index) => (
              <div
                className="founder-award-row"
                role="listitem"
                key={`${award.year}-${award.title}-${award.venue}-${index}`}
              >
                <span className="founder-award-row__year">{award.year}</span>
                <div className="founder-award-row__info">
                  <h3>{award.title}</h3>
                  <p>{award.venue}</p>
                </div>
                <Award size={18} strokeWidth={1.5} className="founder-award-row__icon" aria-hidden="true" />
              </div>
            ))}
          </div>
        </div>

        {/* Verified International Ceremony Gallery */}
        <div className="founder-shell founder-photo-strip">
          {FOUNDER_PHOTOS.awardHighlights.map((photo) => (
            <figure className="founder-archival-card founder-scroll-reveal" key={photo.id}>
              <div className="founder-archival-card__media">
                <PhotoFrame
                  photo={photo}
                  sizes="(max-width: 768px) 88vw, 310px"
                />
              </div>
              <figcaption>
                <span className="founder-archival-card__meta">{photo.year} · {photo.venue}</span>
                <strong>{photo.title}</strong>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 6. Media Presence & "2024 की कुंडली" */}
      <section className="founder-section founder-media" aria-labelledby="founder-media-heading">
        <div className="founder-shell">
          <div className="founder-media__feature founder-scroll-reveal">
            <div className="founder-media__copy">
              <span className="founder-eyebrow">NATIONAL TELEVISION &amp; POLITICAL FORECASTING</span>
              <h2 id="founder-media-heading">
                <span lang="hi">“{FOUNDER_MEDIA.featuredShow}”</span> &amp;{' '}
                <em>National Broadcasts</em>
              </h2>
              <p className="founder-media__networks">
                <Tv size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Featured on {FOUNDER_MEDIA.featuredNetworks}</span>
              </p>
              <p className="founder-media__summary">{FOUNDER_MEDIA.featuredSummary}</p>

              <div className="founder-channel-grid" aria-label="Featured television networks">
                {FOUNDER_MEDIA.channels.map((channel) => (
                  <span className="founder-channel-badge" key={channel}>
                    {channel}
                  </span>
                ))}
              </div>
            </div>

            <div className="founder-media__gallery">
              {FOUNDER_PHOTOS.broadcastGallery.map((still) => (
                <figure className="founder-broadcast-card" key={still.id}>
                  <div className="founder-broadcast-card__media">
                    <PhotoFrame
                      photo={still}
                      sizes="(max-width: 768px) 88vw, 280px"
                    />
                  </div>
                  <figcaption>
                    <strong lang={still.network.includes('कुंडली') ? 'hi' : undefined}>{still.network}</strong>
                    <span>{still.label}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Consultation, Official Channels & Younoya Atelier Bridge */}
      <section className="founder-section founder-connect" aria-labelledby="founder-connect-heading">
        <div className="founder-shell">
          <div className="founder-connect-card founder-scroll-reveal">
            <div className="founder-connect-card__lead">
              <span className="founder-eyebrow">CONNECT &amp; CONSULTATION</span>
              <h2 id="founder-connect-heading">
                Begin a private consultation or explore <em>Younoya’s consecrated gifting.</em>
              </h2>
              <p>
                Whether aligning an architectural sanctuary with Dr. Savvy Singh or commissioning an intention-backed
                keepsake through Younoya, every journey begins with clarity.
              </p>

              <div className="founder-connect-card__ctas">
                <MagneticAction href={FOUNDER_CONNECT.consultationUrl} external variant="primary">
                  <Compass size={16} strokeWidth={1.6} aria-hidden="true" />
                  <span>Book Consultation at Astro Vaastu Savvy</span>
                  <ArrowUpRight size={15} strokeWidth={1.75} aria-hidden="true" />
                </MagneticAction>
                <MagneticAction to="/shop" variant="ghost">
                  <span>Explore The Collection</span>
                </MagneticAction>
              </div>
            </div>

            <div className="founder-connect-links">
              <a
                href={FOUNDER_CONNECT.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="founder-channel-link"
              >
                <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" />
                <div>
                  <strong>WhatsApp Consultation Desk</strong>
                  <span>{FOUNDER_CONNECT.phones[0]}</span>
                </div>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>

              <a href={`tel:${FOUNDER_CONNECT.phones[1].replace(/\s+/g, '')}`} className="founder-channel-link">
                <Phone size={18} strokeWidth={1.5} aria-hidden="true" />
                <div>
                  <strong>Direct Advisory Line</strong>
                  <span>{FOUNDER_CONNECT.phones[1]}</span>
                </div>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>

              <a
                href={FOUNDER_CONNECT.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="founder-channel-link"
              >
                <InstagramGlyph />
                <div>
                  <strong>Instagram</strong>
                  <span>{FOUNDER_CONNECT.instagramHandle}</span>
                </div>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>

              <a
                href={FOUNDER_CONNECT.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="founder-channel-link"
              >
                <YouTubeGlyph />
                <div>
                  <strong>YouTube Channel</strong>
                  <span>{FOUNDER_CONNECT.youtubeHandle}</span>
                </div>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>

              <a href={`mailto:${FOUNDER_CONNECT.younoyaEmail}`} className="founder-channel-link">
                <Mail size={18} strokeWidth={1.5} aria-hidden="true" />
                <div>
                  <strong>Younoya Atelier Concierge</strong>
                  <span>{FOUNDER_CONNECT.younoyaEmail}</span>
                </div>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="founder-footer-dark">
        <ShopFooter />
      </div>
    </div>
  )
}
