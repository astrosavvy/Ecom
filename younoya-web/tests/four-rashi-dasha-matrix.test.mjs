import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { getRevealEdition, getRevealShareData } from '../src/lib/giftReveal.js'
import ariesDashas from '../src/data/dashaMatrices/ariesDashas.json' with { type: 'json' }
import taurusDashas from '../src/data/dashaMatrices/taurusDashas.json' with { type: 'json' }
import libraDashas from '../src/data/dashaMatrices/libraDashas.json' with { type: 'json' }
import scorpioDashas from '../src/data/dashaMatrices/scorpioDashas.json' with { type: 'json' }

const ALL_9_DASHAS = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury']

const MATRICES = {
  aries: { data: ariesDashas, name: 'Aries', code: 'ARI', symbol: '♈' },
  taurus: { data: taurusDashas, name: 'Taurus', code: 'TAU', symbol: '♉' },
  libra: { data: libraDashas, name: 'Libra', code: 'LIB', symbol: '♎' },
  scorpio: { data: scorpioDashas, name: 'Scorpio', code: 'SCO', symbol: '♏' },
}

test('Master 4-Rashi 9-Dasha Matrix: All 36 Ensembles exist with complete client manuscript data', () => {
  for (const [signKey, meta] of Object.entries(MATRICES)) {
    for (const dasha of ALL_9_DASHAS) {
      const record = meta.data[dasha]
      assert(record, `Missing ${meta.name} Dasha record for ${dasha}`)
      assert.equal(record.sign, meta.name)
      assert.equal(record.signCode, meta.code)
      assert.equal(record.signSymbol, meta.symbol)
      assert.equal(record.dasha, dasha)

      // Collection (Art of Title) & Set Title
      assert(record.collection && record.collection.length > 5, `Missing collection for ${meta.name} ${dasha}`)
      assert(record.setTitle && record.setTitle.length > 5, `Missing setTitle for ${meta.name} ${dasha}`)
      assert(record.productsSummary && record.productsSummary.length > 5, `Missing productsSummary for ${meta.name} ${dasha}`)

      // Keepsake & Ritual
      assert(record.keepsake?.name, `Missing keepsake name for ${meta.name} ${dasha}`)
      assert(record.ritual?.name, `Missing ritual name for ${meta.name} ${dasha}`)

      // Vastu Sanctuary Placement
      assert(record.vastuPlacement?.direction, `Missing Vastu direction for ${meta.name} ${dasha}`)

      // Dual-Experience Awareness
      const expOther = record.experiences?.gifting_someone_else
      const expSelf = record.experiences?.buying_for_myself

      assert(expOther, `Missing gifting_someone_else for ${meta.name} ${dasha}`)
      assert(expSelf, `Missing buying_for_myself for ${meta.name} ${dasha}`)

      // Experience 01 (Gifting Someone Else)
      assert(expOther.chapterText && expOther.chapterText.length > 30, `Missing gifting chapterText for ${meta.name} ${dasha}`)
      assert(expOther.whyChosen && expOther.whyChosen.length > 20, `Missing gifting whyChosen for ${meta.name} ${dasha}`)
      assert(expOther.intentionStatement && expOther.intentionStatement.length > 20, `Missing gifting intention for ${meta.name} ${dasha}`)
      assert.equal(expOther.intentionHeading, "The Giver's Intention")

      // Experience 02 (Buying For Myself)
      assert(expSelf.chapterText && expSelf.chapterText.length > 30, `Missing self chapterText for ${meta.name} ${dasha}`)
      assert(expSelf.whyChosen && expSelf.whyChosen.length > 20, `Missing self whyChosen for ${meta.name} ${dasha}`)
      assert(expSelf.intentionStatement && expSelf.intentionStatement.length > 20, `Missing self intention for ${meta.name} ${dasha}`)
      assert.equal(expSelf.intentionHeading, 'Your Personal Intention')

      // Official Disclaimer
      assert(record.disclaimer && record.disclaimer.includes('YOUNOYA products are'), `Missing disclaimer for ${meta.name} ${dasha}`)
    }
  }
})

