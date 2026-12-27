import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { getRevealEdition, getRevealShareData } from '../src/lib/giftReveal.js'
import ariesDashas from '../src/data/dashaMatrices/ariesDashas.json' with { type: 'json' }
import taurusDashas from '../src/data/dashaMatrices/taurusDashas.json' with { type: 'json' }
import geminiDashas from '../src/data/dashaMatrices/geminiDashas.json' with { type: 'json' }
import cancerDashas from '../src/data/dashaMatrices/cancerDashas.json' with { type: 'json' }
import leoDashas from '../src/data/dashaMatrices/leoDashas.json' with { type: 'json' }
import libraDashas from '../src/data/dashaMatrices/libraDashas.json' with { type: 'json' }
import scorpioDashas from '../src/data/dashaMatrices/scorpioDashas.json' with { type: 'json' }

const ALL_9_DASHAS = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury']

const MATRICES = {
  aries: { data: ariesDashas, name: 'Aries', code: 'ARI', symbol: '♈' },
  taurus: { data: taurusDashas, name: 'Taurus', code: 'TAU', symbol: '♉' },
  gemini: { data: geminiDashas, name: 'Gemini', code: 'GEM', symbol: '♊', verbatimPartial: true },
  cancer: { data: cancerDashas, name: 'Cancer', code: 'CAN', symbol: '♋' },
  leo: { data: leoDashas, name: 'Leo', code: 'LEO', symbol: '♌' },
  libra: { data: libraDashas, name: 'Libra', code: 'LIB', symbol: '♎' },
  scorpio: { data: scorpioDashas, name: 'Scorpio', code: 'SCO', symbol: '♏' },
}

test('Master 7-Rashi 9-Dasha Matrix: All 63 Ensembles exist with complete client manuscript data', () => {
  for (const [signKey, meta] of Object.entries(MATRICES)) {
    const raw = JSON.stringify(meta.data)
    if (['gemini', 'cancer', 'leo'].includes(signKey)) {
      for (const forbidden of [/pairing verdict/i, /catalogue status/i, /combination note/i, /sku\s*#/i, /provisionally unique/i]) {
        assert(!forbidden.test(raw), `Internal metadata leak (${forbidden}) found in ${signKey}Dashas.json`)
      }
    }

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

      // Vastu Sanctuary Placement (Gemini RTF is imported verbatim without Vastu lines)
      if (!meta.verbatimPartial) {
        assert(record.vastuPlacement?.direction, `Missing Vastu direction for ${meta.name} ${dasha}`)
      }

      // Dual-Experience Awareness
      const expOther = record.experiences?.gifting_someone_else
      const expSelf = record.experiences?.buying_for_myself

      assert(expOther, `Missing gifting_someone_else for ${meta.name} ${dasha}`)
      assert(expSelf, `Missing buying_for_myself for ${meta.name} ${dasha}`)

      // Experience 01 (Gifting Someone Else)
      assert(expOther.chapterText && expOther.chapterText.length > 30, `Missing gifting chapterText for ${meta.name} ${dasha}`)
      assert(expOther.whyChosen && expOther.whyChosen.length > 20, `Missing gifting whyChosen for ${meta.name} ${dasha}`)
      assert.equal(expOther.intentionHeading, "The Giver's Intention")
      if (!meta.verbatimPartial) {
        assert(expOther.intentionStatement && expOther.intentionStatement.length > 20, `Missing gifting intention for ${meta.name} ${dasha}`)
      }

      // Experience 02 (Buying For Myself)
      assert(expSelf.chapterText && expSelf.chapterText.length > 30, `Missing self chapterText for ${meta.name} ${dasha}`)
      assert(expSelf.whyChosen && expSelf.whyChosen.length > 20, `Missing self whyChosen for ${meta.name} ${dasha}`)
      assert.equal(expSelf.intentionHeading, 'Your Personal Intention')
      if (!meta.verbatimPartial) {
        assert(expSelf.intentionStatement && expSelf.intentionStatement.length > 20, `Missing self intention for ${meta.name} ${dasha}`)
      }

      // Official Disclaimer
      assert(record.disclaimer && record.disclaimer.includes('YOUNOYA products are'), `Missing disclaimer for ${meta.name} ${dasha}`)
    }
  }

  // Verify Gemini verbatim per-Dasha prices from RTF
  assert.equal(geminiDashas.Ketu.price, 4999)
  assert.equal(geminiDashas.Venus.price, 3499)
  assert.equal(geminiDashas.Sun.price, 3500)
  assert.equal(geminiDashas.Moon.price, undefined)
})

