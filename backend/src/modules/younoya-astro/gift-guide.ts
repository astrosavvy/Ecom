import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { elementForSignIndex, WESTERN_SIGNS } from "./utils/chart"
import { resolvePlace } from "./utils/geocoding"
import { fetchVedAstroAstrology } from "./utils/vedastro"
import matrix from "./data/matrix.json"
import { availableOffers, presentOffer } from "./offers"

export const INTENTIONS = ["love-connection", "confidence-power", "vitality-balance", "wealth-prosperity"] as const
export type Intention = typeof INTENTIONS[number]
export type GuideAnswers = {
  forWhom: "self" | "other"
  name: string
  relation?: string
  moment: string
  intention: Intention
  dob?: string
  tob?: string
  placeId?: number
}
const BROOCHES: Record<string, { intention: Intention; element: string }> = {
  "wild-poise": { intention: "confidence-power", element: "Earth" },
  "the-golden-flight": { intention: "confidence-power", element: "Fire" },
  "the-verdant-rising": { intention: "vitality-balance", element: "Earth" },
  "flamingo-grace": { intention: "love-connection", element: "Water" },
  "vivid-toucan-muse": { intention: "confidence-power", element: "Air" },
  "golden-instinct": { intention: "wealth-prosperity", element: "Earth" },
  "fire-and-radiance": { intention: "confidence-power", element: "Fire" },
  "flamingo-aura": { intention: "vitality-balance", element: "Water" },
  "cats-eye": { intention: "confidence-power", element: "Air" },
  "the-inner-kingdom": { intention: "wealth-prosperity", element: "Earth" },
}

export function validateAnswers(raw: unknown): GuideAnswers {
  const value = (raw ?? {}) as Record<string, unknown>
  if (value.forWhom !== "self" && value.forWhom !== "other") throw new Error("Choose who the gift is for")
  const name = String(value.name ?? "").trim().slice(0, 70)
  const moment = String(value.moment ?? "").trim().slice(0, 100)
  const relation = String(value.relation ?? "").trim().slice(0, 70)
  if (!name || !moment || (value.forWhom === "other" && !relation)) throw new Error("Complete the conversation first")
  if (!INTENTIONS.includes(value.intention as Intention)) throw new Error("Choose an intention")
  const dob = String(value.dob ?? "")
  const tob = String(value.tob ?? "")
  const placeId = value.placeId === undefined || value.placeId === null || value.placeId === "" ? undefined : Number(value.placeId)
  if (dob) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) throw new Error("Choose a valid birth date")
    const noon = new Date(`${dob}T12:00:00Z`)
    const oldest = new Date(); oldest.setUTCFullYear(oldest.getUTCFullYear() - 120)
    if (Number.isNaN(noon.getTime()) || noon.toISOString().slice(0, 10) !== dob || dob > new Date().toISOString().slice(0, 10) ||
        dob < oldest.toISOString().slice(0, 10)) throw new Error("Birth date must be within the past 120 years")
  }
  if (tob && !/^([01]\d|2[0-3]):[0-5]\d$/.test(tob)) throw new Error("Choose a valid birth time")
  if (placeId !== undefined && (!Number.isSafeInteger(placeId) || placeId <= 0)) throw new Error("Choose a city from the suggestions")
  if (!dob && (tob || placeId)) throw new Error("Add a birth date or leave birth details blank")
  return { forWhom: value.forWhom, name, moment, relation, intention: value.intention as Intention, dob, tob, placeId }
}

function digitSum(number: number): number {
  let value = number
  while (value > 9) value = String(value).split("").reduce((sum, digit) => sum + Number(digit), 0)
  return value
}

export function numerology(dob: string, now = new Date()) {
  const [y, m, d] = dob.split("-").map(Number)
  const age = now.getUTCFullYear() - y - (now.getUTCMonth() + 1 < m || (now.getUTCMonth() + 1 === m && now.getUTCDate() < d) ? 1 : 0)
  const kind = age < 32 ? "Moolank" : "Destiny number"
  const number = digitSum(age < 32 ? d : Number(String(y) + String(m).padStart(2, "0") + String(d).padStart(2, "0")))
  const personalYear = digitSum(d + m + now.getUTCFullYear())
  return { age, kind, number, personalYear }
}

