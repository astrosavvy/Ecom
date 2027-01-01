import { motion } from 'framer-motion'
import { ChevronDown, Shuffle } from 'lucide-react'

export interface ScreenWhoProps {
  onShuffle: () => void
  staticMode: boolean
  fallback?: React.ReactNode
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

export default function ScreenWho({ onShuffle, staticMode, fallback }: ScreenWhoProps) {
  const scrollToHow = () => {
    const target = document.getElementById('screen-how')
    if (!target) return
    target.scrollIntoView({ behavior: staticMode ? 'instant' : 'smooth', block: 'start' })
  }

  return (
    <section
      id="screen-who"
      className="yn-screen yn-screen--who"
      aria-labelledby="who-heading"
    >
      <div className="yn-screen__grid">
        <motion.div
          className="yn-copy yn-copy--who"
          initial={staticMode ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={staticMode ? { duration: 0 } : { duration: 0.6, ease: EASE }}
        >
          <h1 id="who-heading" className="yn-h1">
            YOUNOYA
          </h1>
          <p className="yn-kicker">Astrology-led gifting</p>
          <p className="yn-body yn-body--cream">
            You choose who it&rsquo;s for. Their sky helps set the intention.
          </p>
          <div className="yn-actions">
            <button
              type="button"
              className="yn-btn-ghost"
              onClick={onShuffle}
            >
              <Shuffle size={16} strokeWidth={1.6} aria-hidden="true" />
              <span>Shuffle the deck</span>
            </button>
          </div>
        </motion.div>

        <div className="yn-stage" aria-hidden="true">
          {fallback}
        </div>
      </div>

      <button
        type="button"
        className={`yn-scroll-cue${staticMode ? ' is-static' : ''}`}
        onClick={scrollToHow}
        aria-label="Scroll to see how"
      >
        <span>Scroll to see how</span>
        <ChevronDown
          size={18}
          strokeWidth={1.5}
          className="yn-scroll-cue__icon"
          aria-hidden="true"
        />
      </button>
    </section>
  )
}
