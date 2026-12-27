import { getProductByHandle } from '../../data/products'

export const money = value => {
  const num = Number(value)
  if (Number.isFinite(num) && num > 0) return `₹${num.toLocaleString('en-IN')}`
  return 'Coming Soon'
}
export const destination = offer => {
  if (offer?.revealPath) return offer.revealPath
  if (!offer?.handle) return '/shop'
  if (offer.privateOffer && String(offer.handle).startsWith('hamper-')) return '/shop'
  return `${offer.privateOffer ? '/offer/' : '/product/'}${offer.handle}`
}
export const image = offer => !offer.privateOffer && getProductByHandle(offer.handle)?.shopCardImage || offer.image
export const title = value => value === value.toUpperCase() ? value.toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase()) : value
