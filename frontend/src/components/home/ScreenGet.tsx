import { forwardRef } from 'react'
import { motion } from 'framer-motion'
import { FileText, Gem, Hand } from 'lucide-react'

export interface ScreenGetProps {
  onBegin: () => void
  staticMode: boolean
  fallback?: React.ReactNode
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

export const GET_SYMBOLS = [
  { Icon: Gem, label: 'Keepsake' },
  { Icon: FileText, label: 'Intention card' },
  { Icon: Hand, label: 'How to use' },
] as const

export function ScreenGetNotes() {
  return (
    <div className="yn-get-meta">
      <div className="yn-get-meta__inner">
        <ul className="yn-legend" aria-label="Included symbols">
          {GET_SYMBOLS.map(({ Icon, label }) => (
            <li key={label} className="yn-legend__item">
              <span className="yn-legend__icon" aria-hidden="true">
                <Icon size={15} strokeWidth={1.6} />
              </span>
              <span>{label}</span>
            </li>
          ))}
        </ul>

        <p className="yn-disclaimer">
          YOUNOYA products are thoughtfully curated for their craftsmanship, traditional symbolism and capacity to inspire reflection and intentional everyday rituals. Their symbolic associations do not guarantee health, emotional, financial or other outcomes.
        </p>
      </div>
    </div>
  )
}

const ScreenGet = forwardRef<HTMLButtonElement, ScreenGetProps>(function ScreenGet(
  { onBegin, staticMode, fallback },
  beginBtnRef,
) {
  return (
    <section
      id="screen-get"
      className="yn-screen yn-screen--get"
      aria-labelledby="get-heading"
    >
      <div className="yn-screen__grid yn-screen__grid--get">
        <motion.div
          className="yn-copy yn-copy--get"
          initial={staticMode ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={staticMode ? { duration: 0 } : { duration: 0.6, ease: EASE }}
        >
          <h2 id="get-heading" className="yn-h2 yn-h2--ink">
            A gift for the phase you&rsquo;re in
          </h2>
          <p className="yn-body yn-body--ink">
            A signature box with a keepsake chosen for the chart, an intention card and a note on how to use it.
          </p>

          <div className="yn-actions">
            <button
              ref={beginBtnRef}
              type="button"
              className="yn-btn-primary"
              onClick={onBegin}
            >
              Begin with birth details
            </button>
          </div>
        </motion.div>

        <div className="yn-stage yn-stage--get" aria-hidden="true">
          {fallback}
        </div>
      </div>
    </section>
  )
})

export default ScreenGet
