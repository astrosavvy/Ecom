import { blogSlug, getBlogSeo } from '../src/seo/blog.js'
import { buildSitemapLastmod, getSeo, indexableRoutes } from '../src/seo/metadata.js'
import { articleFallback, journalFallback, renderSeoHtml, renderSitemap } from '../src/seo/html.js'
import { prefersMarkdown, renderMarkdownForRoute } from '../src/seo/markdown.js'
import { readPublishedPost, readPublishedPosts } from '../src/seo/publicBlog.js'
import { PRODUCTS } from '../src/data/products.js'
import { POLICY_ROUTES } from '../src/data/policies.js'

const DISCOVERY_LINKS = [
  '</llms.txt>; rel="describedby"; type="text/plain"',
  '</sitemap.xml>; rel="sitemap"; type="application/xml"',
  '</.well-known/mcp/server-card.json>; rel="service-desc"; type="application/json"',
].join(', ')

function withDiscoveryLinks(response, { path, includeMarkdownAlt = false } = {}) {
  const headers = new Headers(response.headers)
  const links = includeMarkdownAlt
    ? `${DISCOVERY_LINKS}, <${path}>; rel="alternate"; type="text/markdown"`
    : DISCOVERY_LINKS
  headers.set('Link', links)
  headers.append('Vary', 'Accept')
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}

function markdownResponse(request, markdown, path) {
  return new Response(request.method === 'HEAD' ? null : markdown, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      'Vary': 'Accept',
      'Link': `${DISCOVERY_LINKS}, <${path}>; rel="canonical"`,
      'X-Robots-Tag': 'index,follow',
    },
  })
}

function isDynamicClientRoute(path) {
  return (
    path === '/reveal' ||
    path.startsWith('/reveal/') ||
    path === '/unboxing' ||
    path.startsWith('/unboxing/') ||
    path.startsWith('/offer/') ||
    path.startsWith('/account/orders/') ||
    path.startsWith('/admin/')
  )
}

