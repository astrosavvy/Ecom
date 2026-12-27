import { PRODUCTS } from '../data/products.js'
import { POLICY_ROUTES } from '../data/policies.js'
import { FOUNDER_AWARDS, FOUNDER_CONNECT, FOUNDER_PHOTOS, FOUNDER_PROFILE } from '../data/founder.js'
import { getBlogSeo } from './blog.js'
import { SITE_URL } from './site.js'

export { SITE_URL }

export const KNOWN_POSTS = [
  {
    slug: 'why-younoya-is-different-from-a-traditional-astrology-store',
    title: 'Why Younoya Is Different From a Traditional Astrology Store',
    description: 'Explore how Younoya reimagines astrology-inspired gifting through handcrafted keepsakes, intentional aesthetics, and authentic symbolism.',
    image: '/media/blog/why-younoya-is-different.webp',
    published_at: '2026-09-29T08:57:59.260Z',
  },
  {
    slug: 'thoughtful-gifts-inspired-by-astrology',
    title: 'Thoughtful Gifts Inspired by Astrology',
    description: 'Explore how aligning keepsakes with planetary energies and sacred intentions creates gifts of enduring resonance.',
    image: '/media/blog/thoughtful-gifts-inspired-by-astrology.webp',
    published_at: '2026-09-07T07:18:57.806Z',
  },
]

const absolute = path => `${SITE_URL}${path}`
const cleanPath = path => path === '/' ? '/' : path.replace(/\/+$/, '')

