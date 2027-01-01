import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import {
  PALETTE,
  createCardFaceTexture,
  createGalaxyLidTexture,
  createGalaxySideTexture,
  createShadowTexture,
} from './textures'

export interface GiftBoxProps {
  /** Target yaw/pitch in radians supplied by drag handler (strictly clamped to ±15°). */
  dragTargetRef: MutableRefObject<{ yaw: number; pitch: number; active: boolean }>
}

const FLOAT_PERIOD = 5 // seconds for full sine wave
const FLOAT_AMP = 0.08 // ±0.08 units in y
const ORBIT_PERIOD = 18 // seconds per full revolution around box
const ORBIT_RADIUS = 1.56
const MAX_TILT_RAD = THREE.MathUtils.degToRad(15)

export function GiftBox({ dragTargetRef }: GiftBoxProps) {
  const floatGroupRef = useRef<THREE.Group | null>(null)
  const boxPivotRef = useRef<THREE.Group | null>(null)
  const orbitGroupRef = useRef<THREE.Group | null>(null)
  const gemRef = useRef<THREE.Group | null>(null)
  const cardRef = useRef<THREE.Group | null>(null)
  const handRef = useRef<THREE.Group | null>(null)

  const currentTilt = useRef({ yaw: 0, pitch: 0 })

  const textures = useMemo(() => {
    return {
      lid: createGalaxyLidTexture(),
      side: createGalaxySideTexture(),
      miniCard: createCardFaceTexture(2),
      shadow: createShadowTexture(),
    }
  }, [])

  useEffect(() => {
    return () => {
      textures.lid.dispose()
      textures.side.dispose()
      textures.miniCard.dispose()
      textures.shadow.dispose()
    }
  }, [textures])

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const elapsed = state.clock.getElapsedTime()

    // Gentle vertical float (±0.08 units, 5s period)
    if (floatGroupRef.current) {
      floatGroupRef.current.position.y =
        Math.sin((elapsed / FLOAT_PERIOD) * Math.PI * 2) * FLOAT_AMP - 0.06
    }

    // Clamp drag yaw/pitch to ±15° and spring smoothly back when released
    const targetYaw = dragTargetRef.current.active
      ? THREE.MathUtils.clamp(dragTargetRef.current.yaw, -MAX_TILT_RAD, MAX_TILT_RAD)
      : 0
    const targetPitch = dragTargetRef.current.active
      ? THREE.MathUtils.clamp(dragTargetRef.current.pitch, -MAX_TILT_RAD, MAX_TILT_RAD)
      : 0

    const smoothRate = dragTargetRef.current.active ? 12 : 5.5
    currentTilt.current.yaw = THREE.MathUtils.lerp(
      currentTilt.current.yaw,
      targetYaw,
      1 - Math.exp(-smoothRate * delta),
    )
    currentTilt.current.pitch = THREE.MathUtils.lerp(
      currentTilt.current.pitch,
      targetPitch,
      1 - Math.exp(-smoothRate * delta),
    )

    // Base isometric presentation tilt (~24° pitch down, -28° yaw) so galaxy lid shines
    if (boxPivotRef.current) {
      boxPivotRef.current.rotation.x = 0.42 + currentTilt.current.pitch
      boxPivotRef.current.rotation.y =
        -0.46 + currentTilt.current.yaw + Math.sin(elapsed * 0.42) * 0.045
      boxPivotRef.current.rotation.z = 0
    }

    // 3 primitive symbols orbiting the CLOSED box every 18s
    if (orbitGroupRef.current) {
      const orbitAngle = (elapsed / ORBIT_PERIOD) * Math.PI * 2
      const items = [gemRef.current, cardRef.current, handRef.current]
      items.forEach((item, idx) => {
        if (!item) return
        const a = orbitAngle + (idx * Math.PI * 2) / 3
        item.position.set(
          Math.cos(a) * ORBIT_RADIUS,
          Math.sin(a * 2 + idx) * 0.14 + 0.08,
          Math.sin(a) * (ORBIT_RADIUS * 0.72),
        )
      })
    }

    if (gemRef.current) {
      gemRef.current.rotation.y = elapsed * 0.75
      gemRef.current.rotation.z = Math.sin(elapsed * 0.6) * 0.15
    }
    if (cardRef.current) {
      cardRef.current.rotation.y = elapsed * 0.35
      cardRef.current.rotation.z = Math.sin(elapsed * 0.8) * 0.12
    }
    if (handRef.current) {
      handRef.current.rotation.y = -0.35 + Math.sin(elapsed * 0.55) * 0.25
    }
  })

  return (
    <group name="screen-get-gift-box">
      {/* Soft grounded shadow beneath the floating closed box */}
      <mesh position={[0, -0.96, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.8, 2.4]} />
        <meshBasicMaterial
          map={textures.shadow}
          transparent
          opacity={0.44}
          depthWrite={false}
          userData={{ baseOpacity: 0.44, noDepthWrite: true }}
        />
      </mesh>

      {/* Subtle gold orbital ellipse path */}
      <mesh rotation={[Math.PI / 2 - 0.14, 0, 0]} position={[0, 0.04, 0]} scale={[1, 0.72, 1]}>
        <torusGeometry args={[ORBIT_RADIUS, 0.0055, 10, 96]} />
        <meshStandardMaterial
          color={PALETTE.gold}
          metalness={0.9}
          roughness={0.3}
          transparent
          opacity={0.42}
          userData={{ baseOpacity: 0.42 }}
        />
      </mesh>

      <group ref={floatGroupRef}>
        {/* Interactive CLOSED Luxury Galaxy Box — NEVER opens! */}
        <group ref={boxPivotRef}>
          {/* Box Base Body (sealed shut inside lid lip) */}
          <RoundedBox args={[1.56, 0.54, 1.56]} radius={0.03} smoothness={2} position={[0, -0.18, 0]}>
            <meshStandardMaterial
              map={textures.side}
              roughness={0.36}
              metalness={0.28}
              transparent
              opacity={1}
              userData={{ baseOpacity: 1 }}
            />
          </RoundedBox>

          {/* Subtle gold base rim strip */}
          <mesh position={[0, -0.445, 0]}>
            <boxGeometry args={[1.59, 0.024, 1.59]} />
            <meshStandardMaterial
              color={PALETTE.gold}
              metalness={0.9}
              roughness={0.3}
              emissive="#4A3410"
              emissiveIntensity={0.2}
              transparent
              opacity={1}
              userData={{ baseOpacity: 1 }}
            />
          </mesh>

          {/* Closed Lid Skirt (flush & overlapping base so zero gap ever shows) */}
          <RoundedBox args={[1.64, 0.22, 1.64]} radius={0.028} smoothness={2} position={[0, 0.14, 0]}>
            <meshStandardMaterial
              map={textures.side}
              roughness={0.34}
              metalness={0.32}
              transparent
              opacity={1}
              userData={{ baseOpacity: 1 }}
            />
          </RoundedBox>

          {/* Gold seam trim band wrapping the lid bottom edge */}
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[1.665, 0.028, 1.665]} />
            <meshStandardMaterial
              color={PALETTE.gold}
              metalness={0.9}
              roughness={0.3}
              emissive="#5A3F12"
              emissiveIntensity={0.24}
              transparent
              opacity={1}
              userData={{ baseOpacity: 1 }}
            />
          </mesh>

          {/* Galaxy-print Top Lid Surface (cleanly above lid skirt & gold bevel) */}
          <mesh position={[0, 0.254, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.6, 1.6]} />
            <meshStandardMaterial
              map={textures.lid}
              roughness={0.28}
              metalness={0.34}
              emissive="#1C0F2A"
              emissiveIntensity={0.28}
              transparent
              opacity={1}
              userData={{ baseOpacity: 1 }}
            />
          </mesh>

          {/* Thin outer gold bevel around top lid perimeter */}
          <mesh position={[0, 0.242, 0]}>
            <boxGeometry args={[1.655, 0.018, 1.655]} />
            <meshStandardMaterial
              color={PALETTE.gold}
              metalness={0.9}
              roughness={0.3}
              emissive="#5A3F12"
              emissiveIntensity={0.22}
              transparent
              opacity={1}
              userData={{ baseOpacity: 1 }}
            />
          </mesh>

          {/* Delicate sealed front clasp */}
          <RoundedBox args={[0.18, 0.11, 0.04]} radius={0.015} smoothness={2} position={[0, 0.03, 0.835]}>
            <meshStandardMaterial
              color={PALETTE.goldLight}
              metalness={0.92}
              roughness={0.26}
              emissive="#5A3F12"
              emissiveIntensity={0.25}
              transparent
              opacity={1}
              userData={{ baseOpacity: 1 }}
            />
          </RoundedBox>
        </group>

        {/* Three primitive symbols orbiting every 18s: gem, card, open hand */}
        <group ref={orbitGroupRef}>
          {/* 1. Gem (faceted octahedron + gold collar) */}
          <group ref={gemRef}>
            <mesh scale={[0.92, 1.25, 0.92]}>
              <octahedronGeometry args={[0.145, 0]} />
              <meshStandardMaterial
                color={PALETTE.goldLight}
                metalness={0.86}
                roughness={0.18}
                emissive={PALETTE.gold}
                emissiveIntensity={0.34}
                transparent
                opacity={0.96}
                userData={{ baseOpacity: 0.96 }}
              />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.16, 0.008, 8, 28]} />
              <meshStandardMaterial
                color={PALETTE.gold}
                metalness={0.9}
                roughness={0.3}
                transparent
                opacity={0.8}
                userData={{ baseOpacity: 0.8 }}
              />
            </mesh>
          </group>

          {/* 2. Card (slim beveled keepsake card with celestial gold face) */}
          <group ref={cardRef}>
            <RoundedBox args={[0.24, 0.34, 0.022]} radius={0.018} smoothness={2}>
              <meshStandardMaterial
                color={PALETTE.gold}
                metalness={0.9}
                roughness={0.3}
                transparent
                opacity={1}
                userData={{ baseOpacity: 1 }}
              />
            </RoundedBox>
            <mesh position={[0, 0, 0.013]}>
              <planeGeometry args={[0.215, 0.315]} />
              <meshStandardMaterial
                map={textures.miniCard}
                roughness={0.4}
                metalness={0.28}
                transparent
                opacity={1}
                userData={{ baseOpacity: 1 }}
              />
            </mesh>
            <mesh position={[0, 0, -0.013]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.215, 0.315]} />
              <meshStandardMaterial
                map={textures.miniCard}
                roughness={0.4}
                metalness={0.28}
                transparent
                opacity={1}
                userData={{ baseOpacity: 1 }}
              />
            </mesh>
          </group>

          {/* 3. Open Hand (minimalist sculpted palm + 5 slender finger capsules) */}
          <group ref={handRef} scale={0.92}>
            {/* Palm */}
            <RoundedBox args={[0.18, 0.17, 0.048]} radius={0.026} smoothness={3} position={[0, -0.04, 0]}>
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
            {/* Thumb */}
            <mesh position={[-0.125, -0.02, 0.01]} rotation={[0, 0, 0.62]}>
              <capsuleGeometry args={[0.02, 0.095, 6, 12]} />
              <meshStandardMaterial
                color={PALETTE.gold}
                metalness={0.9}
                roughness={0.3}
                emissive="#4A3410"
                emissiveIntensity={0.2}
                transparent
                opacity={1}
                userData={{ baseOpacity: 1 }}
              />
            </mesh>
            {/* Index */}
            <mesh position={[-0.068, 0.115, 0]} rotation={[0, 0, 0.08]}>
              <capsuleGeometry args={[0.018, 0.115, 6, 12]} />
              <meshStandardMaterial
                color={PALETTE.gold}
                metalness={0.9}
                roughness={0.3}
                emissive="#4A3410"
                emissiveIntensity={0.2}
                transparent
                opacity={1}
                userData={{ baseOpacity: 1 }}
              />
            </mesh>
            {/* Middle */}
            <mesh position={[-0.018, 0.132, 0]}>
              <capsuleGeometry args={[0.019, 0.135, 6, 12]} />
              <meshStandardMaterial
                color={PALETTE.gold}
                metalness={0.9}
                roughness={0.3}
                emissive="#4A3410"
                emissiveIntensity={0.2}
                transparent
                opacity={1}
                userData={{ baseOpacity: 1 }}
              />
            </mesh>
            {/* Ring */}
            <mesh position={[0.032, 0.118, 0]} rotation={[0, 0, -0.06]}>
              <capsuleGeometry args={[0.018, 0.118, 6, 12]} />
              <meshStandardMaterial
                color={PALETTE.gold}
                metalness={0.9}
                roughness={0.3}
                emissive="#4A3410"
                emissiveIntensity={0.2}
                transparent
                opacity={1}
                userData={{ baseOpacity: 1 }}
              />
            </mesh>
            {/* Little */}
            <mesh position={[0.078, 0.086, 0]} rotation={[0, 0, -0.16]}>
              <capsuleGeometry args={[0.016, 0.088, 6, 12]} />
              <meshStandardMaterial
                color={PALETTE.gold}
                metalness={0.9}
                roughness={0.3}
                emissive="#4A3410"
                emissiveIntensity={0.2}
                transparent
                opacity={1}
                userData={{ baseOpacity: 1 }}
              />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  )
}

export default GiftBox