import combinations from "./data/combinations.json"
import ariesDashas from "./data/dashaMatrices/ariesDashas.json"
import taurusDashas from "./data/dashaMatrices/taurusDashas.json"
import geminiDashas from "./data/dashaMatrices/geminiDashas.json"
import cancerDashas from "./data/dashaMatrices/cancerDashas.json"
import leoDashas from "./data/dashaMatrices/leoDashas.json"
import libraDashas from "./data/dashaMatrices/libraDashas.json"
import scorpioDashas from "./data/dashaMatrices/scorpioDashas.json"

const SIGN_DASHAS: Record<string, Record<string, any>> = {
  aries: ariesDashas,
  taurus: taurusDashas,
  gemini: geminiDashas,
  cancer: cancerDashas,
  leo: leoDashas,
  libra: libraDashas,
  scorpio: scorpioDashas,
}

export async function buildGuideResult(scope: any, raw: unknown, salesChannelId?: string) {
  const answers = validateAnswers(raw)
  let method: "astrology" | "numerology" | "intention" = "intention"
  let astrologyData: { moonSign: string; antardasha: string; mahadasha?: string; element?: string } | null = null
  let numbers: ReturnType<typeof numerology> | null = null

  if (answers.dob && answers.tob && answers.placeId) {
    const place = await resolvePlace(answers.placeId)
    let vedAstro: { moonSign: string; antardasha: string; mahadasha?: string } | null = null
    try {
      vedAstro = await fetchVedAstroAstrology({
        dob: answers.dob,
        tob: answers.tob,
        lat: place.lat,
        lng: place.lng,
        timezone: place.timezone,
        offsetString: place.offsetString,
        placeName: place.name,
      })
    } catch (vedAstroErr: any) {
      console.warn("VedAstro API request error:", vedAstroErr?.message || vedAstroErr)
      throw new Error("Vedic calculation service is currently experiencing high load. Please try again in a few moments.")
    }

    const signIndex = WESTERN_SIGNS.findIndex((s) => s.toLowerCase() === vedAstro!.moonSign.toLowerCase())
    const element = signIndex >= 0 ? elementForSignIndex(signIndex) : undefined
    astrologyData = {
      moonSign: vedAstro!.moonSign,
      antardasha: vedAstro!.antardasha,
      mahadasha: vedAstro!.mahadasha,
      element,
    }
    method = "astrology"
  } else if (answers.dob) {
    numbers = numerology(answers.dob)
    method = "numerology"
  }

  const rawMoonSign = astrologyData?.moonSign?.toLowerCase() || ""
  const signMatrix = SIGN_DASHAS[rawMoonSign] || null

  const matrixKey = astrologyData ? `${astrologyData.moonSign.toUpperCase()}-${astrologyData.antardasha}-${answers.intention}` : ""
  let combination = (matrixKey && Object.prototype.hasOwnProperty.call(combinations, matrixKey))
    ? (combinations as Record<string, any>)[matrixKey]
    : null

  if (signMatrix && astrologyData?.antardasha) {
    const signUpper = astrologyData.moonSign.toUpperCase()
    const dashaKey = `${signUpper}-${astrologyData.antardasha}-${answers.intention}`
    const baseKey = astrologyData.antardasha
    const lowerKey = astrologyData.antardasha.toLowerCase()
    if (Object.prototype.hasOwnProperty.call(signMatrix, dashaKey)) {
      combination = signMatrix[dashaKey]
    } else if (Object.prototype.hasOwnProperty.call(signMatrix, baseKey)) {
      combination = signMatrix[baseKey]
    } else if (Object.prototype.hasOwnProperty.call(signMatrix, lowerKey)) {
      combination = signMatrix[lowerKey]
    }
  }

  const setTitle = combination?.setTitle || (matrixKey && Object.prototype.hasOwnProperty.call(matrix, matrixKey)
    ? (matrix as Record<string, string>)[matrixKey]
    : null)

  const query = scope.resolve(ContainerRegistrationKeys.QUERY) as any
  const { data: products } = await query.graph({
    entity: "product",
    filters: {
      status: ["published"],
      ...(salesChannelId ? { sales_channels: { id: salesChannelId } } : {}),
    },
    fields: [
      "id", "handle", "title", "thumbnail", "metadata", "variants.id", "variants.manage_inventory",
      "variants.allow_backorder", "variants.prices.amount", "variants.prices.currency_code",
    ],
    pagination: { take: 250 },
  })
  const inStock = await availableOffers(scope, products, salesChannelId)

  const INTENTION_META: Record<Intention, { label: string; subtitle: string; description: string }> = {
    "love-connection": {
      label: "Love & Passion",
      subtitle: "Devotion, Empathy & Emotional Depth",
      description: "Sacred talismans to soften emotional hesitation and deepen intimate resonance.",
    },
    "confidence-power": {
      label: "Career & Confidence",
      subtitle: "Conviction, Clarity & Executive Poise",
      description: "Physical anchors designed to bolster discernment and professional conviction.",
    },
    "vitality-balance": {
      label: "Peace & Inner Vitality",
      subtitle: "Grounding, Harmony & Restful Alignment",
      description: "Restorative keepsakes to calm sensory overload and restore inner quiet.",
    },
    "wealth-prosperity": {
      label: "Abundance & Good Fortune",
      subtitle: "Enduring Prosperity & Auspicious Growth",
      description: "Timeless heirlooms honoring patient accumulation and deliberate enterprise.",
    },
  }

  function getOffersForIntention(targetIntention: Intention) {
    return inStock.map((product: any) => {
      const md = product.metadata ?? {}
      if (md.gift_guide_approved === false) return null
      const privateOffer = md.recommendation_only === true
      if (privateOffer && md.gift_guide_approved !== true) return null
      if (!privateOffer && !BROOCHES[product.handle]) return null
      const intentions = Array.isArray(md.gift_guide_intentions) ? md.gift_guide_intentions : [BROOCHES[product.handle]?.intention]
      const keys = Array.isArray(md.gift_guide_matrix_keys) ? md.gift_guide_matrix_keys : []
      const exact = matrixKey && keys.includes(matrixKey)
      const match = intentions.includes(targetIntention)
      if (!exact && !match) return null
      const element = BROOCHES[product.handle]?.element
      const score = (exact ? 200 : 0) + (match ? 100 : 0) + (privateOffer ? 20 : 0) + (astrologyData && element === astrologyData.element ? 10 : 0)
      return { ...presentOffer(product), score, exact: Boolean(exact) }
    }).filter(Boolean).sort((a: any, b: any) => b.score - a.score)
  }

  // 1. Primary Category (Selected by User)
  const primaryOffers = getOffersForIntention(answers.intention)
  const primaryLead = primaryOffers[0] || (inStock[0] ? presentOffer(inStock[0]) : null)

  const isSelf = answers.forWhom === "self"
  const activeExperienceKey = isSelf ? "buying_for_myself" : "gifting_someone_else"
  const activeExp = combination?.experiences?.[activeExperienceKey] || null

  let primaryOffer: any = null
  if (combination && activeExp) {
    primaryOffer = {
      id: combination.combinationId,
      isHamper: true,
      combinationId: combination.combinationId,
      handle: `hamper-${combination.combinationId.toLowerCase()}`,
      title: combination.setTitle,
      collection: combination.collection,
      keywords: combination.keywords || [],
      tagline: activeExp.headline || combination.tagline,
      story: activeExp.chapterText || combination.story,
      price: typeof combination.price === "number" ? combination.price : 5499, // major INR rupees
      currency: "inr",
      privateOffer: true,
      keepsake: combination.keepsake,
      ritual: combination.ritual,
      luxuryAddOn: combination.luxuryAddOn,
      challenge: combination.challenge,
      desiredShift: combination.desiredShift,
      components: [combination.keepsake?.name || "Sacred Keepsake", combination.ritual?.name || "Sensory Ritual"],
      variantId: primaryLead?.variantId || "variant_curated_hamper",
      image: primaryLead?.image || "/media/shop-wild-poise-card.webp",
      categoryName: INTENTION_META[answers.intention]?.label,
      vastuPlacement: combination.vastuPlacement,
      activeExperience: activeExperienceKey,
      intentionHeading: activeExp.intentionHeading,
      intentionStatement: activeExp.intentionStatement,
      whatThisGiftMeans: activeExp.whatThisGiftMeans,
      contemplationPrompt: activeExp.contemplationPrompt || combination.vastuPlacement?.contemplationPrompt || null,
      disclaimer: combination.disclaimer,
    }
  } else if (combination) {
    primaryOffer = {
      id: combination.combinationId,
      isHamper: true,
      combinationId: combination.combinationId,
      handle: `hamper-${combination.combinationId.toLowerCase()}`,
      title: combination.setTitle,
      collection: combination.collection,
      keywords: combination.keywords || [],
      tagline: combination.tagline,
      story: combination.story,
      price: typeof combination.price === "number" ? combination.price : 5499, // major INR rupees
      currency: "inr",
      privateOffer: true,
      keepsake: combination.keepsake,
      ritual: combination.ritual,
      luxuryAddOn: combination.luxuryAddOn,
      challenge: combination.challenge,
      desiredShift: combination.desiredShift,
      components: [combination.keepsake?.name || "Sacred Keepsake", combination.ritual?.name || "Sensory Ritual"],
      variantId: primaryLead?.variantId || "variant_curated_hamper",
      image: primaryLead?.image || "/media/shop-wild-poise-card.webp",
      categoryName: INTENTION_META[answers.intention]?.label,
      vastuPlacement: combination.vastuPlacement || null,
      disclaimer: combination.disclaimer || null,
    }
  } else if (primaryLead) {
    primaryOffer = {
      ...primaryLead,
      isHamper: false,
      tagline: INTENTION_META[answers.intention]?.subtitle,
      story: INTENTION_META[answers.intention]?.description,
      categoryName: INTENTION_META[answers.intention]?.label,
    }
  }

  // Two-Product Curated Recommendation Law:
  // Strictly returns TWO curated products from the verified combination matrix:
  // 1. Primary Product: Sacred Keepsake Anchor (or curated hamper containing both)
  // 2. Secondary Product: Companion Sensory Ritual Piece
  const singleOffer = primaryOffer || primaryOffers[0] || (inStock[0] ? presentOffer(inStock[0]) : null)

  let secondaryOffer: any = null
  if (combination?.ritual?.name) {
    secondaryOffer = {
      id: `${combination.combinationId}-ritual`,
      isSecondary: true,
      role: "SECONDARY_COMPANION",
      title: combination.ritual.name,
      roleTitle: combination.ritual.role || "Sensory Daily Ritual",
      description: combination.ritual.description || "",
      symbolism: combination.ritual.symbolism || "",
      howToUse: combination.ritual.howToUse || "",
      price: 1899,
      currency: "inr",
      categoryName: INTENTION_META[answers.intention]?.label,
      image: "/media/shop-navratri-box-card.webp",
    }
  } else if (primaryOffers[1]) {
    secondaryOffer = {
      ...primaryOffers[1],
      isSecondary: true,
      role: "SECONDARY_COMPANION",
      categoryName: INTENTION_META[answers.intention]?.label,
    }
  }

  const returnedOffers = [singleOffer, secondaryOffer].filter(Boolean)
  const secondaryCategories: any[] = []

  let narrative: { whatYouMightBeGoingThrough: string; whyChosen: string; explanation: string }
  if (activeExp) {
    narrative = {
      whatYouMightBeGoingThrough: activeExp.chapterText,
      whyChosen: activeExp.whyChosen,
      explanation: `${activeExp.chapterText}\n\n${activeExp.whyChosen}`.trim(),
    }
  } else {
    narrative = await narrate({
      name: answers.name,
      relation: answers.forWhom === "self" ? "self" : answers.relation,
      intention: answers.intention,
      intentionLabel: INTENTION_META[answers.intention]?.label || answers.intention,
      moonSign: astrologyData?.moonSign,
      dasha: astrologyData?.antardasha,
      setTitle: primaryOffer?.title,
      combination,
      hasProducts: Boolean(singleOffer),
      fallback: `To support you through this chapter, these pieces have been curated to anchor your intention for ${INTENTION_META[answers.intention]?.label}.`,
      titles: [primaryOffer?.title, ...primaryOffers.map((o: any) => o.title)].filter(Boolean),
    })
  }

  return {
    method,
    hasProducts: Boolean(singleOffer),
    whatYouMightBeGoingThrough: narrative.whatYouMightBeGoingThrough,
    whyChosen: narrative.whyChosen,
    explanation: narrative.explanation,
    setTitle: primaryOffer?.title || null,
    collection: combination?.collection || null,
    keywords: combination?.keywords || [],
    combination: combination || null,
    vastuPlacement: combination?.vastuPlacement || null,
    intentionHeading: activeExp?.intentionHeading || null,
    intentionStatement: activeExp?.intentionStatement || null,
    whatThisGiftMeans: activeExp?.whatThisGiftMeans || null,
    contemplationPrompt: activeExp?.contemplationPrompt || combination?.vastuPlacement?.contemplationPrompt || null,
    activeExperience: activeExp ? activeExperienceKey : null,
    disclaimer: combination?.disclaimer || null,
    primaryCategory: {
      intention: answers.intention,
      categoryName: INTENTION_META[answers.intention]?.label,
      subtitle: INTENTION_META[answers.intention]?.subtitle,
      description: INTENTION_META[answers.intention]?.description,
    },
    guide: astrologyData ? {
      moonSign: astrologyData.moonSign,
      antardasha: astrologyData.antardasha,
      mahadasha: astrologyData.mahadasha,
      coverage: "personalized-alignment",
    } : null,
    primaryOffer: singleOffer,
    secondaryOffer,
    offers: returnedOffers,
    secondaryCategories,
  }
}

