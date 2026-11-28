import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useReducedMotion } from 'framer-motion'
import { ArrowRight, Play } from 'lucide-react'
import { BROOCH_PRODUCTS } from '../../data/products'
import { KALASH_PRODUCT } from '../../data/kalash'
import { MONEY_AMPLIFIER_PRODUCT } from '../../data/moneyAmplifier'
import '../../styles/ShopEditions.css'

const STAGE_DESKTOP_W = 1440
const STAGE_MOBILE_W = 640
const CARD_PITCH = 196
const BASE_DRIFT_U_PER_MS = 0.05 // 50u per second right -> left

const FEATURED_HERO_PRODUCTS = [
  KALASH_PRODUCT,
  MONEY_AMPLIFIER_PRODUCT,
  ...BROOCH_PRODUCTS,
]

function buildQuadClipPath(w, hL, hR, hMax, radius) {
  const halfDiffL = (hMax - hL) * 0.5
  const halfDiffR = (hMax - hR) * 0.5
  const pts = [
    [0, halfDiffL],
    [w, halfDiffR],
    [w, halfDiffR + hR],
    [0, halfDiffL + hL],
  ]

  const r = Math.max(2, Math.min(radius, w * 0.28, hL * 0.28, hR * 0.28))
  const corners = pts.map((p, idx) => {
    const prev = pts[(idx + 3) % 4]
    const next = pts[(idx + 1) % 4]
    const vx1 = prev[0] - p[0]
    const vy1 = prev[1] - p[1]
    const l1 = Math.hypot(vx1, vy1) || 1
    const vx2 = next[0] - p[0]
    const vy2 = next[1] - p[1]
    const l2 = Math.hypot(vx2, vy2) || 1
    return {
      cx: p[0],
      cy: p[1],
      ix: p[0] + (vx1 / l1) * r,
      iy: p[1] + (vy1 / l1) * r,
      ox: p[0] + (vx2 / l2) * r,
      oy: p[1] + (vy2 / l2) * r,
    }
  })

  return `path("M ${corners[0].ox.toFixed(1)} ${corners[0].oy.toFixed(1)} L ${corners[1].ix.toFixed(1)} ${corners[1].iy.toFixed(1)} Q ${corners[1].cx.toFixed(1)} ${corners[1].cy.toFixed(1)} ${corners[1].ox.toFixed(1)} ${corners[1].oy.toFixed(1)} L ${corners[2].ix.toFixed(1)} ${corners[2].iy.toFixed(1)} Q ${corners[2].cx.toFixed(1)} ${corners[2].cy.toFixed(1)} ${corners[2].ox.toFixed(1)} ${corners[2].oy.toFixed(1)} L ${corners[3].ix.toFixed(1)} ${corners[3].iy.toFixed(1)} Q ${corners[3].cx.toFixed(1)} ${corners[3].cy.toFixed(1)} ${corners[3].ox.toFixed(1)} ${corners[3].oy.toFixed(1)} L ${corners[0].ix.toFixed(1)} ${corners[0].iy.toFixed(1)} Q ${corners[0].cx.toFixed(1)} ${corners[0].cy.toFixed(1)} ${corners[0].ox.toFixed(1)} ${corners[0].oy.toFixed(1)} Z")`
}

