import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { calculateBirthDasha, type BirthDashaOutcome } from '../../lib/dasha'
import { WhoStep, type Recipient } from './WhoStep'
import { DetailsStep, type DetailsFormValues } from './DetailsStep'
import { ResultStep, type BirthResultPayload } from './ResultStep'

export type { BirthResultPayload }

export interface BirthSheetProps {
  open: boolean
  onClose: () => void
  onResult?: (payload: BirthResultPayload) => void
  onContinue?: (payload: BirthResultPayload) => void
}

type Step = 1 | 2 | 3

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1]

const EMPTY_FORM_VALUES: DetailsFormValues = {
  name: '',
  date: '',
  time: '',
  timeUnknown: false,
  place: null,
  placeQuery: '',
  consent: false,
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => {
      if (el.hasAttribute('disabled')) return false
      if (el.getAttribute('aria-hidden') === 'true') return false
      return el.getClientRects().length > 0
    },
  )
}

export function BirthSheet({ open, onClose, onResult, onContinue }: BirthSheetProps) {
  const prefersReducedMotion = useReducedMotion()
  const headingId = useId()
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const wasOpenRef = useRef(false)
  const prevBodyOverflowRef = useRef<string>('')

  const [step, setStep] = useState<Step>(1)
  const [recipient, setRecipient] = useState<Recipient>('self')
  const [recipientChosen, setRecipientChosen] = useState(false)
  const [formValues, setFormValues] = useState<DetailsFormValues>(EMPTY_FORM_VALUES)
  const [outcome, setOutcome] = useState<BirthDashaOutcome | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [focusTime, setFocusTime] = useState(false)
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : false,
  )

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const mq = window.matchMedia('(min-width: 768px)')
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches)
    setIsDesktop(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const resetAllState = useCallback(() => {
    setStep(1)
    setRecipient('self')
    setRecipientChosen(false)
    setFormValues(EMPTY_FORM_VALUES)
    setOutcome(null)
    setSubmitError(null)
    setFocusTime(false)
  }, [])

  // Manage body scroll lock, focus capture on open, and focus restoration on close.
  useEffect(() => {
    if (typeof document === 'undefined') return undefined

    if (open && !wasOpenRef.current) {
      wasOpenRef.current = true
      triggerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      prevBodyOverflowRef.current = document.body.style.overflow
      document.body.style.overflow = 'hidden'

      const focusTimer = window.setTimeout(() => {
        const container = dialogRef.current
        if (!container) return
        const focusables = getFocusableElements(container)
        if (focusables.length > 0) {
          focusables[0].focus()
        } else {
          container.focus()
        }
      }, 40)

      return () => {
        window.clearTimeout(focusTimer)
      }
    }

    if (!open && wasOpenRef.current) {
      wasOpenRef.current = false
      document.body.style.overflow = prevBodyOverflowRef.current
      const trigger = triggerRef.current
      triggerRef.current = null
      if (trigger && trigger.isConnected) {
        window.setTimeout(() => {
          trigger.focus()
        }, 0)
      }
    }

    return undefined
  }, [open])

  // Ensure body scroll is always restored if unmounted while open.
  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined' && wasOpenRef.current) {
        document.body.style.overflow = prevBodyOverflowRef.current
        wasOpenRef.current = false
      }
    }
  }, [])

  // Focus first control inside step panel on step changes (after mount).
  useEffect(() => {
    if (!open || step === 1) return
    const container = dialogRef.current
    if (!container) return
    if (step === 2 && focusTime) return
    const id = window.setTimeout(() => {
      const heading = container.querySelector<HTMLElement>(`#${CSS.escape(headingId)}`)
      if (heading) {
        heading.setAttribute('tabindex', '-1')
        heading.focus({ preventScroll: true })
      }
    }, 50)
    return () => window.clearTimeout(id)
  }, [step, open, focusTime, headingId])

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
      return
    }

    if (event.key !== 'Tab') return
    const container = dialogRef.current
    if (!container) return
    const focusables = getFocusableElements(container)
    if (focusables.length === 0) {
      event.preventDefault()
      container.focus()
      return
    }

    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    const active = document.activeElement

    if (event.shiftKey) {
      if (active === first || !container.contains(active)) {
        event.preventDefault()
        last.focus()
      }
    } else if (active === last || !container.contains(active)) {
      event.preventDefault()
      first.focus()
    }
  }

  const handleBackdropClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

  const handleSelectRecipient = (next: Recipient) => {
    setRecipient(next)
    setRecipientChosen(true)
    setFocusTime(false)
    setStep(2)
  }

  const handleDetailsSubmit = (values: DetailsFormValues) => {
    if (!values.place) return
    setFormValues(values)
    setSubmitError(null)
    setFocusTime(false)

    let nextOutcome: BirthDashaOutcome
    try {
      nextOutcome = calculateBirthDasha({
        date: values.date,
        time: values.timeUnknown ? undefined : values.time,
        timeUnknown: values.timeUnknown,
        timezone: values.place.timezone,
      })
    } catch {
      setSubmitError('We could not calculate from those details. Choose another nearby city and try again.')
      return
    }

    setOutcome(nextOutcome)
    setStep(3)

    if (nextOutcome.status === 'exact' || nextOutcome.status === 'maha-only') {
      const payload: BirthResultPayload = values.name
        ? { recipient, outcome: nextOutcome, name: values.name }
        : { recipient, outcome: nextOutcome }
      onResult?.(payload)
    }
  }

  const handleEditDetails = (shouldFocusTime = false) => {
    if (shouldFocusTime) {
      setFormValues((prev) => ({ ...prev, timeUnknown: false }))
      setFocusTime(true)
    } else {
      setFocusTime(false)
    }
    setStep(2)
  }

  if (typeof document === 'undefined') return null

  const stepMotion = prefersReducedMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.12 },
      }
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -8 },
        transition: { duration: 0.24, ease: EASE_OUT },
      }

  const panelMotion = prefersReducedMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.15 },
      }
    : isDesktop
      ? {
          initial: { opacity: 0, y: 18, scale: 0.98 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, y: 12, scale: 0.98 },
          transition: { duration: 0.26, ease: EASE_OUT },
        }
      : {
          initial: { y: '100%' },
          animate: { y: 0 },
          exit: { y: '100%' },
          transition: { duration: 0.3, ease: EASE_OUT },
        }

  return createPortal(
    <AnimatePresence onExitComplete={resetAllState}>
      {open ? (
        <motion.div
          key="birth-sheet-backdrop"
          data-lenis-prevent
          onClick={handleBackdropClick}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.12 : 0.22 }}
          className="fixed inset-0 z-[900] flex items-end justify-center bg-[#070D24]/70 backdrop-blur-[4px] md:items-center md:p-6"
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            tabIndex={-1}
            data-lenis-prevent
            onKeyDown={handleDialogKeyDown}
            initial={panelMotion.initial}
            animate={panelMotion.animate}
            exit={panelMotion.exit}
            transition={panelMotion.transition}
            style={{ fontFamily: "'Mukta', -apple-system, sans-serif" }}
            className="relative flex w-full max-w-lg max-h-[92dvh] flex-col overflow-hidden rounded-t-3xl bg-[#FBF7EC] text-[#14213D] shadow-[0_24px_64px_rgba(7,13,36,0.45)] md:max-h-[90dvh] md:rounded-3xl"
          >
            {/* Top drag handle (mobile) + step dots + close button */}
            <div className="relative flex shrink-0 items-center justify-between px-5 pt-3 pb-1 md:px-7 md:pt-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-[#14213D]/18 md:hidden"
              />
              <div className="flex items-center gap-1.5 pt-2 md:pt-0" aria-hidden="true">
                {([1, 2, 3] as Step[]).map((idx) => (
                  <span
                    key={idx}
                    className={[
                      'h-1.5 rounded-full transition-all duration-200',
                      step === idx
                        ? 'w-6 bg-[#D9AE63]'
                        : idx < step
                          ? 'w-2 bg-[#14213D]/45'
                          : 'w-2 bg-[#14213D]/15',
                    ].join(' ')}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-11 w-11 -mr-2 items-center justify-center rounded-full border border-solid border-[#14213D]/15 bg-transparent text-[#14213D]/75 transition-colors hover:border-[#14213D]/30 hover:bg-[#14213D]/[0.05] hover:text-[#14213D] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213D]"
              >
                <X className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable step content */}
            <div
              data-lenis-prevent
              className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-5 pt-2 pb-[max(2rem,env(safe-area-inset-bottom))] md:px-7 md:pb-8"
            >
              <AnimatePresence mode="wait" initial={false}>
                {step === 1 ? (
                  <motion.div key="step-who" {...stepMotion}>
                    <WhoStep
                      selected={recipientChosen ? recipient : null}
                      onSelect={handleSelectRecipient}
                      headingId={headingId}
                    />
                  </motion.div>
                ) : step === 2 ? (
                  <motion.div key={`step-details-${recipient}`} {...stepMotion}>
                    <DetailsStep
                      recipient={recipient}
                      initialValues={formValues}
                      focusTimeOnMount={focusTime}
                      submitError={submitError}
                      onBack={() => {
                        setSubmitError(null)
                        setFocusTime(false)
                        setStep(1)
                      }}
                      onSubmit={handleDetailsSubmit}
                      headingId={headingId}
                    />
                  </motion.div>
                ) : outcome ? (
                  <motion.div key="step-result" {...stepMotion}>
                    <ResultStep
                      recipient={recipient}
                      outcome={outcome}
                      name={formValues.name || undefined}
                      onEditDetails={handleEditDetails}
                      onStartOver={() => {
                        resetAllState()
                      }}
                      onContinue={onContinue}
                      headingId={headingId}
                    />
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}

export default BirthSheet
