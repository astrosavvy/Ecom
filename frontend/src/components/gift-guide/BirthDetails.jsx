import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import BirthCalendar from './BirthCalendar'
import BirthTime from './BirthTime'
import { storeRequest } from '../../lib/giftGuideApi'

export default function BirthDetails({ values, setValues }) {
  const [query, setQuery] = useState(values.placeLabel || '')
  const [places, setPlaces] = useState([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [error, setError] = useState('')
  const reqSeqRef = useRef(0)
  const wrapperRef = useRef(null)

  // Re-sync visible input when parent resets or updates placeLabel externally
  useEffect(() => {
    setQuery(values.placeLabel || '')
  }, [values.placeLabel])

  // Close dropdown on outside click
  useEffect(() => {
    function handleOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setPlaces([])
        setActiveIndex(-1)
      }
    }
    document.addEventListener('pointerdown', handleOutside)
    return () => document.removeEventListener('pointerdown', handleOutside)
  }, [])

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 3) {
      setPlaces([])
      setLoading(false)
      setSearched(false)
      setError('')
      setActiveIndex(-1)
      return undefined
    }
    if (values.placeLabel === query && values.placeId) {
      setPlaces([])
      setLoading(false)
      setSearched(false)
      return undefined
    }

    const controller = new AbortController()
    const seq = ++reqSeqRef.current
    const timer = setTimeout(() => {
      setLoading(true)
      setError('')
      storeRequest(`/store/gift-guide/places?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal })
        .then(data => {
          if (seq !== reqSeqRef.current) return
          setPlaces(data.places || [])
          setSearched(true)
          setActiveIndex(-1)
          setError('')
        })
        .catch(err => {
          if (seq !== reqSeqRef.current || err?.name === 'AbortError') return
          setPlaces([])
          setSearched(true)
          if (err?.status === 429) {
            setError('Searching too quickly. Please pause a moment and try again.')
          } else if (err?.status === 503) {
            setError('City search is temporarily unavailable. Please try again shortly to select your city.')
          } else {
            setError('Could not load cities. Please check your connection and try again.')
          }
        })
        .finally(() => {
          if (seq === reqSeqRef.current) setLoading(false)
        })
    }, 300)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, values.placeLabel, values.placeId])

  function selectPlace(place) {
    const label = [place.name, place.region, place.country].filter(Boolean).join(', ')
    setValues(current => ({
      ...current,
      placeId: place.id,
      placeLabel: label,
      placeData: {
        id: place.id,
        name: place.name,
        region: place.region,
        country: place.country,
        lat: place.lat,
        lng: place.lng,
        timezone: place.timezone,
        offsetString: place.offsetString,
      },
    }))
    setQuery(label)
    setPlaces([])
    setSearched(false)
    setActiveIndex(-1)
    setError('')
  }

  function clearPlace() {
    setQuery('')
    setPlaces([])
    setSearched(false)
    setActiveIndex(-1)
    setError('')
    setValues(current => ({ ...current, placeId: null, placeLabel: '', placeData: null }))
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      setPlaces([])
      setActiveIndex(-1)
      return
    }
    if (!places.length) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex(prev => (prev + 1) % places.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex(prev => (prev <= 0 ? places.length - 1 : prev - 1))
    } else if (event.key === 'Enter' && activeIndex >= 0 && places[activeIndex]) {
      event.preventDefault()
      selectPlace(places[activeIndex])
    }
  }

  const showList = places.length > 0

  return <div className="guide-birth">
    <p>Enter your date of birth, time of birth, and choose a city from the search results to continue.</p>
    <BirthCalendar value={values.dob} onChange={dob => setValues(current => ({ ...current, dob }))} />
    <div className="guide-birth__more">
      <BirthTime value={values.tob} onChange={tob => setValues(current => ({ ...current, tob }))} />
      <div className="guide-place" ref={wrapperRef}>
        <label htmlFor="guide-place-input">City of birth <span className="is-required">Required</span></label>
        <div style={{ position: 'relative' }}>
          <input
            id="guide-place-input"
            role="combobox"
            aria-required="true"
            aria-autocomplete="list"
            aria-expanded={showList}
            aria-controls="guide-place-listbox"
            aria-activedescendant={activeIndex >= 0 ? `guide-place-opt-${activeIndex}` : undefined}
            autoComplete="off"
            value={query}
            onKeyDown={handleKeyDown}
            onChange={event => {
              const nextVal = event.target.value
              setQuery(nextVal)
              setValues(current => ({ ...current, placeId: null, placeLabel: '', placeData: null }))
            }}
            placeholder="Type a city (3+ letters)"
          />
          {query && (
            <button
              type="button"
              onClick={clearPlace}
              aria-label="Clear city"
              style={{
                position: 'absolute',
                right: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                color: 'inherit',
                opacity: 0.7,
                cursor: 'pointer',
                padding: 4,
              }}
            >
              <X size={15} />
            </button>
          )}
        </div>
        {loading && <p className="guide-note" role="status" style={{ marginTop: 6, fontSize: '0.78rem' }}>Searching cities…</p>}
        {!loading && showList && (
          <ul id="guide-place-listbox" role="listbox" aria-label="Birth cities">
            {places.map((place, index) => (
              <li key={place.id} id={`guide-place-opt-${index}`} role="option" aria-selected={index === activeIndex}>
                <button
                  type="button"
                  className={index === activeIndex ? 'is-active' : undefined}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectPlace(place)}
                >
                  {place.name} <small>{[place.region, place.country].filter(Boolean).join(', ')}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
        {!loading && searched && !showList && !error && query.trim().length >= 3 && !values.placeId && (
          <p className="guide-note" role="status" style={{ marginTop: 6, fontSize: '0.78rem' }}>
            No matching cities found. Try a nearby major city and select it from the list.
          </p>
        )}
        {!loading && !values.placeId && query.trim().length > 0 && !showList && !searched && !error && (
          <p className="guide-note guide-note--warn" role="status" style={{ marginTop: 6, fontSize: '0.78rem' }}>
            Type at least 3 letters and select your city from the search results.
          </p>
        )}
        {!loading && !values.placeId && showList && (
          <p className="guide-note guide-note--warn" role="status" style={{ marginTop: 6, fontSize: '0.78rem' }}>
            Tap a city from the list above to confirm it.
          </p>
        )}
      </div>
    </div>
    {error && <p className="guide-note" role="status">{error}</p>}
    {values.placeId && (
      <p className="guide-note" role="status" style={{ marginTop: 6, fontSize: '0.78rem', opacity: 0.85 }}>
        Selected city: {values.placeLabel}
      </p>
    )}
  </div>
}
