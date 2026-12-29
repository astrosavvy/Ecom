import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BROOCH_PRODUCTS as PRODUCTS } from '../data/products'
import { getCustomerToken, storeRequest } from '../lib/giftGuideApi'
import AsterStage from '../components/gift-guide/AsterStage'
import GuideConversation from '../components/gift-guide/GuideConversation'
import GuideResult from '../components/gift-guide/GuideResult'
import GuideLogin from '../components/gift-guide/GuideLogin'
import AsterDivinationCeremony from '../components/gift-guide/AsterDivinationCeremony'
import useGuideLayout from '../components/gift-guide/useGuideLayout'
import SiteFooter from '../components/SiteFooter'
import '../styles/GiftFinder.css'
import '../styles/GuideConversation.css'

const EMPTY = { forWhom: '', name: '', relation: '', moment: '', intention: '', dob: '', tob: '', placeId: null, placeLabel: '', placeData: null }
const PROSPERITY_SEED = { ...EMPTY, forWhom: 'self', moment: 'Abundance & prosperity guidance', intention: 'wealth-prosperity' }
const readSession = key => { try { return JSON.parse(sessionStorage.getItem(key)) } catch { return null } }
const preview = answers => ({ method: 'intention', previewOnly: true,
  explanation: 'These pieces reflect your chosen intention. The personal guide is temporarily unavailable, so this is a collection preview.',
  offers: PRODUCTS.filter(item => item.intention === answers.intention).slice(0, 3).map(item => ({
    id: item.id, handle: item.handle, title: item.shopName, image: item.primaryImage, price: item.priceNum,
  })),
})

