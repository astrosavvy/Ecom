import { useRef, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { Compass, Sparkles } from 'lucide-react'

/**
 * Side-by-side multi-plane 3D pop-out showcase (ZERO rotation or swirl).
 * Real depth comes from staggered Z-planes, extruded rim bevels, directional shadows,
 * and subtle XY parallax translating each layer at a different speed out of the screen.
 */
export default function GiftHamperStage3D({
  heroItem,
  companionItem,
  signLabel,
  dashaLabel,
  vastuDirection,
  title,
}) {
  const stageRef = useRef(null)
  const [heroError, setHeroError] = useState(false)
  const [compError, setCompError] = useState(false)
  const reduced = useReducedMotion()

  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const smoothX = useSpring(pointerX, { stiffness: 150, damping: 24, mass: 0.6 })
  const smoothY = useSpring(pointerY, { stiffness: 150, damping: 24, mass: 0.6 })

  const { scrollYProgress } = useScroll({ target: stageRef, offset: ['start end', 'end start'] })

  // Pure XY / scale depth parallax — strictly NO rotation or swirl
  const backX = useTransform(smoothX, [-0.5, 0.5], [4, -4])
  const backY = useTransform(smoothY, [-0.5, 0.5], [4, -4])

  const primaryX = useTransform(smoothX, [-0.5, 0.5], [-8, 8])
  const primaryY = useTransform(smoothY, [-0.5, 0.5], [-6, 6])
  const primaryScrollY = useTransform(scrollYProgress, [0, 1], [10, -10])

  const compX = useTransform(smoothX, [-0.5, 0.5], [-16, 16])
  const compY = useTransform(smoothY, [-0.5, 0.5], [-12, 12])
  const compScrollY = useTransform(scrollYProgress, [0, 1], [22, -22])

  const chipX = useTransform(smoothX, [-0.5, 0.5], [-22, 22])
  const chipY = useTransform(smoothY, [-0.5, 0.5], [-14, 14])

  const handlePointerMove = (event) => {
    if (reduced || event.pointerType !== 'mouse') return
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect) return
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5)
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5)
  }

  const handlePointerLeave = () => {
    pointerX.set(0)
    pointerY.set(0)
  }

  const heroSrc = heroItem?.media?.src || heroItem?.photo || null
  const compSrc = companionItem?.photo || companionItem?.media?.src || null

  return (
    <div className="hamper-stage-wrap">
      <div
        ref={stageRef}
        className="hamper-depth-stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={`Layered 3D view of ${title}`}
      >
        {/* Depth Plane 0 — Recessed architectural back plate & halo */}
        <motion.div
          className="depth-plane depth-plane--back"
          style={reduced ? undefined : { x: backX, y: backY }}
          aria-hidden="true"
        >
          <div className="depth-plane__glow" />
          <div className="depth-plane__grid" />
          <span className="depth-plane__watermark">YOUNOYA • CURATED HAMPER</span>
        </motion.div>

        {/* Side-by-side Pop-Out Layers Container */}
        <div className={`depth-cards${compSrc && !compError ? ' has-companion' : ''}`}>
          {/* Depth Plane 1 — Left Primary Heirloom popping out of back plate */}
          <motion.div
            className="depth-card depth-card--primary"
            style={reduced ? undefined : { x: primaryX, y: primaryScrollY }}
            whileHover={reduced ? undefined : { scale: 1.03, y: -6 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              className="depth-card__inner"
              style={reduced ? undefined : { y: primaryY }}
            >
              {heroSrc && !heroError ? (
                <img
                  src={heroSrc}
                  alt={heroItem?.name || title}
                  loading="eager"
                  fetchPriority="high"
                  onError={() => setHeroError(true)}
                />
              ) : (
                <div className="hamper-layer__fallback">
                  <Sparkles size={28} />
                  <span>{heroItem?.name || title}</span>
                </div>
              )}
              <span className="depth-card__gloss" aria-hidden="true" />
              <span className="depth-card__label">01 · Primary Heirloom</span>
            </motion.div>
          </motion.div>

          {/* Depth Plane 2 — Right Companion Ritual pulled even further forward */}
          {compSrc && !compError && (
            <motion.div
              className="depth-card depth-card--companion"
              style={reduced ? undefined : { x: compX, y: compScrollY }}
              whileHover={reduced ? undefined : { scale: 1.04, y: -8 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <motion.div
                className="depth-card__inner"
                style={reduced ? undefined : { y: compY }}
              >
                <img
                  src={compSrc}
                  alt={companionItem?.name || 'Companion piece'}
                  loading="lazy"
                  onError={() => setCompError(true)}
                />
                <span className="depth-card__gloss" aria-hidden="true" />
                <span className="depth-card__label">02 · Companion Ritual</span>
              </motion.div>
            </motion.div>
          )}
        </div>

        {/* Depth Plane 3 — Foreground floating 3D badges (popping closest to viewer) */}
        <motion.div
          className="depth-badge depth-badge--sign"
          style={reduced ? undefined : { x: chipX, y: chipY }}
        >
          <Sparkles size={12} aria-hidden="true" />
          <span>{signLabel}{dashaLabel ? ` × ${dashaLabel}` : ''}</span>
        </motion.div>

        {vastuDirection && (
          <motion.div
            className="depth-badge depth-badge--vastu"
            style={reduced ? undefined : { x: chipX, y: chipY }}
          >
            <Compass size={12} aria-hidden="true" />
            <span>Vastu · {vastuDirection}</span>
          </motion.div>
        )}
      </div>
    </div>
  )
}
