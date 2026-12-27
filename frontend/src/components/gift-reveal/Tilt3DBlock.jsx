import { useRef } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'

/**
 * Tactile 3D extruded bevel card/block following Younoya obsidian-plum-gold tokens.
 * GPU-composited transforms only (rotateX, rotateY, translateZ). Disabled on touch & reduced motion.
 */
export default function Tilt3DBlock({ children, className = '', maxTilt = 5, as = 'div', ...props }) {
  const ref = useRef(null)
  const reduced = useReducedMotion()
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const smoothX = useSpring(rawX, { stiffness: 220, damping: 24, mass: 0.5 })
  const smoothY = useSpring(rawY, { stiffness: 220, damping: 24, mass: 0.5 })
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-maxTilt, maxTilt])
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [maxTilt, -maxTilt])

  const handleMove = (event) => {
    if (reduced || event.pointerType !== 'mouse') return
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    rawX.set((event.clientX - rect.left) / rect.width - 0.5)
    rawY.set((event.clientY - rect.top) / rect.height - 0.5)
  }

  const handleLeave = () => {
    rawX.set(0)
    rawY.set(0)
  }

  const MotionTag = motion[as] || motion.div

  return (
    <MotionTag
      ref={ref}
      className={`hamper-3d-block${className ? ` ${className}` : ''}`}
      style={reduced ? undefined : { rotateX, rotateY, transformPerspective: 980 }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      whileHover={reduced ? undefined : { y: -3 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      {...props}
    >
      <span className="hamper-3d-block__edge" aria-hidden="true" />
      <div className="hamper-3d-block__content">{children}</div>
    </MotionTag>
  )
}
