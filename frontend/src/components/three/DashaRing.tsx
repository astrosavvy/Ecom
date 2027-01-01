import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { PLANETS, type Planet } from '../../lib/dasha'
import {
  PALETTE,
  createCalendarFaceTexture,
  createClockFaceTexture,
  createGlowTexture,
} from './textures'

export interface DashaRingProps {
  activePlanet: Planet | null
  isExample: boolean
  onPlanetCycle?: (planet: Planet) => void
  onCalloutAnchors?: (anchors: Array<{ x: number; y: number }>) => void
  isVisible: boolean
}

const PLANET_STYLE: Record<
  Planet,
  { color: string; emissive: string; baseRadius: number; roughness: number; metalness: number }
> = {
  Sun: { color: '#F2B84B', emissive: '#D48A22', baseRadius: 0.132, roughness: 0.28, metalness: 0.65 },
  Moon: { color: '#E9EEF7', emissive: '#94A6C9', baseRadius: 0.112, roughness: 0.34, metalness: 0.3 },
  Mars: { color: '#C96A52', emissive: '#7E3524', baseRadius: 0.104, roughness: 0.45, metalness: 0.28 },
  Mercury: { color: '#6CA88B', emissive: '#2F5E48', baseRadius: 0.098, roughness: 0.38, metalness: 0.32 },
  Jupiter: { color: '#E2BA6B', emissive: '#8A6320', baseRadius: 0.124, roughness: 0.36, metalness: 0.45 },
  Venus: { color: '#EAD2C8', emissive: '#8A6860', baseRadius: 0.11, roughness: 0.32, metalness: 0.28 },
  Saturn: { color: '#B8A37E', emissive: '#62533A', baseRadius: 0.116, roughness: 0.4, metalness: 0.42 },
  Rahu: { color: '#5C6BA8', emissive: '#2F3A6D', baseRadius: 0.1, roughness: 0.42, metalness: 0.35 },
  Ketu: { color: '#9C8A78', emissive: '#54463B', baseRadius: 0.098, roughness: 0.46, metalness: 0.3 },
}

const RING_RADIUS = 1.32
const CYCLE_INTERVAL_SEC = 2.5
const TRAVEL_CYCLE_SEC = 5.4

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2
}

