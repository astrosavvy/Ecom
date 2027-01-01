import { ArrowLeft, Mail, RotateCcw } from 'lucide-react'
import type { BirthDashaOutcome } from '../../lib/dasha'
import type { Recipient } from './WhoStep'

export interface BirthResultPayload {
  recipient: Recipient
  outcome: BirthDashaOutcome
  name?: string
}

export interface ResultStepProps {
  recipient: Recipient
  outcome: BirthDashaOutcome
  name?: string
  onEditDetails: (focusTime?: boolean) => void
  onStartOver: () => void
  onContinue?: (payload: BirthResultPayload) => void
  headingId: string
}

const MONTH_YEAR_FORMAT = new Intl.DateTimeFormat('en-IN', {
  month: 'long',
  year: 'numeric',
})

function buildMailtoHref(outcome: BirthDashaOutcome): string {
  if (outcome.status === 'exact') {
    const subject = `Curate a Younoya box — ${outcome.maha} / ${outcome.antar}`
    const body = [
      'Hello Younoya,',
      '',
      `I'd love help curating a box for a ${outcome.maha} period (${outcome.antar} sub-period).`,
      '',
      'Thank you.',
    ].join('\n')
    return `mailto:support@younoya.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  if (outcome.status === 'maha-only') {
    const subject = `Curate a Younoya box — ${outcome.maha}`
    const body = [
      'Hello Younoya,',
      '',
      `I'd love help curating a box for a ${outcome.maha} period.`,
      '',
      'Thank you.',
    ].join('\n')
    return `mailto:support@younoya.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  return 'mailto:support@younoya.com'
}

export function ResultStep({
  recipient,
  outcome,
  name,
  onEditDetails,
  onStartOver,
  onContinue,
  headingId,
}: ResultStepProps) {
  const pronoun = recipient === 'self' ? "You're" : "They're"
  const mailtoHref = buildMailtoHref(outcome)

  if (outcome.status === 'needs-time') {
    return (
      <div className="flex flex-col gap-6 text-center min-w-0">
        <div className="flex flex-col items-center gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8A6A2F]">
            Step 3 of 3
          </p>
          <span
            aria-hidden="true"
            className="flex h-16 w-16 items-center justify-center rounded-full border border-[#D9AE63] bg-gradient-to-br from-[#FFF8E6] to-[#EED9A5] text-[#14213D] shadow-[0_8px_24px_rgba(217,174,99,0.25)]"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[#14213D]" />
          </span>
          <h2
            id={headingId}
            className="text-[clamp(1.6rem,4.8vw,2.05rem)] leading-[1.16] font-normal text-[#14213D]"
            style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
          >
            We need the birth time to tell which period is running.
          </h2>
          <p className="max-w-[34ch] text-[0.95rem] leading-[1.58] text-[#14213D]/78">
            The Moon moved between stars on that day, so adding the time lets us place the period accurately.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => onEditDetails(true)}
            className="inline-flex w-full min-h-12 items-center justify-center rounded-full border-0 bg-gradient-to-r from-[#F6E3B4] to-[#D9AE63] px-8 py-3 text-[1rem] font-semibold text-[#14213D] shadow-[0_8px_24px_rgba(217,174,99,0.28)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213D]"
          >
            Add birth time
          </button>
          <button
            type="button"
            onClick={onStartOver}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-solid border-[#14213D]/15 bg-transparent px-5 text-[0.92rem] font-medium text-[#14213D]/80 transition-colors hover:border-[#14213D]/30 hover:bg-[#14213D]/[0.04] hover:text-[#14213D] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213D]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
            <span>Start over</span>
          </button>
        </div>
      </div>
    )
  }

  const formattedAntarEnd =
    outcome.status === 'exact' &&
    outcome.antarEnds instanceof Date &&
    !Number.isNaN(outcome.antarEnds.getTime())
      ? MONTH_YEAR_FORMAT.format(outcome.antarEnds)
      : null

  const payload: BirthResultPayload = name
    ? { recipient, outcome, name }
    : { recipient, outcome }

  return (
    <div className="flex flex-col gap-6 text-center min-w-0">
      <div className="flex flex-col items-center gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8A6A2F]">
          Step 3 of 3
        </p>

        <div
          aria-hidden="true"
          className="relative flex h-20 w-20 items-center justify-center rounded-full border border-[#D9AE63] bg-gradient-to-br from-[#FFF9EB] via-[#F4DFAA] to-[#D9AE63] shadow-[0_10px_30px_rgba(217,174,99,0.32)]"
        >
          <span
            className="text-[1.5rem] font-semibold leading-none text-[#14213D]"
            style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
          >
            {outcome.maha.slice(0, 2)}
          </span>
        </div>

        <h2
          id={headingId}
          className="text-[clamp(1.75rem,5.2vw,2.3rem)] leading-[1.12] font-normal text-[#14213D]"
          style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
        >
          {pronoun} in a {outcome.maha} period
        </h2>

        {outcome.status === 'exact' && formattedAntarEnd ? (
          <p className="text-[1.02rem] font-medium text-[#14213D]/86">
            {outcome.antar} sub-period until {formattedAntarEnd}
          </p>
        ) : null}

        <div className="mt-1 w-full rounded-2xl border border-[#D9AE63]/45 bg-[#FFFFFF]/80 px-5 py-4 text-[0.95rem] leading-[1.58] text-[#14213D]/82">
          {`[PLACEHOLDER: astrologer's intention line for ${outcome.maha}; nine needed]`}
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <a
          href={mailtoHref}
          onClick={(e) => {
            if (onContinue) {
              e.preventDefault()
              onContinue(payload)
            }
          }}
          className="inline-flex w-full min-h-12 items-center justify-center gap-2 rounded-full border-0 bg-gradient-to-r from-[#F6E3B4] to-[#D9AE63] px-8 py-3 text-[1rem] font-semibold text-[#14213D] no-underline shadow-[0_8px_24px_rgba(217,174,99,0.28)] transition-transform duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213D]"
        >
          <Mail className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
          <span>Ask us to curate this box</span>
        </a>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onEditDetails(outcome.status === 'maha-only')}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-solid border-[#14213D]/15 bg-transparent px-4 text-[0.92rem] font-medium text-[#14213D]/80 transition-colors hover:border-[#14213D]/30 hover:bg-[#14213D]/[0.04] hover:text-[#14213D] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213D]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
            <span>{outcome.status === 'maha-only' ? 'Add birth time' : 'Edit details'}</span>
          </button>
          <button
            type="button"
            onClick={onStartOver}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-solid border-[#14213D]/15 bg-transparent px-4 text-[0.92rem] font-medium text-[#14213D]/80 transition-colors hover:border-[#14213D]/30 hover:bg-[#14213D]/[0.04] hover:text-[#14213D] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213D]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
            <span>Start over</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default ResultStep