test('QR Unboxing Resolver: Resolves all 7 supported Rashi Dasha editions', () => {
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

  // 3. Gemini Jupiter (Wisdom & Prosperity) — verbatim partial omits Vastu
  const geminiJupiter = getRevealEdition('wealth', 'gemini', { dasha: 'jupiter', experience: 'other' })
  assert.equal(geminiJupiter.status, 'ready')
  assert.equal(geminiJupiter.isDashaEdition, true)
  assert.equal(geminiJupiter.rashi.slug, 'gemini')
  assert.equal(geminiJupiter.dasha, 'Jupiter')
  assert.equal(geminiJupiter.vastu, null)
  assert(!geminiJupiter.reflection.some(r => r.includes('undefined')))

  // 4. Cancer Ketu (Quiet Moments)
  const cancerKetu = getRevealEdition('love', 'cancer', { dasha: 'ketu', experience: 'other' })
  assert.equal(cancerKetu.status, 'ready')
  assert.equal(cancerKetu.isDashaEdition, true)
  assert.equal(cancerKetu.rashi.slug, 'cancer')
  assert.equal(cancerKetu.dasha, 'Ketu')
  assert.equal(cancerKetu.vastu.direction, 'Northeast')
  assert.equal(cancerKetu.intentionHeading, "The Giver's Intention")

  // 5. Leo Sun (Born to Lead)
  const leoSun = getRevealEdition('career', 'leo', { dasha: 'sun', experience: 'self' })
  assert.equal(leoSun.status, 'ready')
  assert.equal(leoSun.isDashaEdition, true)
  assert.equal(leoSun.rashi.slug, 'leo')
  assert.equal(leoSun.dasha, 'Sun')
  assert.equal(leoSun.vastu.direction, 'South')
  assert.equal(leoSun.intentionHeading, 'Your Personal Intention')

  // 6. Libra Sun (Presence)
  const libraSun = getRevealEdition('wealth', 'libra', { dasha: 'sun', experience: 'other' })
  assert.equal(libraSun.status, 'ready')
  assert.equal(libraSun.isDashaEdition, true)
  assert.equal(libraSun.rashi.slug, 'libra')
  assert.equal(libraSun.dasha, 'Sun')
  assert(libraSun.title.includes('Presence'))
  assert.equal(libraSun.intentionHeading, "The Giver's Intention")

  // 7. Scorpio Mars (Purpose)
  const scorpioMars = getRevealEdition('vitality', 'scorpio', { dasha: 'mars', experience: 'self' })
  assert.equal(scorpioMars.status, 'ready')
  assert.equal(scorpioMars.isDashaEdition, true)
  assert.equal(scorpioMars.rashi.slug, 'scorpio')
  assert.equal(scorpioMars.dasha, 'Mars')
  assert(scorpioMars.title.includes('Purpose'))
  assert.equal(scorpioMars.intentionHeading, 'Your Personal Intention')
})

test('Sign-Scoping Law: Signs outside the 7 Rashi matrices (Virgo, Sagittarius, Capricorn, Aquarius, Pisces) never resolve unmapped Dashas', () => {
  for (const [cat, slug, dasha] of [
    ['career', 'virgo', 'mercury'],
    ['love', 'sagittarius', 'jupiter'],
    ['wealth', 'capricorn', 'saturn'],
    ['vitality', 'aquarius', 'saturn'],
    ['love', 'pisces', 'jupiter'],
  ]) {
    const res = getRevealEdition(cat, slug, { dasha })
    assert.equal(res.status, 'ready')
    assert.equal(res.isDashaEdition, undefined, `Expected ${slug} to remain unmapped`)
    assert.equal(res.rashi.slug, slug)
  }
})

test('Hamper Pricing & Single Product Verification', () => {
  const backendGuideSource = fs.readFileSync('backend/src/modules/younoya-astro/gift-guide.ts', 'utf8')

  // Verify price reads combination.price with 5499 major-rupee fallback (not 549900 paise)
  assert(backendGuideSource.includes('typeof combination.price === "number" ? combination.price : 5499'), 'backend must support JSON price with 5499 fallback')
  assert(!backendGuideSource.includes('549900'), 'backend must NOT contain 549900 (paise bug)')

  // Verify single product recommendation law & 7-sign registry
  assert(backendGuideSource.includes('secondaryCategories: any[] = []'), 'backend must return strictly empty secondaryCategories')
  assert(backendGuideSource.includes('SIGN_DASHAS'), 'backend must configure SIGN_DASHAS registry')
  for (const key of ['gemini: geminiDashas', 'cancer: cancerDashas', 'leo: leoDashas']) {
    assert(backendGuideSource.includes(key), `backend SIGN_DASHAS must register ${key}`)
  }
})
