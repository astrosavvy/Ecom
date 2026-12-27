import rashiRuntime from '../data/rashiRuntime.json' with { type: 'json' }

const VALID_DASHAS = ['ketu', 'venus', 'sun', 'moon', 'mars', 'rahu', 'jupiter', 'saturn', 'mercury']

export const DEFAULT_DISCLAIMER =
  rashiRuntime.defaultDisclaimer ||
  'YOUNOYA products are thoughtfully curated for their craftsmanship, traditional symbolism and capacity to inspire reflection and intentional everyday rituals. Their symbolic associations do not guarantee health, emotional, financial or other outcomes.'

/**
 * Step 1 of every recommendation lookup: sort FIRST by Self vs Another (gifting).
 */
export function normalizeExperienceBranch(input) {
  const val = String(input || '').trim().toLowerCase()
  if (val === 'self' || val === 'myself' || val === 'buying_for_myself') return 'self'
  return 'gifting'
}

export function formatPriceOrComingSoon(value) {
  const num = Number(value)
  if (Number.isFinite(num) && num > 0) return `₹${num.toLocaleString('en-IN')}`
  return 'Coming Soon'
}

/**
 * Step 2: Given the branch (self | gifting) sorted FIRST, derive the astrology result
 * from (moonSign + antardasha) using the uniform v3.0.0 rashiRuntime bundle.
 */
export function getRashiRecommendation(moonSignInput, dashaInput, experienceInput) {
  const branch = normalizeExperienceBranch(experienceInput)
  const signKey = String(moonSignInput || '').trim().toLowerCase()
  const dashaKey = String(dashaInput || '').trim().toLowerCase()
  if (!signKey || !VALID_DASHAS.includes(dashaKey)) return null

  const sign = rashiRuntime.signs?.[signKey]
  const dasha = sign?.dashas?.[dashaKey]
  if (!dasha) return null

  const journey = dasha.journeys?.[branch] || dasha.journeys?.gifting
  const tile = dasha.tile?.[branch] || dasha.tile?.gifting

  const items = (dasha.items || []).map(item => {
    const full = item.slug ? rashiRuntime.items?.[item.slug] : null
    return {
      ...item,
      description: full?.description || null,
      howToUse: full?.howToUse || null,
      careNote: full?.careNote || null,
      disclaimer: full?.disclaimer || sign.disclaimer || DEFAULT_DISCLAIMER,
      photo: item.photo || full?.photo || null,
      priceLabel: item.priceLabel || formatPriceOrComingSoon(item.price),
      href: item.slug ? `/product/${item.slug}` : '/shop',
    }
  })

  return {
    branch,
    sign: sign.sign,
    signKey,
    signSymbol: sign.signSymbol,
    dashaKey,
    dasha: dashaKey.charAt(0).toUpperCase() + dashaKey.slice(1),
    id: dasha.id,
    editTitle: dasha.editTitle,
    tagline: dasha.tagline,
    keywords: dasha.keywords || [],
    productsSummary: dasha.productsSummary,
    price: dasha.price,
    priceLabel: dasha.priceLabel || formatPriceOrComingSoon(dasha.price),
    vastu: dasha.vastu,
    disclaimer: sign.disclaimer || DEFAULT_DISCLAIMER,
    items,
    tile,
    journey,
  }
}

export function getCuratedItemBySlug(slugInput) {
  const key = String(slugInput || '').trim().toLowerCase()
  if (!key) return null
  const item = rashiRuntime.items?.[key]
  if (!item) return null
  return {
    ...item,
    priceLabel: item.priceLabel || formatPriceOrComingSoon(item.price),
    disclaimer: item.disclaimer || DEFAULT_DISCLAIMER,
  }
}

export function getCuratedItemForLiveHandle(handle) {
  const key = String(handle || '').trim().toLowerCase()
  if (!key) return null
  const direct = rashiRuntime.items?.[key]
  if (direct) return direct
  return Object.values(rashiRuntime.items || {}).find(it => it.skuHandle === key) || null
}

export function slugifyItemName(name) {
  if (!name) return ''
  return String(name)
    .toLowerCase()
    .replace(/[—–]/g, '-')
    .replace(/&/g, ' and ')
    .replace(/[’']/g, '')
    .replace(/\bsku\s*#?\s*\d+\b/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)
    .replace(/-+$/, '')
}

// Build alias map from every dasha item's RTF display name to its canonical item slug
const ITEM_NAME_ALIAS_TO_SLUG = (() => {
  const map = new Map()
  for (const item of Object.values(rashiRuntime.items || {})) {
    if (item?.name && item?.slug) map.set(String(item.name).trim().toLowerCase(), item.slug)
  }
  for (const sign of Object.values(rashiRuntime.signs || {})) {
    for (const dasha of Object.values(sign?.dashas || {})) {
      for (const entry of dasha?.items || []) {
        if (entry?.name && entry?.slug && rashiRuntime.items?.[entry.slug]) {
          const k = String(entry.name).trim().toLowerCase()
          if (!map.has(k)) map.set(k, entry.slug)
        }
      }
    }
  }
  return map
})()

export function resolveCuratedItemLink(name, fallbackSlug) {
  if (fallbackSlug) {
    const bySlug = rashiRuntime.items?.[String(fallbackSlug).trim().toLowerCase()]
    if (bySlug) return bySlug
  }
  if (!name) return null
  const low = String(name).trim().toLowerCase()
  const aliasedSlug = ITEM_NAME_ALIAS_TO_SLUG.get(low)
  if (aliasedSlug && rashiRuntime.items?.[aliasedSlug]) return rashiRuntime.items[aliasedSlug]
  const slug = slugifyItemName(name)
  if (slug && rashiRuntime.items?.[slug]) return rashiRuntime.items[slug]
  return null
}