export function DashaRing({
  activePlanet,
  isExample,
  onPlanetCycle,
  onCalloutAnchors,
  isVisible,
}: DashaRingProps) {
  const { camera } = useThree()
  const rootRef = useRef<THREE.Group | null>(null)
  const ringGroupRef = useRef<THREE.Group | null>(null)
  const planetRefs = useRef<Array<THREE.Group | null>>([])
  const haloRefs = useRef<Array<THREE.Mesh | null>>([])
  const matRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([])

  const calendarRef = useRef<THREE.Group | null>(null)
  const clockRef = useRef<THREE.Group | null>(null)
  const pinRef = useRef<THREE.Group | null>(null)
  const minuteHandRef = useRef<THREE.Mesh | null>(null)

  const cycleIndexRef = useRef<number>(0)
  const cycleTimerRef = useRef<number>(0)
  const onPlanetCycleRef = useRef(onPlanetCycle)
  onPlanetCycleRef.current = onPlanetCycle

  const onAnchorsRef = useRef(onCalloutAnchors)
  onAnchorsRef.current = onCalloutAnchors
  const lastAnchorsRef = useRef<Array<{ x: number; y: number }>>([])
  const projVec = useMemo(() => new THREE.Vector3(), [])

  const textures = useMemo(() => {
    return {
      halo: createGlowTexture('#FFF0C6', '#D9AE63'),
      clock: createClockFaceTexture(),
      calendar: createCalendarFaceTexture(),
    }
  }, [])

  // Three smooth curved CatmullRomCurve3 paths feeding into the tilted ring
  // Outer x coordinates stay tucked inside portrait viewports (360px / 768px)
  const paths = useMemo(() => {
    const calendarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.42, 0.96, 0.28),
      new THREE.Vector3(-1.12, 0.68, 0.44),
      new THREE.Vector3(-0.84, 0.36, 0.34),
      new THREE.Vector3(-0.68, 0.08, 0.16),
    ])
    const clockCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.04, 1.38, 0.15),
      new THREE.Vector3(0.14, 0.98, 0.3),
      new THREE.Vector3(0.09, 0.56, 0.16),
      new THREE.Vector3(0.02, 0.24, -0.04),
    ])
    const pinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.38, 0.9, 0.2),
      new THREE.Vector3(1.1, 0.62, 0.38),
      new THREE.Vector3(0.86, 0.3, 0.24),
      new THREE.Vector3(0.66, 0.04, -0.02),
    ])
    const calendarTube = new THREE.TubeGeometry(calendarCurve, 36, 0.0045, 6, false)
    const clockTube = new THREE.TubeGeometry(clockCurve, 36, 0.0045, 6, false)
    const pinTube = new THREE.TubeGeometry(pinCurve, 36, 0.0045, 6, false)
    return { calendarCurve, clockCurve, pinCurve, calendarTube, clockTube, pinTube }
  }, [])

  useEffect(() => {
    return () => {
      textures.halo.dispose()
      textures.clock.dispose()
      textures.calendar.dispose()
      paths.calendarTube.dispose()
      paths.clockTube.dispose()
      paths.pinTube.dispose()
    }
  }, [textures, paths])

  const planetPositions = useMemo(() => {
    return PLANETS.map((planet, idx) => {
      const a = (idx * Math.PI * 2) / PLANETS.length - Math.PI / 2
      return {
        planet,
        angle: a,
        x: Math.cos(a) * RING_RADIUS,
        z: Math.sin(a) * RING_RADIUS,
      }
    })
  }, [])

  const ticks = useMemo(() => {
    return Array.from({ length: 27 }, (_, i) => {
      const a = (i * Math.PI * 2) / 27
      return {
        x: Math.cos(a) * (RING_RADIUS + 0.14),
        z: Math.sin(a) * (RING_RADIUS + 0.14),
        rotY: -a,
        major: i % 3 === 0,
      }
    })
  }, [])

  // Emit initial example planet once mounted so ScreenHow pill starts synced
  useEffect(() => {
    if (isExample || activePlanet === null) {
      onPlanetCycleRef.current?.(PLANETS[cycleIndexRef.current])
    }
  }, [isExample, activePlanet])

  const tmpPos = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const elapsed = state.clock.getElapsedTime()

    // Determine currently highlighted planet (example cycles every 2.5s; form result locks)
    let highlighted: Planet
    if (!isExample && activePlanet !== null) {
      highlighted = activePlanet
      cycleTimerRef.current = 0
    } else {
      cycleTimerRef.current += delta
      if (cycleTimerRef.current >= CYCLE_INTERVAL_SEC) {
        cycleTimerRef.current %= CYCLE_INTERVAL_SEC
        cycleIndexRef.current = (cycleIndexRef.current + 1) % PLANETS.length
        onPlanetCycleRef.current?.(PLANETS[cycleIndexRef.current])
      }
      highlighted = PLANETS[cycleIndexRef.current]
    }

    // Gentle orbital breathing tilt on the ring
    if (ringGroupRef.current) {
      ringGroupRef.current.rotation.y = elapsed * 0.12
      ringGroupRef.current.rotation.x = 0.62 + Math.sin(elapsed * 0.45) * 0.03
      ringGroupRef.current.rotation.z = -0.14 + Math.cos(elapsed * 0.35) * 0.02
    }

    // Smoothly scale the active planetary sphere to 1.35x and pulse its glow halo
    for (let i = 0; i < PLANETS.length; i++) {
      const planetName = PLANETS[i]
      const isCurrent = planetName === highlighted
      const g = planetRefs.current[i]
      if (g) {
        const targetScale = isCurrent ? 1.35 : 1.0
        const nextScale = THREE.MathUtils.lerp(g.scale.x, targetScale, 1 - Math.exp(-6.5 * delta))
        g.scale.setScalar(nextScale)
      }
      const mat = matRefs.current[i]
      if (mat) {
        const pulse = isCurrent ? 0.85 + Math.sin(elapsed * 3.2) * 0.25 : 0.22
        mat.emissiveIntensity = THREE.MathUtils.lerp(
          mat.emissiveIntensity,
          pulse,
          1 - Math.exp(-6 * delta),
        )
      }
      const halo = haloRefs.current[i]
      if (halo) {
        const haloScale = isCurrent ? 0.88 + Math.sin(elapsed * 3.0) * 0.08 : 0.001
        halo.scale.setScalar(
          THREE.MathUtils.lerp(halo.scale.x, haloScale, 1 - Math.exp(-6 * delta)),
        )
        halo.quaternion.copy(camera.quaternion)
      }
    }

    // Continuous curved travel for Calendar, Clock, and Map Pin along CatmullRomCurve3
    const updateTraveler = (
      group: THREE.Group | null,
      curve: THREE.CatmullRomCurve3,
      phaseOffset: number,
    ) => {
      if (!group) return
      const raw = ((elapsed / TRAVEL_CYCLE_SEC) + phaseOffset) % 1
      const t = easeInOutQuad(raw)
      curve.getPointAt(t, tmpPos)
      group.position.copy(tmpPos)
      // Gentle pop-in at start and graceful tuck-in as it reaches the ring
      const fadeIn = Math.min(1, raw / 0.14)
      const fadeOut = Math.min(1, (1 - raw) / 0.18)
      const scale = 0.86 * Math.min(fadeIn, fadeOut)
      group.scale.setScalar(Math.max(0.001, scale))
      group.rotation.y = Math.sin(elapsed * 0.8 + phaseOffset * 6) * 0.24
    }

    updateTraveler(calendarRef.current, paths.calendarCurve, 0)
    updateTraveler(clockRef.current, paths.clockCurve, 0.33)
    updateTraveler(pinRef.current, paths.pinCurve, 0.66)

    if (minuteHandRef.current) {
      minuteHandRef.current.rotation.z = -elapsed * 1.15
    }

    // Optionally report 3 crisp callout anchor points in viewport % coordinates
    if (isVisible && onAnchorsRef.current && rootRef.current) {
      const localAnchors: Array<[number, number, number]> = [
        [-1.24, 0.34, 0.38], // Upper left rim anchor (Birth details)
        [-1.34, -0.02, 0.18], // Mid left rim anchor (Chart)
        [-1.08, -0.36, 0.42], // Lower left rim anchor (Current dasha)
      ]
      const nextAnchors = localAnchors.map(([lx, ly, lz]) => {
        projVec.set(lx, ly, lz)
        rootRef.current!.localToWorld(projVec)
        projVec.project(camera)
        return {
          x: (projVec.x * 0.5 + 0.5) * 100,
          y: (-projVec.y * 0.5 + 0.5) * 100,
        }
      })

      const prev = lastAnchorsRef.current
      const changed =
        prev.length !== nextAnchors.length ||
        nextAnchors.some(
          (a, idx) => Math.abs(a.x - prev[idx].x) > 0.35 || Math.abs(a.y - prev[idx].y) > 0.35,
        )
      if (changed) {
        lastAnchorsRef.current = nextAnchors
        onAnchorsRef.current(nextAnchors)
      }
    }
  })

  return (
    <group ref={rootRef} name="screen-how-dasha-ring" position={[0, -0.12, 0]}>
      {/* Curved gold guide trails into the tilted ring */}
      <mesh geometry={paths.calendarTube}>
        <meshBasicMaterial
          color={PALETTE.gold}
          transparent
          opacity={0.34}
          depthWrite={false}
          userData={{ baseOpacity: 0.34, noDepthWrite: true }}
        />
      </mesh>
      <mesh geometry={paths.clockTube}>
        <meshBasicMaterial
          color={PALETTE.gold}
          transparent
          opacity={0.34}
          depthWrite={false}
          userData={{ baseOpacity: 0.34, noDepthWrite: true }}
        />
      </mesh>
      <mesh geometry={paths.pinTube}>
        <meshBasicMaterial
          color={PALETTE.gold}
          transparent
          opacity={0.34}
          depthWrite={false}
          userData={{ baseOpacity: 0.34, noDepthWrite: true }}
        />
      </mesh>

      {/* Gold primitive Calendar traveling along curve */}
      <group ref={calendarRef}>
        <RoundedBox args={[0.24, 0.24, 0.036]} radius={0.025} smoothness={2}>
          <meshStandardMaterial
            color={PALETTE.gold}
            metalness={0.9}
            roughness={0.3}
            emissive="#4A3410"
            emissiveIntensity={0.22}
            transparent
            opacity={1}
            userData={{ baseOpacity: 1 }}
          />
        </RoundedBox>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[0.21, 0.21]} />
          <meshStandardMaterial
            map={textures.calendar}
            roughness={0.38}
            metalness={0.25}
            transparent
            opacity={1}
            userData={{ baseOpacity: 1 }}
          />
        </mesh>
        {/* Top binder rings */}
        <mesh position={[-0.065, 0.135, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.045, 10]} />
          <meshStandardMaterial
            color={PALETTE.goldLight}
            metalness={0.9}
            roughness={0.3}
            transparent
            opacity={1}
            userData={{ baseOpacity: 1 }}
          />
        </mesh>
        <mesh position={[0.065, 0.135, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.045, 10]} />
          <meshStandardMaterial
            color={PALETTE.goldLight}
            metalness={0.9}
            roughness={0.3}
            transparent
            opacity={1}
            userData={{ baseOpacity: 1 }}
          />
        </mesh>
      </group>

      {/* Gold primitive Clock traveling along curve */}
      <group ref={clockRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.135, 0.135, 0.036, 28]} />
          <meshStandardMaterial
            color={PALETTE.gold}
            metalness={0.9}
            roughness={0.3}
            emissive="#4A3410"
            emissiveIntensity={0.22}
            transparent
            opacity={1}
            userData={{ baseOpacity: 1 }}
          />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <circleGeometry args={[0.116, 28]} />
          <meshStandardMaterial
            map={textures.clock}
            roughness={0.38}
            metalness={0.25}
            transparent
            opacity={1}
            userData={{ baseOpacity: 1 }}
          />
        </mesh>
        {/* Hour hand */}
        <mesh position={[0.02, 0.016, 0.026]} rotation={[0, 0, -0.8]}>
          <boxGeometry args={[0.012, 0.055, 0.008]} />
          <meshStandardMaterial
            color={PALETTE.goldLight}
            metalness={0.9}
            roughness={0.25}
            transparent
            opacity={1}
            userData={{ baseOpacity: 1 }}
          />
        </mesh>
        {/* Minute hand */}
        <mesh ref={minuteHandRef} position={[0, 0, 0.03]}>
          <boxGeometry args={[0.009, 0.088, 0.008]} />
          <meshStandardMaterial
            color={PALETTE.goldLight}
            metalness={0.9}
            roughness={0.25}
            transparent
            opacity={1}
            userData={{ baseOpacity: 1 }}
          />
        </mesh>
      </group>

      {/* Gold primitive Map Pin traveling along curve */}
      <group ref={pinRef}>
        <mesh position={[0, 0.07, 0]}>
          <sphereGeometry args={[0.095, 20, 20]} />
          <meshStandardMaterial
            color={PALETTE.gold}
            metalness={0.9}
            roughness={0.3}
            emissive="#4A3410"
            emissiveIntensity={0.24}
            transparent
            opacity={1}
            userData={{ baseOpacity: 1 }}
          />
        </mesh>
        <mesh position={[0, 0.07, 0.084]}>
          <torusGeometry args={[0.04, 0.014, 12, 24]} />
          <meshStandardMaterial
            color={PALETTE.midnight}
            metalness={0.3}
            roughness={0.5}
            transparent
            opacity={1}
            userData={{ baseOpacity: 1 }}
          />
        </mesh>
        <mesh position={[0, -0.068, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.078, 0.175, 20]} />
          <meshStandardMaterial
            color={PALETTE.gold}
            metalness={0.9}
            roughness={0.3}
            emissive="#4A3410"
            emissiveIntensity={0.22}
            transparent
            opacity={1}
            userData={{ baseOpacity: 1 }}
          />
        </mesh>
      </group>

      {/* Tilted astronomical Dasha ring with 9 planetary spheres */}
      <group ref={ringGroupRef} rotation={[0.62, 0, -0.14]}>
        {/* Main thin gold torus */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[RING_RADIUS, 0.018, 16, 108]} />
          <meshStandardMaterial
            color={PALETTE.gold}
            metalness={0.9}
            roughness={0.3}
            emissive="#5E4214"
            emissiveIntensity={0.28}
            transparent
            opacity={1}
            userData={{ baseOpacity: 1 }}
          />
        </mesh>

        {/* Subtle outer hairline orbit torus */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[RING_RADIUS + 0.17, 0.006, 12, 108]} />
          <meshStandardMaterial
            color={PALETTE.goldLight}
            metalness={0.9}
            roughness={0.3}
            transparent
            opacity={0.46}
            userData={{ baseOpacity: 0.46 }}
          />
        </mesh>

        {/* Inner subtle zodiac reference ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[RING_RADIUS - 0.34, 0.005, 10, 96]} />
          <meshStandardMaterial
            color={PALETTE.goldLight}
            metalness={0.8}
            roughness={0.35}
            transparent
            opacity={0.22}
            userData={{ baseOpacity: 0.22 }}
          />
        </mesh>

        {/* 27 nakshatra ticks */}
        {ticks.map((tk, i) => (
          <mesh key={i} position={[tk.x, 0, tk.z]} rotation={[0, tk.rotY, 0]}>
            <boxGeometry args={[tk.major ? 0.08 : 0.042, 0.008, 0.01]} />
            <meshStandardMaterial
              color={PALETTE.goldLight}
              metalness={0.9}
              roughness={0.3}
              transparent
              opacity={tk.major ? 0.72 : 0.36}
              userData={{ baseOpacity: tk.major ? 0.72 : 0.36 }}
            />
          </mesh>
        ))}

        {/* Quiet center star core */}
        <mesh>
          <octahedronGeometry args={[0.09, 0]} />
          <meshStandardMaterial
            color={PALETTE.goldLight}
            metalness={0.9}
            roughness={0.24}
            emissive={PALETTE.gold}
            emissiveIntensity={0.4}
            transparent
            opacity={0.88}
            userData={{ baseOpacity: 0.88 }}
          />
        </mesh>

        {/* 9 Planetary Spheres */}
        {planetPositions.map(({ planet, x, z }, i) => {
          const style = PLANET_STYLE[planet]
          return (
            <group
              key={planet}
              position={[x, 0, z]}
              ref={(el) => {
                planetRefs.current[i] = el
              }}
            >
              {/* Soft active halo billboard */}
              <mesh
                ref={(el) => {
                  haloRefs.current[i] = el
                }}
                scale={0.001}
              >
                <planeGeometry args={[1, 1]} />
                <meshBasicMaterial
                  map={textures.halo}
                  transparent
                  opacity={0.82}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                  userData={{ baseOpacity: 0.82, noDepthWrite: true }}
                />
              </mesh>

              {/* Planet sphere */}
              <mesh>
                <sphereGeometry args={[style.baseRadius, 28, 28]} />
                <meshStandardMaterial
                  ref={(el) => {
                    matRefs.current[i] = el
                  }}
                  color={style.color}
                  emissive={style.emissive}
                  emissiveIntensity={0.22}
                  metalness={style.metalness}
                  roughness={style.roughness}
                  transparent
                  opacity={1}
                  userData={{ baseOpacity: 1 }}
                />
              </mesh>

              {/* Thin tilted ring for Saturn */}
              {planet === 'Saturn' && (
                <mesh rotation={[Math.PI * 0.42, 0.25, -0.35]}>
                  <torusGeometry args={[style.baseRadius * 1.65, 0.014, 12, 48]} />
                  <meshStandardMaterial
                    color={PALETTE.goldLight}
                    metalness={0.88}
                    roughness={0.32}
                    transparent
                    opacity={0.86}
                    userData={{ baseOpacity: 0.86 }}
                  />
                </mesh>
              )}
            </group>
          )
        })}
      </group>
    </group>
  )
}

export default DashaRing
