import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { useScroll } from 'framer-motion'
import Header from '../components/home/Header'
import ScreenWho from '../components/home/ScreenWho'
import ScreenHow from '../components/home/ScreenHow'
import ScreenGet, { ScreenGetNotes } from '../components/home/ScreenGet'
import Footer from '../components/home/Footer'
import Fallback from '../components/three/Fallback'
import BirthSheet from '../components/form/BirthSheet'
import '../styles/home-v2.css'

const LazyScene = lazy(() => import('../components/three/Scene'))

function detectStaticMode() {
  if (typeof window === 'undefined') return true
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true
  if (navigator.connection?.saveData === true) return true
  if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2) return true
  try {
    const canvas = document.createElement('canvas')
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')
    if (!gl) return true
  } catch {
    return true
  }
  return false
}

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  componentDidCatch() {
    this.props.onError?.()
  }
  render() {
    if (this.state.hasError) return null
    return this.props.children
  }
}

export default function Home() {
  const screensRef = useRef(null)
  const beginBtnRef = useRef(null)
  const progressRef = useRef(0)

  const [staticMode, setStaticMode] = useState(() => detectStaticMode())
  const [sceneFailed, setSceneFailed] = useState(false)
  const [sceneRequested, setSceneRequested] = useState(false)
  const [isHeaderLight, setIsHeaderLight] = useState(false)
  const [shuffleKey, setShuffleKey] = useState(0)
  const [activePlanet, setActivePlanet] = useState(null)
  const [cyclingPlanet, setCyclingPlanet] = useState('Sun')
  const [calloutAnchors, setCalloutAnchors] = useState(null)
  const [sheetOpen, setSheetOpen] = useState(false)

  const isExample = activePlanet === null
  const displayedPlanet = activePlanet ?? cyclingPlanet
  const useLiveScene = !staticMode && !sceneFailed

  // Monitor reduced-motion preference live
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return
    const handleChange = () => setStaticMode(detectStaticMode())
    mq.addEventListener('change', handleChange)
    return () => mq.removeEventListener('change', handleChange)
  }, [])

  // Enable native scroll-snap-type: y proximity on / only when not in static mode
  useEffect(() => {
    document.documentElement.classList.toggle('yn-snap', !staticMode)
    return () => document.documentElement.classList.remove('yn-snap')
  }, [staticMode])

  // Lazy-load the 3D Scene AFTER first paint so LCP text paints immediately
  useEffect(() => {
    if (!useLiveScene) return
    let cancelled = false
    let timerId
    let idleId
    const start = () => {
      if (!cancelled) setSceneRequested(true)
    }
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(start, { timeout: 240 })
    } else {
      timerId = window.setTimeout(start, 80)
    }
    return () => {
      cancelled = true
      if (idleId !== undefined && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId)
      }
      if (timerId !== undefined) window.clearTimeout(timerId)
    }
  }, [useLiveScene])

  // Drive progressRef directly from Framer Motion useScroll without re-rendering per frame
  const { scrollYProgress } = useScroll({
    target: screensRef,
    offset: ['start start', 'end end'],
  })

  useEffect(() => {
    const sync = (value) => {
      progressRef.current = value
      const nextLight = value >= 0.85
      setIsHeaderLight((prev) => (prev === nextLight ? prev : nextLight))
    }
    sync(scrollYProgress.get())
    return scrollYProgress.on('change', sync)
  }, [scrollYProgress])

  const handleShuffle = useCallback(() => {
    setShuffleKey((k) => k + 1)
  }, [])

  const handlePlanetCycle = useCallback((planet) => {
    setCyclingPlanet((prev) => (prev === planet ? prev : planet))
  }, [])

  const handleCalloutAnchors = useCallback((anchors) => {
    if (!Array.isArray(anchors) || anchors.length < 3) return
    setCalloutAnchors((prev) => {
      if (
        prev &&
        prev.length === anchors.length &&
        prev.every((p, i) => Math.abs(p.x - anchors[i].x) < 0.8 && Math.abs(p.y - anchors[i].y) < 0.8)
      ) {
        return prev
      }
      return anchors
    })
  }, [])

  const handleBirthResult = useCallback((payload) => {
    const outcome = payload?.outcome
    if (!outcome || outcome.status === 'needs-time') return
    setActivePlanet(outcome.maha)
  }, [])

  const handleSheetClose = useCallback(() => {
    setSheetOpen(false)
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) {
        beginBtnRef.current?.focus()
      }
    })
  }, [])

  const showFallback = !useLiveScene || !sceneRequested

  return (
    <div className="yn-page">
      <Header isLight={isHeaderLight} staticMode={staticMode} />

      <div ref={screensRef} className="yn-screens">
        {useLiveScene && sceneRequested && (
          <div className="yn-canvas-layer" aria-hidden="true">
            <SceneErrorBoundary onError={() => setSceneFailed(true)}>
              <Suspense fallback={null}>
                <LazyScene
                  progressRef={progressRef}
                  activePlanet={activePlanet}
                  isExample={isExample}
                  shuffleKey={shuffleKey}
                  onPlanetCycle={handlePlanetCycle}
                  onCalloutAnchors={handleCalloutAnchors}
                />
              </Suspense>
            </SceneErrorBoundary>
          </div>
        )}

        <div className="yn-content">
          <ScreenWho
            onShuffle={handleShuffle}
            staticMode={staticMode}
            fallback={
              showFallback ? (
                <Fallback screen="who" shuffleKey={shuffleKey} />
              ) : null
            }
          />

          <ScreenHow
            activePlanet={displayedPlanet}
            isExample={isExample}
            staticMode={staticMode}
            calloutAnchors={useLiveScene && sceneRequested ? calloutAnchors : null}
            fallback={
              showFallback ? (
                <Fallback screen="how" activePlanet={displayedPlanet} />
              ) : null
            }
          />

          <div className="yn-dawn" aria-hidden="true" />

          <ScreenGet
            ref={beginBtnRef}
            onBegin={() => setSheetOpen(true)}
            staticMode={staticMode}
            fallback={
              showFallback ? (
                <Fallback screen="get" activePlanet={activePlanet} />
              ) : null
            }
          />
        </div>
      </div>

      <ScreenGetNotes />

      <Footer />

      <BirthSheet
        open={sheetOpen}
        onClose={handleSheetClose}
        onResult={handleBirthResult}
      />
    </div>
  )
}
