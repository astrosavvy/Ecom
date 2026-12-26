import { PRODUCTS } from '../data/products.js'
import { POLICY_ROUTES } from '../data/policies.js'
import { FOUNDER_CONNECT, FOUNDER_PROFILE } from '../data/founder.js'
import { SITE_URL } from '../seo/site.js'

const REGISTERED_FLAG = '__younoyaWebMcpRegistered'

const jsonResult = (payload) => ({
  content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
})

function buildTools() {
  return [
    {
      name: 'search_younoya_catalog',
      description: 'Search Younoya keepsakes, brooches, and ritual sets by keyword or intention.',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Optional keyword (e.g. kalash, eagle, protection, wealth).' },
          intention: {
            type: 'string',
            description: 'Optional intention filter: wealth-prosperity, confidence-power, protection, love-connection, or vitality-balance.',
          },
          limit: { type: 'number', description: 'Maximum results to return (default 10, max 20).' },
        },
      },
      execute: async (input = {}) => {
        const q = String(input.query || '').trim().toLowerCase()
        const intention = String(input.intention || '').trim().toLowerCase()
        const limit = Math.max(1, Math.min(20, Number(input.limit) || 10))
        const matches = PRODUCTS.filter((p) => {
          if (intention && p.intention !== intention) return false
          if (!q) return true
          return [p.name, p.tagline, p.motif, p.subtitle, p.intentionStory].some((field) =>
            String(field || '').toLowerCase().includes(q),
          )
        })
          .slice(0, limit)
          .map((p) => ({
            handle: p.handle,
            name: p.name,
            price: p.price,
            priceInr: p.priceNum,
            intention: p.intention,
            tagline: p.tagline,
            url: `${SITE_URL}/product/${p.handle}`,
          }))
        return jsonResult({ count: matches.length, products: matches })
      },
    },
    {
      name: 'get_younoya_product',
      description: 'Retrieve full details, price, symbolism, and specs for a Younoya product by handle.',
      inputSchema: {
        type: 'object',
        properties: {
          handle: { type: 'string', description: 'Product handle (e.g. diwali-wealth-kalash, wings-of-glory).' },
        },
        required: ['handle'],
      },
      execute: async (input = {}) => {
        const product = PRODUCTS.find((p) => p.handle === String(input.handle || '').trim())
        if (!product) return jsonResult({ error: 'Product not found', availableHandles: PRODUCTS.map((p) => p.handle) })
        return jsonResult({
          handle: product.handle,
          name: product.name,
          subtitle: product.subtitle,
          price: product.price,
          priceInr: product.priceNum,
          intention: product.intention,
          element: product.element,
          story: product.intentionStory,
          specs: product.specs,
          url: `${SITE_URL}/product/${product.handle}`,
        })
      },
    },
    {
      name: 'get_younoya_business_info',
      description: 'Return verified Younoya legal entity, contact email, social profiles, founder, and policy URLs.',
      inputSchema: { type: 'object', properties: {} },
      execute: async () =>
        jsonResult({
          brand: 'Younoya',
          legalName: 'YOUNOYA HOUSE OF ASTRO PRIVATE LIMITED',
          website: SITE_URL,
          supportEmail: FOUNDER_CONNECT.younoyaEmail,
          workingHours: 'Monday – Sunday, 11:00 AM – 7:00 PM IST',
          shipping: 'Free shipping across India; dispatch within 24 hours; estimated delivery 3–5 working days.',
          founder: FOUNDER_PROFILE.name,
          sameAs: [FOUNDER_CONNECT.instagramUrl, FOUNDER_CONNECT.youtubeUrl],
          policies: Object.entries(POLICY_ROUTES).map(([path, title]) => ({
            title,
            url: `${SITE_URL}${path}`,
          })),
        }),
    },
    {
      name: 'navigate_younoya',
      description: 'Navigate the current browser tab to a public Younoya storefront page.',
      inputSchema: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'Relative path such as /, /shop, /founder, /blog, /find-a-gift, /contact, or /product/<handle>.',
          },
        },
        required: ['path'],
      },
      execute: async (input = {}) => {
        const target = String(input.path || '/').trim()
        if (!target.startsWith('/') || target.startsWith('//') || target.startsWith('/admin')) {
          return jsonResult({ error: 'Only safe relative storefront paths are allowed.' })
        }
        window.location.assign(target)
        return jsonResult({ navigatedTo: target })
      },
    },
  ]
}

export function registerWebMcpTools() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return
  const modelContext = navigator.modelContext
  if (!modelContext || typeof modelContext.registerTool !== 'function') return
  if (window[REGISTERED_FLAG]) return
  window[REGISTERED_FLAG] = true
  for (const tool of buildTools()) {
    try {
      modelContext.registerTool(tool)
    } catch {
      /* Ignore duplicate registration or browser policy errors. */
    }
  }
}
