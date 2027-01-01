import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import type { Planet } from '../../lib/dasha'
import { createCloudTexture, createGlowTexture, PALETTE } from './textures'
import { ZodiacCards } from './ZodiacCards'
import { DashaRing } from './DashaRing'
import { GiftBox } from './GiftBox'
import { Fallback } from './Fallback'

export interface SceneProps {
  progressRef: MutableRefObject<number>
  activePlanet: Planet | null
  isExample: boolean
  shuffleKey: number
  onPlanetCycle?: (planet: Planet) => void
  onCalloutAnchors?: (anchors: Array<{ x: number; y: number }>) => void
  className?: string
}

const STAR_COUNT = 40
const MAX_TILT_RAD = THREE.MathUtils.degToRad(15)

function applyGroupOpacity(group: THREE.Group, alpha: number): void {
  const clamped = THREE.MathUtils.clamp(alpha, 0, 1)
  group.visible = clamped > 0.006
  if (!group.visible) return

  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.material) return
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const mat of mats) {
      const base =
        typeof mat.userData?.baseOpacity === 'number' ? mat.userData.baseOpacity : 1
      mat.transparent = true
      mat.opacity = base * clamped
      if (mat.userData?.noDepthWrite) {
        mat.depthWrite = false
      } else {
        mat.depthWrite = clamped > 0.85
      }
    }
  })
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

interface WorldContentProps {
  progressRef: MutableRefObject<number>
  activePlanet: Planet | null
  isExample: boolean
  shuffleKey: number
  onPlanetCycle?: (planet: Planet) => void
  onCalloutAnchors?: (anchors: Array<{ x: number; y: number }>) => void
  dragTargetRef: MutableRefObject<{ yaw: number; pitch: number; active: boolean }>
  onScreenZoneChange: (zone: 'who' | 'how' | 'get') => void
}

function StarParticles({ progressRef }: { progressRef: MutableRefObject<number> }) {
  const pointsRef = useRef<THREE.Points | null>(null)
  const starTexture = useMemo(() => createGlowTexture('#FFF9EA', '#D9AE63'), [])

  const { geometry, basePositions } = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const positions = new Float32Array(STAR_COUNT * 3)
    const base = new Float32Array(STAR_COUNT * 3)

    let s = 20261230
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0
      return s / 4294967296
    }

    for (let i = 0; i < STAR_COUNT; i++) {
      const x = (rand() - 0.5) * 10.5
      const y = (rand() - 0.5) * 6.8
      const z = -1.8 - rand() * 3.8
      positions[i * 3] = x
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = z
      base[i * 3] = x
      base[i * 3 + 1] = y
      base[i * 3 + 2] = z
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return { geometry: geo, basePositions: base }
  }, [])

  useEffect(() => {
    return () => {
      geometry.dispose()
      starTexture.dispose()
    }
  }, [geometry, starTexture])

  useFrame((state) => {
    const pts = pointsRef.current
    if (!pts) return
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1)
    const elapsed = state.clock.getElapsedTime()

    // Slow parallax drift tied to scroll progress + gentle celestial sway
    pts.position.y = (p - 0.5) * 1.15
    pts.position.x = Math.sin(elapsed * 0.14) * 0.08

    const mat = pts.material as THREE.PointsMaterial
    // Fade stars gently as the page reaches the ivory screen
    const starAlpha = 0.72 * (1 - smoothstep(0.62, 0.86, p))
    mat.opacity = starAlpha + Math.sin(elapsed * 0.9) * 0.06 * (1 - smoothstep(0.62, 0.86, p))
    pts.visible = mat.opacity > 0.01

    // Subtle vertical parallax variance for depth layers
    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute
    for (let i = 0; i < STAR_COUNT; i++) {
      const zDepth = Math.abs(basePositions[i * 3 + 2])
      const parallax = (p - 0.5) * (0.35 / Math.max(1.5, zDepth))
      posAttr.setY(i, basePositions[i * 3 + 1] + parallax * 2.1)
    }
    posAttr.needsUpdate = true
  })

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        map={starTexture}
        size={0.14}
        transparent
        opacity={0.72}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
        color={PALETTE.cream}
      />
    </points>
  )
}

