import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { PRODUCTS } from '../src/data/products.js'
import { NAVRATRI_DAYS } from '../src/data/navratri.js'
import { getSeo, indexableRoutes, KNOWN_POSTS, SITE_URL } from '../src/seo/metadata.js'
import { readPublishedPosts } from '../src/seo/publicBlog.js'
import { articleFallback, journalFallback, renderSeoHtml, renderSitemap } from '../src/seo/html.js'
import { POLICY_ROUTES, policySections } from '../src/data/policies.js'
import { FOUNDER_AWARDS, FOUNDER_EXPERTISE, FOUNDER_MEDIA, FOUNDER_PROFILE } from '../src/data/founder.js'
import { NAVRATRI_PIXEL_PATH, NAVRATRI_PIXEL_FALLBACK } from '../src/lib/navratriPixel.js'

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicRoot = path.join(appRoot, 'public')
const distRoot = path.join(appRoot, 'dist')
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])
const snapshotRoot = path.join(appRoot, '.tmp')
let posts = KNOWN_POSTS
if (process.argv[2] === 'public') {
  try {
    posts = await readPublishedPosts({ apiBase: process.env.SEO_API_BASE, key: process.env.VITE_PUBLISHABLE_KEY })
  } catch (error) {
    console.warn(`Journal snapshot unavailable: ${error.message}. The edge will resolve published articles live.`)
  }
  await mkdir(snapshotRoot, { recursive: true })
  await writeFile(path.join(snapshotRoot, 'seo-posts.json'), JSON.stringify(posts), 'utf8')
} else {
  posts = JSON.parse(await readFile(path.join(snapshotRoot, 'seo-posts.json'), 'utf8'))
}
const routes = indexableRoutes(posts)
let site = { storefrontMode: 'coming-soon', policiesPublished: false, business: { legalName: 'YOUNOYA HOUSE OF ASTRO PRIVATE LIMITED', supportEmail: 'support@younoya.com', dispatchHours: 24, deliveryMinDays: 3, deliveryMaxDays: 5 } }
try {
  const response = await fetch(`${process.env.SEO_API_BASE || 'https://api.younoya.com'}/store/site-config`, { signal: AbortSignal.timeout(4000), headers: { 'x-publishable-api-key': process.env.VITE_PUBLISHABLE_KEY || 'pk_d4577228b532cf8c81a5b63e898652da2dbaf9730acd3f8f449ccda1f8482c75' } })
  if (response.ok) { const value = await response.json(); if (value.business?.legalName && value.business?.supportEmail) site = value }
} catch { /* Use confirmed draft information if the backend cannot be reached during a build. */ }

const ADMIN_SHELL_ROUTES = [
  '/admin',
  '/admin/login',
  '/admin/orders',
  '/admin/customers',
  '/admin/products',
  '/admin/journal',
  '/admin/journal/new',
  '/admin/team',
  '/admin/themes',
  '/admin/rules',
  '/admin/metadata',
  '/admin/launch',
]

async function writeDiscoveryFiles() {
  const sitemap = renderSitemap(routes)
  const robots = `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
  const listing = PRODUCTS.map(product => `- [${product.name}](${SITE_URL}/product/${product.handle}): ${product.tagline}. Displayed price ${product.price}.`).join('\n')
  const llms = `# Younoya\n\n> Intentional gifting and considered keepsakes inspired by astrology. Operated by ${site.business.legalName}.\n\n## Explore\n\n- [Younoya](${SITE_URL}/): ${site.storefrontMode === 'coming-soon' ? 'the coming-soon introduction' : 'the current collection'}.\n- [The collection](${SITE_URL}/shop): keepsakes with product details and displayed prices.\n- [About the Founder — Dr. Savvy Singh](${SITE_URL}/founder): Celebrity Astrologer, Scientific Vaastu Expert & Astro Vaastu Savvy.\n- [Let Younoya choose](${SITE_URL}/find-a-gift): optional astrology-inspired guidance and intentional gift curation.\n- [The Journal](${SITE_URL}/blog): stories of intention, ritual and astrology-backed gifting.\n\n## Policies and support\n\n${Object.entries(POLICY_ROUTES).map(([route,title]) => `- [${title}](${SITE_URL}${route})`).join('\n')}\n\nSupport: ${site.business.supportEmail}. ${site.policiesPublished ? 'Published policy information is available at the links above.' : 'Policy information is in draft while online ordering is prepared.'}\n\n## The collection\n\n${listing}\n\n## Notes\n\nProduct pages describe displayed prices, materials, intentions and care. Prices, serviceability, availability and the final payable total are confirmed at checkout when ordering is enabled.\n`
  await Promise.all([
    writeFile(path.join(publicRoot, 'sitemap.xml'), sitemap, 'utf8'),
    writeFile(path.join(publicRoot, 'robots.txt'), robots, 'utf8'),
    writeFile(path.join(publicRoot, 'llms.txt'), llms, 'utf8'),
    writeFile(path.join(publicRoot, 'llm.txt'), llms, 'utf8'),
  ])
  console.log(`Generated sitemap.xml, robots.txt, llms.txt and llm.txt for ${routes.length} pages.`)
}

