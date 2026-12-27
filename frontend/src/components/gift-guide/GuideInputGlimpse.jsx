import { intentions } from './guideCopy'

export default function GuideInputGlimpse({ values, result }) {
  const isSelf = values?.forWhom === 'self'
  const intentLabel = result?.primaryCategory?.categoryName || intentions.find(i => i.id === values?.intention)?.name
  const dobLabel = values?.dob
    ? new Date(`${values.dob}T12:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    : ''
  const cityShort = values?.placeLabel ? values.placeLabel.split(',')[0].trim() : ''
  const astroLabel = result?.guide?.moonSign
    ? `${result.guide.moonSign}${result.guide.antardasha ? ` × ${result.guide.antardasha}` : ''}`
    : ''

  const chips = [
    isSelf ? 'For myself' : (values?.relation ? `For ${values.relation}` : 'For someone else'),
    values?.name?.trim(),
    intentLabel,
    dobLabel && `${dobLabel}${values?.tob ? `, ${values.tob}` : ''}`,
    cityShort,
    astroLabel,
  ].filter(Boolean)

  return (
    <div className="guide-glimpse" role="region" aria-label="Reading summary">
      <div className="guide-glimpse__items">
        {chips.map((item, idx) => (
          <span key={idx} className="guide-glimpse__chip">
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}