function DawnClouds({ progressRef }: { progressRef: MutableRefObject<number> }) {
  const cloudARef = useRef<THREE.Mesh | null>(null)
  const cloudBRef = useRef<THREE.Mesh | null>(null)

  const textures = useMemo(() => {
    return {
      dawn: createCloudTexture('dawn'),
      indigo: createCloudTexture('indigo'),
    }
  }, [])

  useEffect(() => {
    return () => {
      textures.dawn.dispose()
      textures.indigo.dispose()
    }
  }, [textures])

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1)

    // Soft visibility peaking across Screen 1 bottom horizon and Screen 2->3 dawn band
    const bandAlpha = 0.72 - 0.34 * smoothstep(0.76, 0.98, p)

    if (cloudARef.current) {
      cloudARef.current.position.x += delta * 0.02
      if (cloudARef.current.position.x > 4.2) cloudARef.current.position.x = -4.2
      cloudARef.current.position.y = -1.68 + p * 0.65
      const mat = cloudARef.current.material as THREE.MeshBasicMaterial
      mat.opacity = 0.52 * bandAlpha
    }

    if (cloudBRef.current) {
      cloudBRef.current.position.x -= delta * 0.035
      if (cloudBRef.current.position.x < -4.4) cloudBRef.current.position.x = 4.4
      cloudBRef.current.position.y = -1.32 + p * 0.48
      const mat = cloudBRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = 0.46 * bandAlpha
    }
  })

  return (
    <group position={[0, 0, -1.6]}>
      <mesh ref={cloudARef} position={[-0.8, -1.68, 0]}>
        <planeGeometry args={[8.5, 3.2]} />
        <meshBasicMaterial
          map={textures.dawn}
          transparent
          opacity={0.5}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={cloudBRef} position={[1.2, -1.32, 0.3]}>
        <planeGeometry args={[9.2, 3.6]} />
        <meshBasicMaterial
          map={textures.indigo}
          transparent
          opacity={0.44}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}

