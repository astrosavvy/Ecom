import productEditorial from './productEditorial.js'
import { KALASH_PRODUCT } from './kalash.js'
import { MONEY_AMPLIFIER_PRODUCT } from './moneyAmplifier.js'

const catalog = [
  { handle: 'wild-poise', name: 'WILD POISE', motif: 'Jaguar', intention: 'confidence-power', element: 'earth', photos: 3, related: ['cats-eye', 'fire-and-radiance', 'the-inner-kingdom'] },
  { handle: 'the-golden-flight', name: 'PHOENIX RENEWAL — RISE', shopName: 'PHOENIX RISE', motif: 'Red Phoenix', intention: 'confidence-power', element: 'fire', photos: 3, related: ['the-verdant-rising', 'fire-and-radiance', 'wild-poise'] },
  { handle: 'the-verdant-rising', name: 'PHOENIX RENEWAL — FLOURISH', shopName: 'PHOENIX FLOURISH', motif: 'Green Phoenix', intention: 'vitality-balance', element: 'earth', photos: 3, related: ['the-golden-flight', 'flamingo-grace', 'golden-instinct'] },
  { handle: 'flamingo-grace', name: 'FLAMINGO GRACE', motif: 'Flamingo', intention: 'love-connection', element: 'water', photos: 3, related: ['flamingo-aura', 'vivid-toucan-muse', 'the-verdant-rising'] },
  { handle: 'vivid-toucan-muse', name: 'VIVID TOUCAN MUSE', shopName: 'TOUCAN MUSE', motif: 'Toucan', intention: 'confidence-power', element: 'air', photos: 3, related: ['flamingo-aura', 'the-golden-flight', 'cats-eye'] },
  { handle: 'golden-instinct', name: 'GOLDEN INSTINCT', motif: 'Squirrel', intention: 'wealth-prosperity', element: 'earth', photos: 3, related: ['the-inner-kingdom', 'wild-poise', 'the-verdant-rising'] },
  { handle: 'fire-and-radiance', name: 'FIRE & RADIANCE', motif: 'Scorpion', intention: 'protection', element: 'fire', photos: 3, related: ['wild-poise', 'the-golden-flight', 'cats-eye'] },
  { handle: 'flamingo-aura', name: 'FLAMINGO AURA', motif: 'Flamingo', intention: 'vitality-balance', element: 'water', photos: 3, related: ['flamingo-grace', 'vivid-toucan-muse', 'cats-eye'] },
  { handle: 'cats-eye', name: 'CAT’S EYE', motif: 'Cat', intention: 'protection', element: 'air', photos: 2, related: ['wild-poise', 'the-inner-kingdom', 'flamingo-aura'] },
  { handle: 'the-inner-kingdom', name: 'THE INNER KINGDOM', motif: 'Sculptural animals', intention: 'wealth-prosperity', element: 'earth', photos: 3, related: ['wild-poise', 'golden-instinct', 'cats-eye'] },
  { handle: 'all-seeing-eye', name: 'THE ALL-SEEING EYE', motif: 'Surrealist Eye', intention: 'vitality-balance', element: 'air', photos: 4, related: ['guardian-gaze', 'vivid-toucan-muse', 'cats-eye'] },
  { handle: 'roaring-legacy', name: 'ROARING LEGACY', motif: 'Roaring Lion', intention: 'confidence-power', element: 'fire', photos: 6, related: ['wild-poise', 'wings-of-glory', 'the-inner-kingdom'] },
  { handle: 'royal-harmony', name: 'ROYAL HARMONY', motif: 'Elephant & Lotus', intention: 'wealth-prosperity', element: 'earth', photos: 5, related: ['diwali-wealth-kalash', 'golden-instinct', 'the-inner-kingdom'] },
  { handle: 'ruby-red-squirrel', name: 'SCARLET WHIMSY — RUBY RED SQUIRREL', shopName: 'SCARLET WHIMSY', motif: 'Ruby Squirrel', intention: 'wealth-prosperity', element: 'fire', photos: 6, related: ['golden-instinct', 'fire-and-radiance', 'vivid-toucan-muse'] },
  { handle: 'silver-edge', name: 'SILVER EDGE', motif: 'Silver Alligator', intention: 'protection', element: 'water', photos: 5, related: ['wild-poise', 'the-inner-kingdom', 'roaring-legacy'] },
  { handle: 'guardian-gaze', name: 'THE GUARDIAN GAZE', motif: 'Emerald Eye', intention: 'protection', element: 'earth', photos: 8, related: ['all-seeing-eye', 'cats-eye', 'money-amplifier-protector-set'] },
  { handle: 'wings-of-glory', name: 'WINGS OF GLORY', motif: 'Golden Eagle', intention: 'confidence-power', element: 'air', photos: 7, related: ['roaring-legacy', 'the-golden-flight', 'the-verdant-rising'] },
]

export const BROOCH_PRODUCTS = catalog.map((item, index) => {
  const editorial = productEditorial[item.handle]
  const photoRoot = `/media/products/${item.handle}`
  return {
    id: item.handle,
    kind: 'brooch',
    handle: item.handle,
    chapter: String(index + 1).padStart(2, '0'),
    badge: `PIECE ${String(index + 1).padStart(2, '0')}`,
    name: item.name,
    shopName: item.shopName || item.name,
    subtitle: editorial.subtitle,
    tagline: editorial.intention.split('\n').find(line => line.includes(' · ')).split(' · ').slice(0, 3).join(' · '),
    motif: item.motif,
    price: `₹ ${editorial.priceNum.toLocaleString('en-IN')}`,
    priceNum: editorial.priceNum,
    currency: '₹',
    intention: item.intention,
    element: item.element,
    primaryImage: `${photoRoot}-01.webp`,
    cardImage: `${photoRoot}-card.webp`,
    shopCardImage: index < 5 ? `/media/shop-${item.handle}-card.webp` : `${photoRoot}-card.webp`,
    galleryImages: Array.from({ length: item.photos }, (_, imageIndex) => `${photoRoot}-${String(imageIndex + 1).padStart(2, '0')}.webp`),
    intentionStory: editorial.intro,
    editorial,
    specs: {
      dimensions: editorial.dimensions || null,
      weight: editorial.weight || null,
      color: editorial.color,
      pack: editorial.pack,
    },
    relatedHandles: item.related,
  }
})

export const PRODUCTS = [KALASH_PRODUCT, MONEY_AMPLIFIER_PRODUCT, ...BROOCH_PRODUCTS]

export function getProductByHandle(handle) {
  return PRODUCTS.find(product => product.handle === handle)
}

export function getRelatedProducts(product) {
  return product.relatedHandles.map(getProductByHandle).filter(Boolean)
}