function fallbackContent(route, seo) {
  if (route.startsWith('/admin')) return `<main><h1>Younoya Console</h1><p>Administrative portal for the Younoya team.</p></main>`
  if (POLICY_ROUTES[route]) return `<main><h1>${escapeHtml(POLICY_ROUTES[route])}</h1><p>${site.policiesPublished ? 'Published policy' : 'Draft information. Online ordering is being prepared.'}</p>${policySections(route,site.business).map(([title,text]) => `<section><h2>${escapeHtml(title)}</h2><p>${escapeHtml(text)}</p></section>`).join('')}<a href="mailto:${escapeHtml(site.business.supportEmail)}">Contact support</a></main>`
  if (route === '/') return `<main><h1>${site.storefrontMode === 'coming-soon' ? 'YOUNOYA — Coming Soon' : 'The Younoya collection'}</h1><p>${escapeHtml(seo.description)}</p><a href="/shop">Explore the collection</a></main>`
  if (route === '/shop') return `<main><h1>The Younoya collection</h1><p>${escapeHtml(seo.description)}</p><ul>${PRODUCTS.map(product => `<li><a href="/product/${product.handle}">${escapeHtml(product.name)}</a> — ${escapeHtml(product.price)}</li>`).join('')}</ul></main>`
  if (route === '/founder') return `<main><h1>${escapeHtml(FOUNDER_PROFILE.name)} (${escapeHtml(FOUNDER_PROFILE.moniker)})</h1><p>${escapeHtml(FOUNDER_PROFILE.summary)}</p><section><h2>Areas of Expertise</h2><ul>${FOUNDER_EXPERTISE.map(e => `<li><strong>${escapeHtml(e.title)}</strong>: ${escapeHtml(e.summary)}</li>`).join('')}</ul></section><section><h2>Awards and Recognitions</h2><ul>${FOUNDER_AWARDS.map(a => `<li>${escapeHtml(a.year)} — ${escapeHtml(a.title)} (${escapeHtml(a.venue)})</li>`).join('')}</ul></section><section><h2>Media Presence</h2><p><span lang="hi">${escapeHtml(FOUNDER_MEDIA.featuredShow)}</span> on ${escapeHtml(FOUNDER_MEDIA.featuredNetworks)}. Networks: ${escapeHtml(FOUNDER_MEDIA.channels.join(', '))}.</p></section></main>`
  if (route === '/find-a-gift') return `<main><h1>Let Younoya help you choose</h1><p>${escapeHtml(seo.description)}</p><p><a href="/shop">Explore the collection</a>.</p></main>`
  if (route === '/blog') return journalFallback(posts)
  if (route.startsWith('/blog/')) {
    const post = posts.find(post => `/blog/${post.slug}` === route)
    return post ? articleFallback(post) : ''
  }
  const product = seo.product
  if (product?.kind === 'money-amplifier') return `<main><nav><a href="/shop">The collection</a></nav><h1>${escapeHtml(product.name)}</h1><p>${escapeHtml(product.subtitle)}</p><p>${escapeHtml(product.price)}</p><p>${escapeHtml(product.intentionStory)}</p><h2>Curated 2-in-1 piece details</h2><ul><li>Material: ${escapeHtml(product.specs.material)}</li><li>Dimensions: ${escapeHtml(product.specs.dimensions)}</li><li>Weight: ${escapeHtml(product.specs.weight)}</li><li>Care: ${escapeHtml(product.specs.care)}</li></ul><p>Consecrated with care for your sacred altar or living sanctuary.</p></main>`
  if (product?.kind === 'kalash') return `<main><nav><a href="/shop">The collection</a></nav><h1>${escapeHtml(product.name)}</h1><p>${escapeHtml(product.subtitle)}</p><p>${escapeHtml(product.price)}</p><p>${escapeHtml(product.intentionStory)}</p><h2>Ritual essentials</h2><p>Gomti chakra, kamal gatta, kaudiyan, rose quartz crystals, citrine crystals and coins.</p><p>Photographs are AI-styled; background flowers and lamps are props. The falling-items composition is illustrative and does not represent exact quantities.</p><p>Traditional devotional intentions do not guarantee personal or financial outcomes.</p></main>`
  if (product?.kind === 'ritual-box') return `<main><nav><a href="/shop">The collection</a></nav><h1>${escapeHtml(product.displayName || product.name)}</h1><p>${escapeHtml(product.displaySubtitle)}</p><p>₹1,499 · complete nine-day set</p><p>${escapeHtml(product.intentionStory)}</p><p>Photographs show the complete box and daily kit details. Background flowers and idols are styling props and are not included.</p>${NAVRATRI_DAYS.map(day => `<section><h2>Day ${day.day}: ${escapeHtml(day.deity)}</h2><p lang="hi">${escapeHtml(day.hindi)}</p><p>${escapeHtml(day.colour)}</p><ul>${day.contents.map(item=>`<li>${escapeHtml(item)}</li>`).join('')}</ul></section>`).join('')}</main>`
  if (product) return `<main><nav><a href="/shop">The collection</a></nav><h1>${escapeHtml(product.name)}</h1><p>${escapeHtml(product.subtitle)}</p><p>${escapeHtml(product.price)}</p><p>${escapeHtml(product.intentionStory)}</p><h2>Piece details</h2><ul><li>Dimensions: ${escapeHtml(product.specs.dimensions)}</li><li>Weight: ${escapeHtml(product.specs.weight)}</li><li>Colour: ${escapeHtml(product.specs.color)}</li></ul></main>`
  return `<main><h1>${escapeHtml(seo.title)}</h1><p>${escapeHtml(seo.description)}</p></main>`
}

