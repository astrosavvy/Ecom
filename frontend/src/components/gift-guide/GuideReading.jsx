import { useState } from 'react'
import { ArrowDown, ArrowRight, ChevronDown, ChevronUp, Sparkles } from 'lucide-react'
import { intentions } from './guideCopy'
import { image, title } from './offerPresentation'
import { getRashiRecommendation } from '../../lib/rashiData'

function ReadingSection({ number, heading, subtitle, text }) {
  if (!text) return null
  return <section className="guide-reading__chapter" aria-labelledby={`guide-reading-${number}`}>
    <div className="guide-reading__heading">
      <span className="guide-reading__number" aria-hidden="true">{number}</span>
      <div><span className="guide-reading__subtitle">{subtitle}</span><h2 id={`guide-reading-${number}`}>{heading}</h2></div>
    </div>
    <p className="guide-reading__text">{text}</p>
  </section>
}

export default function GuideReading({ values, result, lead, hasProducts }) {
  const [expanded, setExpanded] = useState(false)
  const combination = result.combination
  const isSelf = values?.forWhom === 'self' || result?.activeExperience === 'buying_for_myself'
  const branch = isSelf ? 'self' : 'gifting'

  // Sort FIRST by Self vs Another (gifting), THEN derive astrology match from Moon Sign + Antardasha
  const rec = getRashiRecommendation(
    combination?.sign || result?.astrology?.moonSign || result?.guide?.moonSign,
    combination?.dasha || result?.astrology?.antardasha || result?.guide?.antardasha,
    branch,
  )
  const tile = rec?.tile
  const journey = rec?.journey

  const shortExperience = tile?.context || journey?.chapterText || result.whatYouMightBeGoingThrough || combination?.whatYouMightBeGoingThrough || combination?.story || result.explanation || ''
  const fullExperience = journey?.chapterText || result.whatYouMightBeGoingThrough || combination?.whatYouMightBeGoingThrough || shortExperience
  const rawShortRationale = tile?.why || journey?.whyChosen || result.whyChosen || combination?.whyChosen || (!hasProducts ? result.explanation || '' : '')
  const shortRationale = rawShortRationale && rawShortRationale.trim() === shortExperience.trim() ? '' : rawShortRationale
  const fullRationale = journey?.whyChosen || result.whyChosen || combination?.whyChosen || shortRationale
  const hasLongVersion = (fullExperience.length > shortExperience.length + 25) || (fullRationale.length > shortRationale.length + 25)
  const isDuplicatePreview = Boolean(result.previewOnly && !shortRationale)
  const intention = result.primaryCategory?.categoryName || intentions.find(item => item.id === values.intention)?.name

  const chapterHeading = isSelf ? "The Chapter You’re In" : "The Person You’re Gifting"
  const chapterSubtitle = isSelf ? "Personal reflection & life alignment" : "Celebrating who they are today"
  const rationaleHeading = isSelf ? "Why This Gift Was Chosen for You" : "Why This Gift Was Chosen for Them"

  const whatThisGiftMeans = tile?.means || journey?.whatThisGiftMeans || result.whatThisGiftMeans || (isSelf
    ? combination?.experiences?.buying_for_myself?.whatThisGiftMeans
    : combination?.experiences?.gifting_someone_else?.whatThisGiftMeans)
  const displayTitle = tile?.title || combination?.collection || combination?.setTitle
  const displayTagline = tile?.tagline || lead?.tagline || combination?.tagline
  const displayPair = tile?.pair || combination?.productsSummary

  return <div className="guide-result__message guide-reading">
    <header className="guide-reading__intro">
      <span className="guide-eyebrow"><img src="/favicon.png" alt="" /> Aster · {result.previewOnly ? 'Collection preview' : (isSelf ? 'Curated for you' : 'Curated for them')}</span>
      {tile?.lead && <p className="guide-result__lead-line">{tile.lead}</p>}
      {displayTitle && (
        <span className="guide-reading__collection-badge">{displayTitle}</span>
      )}
      <h1 id="guide-result-title">{lead?.isHamper && displayTitle ? <em>{displayTitle}</em> : <>Your personal <em>gifting edit.</em></>}</h1>
      {displayTagline && <p className="guide-result__tagline">{displayTagline}</p>}
      {displayPair && <p className="guide-result__pair-line">{displayPair}</p>}
      {combination?.keywords?.length > 0 && (
        <div className="guide-reading__keywords">
          {combination.keywords.slice(0, 4).map((kw, i) => (
            <span key={i} className="guide-reading__keyword-pill">{kw}</span>
          ))}
        </div>
      )}
      {lead ? <a className="guide-reading__preview" href="#guide-selected-piece">
        {image(lead) && <img src={image(lead)} alt="" />}
        <span><small>{intention ? `Chosen for ${intention}` : 'Your chosen selection'}</small><strong>{title(lead.title)}</strong></span>
        <ArrowDown size={16} aria-hidden="true" />
      </a> : intention && <p className="guide-reading__intention">Chosen for <span>{intention}</span></p>}
    </header>
    {isDuplicatePreview ? (
      <div className="guide-reading__preview-note">
        <Sparkles size={16} aria-hidden="true" />
        <p>{shortExperience || `Selected from our ${intention || 'signature'} collection while personal chart guidance reconnects.`}</p>
      </div>
    ) : (
      <>
        <ReadingSection number="01" heading={chapterHeading} subtitle={chapterSubtitle} text={expanded ? fullExperience : shortExperience} />
        <ReadingSection number="02" heading={rationaleHeading} subtitle="Why these pieces pair together" text={expanded ? fullRationale : shortRationale} />
        {hasLongVersion && (
          <button type="button" className="guide-reading__expand" onClick={() => setExpanded(e => !e)}>
            <span>{expanded ? 'Show concise summary' : 'Read full reading'}</span>
            {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        )}
      </>
    )}

    {whatThisGiftMeans && (
      <div className="guide-reading__intention-box">
        <div className="guide-reading__intention-head">
          <Sparkles size={14} />
          <span>What This Gift Means</span>
        </div>
        <p className="guide-reading__gift-meaning">{whatThisGiftMeans}</p>
      </div>
    )}

    {combination && (combination.challenge || combination.desiredShift) && <div className="guide-reading__shift">
      {combination.challenge && <span>{combination.challenge.replace(/_/g, ' ')}</span>}
      {combination.challenge && combination.desiredShift && <ArrowRight size={14} aria-hidden="true" />}
      {combination.desiredShift && <span>{combination.desiredShift.replace(/_/g, ' ')}</span>}
    </div>}
    {lead && <a className="guide-reading__connection" href="#guide-selected-piece"><span>Explore your selection</span><ArrowDown size={16} aria-hidden="true" /></a>}
  </div>
}