export default function ShopEditions() {
  const navigate = useNavigate()
  const reducedMotion = useReducedMotion()
  const sectionRef = useRef(null)
  const stageRef = useRef(null)
  const carouselRef = useRef(null)
  const cardRefs = useRef([])
  const [dragging, setDragging] = useState(false)
  const [loadedImgs, setLoadedImgs] = useState({})

  const cards = useMemo(() => (
    FEATURED_HERO_PRODUCTS.map((product) => ({
      id: product.id,
      handle: product.handle,
      title: product.shopName || product.name,
      subtitle: product.subtitle,
      price: product.price,
      image: product.shopCardImage || product.cardImage || product.primaryImage,
      fallback: product.cardImageFallback || product.primaryImage,
    }))
  ), [])

  const animState = useRef({
    offsetU: 0,
    velocityU: 0,
    isDragging: false,
    dragStartX: 0,
    lastPointerX: 0,
    lastPointerTime: 0,
    movedPx: 0,
    activePointerId: null,
  })

  // One-time entrance sequence via Web Animations API
  useEffect(() => {
    const root = sectionRef.current
    if (!root || reducedMotion) return undefined

    const badge = root.querySelector('.rm-hero__badge')
    const line1 = root.querySelector('.rm-hero__line--1')
    const line2 = root.querySelector('.rm-hero__line--2')
    const subline = root.querySelector('.rm-hero__subline')
    const carousel = root.querySelector('.rm-carousel')
    const ctaWrap = root.querySelector('.rm-hero__cta-ring')
    const notes = root.querySelectorAll('.rm-note')
    const strokes = root.querySelectorAll('.rm-doodle-path')

    const anims = []
    if (badge) {
      anims.push(badge.animate(
        [{ opacity: 0, transform: 'scale(0.88) translateY(8px)' }, { opacity: 1, transform: 'scale(1) translateY(0)' }],
        { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' }
      ))
    }
    if (line1) {
      anims.push(line1.animate(
        [{ opacity: 0, filter: 'blur(12px)', transform: 'translateY(18px)' }, { opacity: 1, filter: 'blur(0px)', transform: 'translateY(0)' }],
        { duration: 640, delay: 90, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' }
      ))
    }
    if (line2) {
      anims.push(line2.animate(
        [{ opacity: 0, filter: 'blur(12px)', transform: 'translateY(18px)' }, { opacity: 1, filter: 'blur(0px)', transform: 'translateY(0)' }],
        { duration: 640, delay: 180, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' }
      ))
    }
    if (subline) {
      anims.push(subline.animate(
        [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 540, delay: 280, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' }
      ))
    }
    if (carousel) {
      anims.push(carousel.animate(
        [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 680, delay: 320, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' }
      ))
    }
    if (ctaWrap) {
      anims.push(ctaWrap.animate(
        [{ opacity: 0, transform: 'scale(0.92)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: 500, delay: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' }
      ))
    }
    notes.forEach((note, idx) => {
      anims.push(note.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 480, delay: 540 + idx * 90, easing: 'ease-out', fill: 'both' }
      ))
    })
    strokes.forEach((path, idx) => {
      const length = typeof path.getTotalLength === 'function' ? path.getTotalLength() : 220
      path.style.strokeDasharray = `${length}`
      path.style.strokeDashoffset = `${length}`
      anims.push(path.animate(
        [{ strokeDashoffset: `${length}` }, { strokeDashoffset: '0' }],
        { duration: 760, delay: 460 + idx * 110, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
      ))
    })

    return () => anims.forEach((anim) => anim.cancel())
  }, [reducedMotion])

  // Web Animations time-based clock + cylindrical quad carousel solver
  useEffect(() => {
    const stageEl = stageRef.current
    const carouselEl = carouselRef.current
    if (!stageEl || !carouselEl) return undefined

    const clock = document.documentElement.animate([], { duration: 1e9, fill: 'both' })
    let lastTimeMs = Number(clock.currentTime || 0)
    let rafId = 0
    const count = cards.length

    const frame = () => {
      const nowMs = Number(clock.currentTime || 0)
      const dtMs = Math.min(64, Math.max(0, nowMs - lastTimeMs))
      const dtSec = dtMs / 1000
      lastTimeMs = nowMs

      const state = animState.current
      const isMobile = window.innerWidth <= 820
      const pitchU = isMobile ? 272 : 232
      const baseWU = isMobile ? 240 : 204
      const flareWU = isMobile ? 44 : 52
      const baseHU = isMobile ? 376 : 336
      const flareHU = isMobile ? 76 : 88
      const totalTrackU = count * pitchU
      const headerHeight = 76
      const u = isMobile
        ? window.innerWidth / STAGE_MOBILE_W
        : Math.min(window.innerWidth / STAGE_DESKTOP_W, Math.max(480, window.innerHeight - headerHeight) / 1004)

      const carouselW = carouselEl.clientWidth || window.innerWidth
      const stageW = isMobile ? STAGE_MOBILE_W : STAGE_DESKTOP_W
      const centerU = stageW * 0.5
      const viewportHalfU = (carouselW * 0.5) / Math.max(0.25, u)
      const curveNorm = isMobile ? 360 : Math.max(706, viewportHalfU)

      if (!state.isDragging) {
        if (!reducedMotion) {
          state.offsetU += BASE_DRIFT_U_PER_MS * dtMs
        }
        if (Math.abs(state.velocityU) > 0.5) {
          state.offsetU += state.velocityU * dtSec
          state.velocityU *= Math.pow(0.05, dtSec)
        } else {
          state.velocityU = 0
        }
      }

      const wrappedOffset = ((state.offsetU % totalTrackU) + totalTrackU) % totalTrackU

      cardRefs.current.forEach((el, idx) => {
        if (!el) return
        let rawT = idx * pitchU - wrappedOffset - totalTrackU * 0.5
        while (rawT < -totalTrackU * 0.5) rawT += totalTrackU
        while (rawT >= totalTrackU * 0.5) rawT -= totalTrackU

        const ratio = Math.max(-1.08, Math.min(1.08, rawT / curveNorm))
        const xCenterU = centerU + rawT * (1 + 0.083 * ratio * ratio)
        const d = Math.min(1.04, Math.abs(xCenterU - centerU) / curveNorm)
        const widthU = baseWU + flareWU * d * d
        const leftEdgeU = xCenterU - widthU * 0.5
        const rightEdgeU = xCenterU + widthU * 0.5

        const qL = Math.min(1.04, Math.abs(leftEdgeU - centerU) / curveNorm)
        const qR = Math.min(1.04, Math.abs(rightEdgeU - centerU) / curveNorm)
        const hLU = baseHU + flareHU * Math.pow(qL, 2.6)
        const hRU = baseHU + flareHU * Math.pow(qR, 2.6)
        const hMaxU = Math.max(hLU, hRU)

        const wPx = widthU * u
        const hLPx = hLU * u
        const hRPx = hRU * u
        const hMaxPx = hMaxU * u

        const bandHeightPx = carouselEl.clientHeight || (hMaxPx + 40)
        const yCenterPx = isMobile
          ? (bandHeightPx * 0.5) - (10 * d * d * u)
          : (630 - 14 * d * d) * u

        const stageCenterPx = carouselW * 0.5
        const cardCenterPx = stageCenterPx + (xCenterU - centerU) * u

        el.style.width = `${wPx.toFixed(1)}px`
        el.style.height = `${hMaxPx.toFixed(1)}px`
        el.style.transform = `translate3d(${(cardCenterPx - wPx * 0.5).toFixed(1)}px, ${(yCenterPx - hMaxPx * 0.5).toFixed(1)}px, 0)`
        el.style.clipPath = buildQuadClipPath(wPx, hLPx, hRPx, hMaxPx, 15 * u)
        el.style.zIndex = String(Math.round(100 - d * 20))
      })

      rafId = requestAnimationFrame(frame)
    }

    rafId = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(rafId)
      clock.cancel()
    }
  }, [cards.length, reducedMotion])

  const getCurrentU = () => {
    const isMobile = window.innerWidth <= 820
    if (isMobile) return window.innerWidth / STAGE_MOBILE_W
    return Math.min(window.innerWidth / STAGE_DESKTOP_W, Math.max(480, window.innerHeight - 76) / 1004)
  }

  const handlePointerDown = (e) => {
    if (e.button !== 0) return
    const state = animState.current
    state.isDragging = true
    state.velocityU = 0
    state.dragStartX = e.clientX
    state.lastPointerX = e.clientX
    state.lastPointerTime = performance.now()
    state.movedPx = 0
    state.activePointerId = e.pointerId
    state.captured = false
  }

  const handlePointerMove = (e) => {
    const state = animState.current
    if (!state.isDragging || state.activePointerId !== e.pointerId) return
    const now = performance.now()
    const dxPx = e.clientX - state.lastPointerX
    const dtSec = Math.max(0.004, (now - state.lastPointerTime) / 1000)
    const u = Math.max(0.25, getCurrentU())
    const dU = -dxPx / u

    state.offsetU += dU
    state.velocityU = state.velocityU * 0.35 + (dU / dtSec) * 0.65
    state.movedPx = Math.max(state.movedPx, Math.abs(e.clientX - state.dragStartX))
    if (state.movedPx > 4 && !state.captured) {
      state.captured = true
      setDragging(true)
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    state.lastPointerX = e.clientX
    state.lastPointerTime = now
  }

  const endDrag = (e) => {
    const state = animState.current
    if (!state.isDragging || state.activePointerId !== e.pointerId) return
    if (state.captured) {
      try { e.currentTarget.releasePointerCapture?.(e.pointerId) } catch {}
    }
    state.isDragging = false
    state.captured = false
    state.activePointerId = null
    setDragging(false)
  }

  return (
    <section className="rm-hero" ref={sectionRef} aria-label="Younoya signature keepsakes showcase">
      <div className="rm-hero__stage" ref={stageRef}>
        <div className="rm-hero__copy">
          <span className="rm-hero__badge">Astrology-backed gifting · Younoya</span>

          <h1 className="rm-hero__title">
            <span className="rm-hero__line rm-hero__line--1">Curated Keepsakes</span>
            <span className="rm-hero__line rm-hero__line--2">with Sacred Intention</span>
          </h1>

          <p className="rm-hero__subline">
            Thoughtful gift hampers and consecrated heirlooms chosen with{' '}
            <br />
            astrological insight. Designed in calm atelier craft to{' '}
            <br />
            honour every milestone and quiet ritual.
          </p>
        </div>

        {/* Hand-Drawn Forest Green Doodles & Notes */}
        <div className="rm-doodles" aria-hidden="true">
          <svg className="rm-doodle-slashes" viewBox="0 0 42 42" fill="none">
            <path className="rm-doodle-path" d="M 14 34 L 22 8" stroke="#08482D" strokeWidth="2.8" strokeLinecap="round" />
            <path className="rm-doodle-path" d="M 24 34 L 32 8" stroke="#08482D" strokeWidth="2.8" strokeLinecap="round" />
          </svg>

          <div className="rm-note rm-note--right">
            <span className="rm-note__text">Crafted<br />with soul</span>
            <svg className="rm-note__arrow-right" viewBox="0 0 110 132" fill="none">
              <path
                className="rm-doodle-path"
                d="M 52 6 C 72 34, 78 76, 46 118 M 46 118 L 41 102 M 46 118 L 62 113"
                stroke="#08482D"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        {/* Draggable Curved Cylinder Carousel of Real Younoya Products */}
        <div
          className={`rm-carousel${dragging ? ' is-dragging' : ''}`}
          ref={carouselRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          role="region"
          aria-label="Signature Younoya keepsake pieces"
        >
          {cards.map((item, idx) => (
            <button
              key={item.id}
              ref={(el) => { cardRefs.current[idx] = el }}
              type="button"
              className="rm-card"
              onClick={() => {
                if (animState.current.movedPx > 8) return
                navigate(`/product/${item.handle}`)
              }}
              aria-label={`Explore ${item.title} (${item.price})`}
            >
              <img
                src={item.image}
                alt={item.title}
                loading={idx < 5 ? 'eager' : 'lazy'}
                draggable={false}
                className={loadedImgs[item.id] ? 'is-loaded' : ''}
                onLoad={() => setLoadedImgs((prev) => ({ ...prev, [item.id]: true }))}
                onError={(e) => {
                  if (item.fallback && e.currentTarget.src !== item.fallback) {
                    e.currentTarget.src = item.fallback
                  }
                  setLoadedImgs((prev) => ({ ...prev, [item.id]: true }))
                }}
              />
              <span className="rm-card__scrim" aria-hidden="true" />
              <span className="rm-card__badge" aria-hidden="true">
                <Play size={11} fill="currentColor" stroke="none" />
              </span>
            </button>
          ))}
        </div>

        {/* Bottom Forest Green Pill inside Dashed Outline Ring + Guided Choice Note */}
        <div className="rm-hero__bottom">
          <div className="rm-note rm-note--cta" aria-hidden="true">
            <span className="rm-note__text">Guided choice</span>
            <svg className="rm-note__arrow-cta" viewBox="0 0 74 44" fill="none">
              <path
                className="rm-doodle-path"
                d="M 6 26 C 24 12, 46 14, 65 24 M 65 24 L 54 15 M 65 24 L 53 31"
                stroke="#08482D"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="rm-hero__cta-ring">
            <button
              type="button"
              className="rm-hero__cta"
              onClick={() => navigate('/find-a-gift')}
            >
              <span>Find Your Gift</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