test('QR Unboxing Resolver: Resolves Aries, Taurus, Libra, and Scorpio Dasha editions', () => {
  // 1. Aries Ketu (Renewal)
  const ariesKetu = getRevealEdition('career', 'aries', { dasha: 'ketu', experience: 'other' })
  assert.equal(ariesKetu.status, 'ready')
  assert.equal(ariesKetu.isDashaEdition, true)
  assert.equal(ariesKetu.rashi.slug, 'aries')
  assert.equal(ariesKetu.dasha, 'Ketu')
  assert(ariesKetu.title.includes('Renewal'))
  assert.equal(ariesKetu.intentionHeading, "The Giver's Intention")
  assert(ariesKetu.intentionStatement.length > 20)

  // 2. Taurus Venus (Adoration)
  const taurusVenus = getRevealEdition('love', 'taurus', { dasha: 'venus', experience: 'self' })
  assert.equal(taurusVenus.status, 'ready')
  assert.equal(taurusVenus.isDashaEdition, true)
  assert.equal(taurusVenus.rashi.slug, 'taurus')
  assert.equal(taurusVenus.dasha, 'Venus')
  assert.equal(taurusVenus.intentionHeading, 'Your Personal Intention')
  assert(taurusVenus.intentionStatement.length > 20)

  // 3. Libra Sun (Presence)
  const libraSun = getRevealEdition('wealth', 'libra', { dasha: 'sun', experience: 'other' })
  assert.equal(libraSun.status, 'ready')
  assert.equal(libraSun.isDashaEdition, true)
  assert.equal(libraSun.rashi.slug, 'libra')
  assert.equal(libraSun.dasha, 'Sun')
  assert(libraSun.title.includes('Presence'))
  assert.equal(libraSun.intentionHeading, "The Giver's Intention")

  // 4. Scorpio Mars (Purpose)
  const scorpioMars = getRevealEdition('vitality', 'scorpio', { dasha: 'mars', experience: 'self' })
  assert.equal(scorpioMars.status, 'ready')
  assert.equal(scorpioMars.isDashaEdition, true)
  assert.equal(scorpioMars.rashi.slug, 'scorpio')
  assert.equal(scorpioMars.dasha, 'Mars')
  assert(scorpioMars.title.includes('Purpose'))
  assert.equal(scorpioMars.intentionHeading, 'Your Personal Intention')
})

test('Sign-Scoping Law: Signs outside the 4 Rashi matrices (Leo, Cancer, Capricorn, etc.) never resolve unmapped Dashas', () => {
  const leoSun = getRevealEdition('career', 'leo', { dasha: 'sun' })
  assert.equal(leoSun.status, 'ready')
  assert.equal(leoSun.isDashaEdition, undefined)
  assert.equal(leoSun.rashi.slug, 'leo')

  const cancerMoon = getRevealEdition('love', 'cancer', { dasha: 'moon' })
  assert.equal(cancerMoon.status, 'ready')
  assert.equal(cancerMoon.isDashaEdition, undefined)
  assert.equal(cancerMoon.rashi.slug, 'cancer')

  const capricornSaturn = getRevealEdition('wealth', 'capricorn', { dasha: 'saturn' })
  assert.equal(capricornSaturn.status, 'ready')
  assert.equal(capricornSaturn.isDashaEdition, undefined)
  assert.equal(capricornSaturn.rashi.slug, 'capricorn')
})

test('Hamper Pricing & Single Product Verification', () => {
  const backendGuideSource = fs.readFileSync('backend/src/modules/younoya-astro/gift-guide.ts', 'utf8')
  
  // Verify price is 5499 in major rupees (not 549900)
  assert(backendGuideSource.includes('price: 5499,'), 'backend must set price to 5499 in major INR rupees')
  assert(!backendGuideSource.includes('price: 549900,'), 'backend must NOT contain price: 549900 (paise bug)')

  // Verify single product recommendation law
  assert(backendGuideSource.includes('secondaryCategories: any[] = []'), 'backend must return strictly empty secondaryCategories')
  assert(backendGuideSource.includes('SIGN_DASHAS'), 'backend must configure SIGN_DASHAS registry')
})
