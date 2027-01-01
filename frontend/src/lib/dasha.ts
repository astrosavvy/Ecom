import * as A from 'astronomy-engine'
import { DateTime } from 'luxon'

/**
 * NOTE: This Vimshottari dasha calculation uses a linear Lahiri ayanamsa
 * approximation and mean 365.25-day solar years. It is approximate and MUST
 * be cross-checked against at least 20 astrologer charts (including births
 * near nakshatra and dasha boundaries) before launch.
 */

export type Planet =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Rahu'
  | 'Ketu'

export const PLANETS: Planet[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
]

export type DashaResult = {
  maha: Planet
  antar: Planet
  antarEnds: Date
}

export type BirthDashaOutcome =
  | { status: 'exact'; maha: Planet; antar: Planet; antarEnds: Date }
  | { status: 'maha-only'; maha: Planet }
  | { status: 'needs-time' }

const L: [Planet, number][] = [
  ['Ketu', 7],
  ['Venus', 20],
  ['Sun', 6],
  ['Moon', 10],
  ['Mars', 7],
  ['Rahu', 18],
  ['Jupiter', 16],
  ['Saturn', 19],
  ['Mercury', 17],
]

const Y = 365.25 * 864e5
const SPAN = 360 / 27

export function dasha(birthUtc: Date, now: Date = new Date()): DashaResult {
  const birthMs = birthUtc.getTime()
  const nowMs = now.getTime()
  if (!Number.isFinite(birthMs) || !Number.isFinite(nowMs)) {
    throw new Error('Invalid date provided to dasha calculation.')
  }

  // Guard against birthUtc > now so the running period resolves to the birth period.
  const targetMs = nowMs < birthMs ? birthMs : nowMs

  const ayan = 23.8531 + 0.0139697 * ((birthMs - Date.UTC(2000, 0, 1, 12)) / Y)
  const moon = (((A.EclipticGeoMoon(birthUtc).lon - ayan) % 360) + 360) % 360
  const nak = Math.floor(moon / SPAN)
  const done = (moon % SPAN) / SPAN

  let i = nak % 9
  let start = birthMs - done * L[i][1] * Y

  while (targetMs >= start + L[i][1] * Y) {
    start += L[i][1] * Y
    i = (i + 1) % 9
  }

  let j = i
  let s = start
  for (let step = 0; step < 9; step++) {
    const len = (L[i][1] * L[j][1]) / 120 * Y
    if (targetMs < s + len || step === 8) {
      return { maha: L[i][0], antar: L[j][0], antarEnds: new Date(s + len) }
    }
    s += len
    j = (j + 1) % 9
  }

  // Unreachable due to step === 8 guard above.
  const fallbackLen = (L[i][1] * L[i][1]) / 120 * Y
  return { maha: L[i][0], antar: L[i][0], antarEnds: new Date(start + fallbackLen) }
}

function localToUtcDate(date: string, time: string, timezone: string): Date {
  const normalizedTime = time.trim()
  const isoTime = normalizedTime.length === 5 ? `${normalizedTime}:00` : normalizedTime
  const dt = DateTime.fromISO(`${date.trim()}T${isoTime}`, { zone: timezone })
  if (!dt.isValid) {
    throw new Error(`Invalid birth date, time, or timezone: ${dt.invalidExplanation || 'invalid input'}`)
  }
  return dt.toUTC().toJSDate()
}

export function calculateBirthDasha(
  params: {
    date: string
    time?: string
    timeUnknown?: boolean
    timezone: string
  },
  now: Date = new Date()
): BirthDashaOutcome {
  if (params.timeUnknown || !params.time || !params.time.trim()) {
    const startUtc = localToUtcDate(params.date, '00:00:00', params.timezone)
    const endUtc = localToUtcDate(params.date, '23:59:00', params.timezone)
    const startDasha = dasha(startUtc, now)
    const endDasha = dasha(endUtc, now)

    if (startDasha.maha === endDasha.maha) {
      return { status: 'maha-only', maha: startDasha.maha }
    }
    return { status: 'needs-time' }
  }

  const birthUtc = localToUtcDate(params.date, params.time, params.timezone)
  const result = dasha(birthUtc, now)
  return {
    status: 'exact',
    maha: result.maha,
    antar: result.antar,
    antarEnds: result.antarEnds,
  }
}