function WorldContent({
  progressRef,
  activePlanet,
  isExample,
  shuffleKey,
  onPlanetCycle,
  onCalloutAnchors,
  dragTargetRef,
  onScreenZoneChange,
}: WorldContentProps) {
  const { viewport } = useThree()
  const smoothProgressRef = useRef<number>(THREE.MathUtils.clamp(progressRef.current, 0, 1))
  const whoGroupRef = useRef<THREE.Group | null>(null)
  const howGroupRef = useRef<THREE.Group | null>(null)
  const getGroupRef = useRef<THREE.Group | null>(null)
  const lastZoneRef = useRef<'who' | 'how' | 'get'>('who')
  const [howVisible, setHowVisible] = useState(false)
  const howVisibleRef = useRef(false)

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const rawTarget = THREE.MathUtils.clamp(progressRef.current, 0, 1)
    smoothProgressRef.current = THREE.MathUtils.lerp(
      smoothProgressRef.current,
      rawTarget,
      1 - Math.exp(-8 * delta),
    )
    const p = smoothProgressRef.current

    const zone: 'who' | 'how' | 'get' = p < 0.33 ? 'who' : p < 0.67 ? 'how' : 'get'
    if (zone !== lastZoneRef.current) {
      lastZoneRef.current = zone
      onScreenZoneChange(zone)
    }

    // Desktop two-column layout (aspect > 1.25): shift 3D cleanly into right column
    // Mobile/portrait layout: center horizontally and sit nicely in lower 55% with clean CTA clearance
    const isDesktop = viewport.aspect > 1.25
    const stageX = isDesktop ? viewport.width * 0.215 : 0
    const stageBaseY = isDesktop ? -0.05 : -viewport.height * 0.19
    const stageScale = isDesktop
      ? Math.min(1.06, Math.max(0.76, viewport.height / 4.2))
      : Math.min(0.8, Math.max(0.54, viewport.width / 3.65))

    // Screen 1: active 0..0.33, cross-fades out over 0.20..0.38, travels +1.5 units in y
    if (whoGroupRef.current) {
      const a1 = 1 - smoothstep(0.2, 0.38, p)
      const t1 = smoothstep(0, 0.38, p)
      whoGroupRef.current.position.set(stageX, stageBaseY + t1 * 1.5, 0)
      whoGroupRef.current.scale.setScalar(stageScale)
      applyGroupOpacity(whoGroupRef.current, a1)
    }

    // Screen 2: centered ~0.50, fades in 0.22..0.40, out 0.60..0.78, moves 1.5 units across y
    if (howGroupRef.current) {
      const a2 = smoothstep(0.22, 0.4, p) * (1 - smoothstep(0.6, 0.78, p))
      const t2 = THREE.MathUtils.clamp((p - 0.5) / 0.32, -1, 1)
      howGroupRef.current.position.set(stageX, stageBaseY + t2 * 1.5, 0)
      howGroupRef.current.scale.setScalar(stageScale * 0.96)
      applyGroupOpacity(howGroupRef.current, a2)

      const nowVis = a2 > 0.25
      if (nowVis !== howVisibleRef.current) {
        howVisibleRef.current = nowVis
        setHowVisible(nowVis)
      }
    }

    // Screen 3: fades in 0.62..0.82, rests solidly through 1.0, travels 1.5 units upward into place
    if (getGroupRef.current) {
      const a3 = smoothstep(0.62, 0.82, p)
      const t3 = 1 - smoothstep(0.62, 0.96, p)
      getGroupRef.current.position.set(stageX, stageBaseY - t3 * 1.5, 0)
      getGroupRef.current.scale.setScalar(stageScale * 0.95)
      applyGroupOpacity(getGroupRef.current, a3)
    }
  })

  return (
    <>
      {/* Studio procedural lighting rig — zero external network HDR fetches */}
      <ambientLight intensity={0.48} color={PALETTE.cream} />
      <directionalLight position={[4, 5, 6]} intensity={2.4} color="#FFF2D6" />
      <directionalLight position={[-5, 2, -3]} intensity={1.25} color="#A6C0FF" />
      <pointLight position={[-2.5, -2.5, 3.5]} intensity={1.05} color="#CE88B4" />
      <pointLight position={[2.2, -0.8, 5]} intensity={1.2} color="#FFE5A8" />

      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#FFF2D0"
          position={[0, 5, 4]}
          scale={[10, 4, 1]}
          rotation={[Math.PI / 3, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.6}
          color="#A6C0FF"
          position={[-6, 1, 2]}
          scale={8}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.3}
          color="#D9AE63"
          position={[6, -2, 3]}
          scale={[8, 6, 1]}
          rotation={[0, -Math.PI / 2, 0]}
        />
        <Lightformer
          form="circle"
          intensity={0.9}
          color="#9A4C82"
          position={[0, -5, 2]}
          scale={10}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Atmospheric star parallax + drifting dawn clouds */}
      <StarParticles progressRef={progressRef} />
      <DawnClouds progressRef={progressRef} />

      {/* Screen 1: Rotating zodiac wheel & 5 fanning celestial cards */}
      <group ref={whoGroupRef}>
        <ZodiacCards shuffleKey={shuffleKey} />
      </group>

      {/* Screen 2: Tilted Dasha ring, 9 planetary spheres, curved input icons */}
      <group ref={howGroupRef} visible={false}>
        <DashaRing
          activePlanet={activePlanet}
          isExample={isExample}
          onPlanetCycle={onPlanetCycle}
          onCalloutAnchors={onCalloutAnchors}
          isVisible={howVisible}
        />
      </group>

      {/* Screen 3: CLOSED galaxy gift box with 3 orbiting primitive symbols */}
      <group ref={getGroupRef} visible={false}>
        <GiftBox dragTargetRef={dragTargetRef} />
      </group>
    </>
  )
}