export function getSeo(pathname, storefrontMode = 'shop', posts = KNOWN_POSTS) {
  const path = cleanPath(pathname)

  if (path === '/') return {
    path,
    noindex: storefrontMode === 'coming-soon',
    title: storefrontMode === 'coming-soon' ? 'YOUNOYA — Coming Soon | Astrology-Backed Gifting' : 'YOUNOYA | Meaningful Gifts & Keepsakes',
    description: storefrontMode === 'coming-soon' ? 'Younoya is preparing to open its doors. Astrology-backed gifting for every chapter.' : 'Explore the Younoya collection of meaningful keepsakes and considered gifts, with personal guidance for every chapter.',
    image: '/media/diorama-arrival-desktop.webp',
    schema: [
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Younoya',
        legalName: 'YOUNOYA HOUSE OF ASTRO PRIVATE LIMITED',
        url: absolute('/'),
        logo: absolute('/brand.webp'),
        email: FOUNDER_CONNECT.younoyaEmail,
        areaServed: 'IN',
        sameAs: [FOUNDER_CONNECT.instagramUrl, FOUNDER_CONNECT.youtubeUrl],
        founder: { '@type': 'Person', name: FOUNDER_PROFILE.name, url: absolute('/founder') },
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'customer support',
          email: FOUNDER_CONNECT.younoyaEmail,
          url: absolute('/contact'),
          availableLanguage: ['en', 'hi'],
          hoursAvailable: {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
            opens: '11:00',
            closes: '19:00',
          },
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Younoya',
        url: absolute('/'),
        description: 'Astrology-backed gifting, curated gift hampers, and consecrated keepsakes.',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Featured Younoya Keepsakes',
        itemListElement: PRODUCTS.slice(0, 6).map((product, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: product.name,
          url: absolute(`/product/${product.handle}`),
        })),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: PRODUCTS[0].displayName || PRODUCTS[0].name,
        image: absolute(PRODUCTS[0].primaryImage),
        description: PRODUCTS[0].intentionStory,
        brand: { '@type': 'Brand', name: 'Younoya' },
        url: absolute(`/product/${PRODUCTS[0].handle}`),
        offers: {
          '@type': 'Offer',
          url: absolute(`/product/${PRODUCTS[0].handle}`),
          priceCurrency: 'INR',
          price: PRODUCTS[0].priceNum,
          availability: 'https://schema.org/InStock',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'What does Younoya offer?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Younoya curates astrology-backed gift hampers, ritual sets such as the Diwali Wealth Kalash and Money Amplifier & Protector Set, and symbolic brooches chosen with intention.',
            },
          },
          {
            '@type': 'Question',
            name: 'Do you offer shipping across India?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. We offer free shipping to serviceable addresses in India, with dispatch within 24 hours of payment confirmation and estimated delivery in 3–5 working days.',
            },
          },
          {
            '@type': 'Question',
            name: 'How can I contact Younoya support?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Write to support@younoya.com. Our support hours are Monday to Sunday, 11:00 AM to 7:00 PM IST.',
            },
          },
        ],
      },
    ],
  }

  if (POLICY_ROUTES[path]) return { path, title: `${POLICY_ROUTES[path]} | Younoya`,
    description: `${POLICY_ROUTES[path]} for YOUNOYA HOUSE OF ASTRO PRIVATE LIMITED. Shipping, order care and assistance at support@younoya.com.`,
    schema: { '@context': 'https://schema.org', '@type': path === '/contact' ? 'ContactPage' : 'WebPage', name: POLICY_ROUTES[path], url: absolute(path) } }
  if (path.startsWith('/account/')) return { path, title: 'Your orders | Younoya', description: 'Your private Younoya order history and atelier support.', noindex: true }
  if (path === '/shop') return {
    path,
    title: 'Explore Meaningful Gifts & Keepsakes | Younoya',
    description: 'Discover the Diwali Wealth Kalash, Money Amplifier & Protector Set, and the curated Younoya brooch collection. Considered rituals and symbolic keepsakes for every chapter.',
    image: PRODUCTS[0].primaryImage,
    schema: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'The Younoya Collection',
      url: absolute(path),
      description: 'Considered keepsakes for the people and moments that matter.',
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: PRODUCTS.map((product, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: product.name,
          url: absolute(`/product/${product.handle}`),
        })),
      },
    },
  }

  if (path === '/founder' || path === '/about' || path === '/about-founder') return {
    path: '/founder',
    title: 'Savvy Singh — Founder, YOUNOYA | Our Vision',
    description: 'Discover the vision behind YOUNOYA, founded by Astrologer & Vastu expert Savvy Singh — bringing calm, astrology-backed intentional gifting and modern Indian keepsakes to every chapter.',
    image: FOUNDER_PHOTOS.heroPortrait.src1200,
    schema: [
      {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: 'The Vision of YOUNOYA — Savvy Singh',
        url: absolute('/founder'),
        description: FOUNDER_PROFILE.summary,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: 'Savvy Singh',
        jobTitle: 'Founder, YOUNOYA · Astrologer & Vastu expert',
        description: FOUNDER_PROFILE.summary,
        image: absolute(FOUNDER_PHOTOS.heroPortrait.src1200),
        url: absolute('/founder'),
        worksFor: { '@type': 'Organization', name: 'Younoya', url: SITE_URL },
        knowsAbout: ['Vedic Astrology', 'Vastu', 'Numerology', 'Intentional Gifting'],
        award: FOUNDER_AWARDS.map(a => `${a.title} (${a.venue}, ${a.year})`),
        sameAs: [FOUNDER_CONNECT.instagramUrl, FOUNDER_CONNECT.youtubeUrl],
      },
    ],
  }

  if (path === '/find-a-gift') return {
    path,
    noindex: true,
    title: 'Let Younoya Help You Choose a Gift',
    description: 'Tell us the occasion and the person you have in mind. Explore a guided Younoya gift edit with meaningful keepsakes chosen for your moment.',
    image: '/media/guide-listen.webp',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Let Younoya Help You Choose a Gift',
      url: absolute(path),
    },
  }

  if (path === '/blog' || path === '/journal') return {
    path: '/blog',
    title: 'The Journal — Stories of Intention, Ritual & Affection | Younoya',
    description: 'Explore Younoya’s reflections on astrology-backed gifting, planetary resonance, and the sacred art of intentional keepsakes.',
    image: '/media/diorama-handover-desktop.webp',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'The Younoya Journal',
      url: absolute('/blog'),
      description: 'Stories of intention, ritual, and affection by Younoya Atelier.',
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: posts.map((post, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: post.title,
          url: absolute(`/blog/${post.slug}`),
        })),
      },
    },
  }

  const blogSlug = path.match(/^\/blog\/([a-z0-9-]+)$/)?.[1]
  const blogPost = posts.find(item => item.slug === blogSlug)
  if (blogPost) return getBlogSeo(blogPost)
  // A new admin-published slug is resolved asynchronously by SeoHead, not a 404.
  if (blogSlug) return { path, title: 'The Journal | Younoya', description: 'Stories of intention, ritual and thoughtful gifting from Younoya.', article: true }

  const handle = path.match(/^\/product\/([a-z0-9-]+)$/)?.[1]
  const product = PRODUCTS.find(item => item.handle === handle)
  if (product) return {
    path,
    title: product.seoTitle || `${product.name} | Younoya`,
    description: product.seoDescription || `${product.name} — ${product.tagline}. Explore its symbolism, measured details and price at Younoya.`,
    image: product.primaryImage,
    product,
    schema: [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.displayName || product.name,
        image: product.gallery ? product.gallery.map(photo => absolute(photo.src)) : absolute(product.primaryImage),
        description: product.intentionStory,
        brand: { '@type': 'Brand', name: 'Younoya' },
        ...(['ritual-box','kalash'].includes(product.kind) ? { sku: product.sku } : { offers: { '@type': 'Offer', url: absolute(path), priceCurrency: 'INR', price: product.priceNum } }),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: absolute('/') },
          { '@type': 'ListItem', position: 2, name: 'The collection', item: absolute('/shop') },
          { '@type': 'ListItem', position: 3, name: product.name, item: absolute(path) },
        ],
      },
    ],
  }

  if (path.startsWith('/admin')) return {
    path,
    title: 'Console | Younoya',
    description: 'Younoya Management Console.',
    noindex: true,
  }

  if (path === '/checkout' || path.startsWith('/offer/')) return {
    path,
    title: path === '/checkout' ? 'Secure checkout | Younoya' : 'Private edition | Younoya',
    description: 'A Younoya selection chosen with intention. Current price and availability are checked at checkout.',
    noindex: true,
  }

  if (path.startsWith('/reveal') || path.startsWith('/unboxing')) return {
    path,
    title: 'Your gift edition | Younoya',
    description: 'The pieces, meaning and intention behind your Younoya gift edition.',
    noindex: true,
  }

  return {
    path,
    title: 'Page not found | Younoya',
    description: 'Explore the Younoya collection of meaningful gifts and keepsakes.',
    noindex: true,
  }
}

