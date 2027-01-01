import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { ArrowLeft, Loader2, MapPin, ShieldCheck, X } from 'lucide-react'
import { searchPlaces, type PlaceOption } from '../../lib/places'
import type { Recipient } from './WhoStep'

export interface DetailsFormValues {
  name: string
  date: string
  time: string
  timeUnknown: boolean
  place: PlaceOption | null
  placeQuery: string
  consent: boolean
}

export interface DetailsStepProps {
  recipient: Recipient
  initialValues: DetailsFormValues
  focusTimeOnMount?: boolean
  submitError?: string | null
  onBack: () => void
  onSubmit: (values: DetailsFormValues) => void
  headingId: string
}

interface FieldErrors {
  date?: string
  time?: string
  place?: string
  consent?: string
}

const MIN_DATE = '1900-01-01'
const DATE_ERROR = 'Enter a date between 1900 and today.'
const PLACE_REQUIRED_ERROR = 'Choose a place from the list.'
const PLACE_SEARCH_ERROR = "Place search isn't responding. Try again."
const CONSENT_LABEL = 'I have their permission to share these details'
const PRIVACY_NOTE =
  "Your chart is calculated on this device. We don't save your birth details. The place you search is sent to our map service."

const SEARCH_DEBOUNCE_MS = 300
const SEARCH_TIMEOUT_MS = 10_000
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function getLocalTodayIso(): string {
  const now = new Date()
  const year = String(now.getFullYear())
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function isValidBirthDate(value: string, maxDate: string): boolean {
  if (!DATE_PATTERN.test(value)) return false
  if (value < MIN_DATE || value > maxDate) return false
  const [y, m, d] = value.split('-').map(Number)
  const check = new Date(y, m - 1, d)
  return (
    check.getFullYear() === y &&
    check.getMonth() === m - 1 &&
    check.getDate() === d
  )
}

export function DetailsStep({
  recipient,
  initialValues,
  focusTimeOnMount = false,
  submitError = null,
  onBack,
  onSubmit,
  headingId,
}: DetailsStepProps) {
  const isSelf = recipient === 'self'
  const maxDate = useMemo(() => getLocalTodayIso(), [])

  const [name, setName] = useState(initialValues.name)
  const [date, setDate] = useState(initialValues.date)
  const [time, setTime] = useState(initialValues.time)
  const [timeUnknown, setTimeUnknown] = useState(initialValues.timeUnknown)
  const [place, setPlace] = useState<PlaceOption | null>(initialValues.place)
  const [placeQuery, setPlaceQuery] = useState(initialValues.placeQuery)
  const [consent, setConsent] = useState(initialValues.consent)

  const [options, setOptions] = useState<PlaceOption[]>([])
  const [listboxOpen, setListboxOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [hasSearchedQuery, setHasSearchedQuery] = useState(false)

  const [errors, setErrors] = useState<FieldErrors>({})

  const nameId = useId()
  const dateId = useId()
  const dateErrorId = useId()
  const timeId = useId()
  const timeErrorId = useId()
  const unknownTimeId = useId()
  const placeInputId = useId()
  const placeErrorId = useId()
  const listboxId = useId()
  const consentId = useId()
  const consentErrorId = useId()

  const timeInputRef = useRef<HTMLInputElement | null>(null)
  const placeInputRef = useRef<HTMLInputElement | null>(null)
  const comboboxContainerRef = useRef<HTMLDivElement | null>(null)
  const debounceTimerRef = useRef<number | null>(null)
  const requestAbortRef = useRef<AbortController | null>(null)
  const timeoutTimerRef = useRef<number | null>(null)
  const suppressSearchRef = useRef(false)

  useEffect(() => {
    if (focusTimeOnMount && !timeUnknown) {
      const id = window.setTimeout(() => {
        timeInputRef.current?.focus()
      }, 60)
      return () => window.clearTimeout(id)
    }
    return undefined
  }, [focusTimeOnMount, timeUnknown])

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        comboboxContainerRef.current &&
        !comboboxContainerRef.current.contains(event.target as Node)
      ) {
        setListboxOpen(false)
        setActiveIndex(-1)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) window.clearTimeout(debounceTimerRef.current)
      if (timeoutTimerRef.current !== null) window.clearTimeout(timeoutTimerRef.current)
      requestAbortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (suppressSearchRef.current) {
      suppressSearchRef.current = false
      return
    }

    const trimmed = placeQuery.trim()

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    if (timeoutTimerRef.current !== null) {
      window.clearTimeout(timeoutTimerRef.current)
      timeoutTimerRef.current = null
    }
    requestAbortRef.current?.abort()
    requestAbortRef.current = null

    if (place && place.label === placeQuery) {
      setIsSearching(false)
      setSearchError(null)
      return
    }

    if (trimmed.length < 3) {
      setOptions([])
      setIsSearching(false)
      setSearchError(null)
      setHasSearchedQuery(false)
      setListboxOpen(false)
      setActiveIndex(-1)
      return
    }

    setIsSearching(true)
    setSearchError(null)
    setHasSearchedQuery(false)

    debounceTimerRef.current = window.setTimeout(() => {
      const controller = new AbortController()
      requestAbortRef.current = controller
      let timedOut = false

      timeoutTimerRef.current = window.setTimeout(() => {
        timedOut = true
        controller.abort()
      }, SEARCH_TIMEOUT_MS)

      searchPlaces(trimmed, controller.signal)
        .then((results) => {
          if (controller.signal.aborted) return
          const list = Array.isArray(results) ? results : []
          setOptions(list)
          setHasSearchedQuery(true)
          setSearchError(null)
          setListboxOpen(true)
          setActiveIndex(list.length > 0 ? 0 : -1)
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted && !timedOut) return
          const isAbort =
            !timedOut &&
            err instanceof DOMException &&
            err.name === 'AbortError'
          if (isAbort) return
          setOptions([])
          setHasSearchedQuery(true)
          setSearchError(PLACE_SEARCH_ERROR)
          setListboxOpen(false)
          setActiveIndex(-1)
        })
        .finally(() => {
          if (timeoutTimerRef.current !== null) {
            window.clearTimeout(timeoutTimerRef.current)
            timeoutTimerRef.current = null
          }
          if (requestAbortRef.current === controller) {
            requestAbortRef.current = null
            setIsSearching(false)
          }
        })
    }, SEARCH_DEBOUNCE_MS)

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }
      if (timeoutTimerRef.current !== null) {
        window.clearTimeout(timeoutTimerRef.current)
        timeoutTimerRef.current = null
      }
      requestAbortRef.current?.abort()
    }
  }, [placeQuery, place])

  const selectOption = (option: PlaceOption) => {
    suppressSearchRef.current = true
    requestAbortRef.current?.abort()
    requestAbortRef.current = null
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    if (timeoutTimerRef.current !== null) {
      window.clearTimeout(timeoutTimerRef.current)
      timeoutTimerRef.current = null
    }
    setPlace(option)
    setPlaceQuery(option.label)
    setOptions([])
    setIsSearching(false)
    setSearchError(null)
    setHasSearchedQuery(false)
    setListboxOpen(false)
    setActiveIndex(-1)
    setErrors((prev) => ({ ...prev, place: undefined }))
  }

  const clearPlace = () => {
    setPlace(null)
    setPlaceQuery('')
    setOptions([])
    setIsSearching(false)
    setSearchError(null)
    setHasSearchedQuery(false)
    setListboxOpen(false)
    setActiveIndex(-1)
    placeInputRef.current?.focus()
  }

  const handlePlaceKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      if (options.length > 0) {
        event.preventDefault()
        setListboxOpen(true)
        setActiveIndex((prev) => (prev < options.length - 1 ? prev + 1 : 0))
      }
      return
    }
    if (event.key === 'ArrowUp') {
      if (options.length > 0) {
        event.preventDefault()
        setListboxOpen(true)
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : options.length - 1))
      }
      return
    }
    if (event.key === 'Enter' && listboxOpen && options.length > 0) {
      event.preventDefault()
      const idx = activeIndex >= 0 ? activeIndex : 0
      const chosen = options[idx]
      if (chosen) selectOption(chosen)
      return
    }
    if (event.key === 'Escape' && listboxOpen) {
      event.preventDefault()
      event.stopPropagation()
      setListboxOpen(false)
      setActiveIndex(-1)
    }
  }

  const handleUnknownToggle = (checked: boolean) => {
    setTimeUnknown(checked)
    if (checked) {
      setTime('')
      setErrors((prev) => ({ ...prev, time: undefined }))
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: FieldErrors = {}

    if (!isValidBirthDate(date, maxDate)) {
      nextErrors.date = DATE_ERROR
    }
    if (!timeUnknown && !TIME_PATTERN.test(time)) {
      nextErrors.time = "Enter the birth time, or select \"I don't know the time\"."
    }
    if (!place) {
      nextErrors.place = PLACE_REQUIRED_ERROR
    }
    if (!isSelf && !consent) {
      nextErrors.consent = 'Confirm you have their permission to continue.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    onSubmit({
      name: name.trim(),
      date,
      time: timeUnknown ? '' : time,
      timeUnknown,
      place,
      placeQuery: place ? place.label : placeQuery,
      consent: isSelf ? true : consent,
    })
  }

  const inputBaseClass = [
    'w-full min-w-0 max-w-full min-h-12 rounded-xl border border-solid bg-[#FFFFFF] px-4 py-2.5 text-[1rem] text-[#14213D] placeholder:text-[#14213D]/45 transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#14213D]',
  ].join(' ')

  const optionElementId = (index: number) => `${listboxId}-option-${index}`

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      autoComplete="off"
      className="flex flex-col gap-5 min-w-0"
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-0 bg-transparent px-3 -ml-2 text-[0.95rem] font-medium text-[#14213D]/80 transition-colors hover:bg-[#14213D]/[0.05] hover:text-[#14213D] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213D]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            <span>Back</span>
          </button>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8A6A2F]">
            Step 2 of 3
          </span>
        </div>
        <h2
          id={headingId}
          className="text-[clamp(1.7rem,5vw,2.15rem)] leading-[1.12] font-normal text-[#14213D]"
          style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
        >
          {isSelf ? 'Your birth details' : 'Their birth details'}
        </h2>
      </div>

      {/* Name (optional) */}
      <div className="flex flex-col gap-1.5 min-w-0">
        <label htmlFor={nameId} className="text-[0.92rem] font-semibold text-[#14213D]">
          {isSelf ? 'Your name' : 'Their name'}{' '}
          <span className="font-normal text-[#14213D]/60">(optional)</span>
        </label>
        <input
          id={nameId}
          name="birth_display_name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          placeholder={isSelf ? 'e.g. Aarav' : 'e.g. Meera'}
          className={`${inputBaseClass} border-[#14213D]/20 hover:border-[#14213D]/35`}
        />
      </div>

      {/* Date of birth */}
      <div className="flex flex-col gap-1.5 min-w-0">
        <label htmlFor={dateId} className="text-[0.92rem] font-semibold text-[#14213D]">
          Date of birth
        </label>
        <input
          id={dateId}
          name="birth_date"
          type="date"
          min={MIN_DATE}
          max={maxDate}
          value={date}
          onChange={(e) => {
            setDate(e.target.value)
            if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }))
          }}
          autoComplete="off"
          required
          aria-invalid={Boolean(errors.date)}
          aria-describedby={errors.date ? dateErrorId : undefined}
          className={[
            inputBaseClass,
            errors.date
              ? 'border-[#9B1C1C] bg-[#FFF8F8]'
              : 'border-[#14213D]/20 hover:border-[#14213D]/35',
          ].join(' ')}
        />
        {errors.date ? (
          <p id={dateErrorId} role="alert" className="text-[0.875rem] font-medium text-[#9B1C1C]">
            {errors.date}
          </p>
        ) : null}
      </div>

      {/* Time of birth + unknown toggle */}
      <div className="flex flex-col gap-1.5 min-w-0">
        <label htmlFor={timeId} className="text-[0.92rem] font-semibold text-[#14213D]">
          Time of birth
        </label>
        <input
          ref={timeInputRef}
          id={timeId}
          name="birth_time"
          type="time"
          value={time}
          disabled={timeUnknown}
          onChange={(e) => {
            setTime(e.target.value)
            if (errors.time) setErrors((prev) => ({ ...prev, time: undefined }))
          }}
          autoComplete="off"
          aria-invalid={Boolean(errors.time)}
          aria-describedby={errors.time ? timeErrorId : undefined}
          className={[
            inputBaseClass,
            timeUnknown
              ? 'border-[#14213D]/12 bg-[#14213D]/[0.05] text-[#14213D]/45 cursor-not-allowed'
              : errors.time
                ? 'border-[#9B1C1C] bg-[#FFF8F8]'
                : 'border-[#14213D]/20 hover:border-[#14213D]/35',
          ].join(' ')}
        />
        <label
          htmlFor={unknownTimeId}
          className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-3 pr-2 text-[0.92rem] text-[#14213D]/85 select-none"
        >
          <span className="flex h-11 w-11 -ml-2.5 shrink-0 items-center justify-center">
            <input
              id={unknownTimeId}
              type="checkbox"
              checked={timeUnknown}
              onChange={(e) => handleUnknownToggle(e.target.checked)}
              className="h-5 w-5 cursor-pointer rounded border-[#14213D]/35 accent-[#14213D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213D]"
            />
          </span>
          <span className="-ml-2">I don&apos;t know the time</span>
        </label>
        {errors.time ? (
          <p id={timeErrorId} role="alert" className="text-[0.875rem] font-medium text-[#9B1C1C]">
            {errors.time}
          </p>
        ) : null}
      </div>

      {/* Place of birth combobox */}
      <div ref={comboboxContainerRef} className="relative flex flex-col gap-1.5 min-w-0">
        <label htmlFor={placeInputId} className="text-[0.92rem] font-semibold text-[#14213D]">
          Place of birth
        </label>
        <div className="relative flex items-center min-w-0">
          <MapPin
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#8A6A2F]"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <input
            ref={placeInputRef}
            id={placeInputId}
            name="birth_place"
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={listboxOpen}
            aria-controls={listboxId}
            aria-activedescendant={
              listboxOpen && activeIndex >= 0 ? optionElementId(activeIndex) : undefined
            }
            aria-invalid={Boolean(errors.place || searchError)}
            aria-describedby={
              errors.place || searchError ? placeErrorId : undefined
            }
            value={placeQuery}
            onChange={(e) => {
              const nextValue = e.target.value
              setPlaceQuery(nextValue)
              setPlace(null)
              if (errors.place) setErrors((prev) => ({ ...prev, place: undefined }))
            }}
            onFocus={() => {
              if (options.length > 0 && !place) {
                setListboxOpen(true)
              }
            }}
            onKeyDown={handlePlaceKeyDown}
            autoComplete="off"
            spellCheck={false}
            placeholder="Start typing a city"
            className={[
              inputBaseClass,
              'pl-10 pr-12',
              errors.place || searchError
                ? 'border-[#9B1C1C] bg-[#FFF8F8]'
                : place
                  ? 'border-[#B8893A] bg-[#FFFFFF]'
                  : 'border-[#14213D]/20 hover:border-[#14213D]/35',
            ].join(' ')}
          />
          {isSearching ? (
            <span
              className="pointer-events-none absolute right-3.5 flex h-5 w-5 items-center justify-center text-[#8A6A2F]"
              aria-hidden="true"
            >
              <Loader2 className="h-4 w-4 animate-spin" />
            </span>
          ) : placeQuery.length > 0 ? (
            <button
              type="button"
              onClick={clearPlace}
              aria-label="Clear place"
              className="absolute right-1 flex h-11 w-11 items-center justify-center rounded-full border-0 bg-transparent text-[#14213D]/60 hover:bg-[#14213D]/[0.05] hover:text-[#14213D] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#14213D]"
            >
              <X className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {listboxOpen ? (
          <ul
            id={listboxId}
            role="listbox"
            aria-label="Matching places"
            data-lenis-prevent
            className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 max-h-56 overflow-y-auto overscroll-contain rounded-2xl border border-[#14213D]/18 bg-[#FFFFFF] py-1.5 shadow-[0_14px_34px_rgba(20,33,61,0.16)]"
          >
            {options.length > 0 ? (
              options.map((option, index) => {
                const isActive = index === activeIndex
                return (
                  <li
                    key={option.id}
                    id={optionElementId(index)}
                    role="option"
                    aria-selected={isActive}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      selectOption(option)
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={[
                      'flex min-h-11 cursor-pointer items-center gap-2.5 px-4 py-2.5 text-[0.95rem] leading-snug text-[#14213D] transition-colors',
                      isActive ? 'bg-[#F5EBCE]' : 'hover:bg-[#FBF7EC]',
                    ].join(' ')}
                  >
                    <MapPin
                      className="h-4 w-4 shrink-0 text-[#8A6A2F]"
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 break-words">{option.label}</span>
                  </li>
                )
              })
            ) : hasSearchedQuery && !isSearching && !searchError ? (
              <li
                role="presentation"
                className="flex min-h-11 items-center px-4 py-2.5 text-[0.92rem] text-[#14213D]/65"
              >
                No matching places found.
              </li>
            ) : null}
          </ul>
        ) : null}

        {place ? (
          <p className="text-[0.82rem] font-medium text-[#6C5220]">
            Selected: {place.label}
          </p>
        ) : placeQuery.trim().length > 0 && placeQuery.trim().length < 3 ? (
          <p className="text-[0.82rem] text-[#14213D]/62">
            Type at least 3 characters to search.
          </p>
        ) : null}

        {searchError ? (
          <p id={placeErrorId} role="alert" className="text-[0.875rem] font-medium text-[#9B1C1C]">
            {searchError}
          </p>
        ) : errors.place ? (
          <p id={placeErrorId} role="alert" className="text-[0.875rem] font-medium text-[#9B1C1C]">
            {errors.place}
          </p>
        ) : null}
      </div>

      {/* Consent checkbox (only for someone else) */}
      {!isSelf ? (
        <div className="flex flex-col gap-1 min-w-0">
          <label
            htmlFor={consentId}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-[#14213D]/12 bg-[#FFFFFF]/65 px-2 py-1 text-[0.92rem] leading-snug text-[#14213D] select-none"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center">
              <input
                id={consentId}
                type="checkbox"
                checked={consent}
                onChange={(e) => {
                  setConsent(e.target.checked)
                  if (errors.consent) setErrors((prev) => ({ ...prev, consent: undefined }))
                }}
                aria-invalid={Boolean(errors.consent)}
                aria-describedby={errors.consent ? consentErrorId : undefined}
                className="h-5 w-5 cursor-pointer rounded border-[#14213D]/35 accent-[#14213D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213D]"
              />
            </span>
            <span className="-ml-2 pr-2">{CONSENT_LABEL}</span>
          </label>
          {errors.consent ? (
            <p
              id={consentErrorId}
              role="alert"
              className="text-[0.875rem] font-medium text-[#9B1C1C]"
            >
              {errors.consent}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Primary submit */}
      {submitError ? (
        <p role="alert" className="text-[0.875rem] font-medium text-[#9B1C1C]">
          {submitError}
        </p>
      ) : null}
      <button
        type="submit"
        className="mt-1 inline-flex w-full min-h-12 items-center justify-center rounded-full border-0 bg-gradient-to-r from-[#F6E3B4] to-[#D9AE63] px-8 py-3 text-[1rem] font-semibold text-[#14213D] shadow-[0_8px_24px_rgba(217,174,99,0.28)] transition-transform duration-150 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213D]"
      >
        Calculate birth chart
      </button>

      {/* Visible privacy line */}
      <div className="mb-1 flex items-start gap-2.5 rounded-xl border border-solid border-[#14213D]/10 bg-[#14213D]/[0.03] px-3.5 py-3 text-[0.84rem] leading-[1.48] text-[#14213D]/78">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-[#8A6A2F]"
          strokeWidth={1.7}
          aria-hidden="true"
        />
        <p>{PRIVACY_NOTE}</p>
      </div>
    </form>
  )
}

export default DetailsStep
