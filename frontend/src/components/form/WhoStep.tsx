import { ChevronRight, Gift, User } from 'lucide-react'

export type Recipient = 'self' | 'other'

export interface WhoStepProps {
  selected?: Recipient | null
  onSelect: (recipient: Recipient) => void
  headingId: string
}

const CHOICES: Array<{
  value: Recipient
  label: string
  description: string
  Icon: typeof User
}> = [
  {
    value: 'self',
    label: 'For me',
    description: 'Read your own current planetary period',
    Icon: User,
  },
  {
    value: 'other',
    label: 'For someone else',
    description: 'Read their sky, with their permission',
    Icon: Gift,
  },
]

export function WhoStep({ selected, onSelect, headingId }: WhoStepProps) {
  return (
    <div className="flex flex-col gap-6 min-w-0">
      <div className="flex flex-col gap-2 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8A6A2F]">
          Step 1 of 3
        </p>
        <h2
          id={headingId}
          className="text-[clamp(1.75rem,5vw,2.25rem)] leading-[1.12] font-normal text-[#14213D]"
          style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
        >
          Who is this gift for?
        </h2>
        <p className="text-[0.98rem] leading-[1.55] text-[#14213D]/75">
          Choose who we&apos;re reading the sky for.
        </p>
      </div>

      <div className="flex flex-col gap-3 min-w-0" role="group" aria-label="Gift recipient">
        {CHOICES.map(({ value, label, description, Icon }) => {
          const isSelected = selected === value
          return (
            <button
              key={value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(value)}
              className={[
                'group flex w-full min-h-[76px] items-center gap-4 rounded-2xl border border-solid px-5 py-4 text-left transition-all duration-200 cursor-pointer',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213D]',
                isSelected
                  ? 'border-[#B8893A] bg-[#F5EBCE] shadow-[0_6px_20px_rgba(20,33,61,0.08)]'
                  : 'border-[#14213D]/15 bg-[#FFFFFF]/70 hover:border-[#D9AE63] hover:bg-[#FFFFFF]',
              ].join(' ')}
            >
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D9AE63]/55 bg-[#FBF7EC] text-[#14213D]"
                aria-hidden="true"
              >
                <Icon className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span
                  className="text-[1.2rem] font-semibold leading-tight text-[#14213D]"
                  style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
                >
                  {label}
                </span>
                <span className="text-[0.9rem] leading-snug text-[#14213D]/72">
                  {description}
                </span>
              </span>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-[#8A6A2F] transition-transform duration-200 group-hover:translate-x-0.5"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default WhoStep