export function indexableRoutes(posts = KNOWN_POSTS) {
  return [
    '/',
    '/shop',
    '/founder',
    '/blog',
    ...Object.keys(POLICY_ROUTES),
    ...posts.map(post => `/blog/${post.slug}`),
    ...PRODUCTS.map(product => `/product/${product.handle}`),
  ]
}

export function buildSitemapLastmod(posts = KNOWN_POSTS, defaultDate = new Date().toISOString().slice(0, 10)) {
  const map = {}
  for (const post of posts) {
    const stamp = post.updated_at || post.published_at
    if (stamp && Number.isFinite(Date.parse(stamp))) map[`/blog/${post.slug}`] = new Date(stamp).toISOString().slice(0, 10)
  }
  const latestPostDate = Object.values(map).sort().at(-1) || defaultDate
  map['/blog'] = latestPostDate
  for (const route of ['/', '/shop', '/founder', ...Object.keys(POLICY_ROUTES), ...PRODUCTS.map(product => `/product/${product.handle}`)]) {
    map[route] = defaultDate
  }
  return map
}

export function getInitialSeo(pathname, storefrontMode, bootstrap) {
  if (bootstrap?.post && cleanPath(pathname) === `/blog/${bootstrap.post.slug}`) return getBlogSeo(bootstrap.post)
  return getSeo(pathname, storefrontMode, bootstrap?.posts)
}
