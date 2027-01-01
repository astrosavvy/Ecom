import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { Planet } from '../../lib/dasha'

export interface CalloutAnchor {
  x: number
  y: number
}

export interface ScreenHowProps {
  activePlanet: Planet
  isExample: boolean
  staticMode: boolean
  calloutAnchors?: CalloutAnchor[] | null
  fallback?: React.ReactNode
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

const CALLOUTS = [
  'Birth details: date, time and place',
  'Your chart: where the Moon stood',
  'Current dasha: the planetary period running now',
] as const

const DEFAULT_DESKTOP_STARTS: CalloutAnchor[] = [
  { x: 42, y: 26 },
  { x: 42, y: 34 },
  { x: 42, y: 42 },
]

const DEFAULT_DESKTOP_TARGETS: CalloutAnchor[] = [
  { x: 63, y: 28 },
  { x: 59, y: 41 },
  { x: 63, y: 54 },
]

function orderNonCrossing(points: CalloutAnchor[]): CalloutAnchor[] {
  return points
    .slice(0, 3)
    .map((pt) => ({
      x: Math.max(50, Math.min(82, pt.x)),
      y: Math.max(18, Math.min(64, pt.y)),
    }))
    .sort((a, b) => a.y - b.y)
}

export default function ScreenHow({
  activePlanet,
  isExample,
  staticMode,
  calloutAnchors,
  fallback,
}: ScreenHowProps) {
  const sectionRef = useRef<HTMLElement | null>(null)
  const itemRefs = useRef<Array<HTMLLIElement | null>>([null, null, null])
  const [desktopStarts, setDesktopStarts] = useState<CalloutAnchor[]>(DEFAULT_DESKTOP_STARTS)

  useEffect(() => {
    const measure = () => {
      const section = sectionRef.current
      if (!section) return
      const sRect = section.getBoundingClientRect()
      if (sRect.width === 0 || sRect.height === 0) return

      const next: CalloutAnchor[] = []
      for (let i = 0; i < 3; i += 1) {
        const el = itemRefs.current[i]
        if (!el) return
        const r = el.getBoundingClientRect()
        next.push({
          x: ((r.right - sRect.left) / sRect.width) * 100,
          y: ((r.top + r.height / 2 - sRect.top) / sRect.height) * 100,
        })
      }
      setDesktopStarts(next)
    }

    measure()
    const section = sectionRef.current
    if (!section) return
    const observer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
    observer?.observe(section)
    window.addEventListener('resize', measure)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  const desktopTargets =
    calloutAnchors && calloutAnchors.length >= 3
      ? orderNonCrossing(calloutAnchors)
      : DEFAULT_DESKTOP_TARGETS

  return (
    <section
      ref={sectionRef}
      id="screen-how"
      className="yn-screen yn-screen--how"
      aria-labelledby="how-heading"
    >
      {/* Desktop 1px gold callout connector lines: start flush at each callout's right edge,
          ordered ascending in y so lines never cross each other or text */}
      <svg
        className="yn-connectors yn-connectors--desktop"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {desktopTargets.map((target, index) => {
          const start = desktopStarts[index] ?? DEFAULT_DESKTOP_STARTS[index]
          const startX = Math.min(48, Math.max(22, start.x + 1.1))
          const startY = start.y
          const elbowX = startX + 3.2
          const endX = Math.max(elbowX + 4, Math.min(82, target.x))
          const endY = target.y
          const d = `M ${startX.toFixed(2)} ${startY.toFixed(2)} L ${elbowX.toFixed(2)} ${startY.toFixed(2)} L ${endX.toFixed(2)} ${endY.toFixed(2)}`
          return (
            <g key={index}>
              <path
                d={d}
                fill="none"
                stroke="#D9AE63"
                strokeWidth="1"
                strokeOpacity="0.72"
                vectorEffect="non-scaling-stroke"
              />
              <circle cx={startX} cy={startY} r="0.34" fill="#D9AE63" opacity="0.92" />
              <circle cx={endX} cy={endY} r="0.42" fill="#F6E3B4" opacity="0.96" />
            </g>
          )
        })}
      </svg>

      <div className="yn-screen__grid yn-screen__grid--how">
        <motion.div
          className="yn-copy yn-copy--how"
          initial={staticMode ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={staticMode ? { duration: 0 } : { duration: 0.6, ease: EASE }}
        >
          <h2 id="how-heading" className="yn-h2 yn-h2--cream">
            Read from the moment of birth
          </h2>

          <ol className="yn-callouts" aria-label="How the reading works">
            {CALLOUTS.map((label, index) => (
              <li
                key={label}
                ref={(node) => {
                  itemRefs.current[index] = node
                }}
                className="yn-callout"
              >
                <span className="yn-callout__index" aria-hidden="true">
                  0{index + 1}
                </span>
                <span className="yn-callout__rule" aria-hidden="true" />
                <span className="yn-callout__text">{label}</span>
              </li>
            ))}
          </ol>

          <div
            className="yn-planet-pill"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            <span className="yn-planet-pill__dot" aria-hidden="true" />
            {isExample && (
              <>
                <span className="yn-planet-pill__tag">Example</span>
                <span className="yn-planet-pill__sep" aria-hidden="true">
                  &middot;
                </span>
              </>
            )}
            <span className="yn-planet-pill__name">{activePlanet}</span>
          </div>
        </motion.div>

        {/* Mobile/tablet in-flow 1px gold connector fan strictly BELOW the planet pill —
            mathematically impossible to cross any callout text or pill */}
        <div className="yn-mobile-connectors" aria-hidden="true">
          <svg
            viewBox="0 0 240 56"
            className="yn-mobile-connectors__svg"
            preserveAspectRatio="xMidYMin meet"
          >
            <line x1="94" y1="2" x2="48" y2="50" stroke="#D9AE63" strokeWidth="1" strokeOpacity="0.65" />
            <line x1="120" y1="2" x2="120" y2="50" stroke="#D9AE63" strokeWidth="1" strokeOpacity="0.65" />
            <line x1="146" y1="2" x2="192" y2="50" stroke="#D9AE63" strokeWidth="1" strokeOpacity="0.65" />
            <circle cx="94" cy="2" r="2.2" fill="#D9AE63" opacity="0.88" />
            <circle cx="120" cy="2" r="2.2" fill="#D9AE63" opacity="0.88" />
            <circle cx="146" cy="2" r="2.2" fill="#D9AE63" opacity="0.88" />
            <circle cx="48" cy="50" r="2.6" fill="#F6E3B4" opacity="0.95" />
            <circle cx="120" cy="50" r="2.6" fill="#F6E3B4" opacity="0.95" />
            <circle cx="192" cy="50" r="2.6" fill="#F6E3B4" opacity="0.95" />
          </svg>
        </div>

        <div className="yn-stage yn-stage--how" aria-hidden="true">
          {fallback}
        </div>
      </div>
    </section>
  )
}
