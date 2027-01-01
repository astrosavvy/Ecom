import test from 'node:test'
import assert from 'node:assert/strict'
import { PLANETS, dasha, calculateBirthDasha } from '../src/lib/dasha.ts'

const VALID_PLANETS = new Set(PLANETS)

test('PLANETS exports the exact 9 Vedic grahas', () => {
  assert.deepEqual(PLANETS, [
    'Sun',
    'Moon',
    'Mars',
    'Mercury',
    'Jupiter',
    'Venus',
    'Saturn',
    'Rahu',
    'Ketu',
  ])
})

test('dasha returns valid maha, antar, and future antarEnds across multiple dates', () => {
  const cases = [
    { birth: new Date('1990-05-15T06:30:00Z'), now: new Date('2026-12-30T12:00:00Z') },
    { birth: new Date('1984-11-02T18:45:00Z'), now: new Date('2026-12-30T12:00:00Z') },
    { birth: new Date('2001-01-24T00:15:00Z'), now: new Date('2026-12-30T12:00:00Z') },
    { birth: new Date('1968-08-19T14:20:00Z'), now: new Date('2026-12-30T12:00:00Z') },
  ]

  for (const { birth, now } of cases) {
    const res = dasha(birth, now)
    assert.ok(VALID_PLANETS.has(res.maha), `invalid maha: ${res.maha}`)
    assert.ok(VALID_PLANETS.has(res.antar), `invalid antar: ${res.antar}`)
    assert.ok(res.antarEnds instanceof Date && Number.isFinite(res.antarEnds.getTime()))
    assert.ok(res.antarEnds.getTime() > now.getTime(), `antarEnds should be after now: ${res.antarEnds.toISOString()}`)
  }
})

test('dasha handles birthUtc > now safely without looping or throwing', () => {
  const futureBirth = new Date('2035-06-15T10:00:00Z')
  const earlierNow = new Date('2026-12-30T12:00:00Z')
  const res = dasha(futureBirth, earlierNow)
  assert.ok(VALID_PLANETS.has(res.maha))
  assert.ok(VALID_PLANETS.has(res.antar))
  assert.ok(res.antarEnds.getTime() >= futureBirth.getTime())
})

test('dasha throws on invalid Date input', () => {
  assert.throws(() => dasha(new Date('invalid'), new Date('2026-12-30T12:00:00Z')))
})

test('calculateBirthDasha respects IANA timezones (Asia/Kolkata and America/New_York)', () => {
  const now = new Date('2026-12-30T12:00:00Z')

  // Same civil date/time in different timezones produce distinct UTC instants.
  const ist = calculateBirthDasha(
    { date: '1995-07-10', time: '09:30', timezone: 'Asia/Kolkata' },
    now
  )
  const istExpected = dasha(new Date('1995-07-10T04:00:00Z'), now)
  assert.equal(ist.status, 'exact')
  assert.equal(ist.maha, istExpected.maha)
  assert.equal(ist.antar, istExpected.antar)
  assert.equal(ist.antarEnds.getTime(), istExpected.antarEnds.getTime())

  // America/New_York in summer (EDT = UTC-4).
  const nySummer = calculateBirthDasha(
    { date: '1995-07-10', time: '09:30', timezone: 'America/New_York' },
    now
  )
  const nySummerExpected = dasha(new Date('1995-07-10T13:30:00Z'), now)
  assert.equal(nySummer.status, 'exact')
  assert.equal(nySummer.maha, nySummerExpected.maha)
  assert.equal(nySummer.antar, nySummerExpected.antar)
  assert.equal(nySummer.antarEnds.getTime(), nySummerExpected.antarEnds.getTime())

  // America/New_York in winter (EST = UTC-5).
  const nyWinter = calculateBirthDasha(
    { date: '1995-01-10', time: '09:30', timezone: 'America/New_York' },
    now
  )
  const nyWinterExpected = dasha(new Date('1995-01-10T14:30:00Z'), now)
  assert.equal(nyWinter.status, 'exact')
  assert.equal(nyWinter.maha, nyWinterExpected.maha)
  assert.equal(nyWinter.antar, nyWinterExpected.antar)
  assert.equal(nyWinter.antarEnds.getTime(), nyWinterExpected.antarEnds.getTime())
})

test('calculateBirthDasha returns maha-only when unknown time stays within same mahadasha', () => {
  const now = new Date('2026-12-30T12:00:00Z')
  let foundDate = null
  let expectedMaha = null

  for (let day = 1; day <= 28; day++) {
    const date = `1994-03-${String(day).padStart(2, '0')}`
    const start = calculateBirthDasha({ date, time: '00:00', timezone: 'Asia/Kolkata' }, now)
    const end = calculateBirthDasha({ date, time: '23:59', timezone: 'Asia/Kolkata' }, now)
    if (start.status === 'exact' && end.status === 'exact' && start.maha === end.maha) {
      foundDate = date
      expectedMaha = start.maha
      break
    }
  }

  assert.ok(foundDate, 'Expected to find a date with stable mahadasha across 00:00-23:59')
  const outcome = calculateBirthDasha(
    { date: foundDate, timeUnknown: true, timezone: 'Asia/Kolkata' },
    now
  )
  assert.deepEqual(outcome, { status: 'maha-only', maha: expectedMaha })
})

test('calculateBirthDasha returns needs-time when unknown time crosses a nakshatra/maha boundary', () => {
  const now = new Date('2026-12-30T12:00:00Z')
  let boundaryDate = null

  // Scan up to 120 days in 1998 for a day where 00:00 and 23:59 IST yield different running mahadashas.
  let cursor = new Date('1998-01-01T00:00:00Z')
  for (let i = 0; i < 120; i++) {
    const date = cursor.toISOString().slice(0, 10)
    const start = calculateBirthDasha({ date, time: '00:00', timezone: 'Asia/Kolkata' }, now)
    const end = calculateBirthDasha({ date, time: '23:59', timezone: 'Asia/Kolkata' }, now)
    if (start.status === 'exact' && end.status === 'exact' && start.maha !== end.maha) {
      boundaryDate = date
      break
    }
    cursor = new Date(cursor.getTime() + 864e5)
  }

  assert.ok(boundaryDate, 'Expected to find a boundary date where 00:00 and 23:59 yield different mahadashas')
  const outcome = calculateBirthDasha(
    { date: boundaryDate, timeUnknown: true, timezone: 'Asia/Kolkata' },
    now
  )
  assert.deepEqual(outcome, { status: 'needs-time' })
})