export function Scene({
  progressRef,
  activePlanet,
  isExample,
  shuffleKey,
  onPlanetCycle,
  onCalloutAnchors,
  className = '',
}: SceneProps) {
  const [hidden, setHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden,
  )
  const [contextLost, setContextLost] = useState(false)
  const [activeZone, setActiveZone] = useState<'who' | 'how' | 'get'>('who')
  const [dragging, setDragging] = useState(false)

  const dragTargetRef = useRef({ yaw: 0, pitch: 0, active: false })
  const dragOriginRef = useRef<{ x: number; y: number; pointerId: number | null }>({
    x: 0,
    y: 0,
    pointerId: null,
  })

  // Pause rendering when browser tab is hidden
  useEffect(() => {
    const onVisibility = () => {
      setHidden(document.hidden)
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  const handleCreated = useCallback(
    ({ gl }: { gl: THREE.WebGLRenderer }) => {
      const dom = gl.domElement
      dom.setAttribute('aria-hidden', 'true')
      const onLost = (event: Event) => {
        event.preventDefault()
        setContextLost(true)
      }
      const onRestored = () => {
        setContextLost(false)
      }
      dom.addEventListener('webglcontextlost', onLost, false)
      dom.addEventListener('webglcontextrestored', onRestored, false)
    },
    [],
  )

  const handleBoxPointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    dragOriginRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId }
    dragTargetRef.current.active = true
    setDragging(true)
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Ignore environments without pointer capture support
    }
  }, [])

  const handleBoxPointerMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragTargetRef.current.active) return
    const dx = e.clientX - dragOriginRef.current.x
    const dy = e.clientY - dragOriginRef.current.y
    const yaw = THREE.MathUtils.clamp(dx * 0.0045, -MAX_TILT_RAD, MAX_TILT_RAD)
    // Only apply vertical pitch for mouse/pen so touch vertical swipes cleanly scroll the page
    const pitch =
      e.pointerType === 'touch'
        ? 0
        : THREE.MathUtils.clamp(dy * 0.004, -MAX_TILT_RAD, MAX_TILT_RAD)
    dragTargetRef.current.yaw = yaw
    dragTargetRef.current.pitch = pitch
  }, [])

  const handleBoxPointerEnd = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragTargetRef.current.active) return
    dragTargetRef.current.active = false
    dragTargetRef.current.yaw = 0
    dragTargetRef.current.pitch = 0
    setDragging(false)
    if (dragOriginRef.current.pointerId !== null) {
      try {
        e.currentTarget.releasePointerCapture(dragOriginRef.current.pointerId)
      } catch {
        // Ignore release errors
      }
      dragOriginRef.current.pointerId = null
    }
  }, [])

  if (contextLost) {
    return (
      <div
        className={`pointer-events-none fixed inset-0 z-0 flex items-end justify-center pb-8 lg:items-center lg:justify-end lg:pr-[8vw] lg:pb-0 ${className}`}
        aria-hidden="true"
      >
        <div className="h-[50svh] w-full max-w-[460px]">
          <Fallback
            screen={activeZone}
            activePlanet={activePlanet}
            shuffleKey={shuffleKey}
          />
        </div>
      </div>
    )
  }

  return (
    <>
      <div
        className={`pointer-events-none fixed inset-0 z-0 ${className}`}
        aria-hidden="true"
      >
        <Canvas
          dpr={[1, 1.75]}
          camera={{ fov: 35, position: [0, 0, 7], near: 0.1, far: 50 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
          frameloop={hidden ? 'never' : 'always'}
          onCreated={handleCreated}
          aria-hidden="true"
        >
          <WorldContent
            progressRef={progressRef}
            activePlanet={activePlanet}
            isExample={isExample}
            shuffleKey={shuffleKey}
            onPlanetCycle={onPlanetCycle}
            onCalloutAnchors={onCalloutAnchors}
            dragTargetRef={dragTargetRef}
            onScreenZoneChange={setActiveZone}
          />
        </Canvas>
      </div>

      {/* Dedicated drag handle ONLY while Screen 3 (closed galaxy box) is active.
          Uses touch-action: pan-y so vertical swipes scroll naturally on phones. */}
      {activeZone === 'get' && (
        <div
          aria-hidden="true"
          onPointerDown={handleBoxPointerDown}
          onPointerMove={handleBoxPointerMove}
          onPointerUp={handleBoxPointerEnd}
          onPointerCancel={handleBoxPointerEnd}
          style={{ touchAction: 'pan-y' }}
          className={`fixed bottom-[12svh] left-1/2 z-[1] h-[36svh] w-[78vw] max-w-[420px] -translate-x-1/2 lg:bottom-[18svh] lg:left-auto lg:right-[6vw] lg:h-[58svh] lg:w-[40vw] lg:max-w-[540px] lg:translate-x-0 ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        />
      )}
    </>
  )
}

export default Scene