export default function GiftFinder() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const isProsperityRoute = searchParams.get('mode') === 'prosperity'
  const main = useRef(null)
  const [prosperityMode, setProsperityMode] = useState(isProsperityRoute)
  const [step, setStep] = useState(() => (isProsperityRoute ? 4 : 0))
  const [values, setValues] = useState(() => {
    const saved = readSession('yn_guide_answers')
    if (isProsperityRoute) {
      return {
        ...PROSPERITY_SEED,
        ...(saved?.intention === 'wealth-prosperity' ? saved : {}),
        forWhom: saved?.forWhom || 'self',
        moment: saved?.moment || PROSPERITY_SEED.moment,
        intention: 'wealth-prosperity',
      }
    }
    return saved || EMPTY
  })
  const [result, setResult] = useState(() => {
    if (isProsperityRoute) return null
    return readSession('yn_guide_result')
  })
  const prevProsperityRoute = useRef(isProsperityRoute)
  const [saved, setSaved] = useState(false)
  const [savedList, setSavedList] = useState(null)
  const [loginFor, setLoginFor] = useState('')
  const [pendingOffer, setPendingOffer] = useState(null)
  const [busy, setBusy] = useState(false)
  const [isDivining, setIsDivining] = useState(false)
  const [pendingResult, setPendingResult] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [mood, setMood] = useState('listening')
  const [signedIn, setSignedIn] = useState(false)
  useGuideLayout(main, savedList ? 'saved' : isDivining ? 'thinking' : result ? 'result' : step)
  useEffect(() => {
    if (isProsperityRoute && !prevProsperityRoute.current) {
      setProsperityMode(true)
      setStep(4)
      setResult(null)
      setPendingResult(null)
      setIsDivining(false)
      setSaved(false)
      setSavedList(null)
      setError('')
      setNotice('')
      setValues(current => ({
        ...PROSPERITY_SEED,
        name: current.name || '',
        dob: current.dob || '',
        tob: current.tob || '',
        placeId: current.placeId ?? null,
        placeLabel: current.placeLabel || '',
        placeData: current.placeData || null,
      }))
    } else if (!isProsperityRoute && prevProsperityRoute.current) {
      setProsperityMode(false)
      setStep(0)
      setValues(EMPTY)
      setResult(null)
      setPendingResult(null)
      setIsDivining(false)
      setError('')
      setNotice('')
    }
    prevProsperityRoute.current = isProsperityRoute
  }, [isProsperityRoute])
  useEffect(() => {
    if (getCustomerToken()) storeRequest('/store/customers/me', { auth: true }).then(() => setSignedIn(true)).catch(() => setSignedIn(false))
  }, [])
  useEffect(() => { sessionStorage.setItem('yn_guide_answers', JSON.stringify(values)) }, [values])
  useEffect(() => { if (result) sessionStorage.setItem('yn_guide_result', JSON.stringify(result)); else sessionStorage.removeItem('yn_guide_result') }, [result])
  useEffect(() => { setMood('asking'); const timer = setTimeout(() => setMood('listening'), 1500); return () => clearTimeout(timer) }, [step, result])

  async function reveal() {
    if (busy) return
    if (!values.name?.trim() || (values.forWhom === 'other' && !values.relation?.trim())) {
      setError(values.forWhom === 'other' ? 'Please enter their name and connection to continue.' : 'Please enter a name to continue.')
      return
    }
    if (!values.dob || !values.tob || !values.placeId || !values.placeData) {
      const missing = [
        !values.dob && 'date of birth',
        !values.tob && 'time of birth',
        (!values.placeId || !values.placeData) && 'city (selected from the search results)',
      ].filter(Boolean)
      setError(`Please add your ${missing.join(', ')} to continue.`)
      return
    }
    const payload = values.forWhom === 'self' ? { ...values, relation: '' } : values
    setBusy(true); setError(''); setNotice(''); setPendingResult(null); setIsDivining(true)
    try {
      const res = await storeRequest('/store/gift-guide/recommend', { body: payload })
      setPendingResult(res)
    } catch (issue) {
      // Do NOT silently swallow real HTTP 400 validation errors behind preview()
      if (issue?.status === 400) {
        setIsDivining(false)
        setError(issue.message || 'Please check your details and try again.')
        return
      }
      setPendingResult(preview(payload))
      setNotice(issue.message)
    } finally {
      setBusy(false)
    }
  }

  const handleCeremonyComplete = useCallback(() => {
    setIsDivining(false)
    setPendingResult(current => {
      if (current) setResult(current)
      return null
    })
  }, [])

  async function save() {
    if (!getCustomerToken()) { setLoginFor('save this recommendation'); return }
    setBusy(true); setNotice('')
    try { await storeRequest('/store/gift-guide/saved', { body: { token: result.token }, auth: true }); setSaved(true); setNotice('Saved to your account.') }
    catch (issue) { setNotice(issue.message) }
    finally { setBusy(false) }
  }
  function order(offer) {
    if (!offer.variantId) { setNotice('Ordering will be available when this piece is confirmed in the live catalog.'); return }
    sessionStorage.setItem('yn_selected_offer', JSON.stringify(offer))
    navigate('/checkout')
  }
  async function showSaved() {
    if (!getCustomerToken()) { setLoginFor('reopen saved recommendations'); return }
    setBusy(true); setError('')
    try { setSavedList((await storeRequest('/store/gift-guide/saved', { auth: true })).saved) }
    catch (issue) { setError(issue.message) }
    finally { setBusy(false) }
  }
  async function openSaved(id) {
    setBusy(true); setError('')
    try {
      const data = await storeRequest(`/store/gift-guide/saved/${encodeURIComponent(id)}`, { auth: true })
      const offers = data.offers || []
      setResult({
        method: data.saved.astro_snapshot?.method,
        guide: data.saved.astro_snapshot?.guide,
        setTitle: data.saved.astro_snapshot?.setTitle,
        explanation: data.saved.personalised_explanation,
        hasProducts: offers.length > 0,
        primaryOffer: offers[0] || null,
        secondaryOffer: offers[1] || null,
        offers,
        combination: data.saved.astro_snapshot?.combination || null,
        token: data.token || null,
      })
      setSaved(true); setSavedList(null)
      if (data.changed) setNotice('Availability has changed since you saved this. Current offers are shown.')
    } catch (issue) { setError(issue.message) }
    finally { setBusy(false) }
  }
  async function loggedIn() {
    setSignedIn(true)
    const action = loginFor
    setLoginFor('')
    if (action.startsWith('save')) await save()
    else if (action.startsWith('order') && pendingOffer) order(pendingOffer)
    else if (action.startsWith('reopen')) await showSaved()
  }
  function restart() {
    if (prosperityMode) {
      setStep(4); setValues(PROSPERITY_SEED); setResult(null); setPendingResult(null); setIsDivining(false); setSaved(false); setSavedList(null); setNotice(''); setError('')
      return
    }
    setStep(0); setValues(EMPTY); setResult(null); setPendingResult(null); setIsDivining(false); setSaved(false); setSavedList(null); setNotice(''); setError('')
  }
  function switchToFullGuide() {
    setSearchParams({}, { replace: true })
    setProsperityMode(false)
    setStep(0); setValues(EMPTY); setResult(null); setPendingResult(null); setIsDivining(false); setSaved(false); setSavedList(null); setNotice(''); setError('')
  }
  const showingResult = Boolean(result && !savedList && !isDivining)
  return <section className={`guide-page${showingResult ? ' guide-page--result' : ''}`}>
    <div className={`guide-page__main ${showingResult ? 'guide-page__main--result' : ''}`} ref={main}>
      <nav className="guide-page__top" aria-label="Gift guide navigation"><Link to="/shop">← The collection</Link>{signedIn && <button type="button" onClick={showSaved}>Saved recommendations ↗</button>}</nav>
      {showingResult ? (
        <div className="guide-result-layout">
          <div className="guide-result-layout__aside">
            <AsterStage mood={busy || isDivining ? 'thinking' : mood} variant="medallion" />
            <span className="guide-result-layout__caption">Aster · Your personal gift guide</span>
          </div>
          <GuideResult values={values} result={result} onSave={save} onOrder={order} onRestart={restart} saved={saved} notice={notice} prosperityMode={prosperityMode} />
        </div>
      ) : (
        <>
          <AsterStage mood={busy || isDivining ? 'thinking' : mood} variant="stage" />
          {savedList ? <div className="guide-saved"><span className="guide-eyebrow">YOUR PRIVATE EDIT</span><h1>Pieces worth <em>revisiting.</em></h1>
            {savedList.length ? savedList.map(item => <button key={item.id} type="button" onClick={() => openSaved(item.id)}><strong>{item.recipient_name}</strong><span>{item.occasion}</span><span>Open ↗</span></button>) : <p>Nothing saved yet. Let us begin with a new gift conversation.</p>}
            <button className="guide-primary" type="button" onClick={restart}>Begin a new conversation</button>
          </div> : isDivining ? <AsterDivinationCeremony onComplete={handleCeremonyComplete} intention={values.intention} isReady={Boolean(pendingResult)} />
            : <GuideConversation step={step} setStep={setStep} values={values} setValues={setValues} onReveal={reveal} busy={busy} error={error} prosperityMode={prosperityMode} onSwitchToFullGuide={switchToFullGuide} />}
        </>
      )}
      {error && savedList && <p className="guide-error" role="alert">{error}</p>}
    </div>
    {loginFor && <GuideLogin purpose={loginFor} onCancel={() => { setLoginFor(''); setPendingOffer(null) }} onSuccess={loggedIn} />}
    <SiteFooter variant="minimal" theme="dark" />
  </section>
}