function isKnownProduct(path) {
  const handle = path.match(/^\/product\/([a-z0-9-]+)$/)?.[1]
  return Boolean(handle && PRODUCTS.some((p) => p.handle === handle))
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const path = url.pathname.replace(/\/+$/, '') || '/'

    // Canonical redirects (including archived seasonal festival products)
    if (path === '/product/navratri-shringaar-box' || path === '/product/diwali-wealth-kalash') {
      url.pathname = '/shop'
      return Response.redirect(url.href, 301)
    }
    if (path === '/product/solar-embrace') {
      url.pathname = '/product/wild-poise'
      return Response.redirect(url.href, 301)
    }
    if (path === '/about' || path === '/about-founder') {
      url.pathname = '/founder'
      return Response.redirect(url.href, 301)
    }
    const journalPath = path === '/journal' || path.startsWith('/journal/')
    if (journalPath || ((path === '/blog' || path.startsWith('/blog/')) && (url.pathname !== path || path.endsWith('/index.html')))) {
      url.pathname = path.replace(/^\/journal/, '/blog').replace(/\/index\.html$/, '')
      return Response.redirect(url.href, 301)
    }

    // SEP-1649 MCP Server Card — guarantee JSON, never SPA HTML
    if (path === '/.well-known/mcp/server-card.json') {
      const card = await env.ASSETS.fetch(request)
      const headers = new Headers(card.headers)
      headers.set('Content-Type', 'application/json; charset=utf-8')
      headers.set('Cache-Control', 'public, max-age=3600')
      return new Response(request.method === 'HEAD' ? null : card.body, { status: card.ok ? 200 : 404, headers })
    }

    // Dynamic XML sitemap with real lastmod dates
    if (path === '/sitemap.xml') {
      if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } })
      const options = { apiBase: env.PUBLIC_API_BASE, key: env.PUBLIC_STOREFRONT_KEY }
      try {
        const posts = await readPublishedPosts(options)
        const routes = indexableRoutes(posts)
        const lastmod = buildSitemapLastmod(posts)
        return new Response(request.method === 'HEAD' ? null : renderSitemap(routes, lastmod), {
          headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate' },
        })
      } catch {
        return new Response(request.method === 'HEAD' ? null : 'The sitemap is temporarily unavailable. Please try again shortly.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '60' },
        })
      }
    }

    // Explicit robots.txt passthrough
    if (path === '/robots.txt') {
      return env.ASSETS.fetch(request)
    }

    // Unknown /product/* paths return real HTTP 404 instead of SPA 200
    if (path.startsWith('/product/') && !isKnownProduct(path)) {
      const notFoundAsset = await env.ASSETS.fetch(new Request(new URL('/404.html', url), { headers: { Accept: 'text/html' } }))
      return new Response(request.method === 'HEAD' ? null : notFoundAsset.body, {
        status: 404,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Robots-Tag': 'noindex,follow' },
      })
    }

    // Public storefront routes supporting Markdown negotiation & RFC 8288 Link headers
    const isPublicMarkdownRoute = path === '/' || path === '/shop' || path === '/founder' || Boolean(POLICY_ROUTES[path]) || isKnownProduct(path)
    if (isPublicMarkdownRoute) {
      if (['GET', 'HEAD'].includes(request.method) && prefersMarkdown(request)) {
        const md = renderMarkdownForRoute(path)
        if (md) return markdownResponse(request, md, path)
      }
      const asset = await env.ASSETS.fetch(request)
      return withDiscoveryLinks(asset, { path, includeMarkdownAlt: true })
    }

    // Valid dynamic client-side SPA routes return 200 HTML (noindex,follow)
    if (isDynamicClientRoute(path)) {
      const asset = await env.ASSETS.fetch(new Request(new URL('/shop', url), { headers: { Accept: 'text/html' } }))
      if (!asset.ok) return env.ASSETS.fetch(request)
      const template = await asset.text()
      const seo = getSeo(path)
      const html = renderSeoHtml(template, { ...seo, noindex: true })
      return new Response(request.method === 'HEAD' ? null : html, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Robots-Tag': 'noindex,follow' },
      })
    }

    // Blog listing & articles (dynamic edge SEO + Markdown negotiation)
    if (path !== '/blog' && !path.startsWith('/blog/')) return env.ASSETS.fetch(request)
    if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } })

    const options = { apiBase: env.PUBLIC_API_BASE, key: env.PUBLIC_STOREFRONT_KEY }
    try {
      const assetUrl = new URL('/shop', url)
      const asset = await env.ASSETS.fetch(new Request(assetUrl, { headers: { Accept: 'text/html' } }))
      if (!asset.ok) throw new Error('Storefront HTML unavailable')
      const template = await asset.text()
      let seo, fallback, bootstrap, status = 200, markdown = null
      if (path === '/blog') {
        const posts = await readPublishedPosts(options)
        seo = getSeo('/blog', undefined, posts)
        fallback = journalFallback(posts)
        bootstrap = { posts, count: posts.length, generatedAt: Date.now() }
        markdown = renderMarkdownForRoute('/blog', { posts })
      } else {
        const slug = blogSlug(path)
        const post = slug ? await readPublishedPost(slug, options) : null
        if (post) {
          seo = getBlogSeo(post)
          fallback = articleFallback(post)
          bootstrap = { post, generatedAt: Date.now() }
          markdown = renderMarkdownForRoute(path, { post })
        } else {
          status = 404
          seo = { path, title: 'Chapter not found | Younoya', description: 'This story is not available. Explore the Younoya Journal.', noindex: true }
          fallback = '<main><h1>Chapter not found</h1><a href="/blog">Return to the Journal</a></main>'
          bootstrap = { post: null, slug, generatedAt: Date.now() }
        }
      }
      if (status === 200 && markdown && prefersMarkdown(request)) {
        return markdownResponse(request, markdown, path)
      }
      const html = renderSeoHtml(template, seo, { fallback, bootstrap })
      const response = new Response(request.method === 'HEAD' ? null : html, {
        status,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache',
          'X-Robots-Tag': seo.noindex ? 'noindex,follow' : 'index,follow',
        },
      })
      return status === 200 ? withDiscoveryLinks(response, { path, includeMarkdownAlt: true }) : response
    } catch {
      return new Response(request.method === 'HEAD' ? null : 'The Journal is temporarily unavailable. Please try again shortly.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '60' },
      })
    }
  },
}