async function narrate(input: {
  name: string
  relation?: string
  intention: string
  intentionLabel?: string
  moonSign?: string
  dasha?: string
  setTitle?: string | null
  combination?: any
  hasProducts: boolean
  fallback: string
  titles: string[]
}): Promise<{ whatYouMightBeGoingThrough: string; whyChosen: string; explanation: string }> {
  const key = process.env.OPENROUTER_API_KEY || ""
  const model = process.env.OPENROUTER_MODEL || "inclusionai/ling-3.0-flash-sante:free"

  let whatYouMightBeGoingThrough = input.combination?.whatYouMightBeGoingThrough || input.combination?.story || ""
  let whyChosen = input.combination?.whyChosen || ""

  if (!whatYouMightBeGoingThrough) {
    whatYouMightBeGoingThrough = `You may feel an inner transition where established routines no longer inspire, yet your next chapter calls for steady conviction. This is a moment of quiet recalibration, honoring your pace as true clarity emerges.`
  }
  if (!whyChosen) {
    whyChosen = `To support you through this experience, these pieces have been curated to anchor your intention for ${input.intentionLabel || input.intention}. Together with companion heirlooms across your other chapters, they provide tangible grounding for your journey.`
  }

  const defaultResult = {
    whatYouMightBeGoingThrough,
    whyChosen,
    explanation: `${whatYouMightBeGoingThrough}\n\n${whyChosen}`.trim() || input.fallback
  }

  if (!key || !model) return defaultResult

  const systemPrompt = `You are Aster, the luxury Vedic astrology gifting oracle for YOUNOYA ("For every chapter").
You combine Cartier-grade poise, quiet warmth, poetic clarity, and experiential human insight.

CRITICAL INSTRUCTION:
Do NOT say "we calculated your dasha is X and your zodiac sign is Y". Never use clinical calculation jargon.
Instead, speak directly to what ${input.name || "the recipient"} is EXPERIENCING right now in their life chapter based on the subtle emotional landscape of their ${input.moonSign || "natal"} Moon and active ${input.dasha || "planetary"} chapter.

CRITICAL LENGTH RULE: Each section must be concise and distilled — strictly 2 short sentences (maximum 35 to 45 words total per section).

Structure your response into exactly TWO distinct labeled sections:

WHAT YOU MIGHT BE GOING THROUGH:
<Strictly 2 short sentences (max 40 words). Speak directly and empathetically to ${input.name || "the recipient"}. Capture their psychological crossroad, emotional hesitation, or chapter transition. Never make fatalistic predictions.>

WHY THIS WAS CHOSEN FOR YOU:
<Strictly 2 short sentences (max 40 words). Explain how these curated pieces are best suited to ground and support them through this experience, anchoring their chosen focus for ${input.intentionLabel || input.intention} alongside their surrounding life chapters.>`

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(7500),
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 220,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: JSON.stringify({
            name: input.name,
            forWhom: input.relation || "self",
            moonSign: input.moonSign,
            dasha: input.dasha,
            intention: input.intention,
            intentionLabel: input.intentionLabel,
            setTitle: input.setTitle,
            hasProducts: input.hasProducts,
            challenge: input.combination?.challenge,
            desiredShift: input.combination?.desiredShift,
            keepsake: input.combination?.keepsake?.name,
            ritual: input.combination?.ritual?.name,
          }) },
        ],
      }),
    })

    if (!response.ok) return defaultResult
    const payload = await response.json() as any
    const content = payload.choices?.[0]?.message?.content?.trim()
    if (!content) return defaultResult

    const splitMatch = content.split(/WHY THIS WAS CHOSEN FOR YOU:?/i)
    if (splitMatch.length >= 2) {
      const p1 = splitMatch[0].replace(/WHAT YOU MIGHT BE GOING THROUGH:?/i, '').trim()
      const p2 = splitMatch[1].trim()
      if (p1) whatYouMightBeGoingThrough = p1
      if (p2) whyChosen = p2
    } else {
      whyChosen = content
    }

    return {
      whatYouMightBeGoingThrough,
      whyChosen,
      explanation: `${whatYouMightBeGoingThrough}\n\n${whyChosen}`.trim()
    }
  } catch {
    return defaultResult
  }
}


