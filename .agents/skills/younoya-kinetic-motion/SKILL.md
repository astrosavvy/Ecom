---
name: younoya-kinetic-motion
description: Enforce 60fps hardware-accelerated animations, zero-lag scroll kinematics, and high-end interactive motion across the Younoya storefront. Use whenever implementing or refactoring animations, video scrubbing, Lenis smooth scroll, GSAP ScrollTrigger, or interactive transitions in younoya-web.
---

# Younoya Kinetic Motion & Zero-Lag Performance Standard

A technical engineering skill dedicated to making **YOUNOYA** feel fluid, responsive, and cinematic (Cartier/Apple-grade), completely eliminating scroll lag and frame-drops.

## 1. The Zero-Lag Rendering Commandments

1. **Hardware-Composited Properties ONLY**:
   - Strictly animate ONLY `transform` (`translate3d`, `scale`, `rotate`) and `opacity`.
   - **NEVER animate** layout-triggering properties on scroll: `top`, `left`, `width`, `height`, `margin`, `padding`, or `border-width`.
   - Always enforce `will-change: transform` or `transform: translateZ(0)` on scrolling and animated layers to keep them in GPU memory.

2. **Decoupled Scroll & Animation (rAF Smoothing)**:
   - Never run heavy DOM calculations or synchronous `getBoundingClientRect()` inside high-frequency scroll listeners.
   - Cache element dimensions on window resize and passive scroll listeners.
   - Use `requestAnimationFrame` lerping (linear interpolation `current += (target - current) * ease`) so scroll motion feels weighted, silky, and natural.

3. **In-Memory Video Scrubbing Law**:
   - Direct `<video src="...mp4">` seeking over HTTP stalls and drops frames due to byte-range latency.
   - **Mandatory Pattern**: Fetch the video as a binary `Blob`, convert to an in-memory object URL (`URL.createObjectURL(blob)`), and scrub `video.currentTime` throttled to `1/48s` or `1/60s`.
   - Video files must be encoded with small GOP (`-g 8` or `-g 4` on mobile) and `+faststart` (moov atom at byte 0).

## 2. Lenis Smooth-Scroll Architecture

- Always integrate `@studio-freight/lenis` (or modern `lenis`) as the master scroll driver.
- Sync Lenis with GSAP ScrollTrigger via `lenis.on('scroll', ScrollTrigger.update)`.
- Enforce `prefers-reduced-motion` detection: bypass smoothing immediately if the user requests reduced motion.

## 3. Signature Micro-Interactions

1. **Magnetic Cursor & Aura**:
   - Dual-element pointer: 5px solid gold point (`#F0D08F`) + expanding 36px frosted ring (`rgba(214,176,106,0.18)`).
   - Smooth lerp lag (`0.15` ease on the ring) for an ethereal floating feel.
   - Magnetic pull toward CTA buttons when within a 40px radius.
   - Automatically disabled on touch / mobile devices (`pointer: coarse`).

2. **Staggered Editorial Reveals**:
   - Titles and imagery enter on scroll using GSAP `y: 24 -> 0`, `opacity: 0 -> 1`, duration `0.8s`, ease `power2.out`, staggered by `0.08s`.
   - Words and chapter labels emerge smoothly as if illuminated by candlelight.

3. **3D Spatial Perspective Orbit**:
   - For product carousels (e.g. `FlowShowcase` and `VertexHero`), use CSS 3D perspective (`perspective: 1000px`, `transform-style: preserve-3d`).
   - Cards orbit along a cylindrical z-depth plane with angular culling for 60fps performance on mobile.
