import { PRODUCTS } from '../data/products.js'
import { POLICY_ROUTES, policySections } from '../data/policies.js'
import { FOUNDER_AWARDS, FOUNDER_CONNECT, FOUNDER_EXPERTISE, FOUNDER_PROFILE } from '../data/founder.js'
import { plainText } from './blog.js'
import { SITE_URL } from './site.js'

const BUSINESS = {
  legalName: 'YOUNOYA HOUSE OF ASTRO PRIVATE LIMITED',
  supportEmail: 'support@younoya.com',
  dispatchHours: 24,
  deliveryMinDays: 3,
  deliveryMaxDays: 5,
}

export function prefersMarkdown(request) {
  const accept = (request.headers.get('accept') || '').toLowerCase()
  if (!accept.includes('text/markdown')) return false
  // Respect explicit preference for HTML if ranked higher with q values
  const parts = accept.split(',').map((entry) => {
    const [rawType, ...params] = entry.trim().split(';')
    const qParam = params.find((p) => p.trim().startsWith('q='))
    const q = qParam ? Number(qParam.split('=')[1]) : 1
    return { type: rawType.trim(), q: Number.isFinite(q) ? q : 1 }
  })
  const md = parts.find((p) => p.type === 'text/markdown')?.q ?? 0
  const html = parts.find((p) => p.type === 'text/html')?.q ?? 0
  return md > 0 && md >= html
}

export function renderMarkdownForRoute(path, { posts = [], post = null } = {}) {
  const normalized = path.replace(/\/+$/, '') || '/'

  if (normalized === '/') {
    return `# YOUNOYA — Astrology-led gifting

> Gifts guided by birth details and the current dasha, for yourself or someone you care about. Operated by ${BUSINESS.legalName}.

## You choose who it's for. Their sky helps set the intention.

## Read from the moment of birth
- Birth details: date, time and place
- Your chart: where the Moon stood
- Current dasha: the planetary period running now

## A gift for the phase you're in
A signature box with a keepsake chosen for the chart, an intention card and a note on how to use it.

> YOUNOYA products are thoughtfully curated for their craftsmanship, traditional symbolism and capacity to inspire reflection and intentional everyday rituals. Their symbolic associations do not guarantee health, emotional, financial or other outcomes.

## Navigation
- [About](${SITE_URL}/about)
- [Founder](${SITE_URL}/founder)
- [Journal](${SITE_URL}/blog)
- [Shop](${SITE_URL}/shop)
- [Contact](${SITE_URL}/contact)
- [Terms](${SITE_URL}/terms-and-conditions)
- [Privacy](${SITE_URL}/privacy-policy)
- [Shipping](${SITE_URL}/shipping-policy)
- [Refunds](${SITE_URL}/cancellation-and-refunds)
- [${BUSINESS.supportEmail}](mailto:${BUSINESS.supportEmail})

## Machine-Readable Resources
- [llms.txt](${SITE_URL}/llms.txt)
- [XML Sitemap](${SITE_URL}/sitemap.xml)
- [MCP Server Card](${SITE_URL}/.well-known/mcp/server-card.json)
`
  }

  if (normalized === '/shop') {
    const items = PRODUCTS.map(
      (p) => `- [${p.name}](${SITE_URL}/product/${p.handle}) — ${p.price} · ${p.tagline}`,
    ).join('\n')
    return `# The Younoya Collection

Considered keepsakes and astrology-backed gift sets for every chapter.

## Products (${PRODUCTS.length})
${items}

Support: [${BUSINESS.supportEmail}](mailto:${BUSINESS.supportEmail})
`
  }

  if (normalized === '/founder') {
    const expertise = FOUNDER_EXPERTISE.map((e) => `- **${e.title}**: ${e.summary}`).join('\n')
    const awards = FOUNDER_AWARDS.map((a) => `- ${a.year} — ${a.title} (${a.venue})`).join('\n')
    return `# ${FOUNDER_PROFILE.name} — ${FOUNDER_PROFILE.moniker}

${FOUNDER_PROFILE.summary}

${FOUNDER_PROFILE.experienceLead}

## Areas of Expertise
${expertise}

## Awards and Recognitions
${awards}

## Connect
- Instagram: ${FOUNDER_CONNECT.instagramUrl}
- YouTube: ${FOUNDER_CONNECT.youtubeUrl}
- Support Email: [${FOUNDER_CONNECT.younoyaEmail}](mailto:${FOUNDER_CONNECT.younoyaEmail})
`
  }

  if (POLICY_ROUTES[normalized]) {
    const sections = policySections(normalized, BUSINESS)
      .map(([title, body]) => `## ${title}\n${body}`)
      .join('\n\n')
    return `# ${POLICY_ROUTES[normalized]} | Younoya\n\n${sections}\n`
  }

  if (normalized === '/blog') {
    const list = posts
      .map((item) => `- [${plainText(item.title)}](${SITE_URL}/blog/${item.slug})${item.excerpt || item.description ? ` — ${plainText(item.excerpt || item.description)}` : ''}`)
      .join('\n')
    return `# The Younoya Journal\n\nStories of intention, ritual, and astrology-backed gifting.\n\n${list}\n`
  }

  if (normalized.startsWith('/blog/') && post) {
    return `# ${plainText(post.title)}\n\nBy ${post.author || 'YOUNOYA Atelier'}${post.published_at ? ` · ${String(post.published_at).slice(0, 10)}` : ''}\n\n${plainText(post.content)}\n\n[Return to The Journal](${SITE_URL}/blog) · [Explore the Collection](${SITE_URL}/shop)\n`
  }

  const handle = normalized.match(/^\/product\/([a-z0-9-]+)$/)?.[1]
  if (handle) {
    const product = PRODUCTS.find((p) => p.handle === handle)
    if (!product) return null
    const specs = [
      product.specs?.dimensions ? `- Dimensions: ${product.specs.dimensions}` : '',
      product.specs?.weight ? `- Weight: ${product.specs.weight}` : '',
      product.specs?.color ? `- Finish: ${product.specs.color}` : '',
      product.specs?.material ? `- Material: ${product.specs.material}` : '',
      product.specs?.care ? `- Care: ${product.specs.care}` : '',
    ]
      .filter(Boolean)
      .join('\n')
    return `# ${product.name}

- Price: ${product.price} (INR)
- URL: ${SITE_URL}/product/${product.handle}
- Tagline: ${product.tagline}

${product.intentionStory}
${specs ? `\n## Details\n${specs}\n` : ''}
Free shipping across India (dispatch within ${BUSINESS.dispatchHours}h; estimated delivery ${BUSINESS.deliveryMinDays}–${BUSINESS.deliveryMaxDays} working days).
Support: [${BUSINESS.supportEmail}](mailto:${BUSINESS.supportEmail})
`
  }

  return null
}
