import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { storeRequest } from '../lib/giftGuideApi'
import SiteFooter from '../components/SiteFooter'
import '../styles/PrivateOffer.css'

const SIGN_CODES = {
  ari: 'aries', tau: 'taurus', gem: 'gemini', can: 'cancer',
  leo: 'leo', vir: 'virgo', lib: 'libra', sco: 'scorpio',
  sag: 'sagittarius', cap: 'capricorn', aqu: 'aquarius', pis: 'pisces',
}
const DASHA_CODES = {
  ket: 'ketu', ven: 'venus', sun: 'sun', mon: 'moon',
  mar: 'mars', rah: 'rahu', jup: 'jupiter', sat: 'saturn', mer: 'mercury',
}

function parseLegacyHamperRedirect(handle) {
  const m = String(handle || '').toLowerCase().match(/^hamper-([a-z]{3})-([a-z]{3})(?:-hamper-\d+)?$/)
  if (!m) return null
  const sign = SIGN_CODES[m[1]]
  const dasha = DASHA_CODES[m[2]]
  if (!sign || !dasha) return null
  return `/reveal/wealth-prosperity/${sign}?dasha=${dasha}&exp=other`
}

export default function PrivateOffer() {
  const { handle } = useParams()
  const navigate = useNavigate()
  const legacyRedirect = parseLegacyHamperRedirect(handle)
  const [offer, setOffer] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (legacyRedirect) return undefined
    let active = true
    storeRequest(`/store/gift-guide/offers/${encodeURIComponent(handle)}`)
      .then(data => { if (active) setOffer(data.offer) })
      .catch(issue => { if (active) setError(issue.message) })
    return () => { active = false }
  }, [handle, legacyRedirect])

  if (legacyRedirect) return <Navigate to={legacyRedirect} replace />

  function order() { sessionStorage.setItem('yn_selected_offer', JSON.stringify(offer)); navigate('/checkout') }
  return (
    <>
      <div className="private-offer"><div className="private-offer__inner"><Link to="/find-a-gift">← Back to your guide</Link>
        {error && <div className="private-offer__empty"><h1>This edition is unavailable.</h1><p>{error}</p><Link to="/find-a-gift">Start a new recommendation ↗</Link></div>}
        {!offer && !error && <p>Opening your selection…</p>}
        {offer && <div className="private-offer__grid"><img src={offer.image} alt={offer.title} /><div><span>YOUNOYA · PRIVATE EDITION</span>
          <h1>{offer.title}</h1><p>{offer.description}</p>{offer.components?.length > 0 && <section><h2>Inside this edition</h2>
            <ul>{offer.components.map((part, index) => <li key={index}>{part.quantity} × {part.title}</li>)}</ul></section>}
          <strong className="tabular-nums">{offer.price ? `₹${offer.price.toLocaleString('en-IN')}` : 'Coming Soon'}</strong>
          <button type="button" disabled={!offer.available} onClick={order}>{offer.available ? 'Order this edition ↗' : 'Currently unavailable'}</button>
          <small>Price and availability are checked again at checkout.</small></div></div>}</div></div>
      <SiteFooter variant="minimal" />
    </>
  )
}