function routeHtml(template, route) {
  const seo = getSeo(route, site.storefrontMode, posts)
  const post = posts.find(post => `/blog/${post.slug}` === route)
  const bootstrap = post?.published ? { post, generatedAt: Date.now() } : route === '/blog' && posts.every(post => post.published) ? { posts, count: posts.length, generatedAt: Date.now() } : undefined
  return renderSeoHtml(template, seo, { fallback: `${fallbackContent(route, seo)}${route === NAVRATRI_PIXEL_PATH ? NAVRATRI_PIXEL_FALLBACK : ''}`, bootstrap })
}

async function safeWriteFile(target, content) {
  for (let i = 0; i < 5; i++) {
    try {
      await writeFile(target, content, 'utf8')
      return
    } catch (err) {
      if (i === 4) throw err
      await new Promise((r) => setTimeout(r, 150 * (i + 1)))
    }
  }
}

async function writeRoutePages() {
  const template = await readFile(path.join(distRoot, 'index.html'), 'utf8')
  for (const route of ['/', '/find-a-gift', '/checkout', '/account/orders', ...routes, ...ADMIN_SHELL_ROUTES]) {
    const target = route === '/' ? path.join(distRoot, 'index.html') : path.join(distRoot, route.slice(1), 'index.html')
    await mkdir(path.dirname(target), { recursive: true })
    await safeWriteFile(target, routeHtml(template, route))
  }
  const notFound = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,follow"><title>Page not found | Younoya</title></head><body><main><h1>This path has wandered.</h1><p><a href="/shop">Explore the Younoya collection</a>.</p></main></body></html>`
  await safeWriteFile(path.join(distRoot, '404.html'), notFound)
  console.log(`Generated ${routes.length} indexable route shells, 4 excluded public/private shells, ${ADMIN_SHELL_ROUTES.length} admin shells, and 404.html.`)
}

if (process.argv[2] === 'public') await writeDiscoveryFiles()
else if (process.argv[2] === 'dist') await writeRoutePages()
else throw new Error('Usage: node scripts/generate-seo.mjs public|dist')
