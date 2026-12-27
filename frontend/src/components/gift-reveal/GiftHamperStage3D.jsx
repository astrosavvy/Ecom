import { useRef, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { Box, Compass, Layers, LayoutGrid, Sparkles } from 'lucide-react'

const VIEW_MODES = [
  { id: 'composed', label: 'Composed', icon: Box },
  { id: 'exploded', label: 'Layers', icon: Layers },
  { id: 'flat', label: 'Inside Set', icon: LayoutGrid },
]

/**
 * Interactive multi-layer 3D Gift Hamper Stage.
 * Combines pointer tilt (desktop), subtle scroll parallax, and tap-to-explode Z-layers.
 * Strictly animates GPU-composited transforms and opacity.
 */
export default function GiftHamperStage3D({
  heroItem,
  companionItem,
  signLabel,
  dashaLabel,
  vastuDirection,
  displayPrice,
  title,
}) {
  const stageRef = useRef(null)
  const [mode, setMode] = useState('composed')
  const [heroError, setHeroError] = useState(false)
  const [compError, setCompError] = useState(false)
  const reduced = useReducedMotion()

  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const smoothX = useSpring(pointerX, { stiffness: 160, damping: 22, mass: 0.6 })
  const smoothY = useSpring(pointerY, { stiffness: 160, damping: 22, mass: 0.6 })

  const { scrollYProgress } = useScroll({ target: stageRef, offset: ['start end', 'end start'] })
  const scrollTilt = useTransform(scrollYProgress, [0, 0.5, 1], [6, 0, -5])

  const baseRotateY = useTransform(smoothX, [-0.5, 0.5], [-12, 12])
  const baseRotateX = useTransform(smoothY, [-0.5, 0.5], [10, -10])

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

  const isExploded = mode === 'exploded'
  const isFlat = mode === 'flat'
  const heroSrc = heroItem?.media?.src || heroItem?.photo || null
  const compSrc = companionItem?.photo || companionItem?.media?.src || null

  return (
    <div className="hamper-stage-wrap">
      <div
        ref={stageRef}
        className={`hamper-stage hamper-stage--${mode}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={`Interactive 3D view of ${title}`}
      >
        <motion.div
          className="hamper-stage__rig"
          style={
            reduced
              ? undefined
              : isExploded
                ? { rotateX: 20, rotateY: -22, transformStyle: 'preserve-3d' }
                : isFlat
                  ? { rotateX: 0, rotateY: 0, transformStyle: 'preserve-3d' }
                  : { rotateX: baseRotateX, rotateY: baseRotateY, z: scrollTilt, transformStyle: 'preserve-3d' }
          }
          animate={
            isExploded
              ? { rotateX: 20, rotateY: -22, scale: 0.9 }
              : isFlat
                ? { rotateX: 0, rotateY: 0, scale: 1 }
                : { scale: 1 }
          }
          transition={{ duration: reduced ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Layer 1: Deep celestial plum-gold glow halo & orbit ring */}
          <motion.div
            className="hamper-layer hamper-layer--halo"
            animate={
              reduced
                ? undefined
                : isExploded
                  ? { z: -95, opacity: 0.95, scale: 1.08 }
                  : isFlat
                    ? { z: -20, opacity: 0.35, scale: 0.95 }
                    : { z: -55, opacity: 0.8, scale: 1 }
            }
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
          >
            <div className="hamper-layer__orbit" />
            <div className="hamper-layer__glow" />
          </motion.div>

          {/* Layer 2: Obsidian gilded double-bezel hamper base tray */}
          <motion.div
            className="hamper-layer hamper-layer--tray"
            animate={
              reduced
                ? undefined
                : isExploded
                  ? { z: -28, opacity: 1 }
                  : isFlat
                    ? { z: 0, opacity: 0.9 }
                    : { z: -12, opacity: 1 }
            }
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
          >
            <span className="hamper-layer__tray-label">YOUNOYA • CURATED HAMPER TRAY</span>
          </motion.div>

          {/* Layer 3: Primary heirloom centerpiece photo */}
          <motion.div
            className="hamper-layer hamper-layer--hero"
            animate={
              reduced
                ? undefined
                : isExploded
                  ? { z: 44, x: -18, y: -14, scale: 0.94 }
                  : isFlat
                    ? { z: 12, x: compSrc ? '-26%' : 0, y: 0, scale: compSrc ? 0.62 : 0.9 }
                    : { z: 24, x: 0, y: 0, scale: 1 }
            }
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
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
            <span className="hamper-layer__vignette" aria-hidden="true" />
            {isExploded && (
              <span className="hamper-layer__depth-tag">01 · Primary Heirloom</span>
            )}
          </motion.div>

          {/* Layer 4: Secondary companion floating 3D piece card */}
          {compSrc && !compError && (
            <motion.div
              className="hamper-layer hamper-layer--companion"
              animate={
                reduced
                  ? undefined
                  : isExploded
                    ? { z: 108, x: 26, y: 20, scale: 1.04 }
                    : isFlat
                      ? { z: 16, x: 0, y: 0, scale: 1.06 }
                      : { z: 62, x: 0, y: 0, scale: 1 }
              }
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <img
                src={compSrc}
                alt={companionItem?.name || 'Companion piece'}
                loading="lazy"
                onError={() => setCompError(true)}
              />
              <div className="hamper-layer__companion-meta">
                <span>02 · Companion</span>
                <strong>{companionItem?.priceLabel || 'Coming Soon'}</strong>
              </div>
            </motion.div>
          )}

          {/* Layer 5: Floating small 3D bevelled metadata blocks */}
          <motion.div
            className="hamper-layer hamper-layer--chip-top"
            animate={
              reduced
                ? undefined
                : isExploded
                  ? { z: 142, x: -24, y: -18 }
                  : isFlat
                    ? { z: 20, opacity: 0 }
                    : { z: 86, opacity: 1 }
            }
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <Sparkles size={12} aria-hidden="true" />
            <span>{signLabel}{dashaLabel ? ` × ${dashaLabel}` : ''}</span>
          </motion.div>

          {vastuDirection && (
            <motion.div
              className="hamper-layer hamper-layer--chip-vastu"
              animate={
                reduced
                  ? undefined
                  : isExploded
                    ? { z: 128, x: 18, y: -12 }
                    : isFlat
                      ? { z: 20, opacity: 0 }
                      : { z: 76, opacity: 1 }
              }
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              <Compass size={12} aria-hidden="true" />
              <span>Vastu · {vastuDirection}</span>
            </motion.div>
          )}

          {displayPrice && (
            <motion.div
              className="hamper-layer hamper-layer--chip-price"
              animate={
                reduced
                  ? undefined
                  : isExploded
                    ? { z: 152, x: -12, y: 12 }
                    : isFlat
                      ? { z: 20, opacity: 0 }
                      : { z: 92, opacity: 1 }
              }
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="tabular-nums">{displayPrice}</span>
            </motion.div>
          )}
        </motion.div>
      </div>

      {/* Interactive View Switcher */}
      <div className="hamper-stage__controls" role="tablist" aria-label="Hamper 3D view mode">
        {VIEW_MODES.map(({ id, label, icon: Icon }) => {
          const active = mode === id
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`hamper-stage__btn${active ? ' is-active' : ''}`}
              onClick={() => setMode(id)}
            >
              <Icon size={14} strokeWidth={1.7} aria-hidden="true" />
              <span>{label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
