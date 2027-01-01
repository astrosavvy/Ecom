import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import {
  PALETTE,
  createCardBackTexture,
  createCardFaceTexture,
  createGlowTexture,
  createZodiacRingTexture,
} from './textures'

export interface ZodiacCardsProps {
  shuffleKey: number
}

const FAN_ANGLES_DEG = [-24, -12, 0, 12, 24] as const
const Z_OFFSETS = [-0.05, 0.0, 0.075, 0.015, -0.04] as const
const Y_BASE_OFFSETS = [-0.03, -0.01, 0.015, -0.01, -0.03] as const
const FAN_DURATION = 0.7
const FAN_STAGGER = 0.08
const RESTACK_DURATION = 0.36
const RING_ROTATE_PERIOD = 60 // seconds per full 360deg turn
const CARD_W = 0.74
const CARD_H = 1.12
const CARD_D = 0.028
const PIVOT_Y = -0.54

function easeOutCubic(t: number): number {
  const k = Math.max(0, Math.min(1, t))
  return 1 - (1 - k) ** 3
}

function easeInOutCubic(t: number): number {
  const k = Math.max(0, Math.min(1, t))
  return k < 0.5 ? 4 * k * k * k : 1 - ((-2 * k + 2) ** 3) / 2
}

export function ZodiacCards({ shuffleKey }: ZodiacCardsProps) {
  const ringRef = useRef<THREE.Group | null>(null)
  const deckGroupRef = useRef<THREE.Group | null>(null)
  const cardPivotRefs = useRef<Array<THREE.Group | null>>([])

  const animRef = useRef<{
    phase: 'fan-in' | 'restack' | 'idle'
    phaseTime: number
    startAngles: number[]
    initialized: boolean
    lastShuffleKey: number
  }>({
    phase: 'fan-in',
    phaseTime: 0,
    startAngles: [0, 0, 0, 0, 0],
    initialized: false,
    lastShuffleKey: shuffleKey,
  })

  const textures = useMemo(() => {
    const faces = [
      createCardFaceTexture(0),
      createCardFaceTexture(1),
      createCardFaceTexture(2),
      createCardFaceTexture(3),
      createCardFaceTexture(4),
    ]
    const back = createCardBackTexture()
    const zodiac = createZodiacRingTexture()
    const aura = createGlowTexture('#F6E3B4', '#D9AE63')
    return { faces, back, zodiac, aura }
  }, [])

  useEffect(() => {
    return () => {
      textures.faces.forEach((t) => t.dispose())
      textures.back.dispose()
      textures.zodiac.dispose()
      textures.aura.dispose()
    }
  }, [textures])

  useEffect(() => {
    const anim = animRef.current
    if (!anim.initialized) {
      anim.initialized = true
      anim.lastShuffleKey = shuffleKey
      return
    }
    if (shuffleKey !== anim.lastShuffleKey) {
      anim.lastShuffleKey = shuffleKey
      anim.startAngles = FAN_ANGLES_DEG.map((_, i) => cardPivotRefs.current[i]?.rotation.z ?? 0)
      anim.phase = 'restack'
      anim.phaseTime = 0
    }
  }, [shuffleKey])

  const markerDots = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI * 2) / 12
      return [Math.cos(a) * 1.48, Math.sin(a) * 1.48, 0] as [number, number, number]
    })
  }, [])

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const elapsed = state.clock.getElapsedTime()

    // Rotate the 12-glyph zodiac ring smoothly once every 60 seconds
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * ((Math.PI * 2) / RING_ROTATE_PERIOD)
    }

    // Gentle living breath for the card deck
    if (deckGroupRef.current) {
      deckGroupRef.current.position.y = Math.sin(elapsed * 0.9) * 0.032 - 0.1
    }

    const anim = animRef.current
    anim.phaseTime += delta

    if (anim.phase === 'restack') {
      const p = easeInOutCubic(anim.phaseTime / RESTACK_DURATION)
      for (let i = 0; i < 5; i++) {
        const pivot = cardPivotRefs.current[i]
        if (!pivot) continue
        pivot.rotation.z = THREE.MathUtils.lerp(anim.startAngles[i], 0, p)
        pivot.position.z = THREE.MathUtils.lerp(Z_OFFSETS[i], i * 0.008, p)
        pivot.position.y = THREE.MathUtils.lerp(PIVOT_Y + Y_BASE_OFFSETS[i], PIVOT_Y + 0.06, p)
      }
      if (anim.phaseTime >= RESTACK_DURATION) {
        anim.phase = 'fan-in'
        anim.phaseTime = 0
      }
    } else if (anim.phase === 'fan-in') {
      let allDone = true
      for (let i = 0; i < 5; i++) {
        const pivot = cardPivotRefs.current[i]
        if (!pivot) continue
        const localT = (anim.phaseTime - i * FAN_STAGGER) / FAN_DURATION
        if (localT < 1) allDone = false
        const e = easeOutCubic(localT)
        const targetRad = -THREE.MathUtils.degToRad(FAN_ANGLES_DEG[i])
        pivot.rotation.z = targetRad * e
        pivot.position.z = THREE.MathUtils.lerp(i * 0.008, Z_OFFSETS[i], e)
        pivot.position.y = THREE.MathUtils.lerp(PIVOT_Y + 0.06, PIVOT_Y + Y_BASE_OFFSETS[i], e)
      }
      if (allDone) {
        anim.phase = 'idle'
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const pivot = cardPivotRefs.current[i]
        if (!pivot) continue
        const targetRad = -THREE.MathUtils.degToRad(FAN_ANGLES_DEG[i])
        const subtleSway = Math.sin(elapsed * 0.65 + i * 0.7) * 0.006
        pivot.rotation.z = targetRad + subtleSway
      }
    }
  })

  return (
    <group name="screen-who-zodiac-cards">
      {/* Warm celestial halo behind the ring */}
      <mesh position={[0, 0.05, -0.55]}>
        <planeGeometry args={[4.4, 4.4]} />
        <meshBasicMaterial
          map={textures.aura}
          transparent
          opacity={0.28}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          userData={{ baseOpacity: 0.28, noDepthWrite: true }}
        />
      </mesh>

      {/* Slowly rotating zodiac wheel (12 custom gold vector glyphs, 60s/turn) */}
      <group ref={ringRef} position={[0, 0.08, -0.28]}>
        {/* Primary outer gold torus */}
        <mesh>
          <torusGeometry args={[1.54, 0.014, 16, 96]} />
          <meshStandardMaterial
            color={PALETTE.gold}
            metalness={0.9}
            roughness={0.3}
            emissive="#5E4214"
            emissiveIntensity={0.24}
            transparent
            opacity={1}
            userData={{ baseOpacity: 1 }}
          />
        </mesh>

        {/* Fine inner gold torus */}
        <mesh>
          <torusGeometry args={[1.18, 0.008, 12, 96]} />
          <meshStandardMaterial
            color={PALETTE.goldLight}
            metalness={0.9}
            roughness={0.3}
            emissive="#4A3512"
            emissiveIntensity={0.2}
            transparent
            opacity={0.72}
            userData={{ baseOpacity: 0.72 }}
          />
        </mesh>

        {/* 12 gold glyph stations (canvas texture, zero OS emoji blobs) */}
        <mesh>
          <planeGeometry args={[3.35, 3.35]} />
          <meshBasicMaterial
            map={textures.zodiac}
            transparent
            opacity={0.95}
            depthWrite={false}
            side={THREE.DoubleSide}
            userData={{ baseOpacity: 0.95, noDepthWrite: true }}
          />
        </mesh>

        {/* 12 subtle 3D gold divider beads */}
        {markerDots.map((pos, i) => (
          <mesh key={i} position={pos}>
            <sphereGeometry args={[0.022, 10, 10]} />
            <meshStandardMaterial
              color={PALETTE.goldLight}
              metalness={0.9}
              roughness={0.3}
              emissive="#6E4E18"
              emissiveIntensity={0.3}
              transparent
              opacity={0.95}
              userData={{ baseOpacity: 0.95 }}
            />
          </mesh>
        ))}
      </group>

      {/* 5 fanned navy-to-magenta celestial cards */}
      <group ref={deckGroupRef}>
        {FAN_ANGLES_DEG.map((_, i) => (
          <group
            key={i}
            ref={(el) => {
              cardPivotRefs.current[i] = el
            }}
            position={[0, PIVOT_Y + Y_BASE_OFFSETS[i], Z_OFFSETS[i]]}
          >
            <group position={[0, Math.abs(PIVOT_Y) + 0.04, 0]}>
              {/* Chamfered gold rim body */}
              <RoundedBox args={[CARD_W, CARD_H, CARD_D]} radius={0.032} smoothness={3}>
                <meshStandardMaterial
                  color={PALETTE.gold}
                  metalness={0.9}
                  roughness={0.3}
                  emissive="#4A3410"
                  emissiveIntensity={0.18}
                  transparent
                  opacity={1}
                  userData={{ baseOpacity: 1 }}
                />
              </RoundedBox>

              {/* Card front face */}
              <mesh position={[0, 0, CARD_D / 2 + 0.002]}>
                <planeGeometry args={[CARD_W - 0.032, CARD_H - 0.032]} />
                <meshStandardMaterial
                  map={textures.faces[i]}
                  roughness={0.42}
                  metalness={0.28}
                  emissive="#1B0E2E"
                  emissiveIntensity={0.38}
                  transparent
                  opacity={1}
                  userData={{ baseOpacity: 1 }}
                />
              </mesh>

              {/* Card back face */}
              <mesh position={[0, 0, -(CARD_D / 2 + 0.002)]} rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[CARD_W - 0.032, CARD_H - 0.032]} />
                <meshStandardMaterial
                  map={textures.back}
                  roughness={0.5}
                  metalness={0.2}
                  transparent
                  opacity={1}
                  userData={{ baseOpacity: 1 }}
                />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </group>
  )
}

export default ZodiacCards
