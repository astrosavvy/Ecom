import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

export interface HeaderProps {
  /** True once scroll passes the dawn horizon into the ivory screen. */
  isLight: boolean
  staticMode?: boolean
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function Header({ isLight, staticMode = false }: HeaderProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)
  const wasOpenRef = useRef(false)

  useEffect(() => {
    if (!open) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false
        triggerRef.current?.focus()
      }
      return
    }

    wasOpenRef.current = true
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtnRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      )
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement as HTMLElement | null
      if (event.shiftKey) {
        if (!active || active === first || !dialogRef.current.contains(active)) {
          event.preventDefault()
          last.focus()
        }
      } else {
        if (!active || active === last || !dialogRef.current.contains(active)) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [open])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: staticMode ? 'instant' : 'smooth' })
  }

  return (
    <>
      <header
        className={`yn-header${isLight ? ' is-light' : ''}`}
        aria-label="Younoya header"
      >
        <div className="yn-header__inner">
          <button
            type="button"
            className="yn-header__wordmark"
            onClick={scrollToTop}
            aria-label="Younoya, return to top"
          >
            Younoya
          </button>

          <button
            ref={triggerRef}
            type="button"
            className="yn-header__why"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={open}
          >
            Why astrology?
          </button>
        </div>
      </header>

      {open && (
        <div
          className="yn-dialog-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false)
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="yn-why-title"
            className="yn-dialog"
          >
            <div className="yn-dialog__head">
              <h2 id="yn-why-title" className="yn-dialog__title">
                Why astrology?
              </h2>
              <button
                ref={closeBtnRef}
                type="button"
                className="yn-dialog__close"
                onClick={() => setOpen(false)}
                aria-label="Close Why astrology dialog"
              >
                <X size={20} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>
            <p className="yn-dialog__body">
              [PLACEHOLDER: owner&rsquo;s 60&ndash;80 words]
            </p>
          </div>
        </div>
      )}
    </>
  )
}
