import * as THREE from 'three'

export const PALETTE = {
  midnight: '#070D24',
  indigo: '#16235A',
  dusk: '#33508F',
  ivory: '#FBF7EC',
  ink: '#14213D',
  cream: '#F8EDD0',
  gold: '#D9AE63',
  goldLight: '#F6E3B4',
  goldDeep: '#A67C37',
  cardNavy: '#0B1438',
  cardPlum: '#3A1C52',
  cardMagenta: '#5C2050',
} as const

function seededRandom(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function finalizeTexture(canvas: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
): void {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2
    const r = i % 2 === 0 ? outerR : innerR
    const px = cx + Math.cos(angle) * r
    const py = cy + Math.sin(angle) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
}

function drawCardFrame(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Subtle gold outer border
  ctx.strokeStyle = 'rgba(217, 174, 99, 0.88)'
  ctx.lineWidth = 4
  drawRoundedRect(ctx, 18, 18, w - 36, h - 36, 22)
  ctx.stroke()

  // Delicate inner hairline
  ctx.strokeStyle = 'rgba(246, 227, 180, 0.45)'
  ctx.lineWidth = 1.5
  drawRoundedRect(ctx, 30, 30, w - 60, h - 60, 14)
  ctx.stroke()

  // Corner diamonds
  ctx.fillStyle = PALETTE.goldLight
  const corners: Array<[number, number]> = [
    [46, 46],
    [w - 46, 46],
    [46, h - 46],
    [w - 46, h - 46],
  ]
  for (const [cx, cy] of corners) {
    drawFourPointStar(ctx, cx, cy, 8, 2.2)
    ctx.fill()
  }

  // Top and bottom cardinal dots
  ctx.fillStyle = 'rgba(217, 174, 99, 0.8)'
  ctx.beginPath()
  ctx.arc(w / 2, 46, 3.2, 0, Math.PI * 2)
  ctx.arc(w / 2, h - 46, 3.2, 0, Math.PI * 2)
  ctx.fill()
}

function drawSunMotif(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()
  ctx.translate(cx, cy)

  // Soft golden aura
  const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, 160)
  aura.addColorStop(0, 'rgba(246, 227, 180, 0.32)')
  aura.addColorStop(0.55, 'rgba(217, 174, 99, 0.12)')
  aura.addColorStop(1, 'rgba(217, 174, 99, 0)')
  ctx.fillStyle = aura
  ctx.beginPath()
  ctx.arc(0, 0, 160, 0, Math.PI * 2)
  ctx.fill()

  // Concentric fine orbital rings
  ctx.strokeStyle = 'rgba(217, 174, 99, 0.32)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(0, 0, 128, 0, Math.PI * 2)
  ctx.stroke()

  ctx.setLineDash([4, 8])
  ctx.beginPath()
  ctx.arc(0, 0, 142, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Alternating straight & tapered rays
  ctx.strokeStyle = PALETTE.goldLight
  ctx.fillStyle = PALETTE.gold
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    ctx.save()
    ctx.rotate(a)
    if (i % 2 === 0) {
      ctx.beginPath()
      ctx.moveTo(0, -64)
      ctx.lineTo(7, -96)
      ctx.lineTo(0, -124)
      ctx.lineTo(-7, -96)
      ctx.closePath()
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.globalAlpha = 0.22
      ctx.fill()
      ctx.globalAlpha = 1
    } else {
      ctx.beginPath()
      ctx.moveTo(0, -62)
      ctx.quadraticCurveTo(8, -82, 0, -96)
      ctx.quadraticCurveTo(-8, -110, 0, -118)
      ctx.lineWidth = 1.6
      ctx.stroke()
    }
    ctx.restore()
  }

  // Sun core rings
  ctx.strokeStyle = PALETTE.goldLight
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.arc(0, 0, 54, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = PALETTE.gold
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.arc(0, 0, 40, 0, Math.PI * 2)
  ctx.stroke()

  // Center radiant star
  ctx.fillStyle = PALETTE.goldLight
  drawFourPointStar(ctx, 0, 0, 26, 7)
  ctx.fill()

  ctx.restore()
}

function drawMoonMotif(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()
  ctx.translate(cx, cy)

  const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, 155)
  aura.addColorStop(0, 'rgba(248, 237, 208, 0.24)')
  aura.addColorStop(0.6, 'rgba(217, 174, 99, 0.08)')
  aura.addColorStop(1, 'rgba(217, 174, 99, 0)')
  ctx.fillStyle = aura
  ctx.beginPath()
  ctx.arc(0, 0, 155, 0, Math.PI * 2)
  ctx.fill()

  // Outer celestial circles
  ctx.strokeStyle = 'rgba(217, 174, 99, 0.35)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(0, 0, 128, 0, Math.PI * 2)
  ctx.stroke()

  ctx.setLineDash([2, 7])
  ctx.beginPath()
  ctx.arc(0, 0, 112, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Crescent drawn with crisp double arcs
  ctx.save()
  ctx.rotate(-0.35)
  ctx.fillStyle = 'rgba(246, 227, 180, 0.16)'
  ctx.strokeStyle = PALETTE.goldLight
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.arc(0, 0, 74, 0.28 * Math.PI, 1.72 * Math.PI, false)
  ctx.quadraticCurveTo(-8, 0, Math.cos(0.28 * Math.PI) * 74, Math.sin(0.28 * Math.PI) * 74)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()

  // Delicate suspended stars inside the crescent curve
  ctx.fillStyle = PALETTE.goldLight
  drawFourPointStar(ctx, 26, -12, 18, 4.5)
  ctx.fill()
  drawFourPointStar(ctx, 56, 26, 9, 2.2)
  ctx.fill()
  drawFourPointStar(ctx, -42, -74, 11, 2.8)
  ctx.fill()
  drawFourPointStar(ctx, -20, 82, 8, 2)
  ctx.fill()

  ctx.strokeStyle = 'rgba(217, 174, 99, 0.55)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(26, -88)
  ctx.lineTo(26, -32)
  ctx.stroke()

  ctx.restore()
}

function drawCenterStarMotif(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()
  ctx.translate(cx, cy)

  const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, 175)
  aura.addColorStop(0, 'rgba(246, 227, 180, 0.34)')
  aura.addColorStop(0.5, 'rgba(217, 174, 99, 0.14)')
  aura.addColorStop(1, 'rgba(217, 174, 99, 0)')
  ctx.fillStyle = aura
  ctx.beginPath()
  ctx.arc(0, 0, 175, 0, Math.PI * 2)
  ctx.fill()

  // Delicate astrolabe rings
  ctx.strokeStyle = 'rgba(217, 174, 99, 0.42)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.arc(0, 0, 134, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(246, 227, 180, 0.32)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(0, 0, 116, 0, Math.PI * 2)
  ctx.stroke()

  // 12 radial ticks
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    ctx.strokeStyle = 'rgba(246, 227, 180, 0.55)'
    ctx.lineWidth = i % 3 === 0 ? 2 : 1
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * 116, Math.sin(a) * 116)
    ctx.lineTo(Math.cos(a) * 134, Math.sin(a) * 134)
    ctx.stroke()
  }

  // Stylized celestial rays behind 8-point star
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    ctx.strokeStyle = 'rgba(217, 174, 99, 0.36)'
    ctx.lineWidth = 1.1
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * 44, Math.sin(a) * 44)
    ctx.lineTo(Math.cos(a) * (i % 2 === 0 ? 104 : 78), Math.sin(a) * (i % 2 === 0 ? 104 : 78))
    ctx.stroke()
  }

  // Grand 8-point gold compass star
  ctx.save()
  ctx.rotate(Math.PI / 4)
  ctx.strokeStyle = PALETTE.gold
  ctx.fillStyle = 'rgba(217, 174, 99, 0.2)'
  ctx.lineWidth = 1.8
  drawFourPointStar(ctx, 0, 0, 74, 18)
  ctx.fill()
  ctx.stroke()
  ctx.restore()

  ctx.strokeStyle = PALETTE.goldLight
  ctx.fillStyle = 'rgba(246, 227, 180, 0.28)'
  ctx.lineWidth = 2.4
  drawFourPointStar(ctx, 0, 0, 96, 22)
  ctx.fill()
  ctx.stroke()

  // Center jewel circle
  ctx.fillStyle = PALETTE.cardNavy
  ctx.strokeStyle = PALETTE.goldLight
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.arc(0, 0, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = PALETTE.goldLight
  ctx.beginPath()
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2)
  ctx.fill()

  // Subtle decorative stem / arch beneath
  ctx.strokeStyle = 'rgba(217, 174, 99, 0.55)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(-48, 166)
  ctx.quadraticCurveTo(0, 146, 48, 166)
  ctx.moveTo(0, 134)
  ctx.lineTo(0, 182)
  ctx.stroke()

  ctx.restore()
}

function drawCompassMotif(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()
  ctx.translate(cx, cy)

  const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 150)
  aura.addColorStop(0, 'rgba(246, 227, 180, 0.24)')
  aura.addColorStop(1, 'rgba(217, 174, 99, 0)')
  ctx.fillStyle = aura
  ctx.beginPath()
  ctx.arc(0, 0, 150, 0, Math.PI * 2)
  ctx.fill()

  // Outer brass compass ring
  ctx.strokeStyle = PALETTE.goldLight
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.arc(0, 0, 114, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(217, 174, 99, 0.45)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(0, 0, 96, 0, Math.PI * 2)
  ctx.stroke()

  // 24 fine compass degree ticks
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    const inner = i % 6 === 0 ? 84 : i % 2 === 0 ? 96 : 104
    ctx.strokeStyle = i % 6 === 0 ? PALETTE.goldLight : 'rgba(217, 174, 99, 0.55)'
    ctx.lineWidth = i % 6 === 0 ? 2 : 1
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner)
    ctx.lineTo(Math.cos(a) * 114, Math.sin(a) * 114)
    ctx.stroke()
  }

  // Slender compass needle (vertical diamond)
  ctx.strokeStyle = PALETTE.goldLight
  ctx.lineWidth = 1.8
  for (let i = 0; i < 4; i++) {
    ctx.save()
    ctx.rotate((i * Math.PI) / 2)
    ctx.beginPath()
    ctx.moveTo(0, -108)
    ctx.lineTo(14, -18)
    ctx.lineTo(0, 0)
    ctx.closePath()
    ctx.fillStyle = 'rgba(246, 227, 180, 0.28)'
    ctx.fill()
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(0, -108)
    ctx.lineTo(-14, -18)
    ctx.lineTo(0, 0)
    ctx.closePath()
    ctx.stroke()
    ctx.restore()
  }

  // Minor diagonal points
  for (let i = 0; i < 4; i++) {
    ctx.save()
    ctx.rotate((i * Math.PI) / 2 + Math.PI / 4)
    ctx.strokeStyle = 'rgba(217, 174, 99, 0.72)'
    ctx.lineWidth = 1.3
    ctx.beginPath()
    ctx.moveTo(0, -68)
    ctx.lineTo(8, -12)
    ctx.lineTo(0, 0)
    ctx.lineTo(-8, -12)
    ctx.closePath()
    ctx.stroke()
    ctx.restore()
  }

  ctx.fillStyle = PALETTE.goldLight
  ctx.beginPath()
  ctx.arc(0, 0, 7, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

function drawLotusConstellationMotif(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()
  ctx.translate(cx, cy)

  const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, 155)
  aura.addColorStop(0, 'rgba(246, 227, 180, 0.25)')
  aura.addColorStop(1, 'rgba(217, 174, 99, 0)')
  ctx.fillStyle = aura
  ctx.beginPath()
  ctx.arc(0, 0, 155, 0, Math.PI * 2)
  ctx.fill()

  // Delicate constellation arc above lotus
  const pts: Array<[number, number]> = [
    [-82, -52],
    [-46, -86],
    [0, -102],
    [46, -82],
    [82, -46],
  ]
  ctx.strokeStyle = 'rgba(217, 174, 99, 0.5)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
  ctx.stroke()

  ctx.fillStyle = PALETTE.goldLight
  for (const [x, y] of pts) {
    drawFourPointStar(ctx, x, y, 7.5, 2)
    ctx.fill()
  }

  // Symmetric fine-line lotus blossom
  const petalAngles = [-0.95, -0.5, 0, 0.5, 0.95]
  petalAngles.forEach((ang, idx) => {
    ctx.save()
    ctx.translate(0, 76)
    ctx.rotate(ang)
    const h = idx === 2 ? 124 : idx === 1 || idx === 3 ? 108 : 88
    const w = idx === 2 ? 32 : 26
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(w, -h * 0.45, 0, -h)
    ctx.quadraticCurveTo(-w, -h * 0.45, 0, 0)
    ctx.closePath()
    ctx.fillStyle = idx === 2 ? 'rgba(246, 227, 180, 0.16)' : 'rgba(217, 174, 99, 0.1)'
    ctx.fill()
    ctx.strokeStyle = PALETTE.goldLight
    ctx.lineWidth = idx === 2 ? 2.4 : 1.7
    ctx.stroke()
    ctx.restore()
  })

  // Base horizontal sacred line
  ctx.strokeStyle = 'rgba(217, 174, 99, 0.7)'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(-90, 92)
  ctx.lineTo(90, 92)
  ctx.stroke()

  ctx.fillStyle = PALETTE.goldLight
  drawFourPointStar(ctx, 0, 114, 10, 2.5)
  ctx.fill()

  ctx.restore()
}

export function createCardFaceTexture(variant: 0 | 1 | 2 | 3 | 4): THREE.CanvasTexture {
  const w = 512
  const h = 768
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return finalizeTexture(canvas)

  // Deep navy-to-magenta gradient (#0b1438 -> #3a1c52 -> #5c2050)
  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, PALETTE.cardNavy)
  bg.addColorStop(0.55, PALETTE.cardPlum)
  bg.addColorStop(1, PALETTE.cardMagenta)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Soft upper indigo veil
  const topVeil = ctx.createRadialGradient(w * 0.5, h * 0.15, 20, w * 0.5, h * 0.35, h * 0.65)
  topVeil.addColorStop(0, 'rgba(51, 80, 143, 0.32)')
  topVeil.addColorStop(1, 'rgba(7, 13, 36, 0)')
  ctx.fillStyle = topVeil
  ctx.fillRect(0, 0, w, h)

  // Subtle ambient star specks
  const rand = seededRandom(1100 + variant * 137)
  for (let i = 0; i < 64; i++) {
    const sx = 34 + rand() * (w - 68)
    const sy = 34 + rand() * (h - 68)
    const sr = 0.6 + rand() * 1.5
    ctx.fillStyle = `rgba(248, 237, 208, ${(0.22 + rand() * 0.5).toFixed(2)})`
    ctx.beginPath()
    ctx.arc(sx, sy, sr, 0, Math.PI * 2)
    ctx.fill()
  }

  // Framing double gold border
  drawCardFrame(ctx, w, h)

  // Unique celestial line art centered nicely
  const cx = w / 2
  const cy = h * 0.48
  if (variant === 0) drawSunMotif(ctx, cx, cy)
  else if (variant === 1) drawMoonMotif(ctx, cx, cy)
  else if (variant === 2) drawCenterStarMotif(ctx, cx, cy)
  else if (variant === 3) drawCompassMotif(ctx, cx, cy)
  else drawLotusConstellationMotif(ctx, cx, cy)

  // Subtle bottom ornamental rule
  ctx.strokeStyle = 'rgba(217, 174, 99, 0.42)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(w * 0.28, h - 92)
  ctx.lineTo(w * 0.72, h - 92)
  ctx.stroke()

  ctx.fillStyle = PALETTE.goldLight
  drawFourPointStar(ctx, w / 2, h - 92, 6, 1.8)
  ctx.fill()

  return finalizeTexture(canvas)
}

export function createCardBackTexture(): THREE.CanvasTexture {
  const w = 512
  const h = 768
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return finalizeTexture(canvas)

  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, PALETTE.midnight)
  bg.addColorStop(0.55, PALETTE.indigo)
  bg.addColorStop(1, '#261742')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  drawCardFrame(ctx, w, h)

  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.strokeStyle = 'rgba(217, 174, 99, 0.22)'
  ctx.lineWidth = 1
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath()
    ctx.moveTo(-180, i * 56)
    ctx.lineTo(180, i * 56 + 180)
    ctx.moveTo(180, i * 56)
    ctx.lineTo(-180, i * 56 + 180)
    ctx.stroke()
  }
  ctx.fillStyle = PALETTE.goldLight
  drawFourPointStar(ctx, 0, 0, 56, 14)
  ctx.fill()
  ctx.restore()

  return finalizeTexture(canvas)
}

/**
 * Draws the 12 classic zodiac glyphs purely via Canvas vector strokes
 * so rendering is crisp gold line art with zero OS emoji color blobs.
 */
function drawZodiacGlyph(ctx: CanvasRenderingContext2D, index: number, r: number): void {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = PALETTE.goldLight
  ctx.lineWidth = 2.6

  const s = r
  switch (index) {
    case 0: // Aries
      ctx.beginPath()
      ctx.moveTo(0, s * 0.72)
      ctx.lineTo(0, -s * 0.1)
      ctx.moveTo(0, s * 0.05)
      ctx.bezierCurveTo(0, -s * 0.75, -s * 0.85, -s * 0.75, -s * 0.65, -s * 0.18)
      ctx.moveTo(0, s * 0.05)
      ctx.bezierCurveTo(0, -s * 0.75, s * 0.85, -s * 0.75, s * 0.65, -s * 0.18)
      ctx.stroke()
      break
    case 1: // Taurus
      ctx.beginPath()
      ctx.arc(0, s * 0.22, s * 0.44, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(0, -s * 0.46, s * 0.44, 0.15 * Math.PI, 0.85 * Math.PI)
      ctx.stroke()
      break
    case 2: // Gemini
      ctx.beginPath()
      ctx.moveTo(-s * 0.34, -s * 0.56)
      ctx.lineTo(-s * 0.34, s * 0.56)
      ctx.moveTo(s * 0.34, -s * 0.56)
      ctx.lineTo(s * 0.34, s * 0.56)
      ctx.moveTo(-s * 0.66, -s * 0.64)
      ctx.quadraticCurveTo(0, -s * 0.36, s * 0.66, -s * 0.64)
      ctx.moveTo(-s * 0.66, s * 0.64)
      ctx.quadraticCurveTo(0, s * 0.36, s * 0.66, s * 0.64)
      ctx.stroke()
      break
    case 3: // Cancer
      ctx.beginPath()
      ctx.arc(-s * 0.4, -s * 0.22, s * 0.24, 0, Math.PI * 2)
      ctx.moveTo(-s * 0.4, -s * 0.46)
      ctx.quadraticCurveTo(s * 0.2, -s * 0.74, s * 0.65, -s * 0.16)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(s * 0.4, s * 0.22, s * 0.24, 0, Math.PI * 2)
      ctx.moveTo(s * 0.4, s * 0.46)
      ctx.quadraticCurveTo(-s * 0.2, s * 0.74, -s * 0.65, s * 0.16)
      ctx.stroke()
      break
    case 4: // Leo
      ctx.beginPath()
      ctx.arc(-s * 0.36, s * 0.28, s * 0.24, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-s * 0.14, s * 0.16)
      ctx.bezierCurveTo(-s * 0.18, -s * 0.75, s * 0.55, -s * 0.72, s * 0.42, s * 0.1)
      ctx.bezierCurveTo(s * 0.35, s * 0.55, s * 0.58, s * 0.65, s * 0.72, s * 0.45)
      ctx.stroke()
      break
    case 5: // Virgo
      ctx.beginPath()
      ctx.moveTo(-s * 0.65, -s * 0.35)
      ctx.lineTo(-s * 0.55, s * 0.45)
      ctx.moveTo(-s * 0.55, -s * 0.18)
      ctx.quadraticCurveTo(-s * 0.22, -s * 0.62, -s * 0.18, -s * 0.08)
      ctx.lineTo(-s * 0.18, s * 0.45)
      ctx.moveTo(-s * 0.18, -s * 0.18)
      ctx.quadraticCurveTo(s * 0.16, -s * 0.62, s * 0.2, -s * 0.08)
      ctx.lineTo(s * 0.2, s * 0.58)
      ctx.moveTo(s * 0.2, -s * 0.05)
      ctx.bezierCurveTo(s * 0.7, -s * 0.52, s * 0.85, s * 0.25, s * 0.05, s * 0.62)
      ctx.stroke()
      break
    case 6: // Libra
      ctx.beginPath()
      ctx.moveTo(-s * 0.68, s * 0.45)
      ctx.lineTo(s * 0.68, s * 0.45)
      ctx.moveTo(-s * 0.68, s * 0.05)
      ctx.lineTo(-s * 0.28, s * 0.05)
      ctx.arc(0, s * 0.05, s * 0.32, Math.PI, 0, false)
      ctx.lineTo(s * 0.68, s * 0.05)
      ctx.stroke()
      break
    case 7: // Scorpio
      ctx.beginPath()
      ctx.moveTo(-s * 0.65, -s * 0.35)
      ctx.lineTo(-s * 0.58, s * 0.42)
      ctx.moveTo(-s * 0.58, -s * 0.16)
      ctx.quadraticCurveTo(-s * 0.24, -s * 0.6, -s * 0.18, -s * 0.08)
      ctx.lineTo(-s * 0.18, s * 0.42)
      ctx.moveTo(-s * 0.18, -s * 0.16)
      ctx.quadraticCurveTo(s * 0.16, -s * 0.6, s * 0.22, -s * 0.08)
      ctx.lineTo(s * 0.22, s * 0.36)
      ctx.quadraticCurveTo(s * 0.26, s * 0.64, s * 0.66, s * 0.42)
      ctx.moveTo(s * 0.44, s * 0.26)
      ctx.lineTo(s * 0.68, s * 0.42)
      ctx.lineTo(s * 0.48, s * 0.66)
      ctx.stroke()
      break
    case 8: // Sagittarius
      ctx.beginPath()
      ctx.moveTo(-s * 0.55, s * 0.55)
      ctx.lineTo(s * 0.55, -s * 0.55)
      ctx.moveTo(s * 0.12, -s * 0.55)
      ctx.lineTo(s * 0.55, -s * 0.55)
      ctx.lineTo(s * 0.55, -s * 0.12)
      ctx.moveTo(-s * 0.44, -s * 0.02)
      ctx.lineTo(s * 0.04, s * 0.44)
      ctx.stroke()
      break
    case 9: // Capricorn
      ctx.beginPath()
      ctx.moveTo(-s * 0.64, -s * 0.26)
      ctx.quadraticCurveTo(-s * 0.42, -s * 0.55, -s * 0.34, -s * 0.08)
      ctx.lineTo(-s * 0.18, s * 0.48)
      ctx.lineTo(s * 0.12, -s * 0.36)
      ctx.lineTo(s * 0.3, s * 0.24)
      ctx.arc(s * 0.42, s * 0.36, s * 0.22, Math.PI * 1.15, Math.PI * 2.85)
      ctx.stroke()
      break
    case 10: // Aquarius
      for (const offsetY of [-s * 0.22, s * 0.26]) {
        ctx.beginPath()
        ctx.moveTo(-s * 0.66, offsetY + s * 0.12)
        ctx.lineTo(-s * 0.33, offsetY - s * 0.14)
        ctx.lineTo(0, offsetY + s * 0.12)
        ctx.lineTo(s * 0.33, offsetY - s * 0.14)
        ctx.lineTo(s * 0.66, offsetY + s * 0.12)
        ctx.stroke()
      }
      break
    case 11: // Pisces
      ctx.beginPath()
      ctx.arc(-s * 0.72, 0, s * 0.58, -0.45 * Math.PI, 0.45 * Math.PI)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(s * 0.72, 0, s * 0.58, 0.55 * Math.PI, 1.45 * Math.PI)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-s * 0.56, 0)
      ctx.lineTo(s * 0.56, 0)
      ctx.stroke()
      break
  }

  ctx.restore()
}

export function createZodiacRingTexture(): THREE.CanvasTexture {
  const size = 1024
  const c = size / 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return finalizeTexture(canvas)

  ctx.clearRect(0, 0, size, size)

  // Soft translucent ring backdrop wash so gold glyphs read cleanly
  const ringWash = ctx.createRadialGradient(c, c, 320, c, c, 476)
  ringWash.addColorStop(0, 'rgba(7, 13, 36, 0)')
  ringWash.addColorStop(0.28, 'rgba(11, 20, 56, 0.32)')
  ringWash.addColorStop(0.84, 'rgba(11, 20, 56, 0.32)')
  ringWash.addColorStop(1, 'rgba(7, 13, 36, 0)')
  ctx.fillStyle = ringWash
  ctx.beginPath()
  ctx.arc(c, c, 476, 0, Math.PI * 2)
  ctx.fill()

  // Concentric fine gold astrolabe rings
  const ringRadii = [
    { r: 468, alpha: 0.72, w: 2 },
    { r: 446, alpha: 0.45, w: 1.2 },
    { r: 356, alpha: 0.58, w: 1.5 },
    { r: 334, alpha: 0.25, w: 1 },
  ]
  for (const ring of ringRadii) {
    ctx.strokeStyle = `rgba(217, 174, 99, ${ring.alpha})`
    ctx.lineWidth = ring.w
    ctx.beginPath()
    ctx.arc(c, c, ring.r, 0, Math.PI * 2)
    ctx.stroke()
  }

  // 72 degree ticks along the outer ring
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI * 2) / 72
    const major = i % 6 === 0
    const r0 = major ? 356 : 434
    const r1 = major ? 468 : 446
    ctx.strokeStyle = major ? 'rgba(217, 174, 99, 0.62)' : 'rgba(246, 227, 180, 0.36)'
    ctx.lineWidth = major ? 1.5 : 1
    ctx.beginPath()
    ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0)
    ctx.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1)
    ctx.stroke()
  }

  // 12 custom gold vector zodiac glyphs + tiny divider stars
  for (let i = 0; i < 12; i++) {
    const centerAngle = (i * Math.PI * 2) / 12 + Math.PI / 12 - Math.PI / 2
    const gr = 398
    ctx.save()
    ctx.translate(c + Math.cos(centerAngle) * gr, c + Math.sin(centerAngle) * gr)
    ctx.rotate(centerAngle + Math.PI / 2)
    drawZodiacGlyph(ctx, i, 24)
    ctx.restore()

    const divAngle = (i * Math.PI * 2) / 12 - Math.PI / 2
    ctx.fillStyle = PALETTE.gold
    drawFourPointStar(ctx, c + Math.cos(divAngle) * 345, c + Math.sin(divAngle) * 345, 7, 2)
    ctx.fill()
  }

  return finalizeTexture(canvas)
}

export function createGalaxyLidTexture(): THREE.CanvasTexture {
  const size = 1024
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return finalizeTexture(canvas)

  // Midnight base
  const base = ctx.createLinearGradient(0, 0, size, size)
  base.addColorStop(0, '#070C20')
  base.addColorStop(0.5, '#121940')
  base.addColorStop(1, '#090D24')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, size, size)

  // Layered nebula washes matching video-02 / video-03 luxury galaxy lid
  const clouds: Array<{ x: number; y: number; r: number; c0: string; c1: string }> = [
    { x: 0.24, y: 0.72, r: 0.56, c0: 'rgba(138, 34, 88, 0.78)', c1: 'rgba(92, 32, 80, 0)' },
    { x: 0.52, y: 0.52, r: 0.48, c0: 'rgba(182, 54, 72, 0.56)', c1: 'rgba(92, 32, 80, 0)' },
    { x: 0.74, y: 0.3, r: 0.54, c0: 'rgba(54, 98, 196, 0.58)', c1: 'rgba(22, 35, 90, 0)' },
    { x: 0.26, y: 0.28, r: 0.44, c0: 'rgba(72, 34, 118, 0.65)', c1: 'rgba(22, 35, 90, 0)' },
    { x: 0.46, y: 0.64, r: 0.36, c0: 'rgba(224, 122, 68, 0.42)', c1: 'rgba(140, 48, 48, 0)' },
    { x: 0.72, y: 0.68, r: 0.38, c0: 'rgba(98, 32, 92, 0.6)', c1: 'rgba(7, 13, 36, 0)' },
  ]
  ctx.globalCompositeOperation = 'screen'
  for (const cl of clouds) {
    const g = ctx.createRadialGradient(
      cl.x * size,
      cl.y * size,
      10,
      cl.x * size,
      cl.y * size,
      cl.r * size,
    )
    g.addColorStop(0, cl.c0)
    g.addColorStop(1, cl.c1)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }

  // Diagonal luminous stardust ribbon
  ctx.save()
  ctx.translate(size / 2, size / 2)
  ctx.rotate(-0.62)
  const band = ctx.createLinearGradient(0, -190, 0, 190)
  band.addColorStop(0, 'rgba(255, 220, 180, 0)')
  band.addColorStop(0.5, 'rgba(217, 148, 132, 0.22)')
  band.addColorStop(1, 'rgba(255, 220, 180, 0)')
  ctx.fillStyle = band
  ctx.fillRect(-700, -190, 1400, 380)
  ctx.restore()
  ctx.globalCompositeOperation = 'source-over'

  // Subtle dark corner vignette for richness
  const vig = ctx.createRadialGradient(size / 2, size / 2, size * 0.24, size / 2, size / 2, size * 0.72)
  vig.addColorStop(0, 'rgba(7, 13, 36, 0)')
  vig.addColorStop(1, 'rgba(5, 8, 22, 0.62)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, size, size)

  // Starfield + faint constellations
  const rand = seededRandom(4242)
  const constellationPts: Array<[number, number]> = []
  for (let i = 0; i < 320; i++) {
    const sx = 44 + rand() * (size - 88)
    const sy = 44 + rand() * (size - 88)
    const sr = 0.7 + rand() * 2.1
    const isWarm = rand() > 0.35
    const alpha = 0.28 + rand() * 0.72
    ctx.fillStyle = isWarm
      ? `rgba(248, 232, 190, ${alpha.toFixed(2)})`
      : `rgba(218, 232, 255, ${alpha.toFixed(2)})`
    ctx.beginPath()
    ctx.arc(sx, sy, sr, 0, Math.PI * 2)
    ctx.fill()
    if (i < 10) constellationPts.push([sx, sy])
  }

  // Delicate constellation hairlines
  ctx.strokeStyle = 'rgba(246, 227, 180, 0.28)'
  ctx.lineWidth = 1.1
  ctx.beginPath()
  for (let i = 0; i < constellationPts.length - 1; i++) {
    const [x0, y0] = constellationPts[i]
    const [x1, y1] = constellationPts[i + 1]
    if (Math.hypot(x1 - x0, y1 - y0) < 320) {
      ctx.moveTo(x0, y0)
      ctx.lineTo(x1, y1)
    }
  }
  ctx.stroke()

  // Hero sparkle stars
  for (let i = 0; i < 16; i++) {
    const sx = 72 + rand() * (size - 144)
    const sy = 72 + rand() * (size - 144)
    ctx.fillStyle = 'rgba(248, 237, 208, 0.92)'
    drawFourPointStar(ctx, sx, sy, 9 + rand() * 10, 1.8)
    ctx.fill()
  }

  // Crisp luxury double gold lid border
  ctx.strokeStyle = 'rgba(217, 174, 99, 0.9)'
  ctx.lineWidth = 8
  ctx.strokeRect(20, 20, size - 40, size - 40)
  ctx.strokeStyle = 'rgba(246, 227, 180, 0.45)'
  ctx.lineWidth = 2
  ctx.strokeRect(42, 42, size - 84, size - 84)

  // Center minimalist gold emblem crest & quiet serif wordmark
  ctx.save()
  ctx.translate(size / 2, size / 2 - 10)

  // Subtle dark cushion halo behind wordmark for pristine contrast
  const logoGlow = ctx.createRadialGradient(0, 12, 12, 0, 12, 230)
  logoGlow.addColorStop(0, 'rgba(7, 13, 36, 0.56)')
  logoGlow.addColorStop(1, 'rgba(7, 13, 36, 0)')
  ctx.fillStyle = logoGlow
  ctx.beginPath()
  ctx.arc(0, 12, 230, 0, Math.PI * 2)
  ctx.fill()

  // Minimalist geometric crest (crescent diamond + crown star)
  ctx.strokeStyle = PALETTE.goldLight
  ctx.lineWidth = 3.2
  ctx.beginPath()
  ctx.moveTo(-36, -64)
  ctx.lineTo(0, -104)
  ctx.lineTo(36, -64)
  ctx.lineTo(0, -24)
  ctx.closePath()
  ctx.stroke()

  ctx.fillStyle = PALETTE.goldLight
  drawFourPointStar(ctx, 0, -64, 20, 4.5)
  ctx.fill()

  // Quiet brand wordmark (zero product names, zero prices)
  ctx.fillStyle = PALETTE.goldLight
  ctx.font = '600 68px "Source Serif 4", Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(217, 174, 99, 0.45)'
  ctx.shadowBlur = 18
  ctx.fillText('YOUNOYA', 0, 46)
  ctx.shadowBlur = 0

  // Delicate underline rule
  ctx.strokeStyle = 'rgba(217, 174, 99, 0.72)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(-140, 92)
  ctx.lineTo(140, 92)
  ctx.stroke()
  ctx.restore()

  return finalizeTexture(canvas)
}

export function createGalaxySideTexture(): THREE.CanvasTexture {
  const w = 1024
  const h = 256
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return finalizeTexture(canvas)

  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#070D24')
  bg.addColorStop(0.32, '#1A1C4B')
  bg.addColorStop(0.68, '#3B1B4E')
  bg.addColorStop(1, '#090F28')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Subtle nebula blush
  ctx.globalCompositeOperation = 'screen'
  const blush = ctx.createRadialGradient(w * 0.48, h * 0.52, 8, w * 0.48, h * 0.52, w * 0.34)
  blush.addColorStop(0, 'rgba(176, 56, 82, 0.45)')
  blush.addColorStop(1, 'rgba(7, 13, 36, 0)')
  ctx.fillStyle = blush
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'source-over'

  const rand = seededRandom(9001)
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(248, 237, 208, ${(0.25 + rand() * 0.55).toFixed(2)})`
    ctx.beginPath()
    ctx.arc(rand() * w, 20 + rand() * (h - 40), 0.7 + rand() * 1.6, 0, Math.PI * 2)
    ctx.fill()
  }

  // Gold top and bottom pinstripe trim
  ctx.fillStyle = PALETTE.gold
  ctx.fillRect(0, 0, w, 10)
  ctx.fillRect(0, h - 10, w, 10)

  return finalizeTexture(canvas)
}

export function createCloudTexture(variant: 'dawn' | 'indigo'): THREE.CanvasTexture {
  const w = 512
  const h = 256
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return finalizeTexture(canvas)

  ctx.clearRect(0, 0, w, h)

  const lobes =
    variant === 'dawn'
      ? [
          { x: 0.28, y: 0.55, rx: 120, ry: 56, c: 'rgba(246, 212, 166, 0.34)' },
          { x: 0.48, y: 0.48, rx: 145, ry: 68, c: 'rgba(232, 192, 152, 0.38)' },
          { x: 0.68, y: 0.56, rx: 125, ry: 58, c: 'rgba(217, 174, 118, 0.28)' },
          { x: 0.5, y: 0.66, rx: 165, ry: 48, c: 'rgba(130, 146, 196, 0.22)' },
        ]
      : [
          { x: 0.3, y: 0.54, rx: 130, ry: 58, c: 'rgba(116, 144, 206, 0.26)' },
          { x: 0.52, y: 0.46, rx: 155, ry: 66, c: 'rgba(240, 224, 196, 0.24)' },
          { x: 0.72, y: 0.55, rx: 120, ry: 52, c: 'rgba(84, 112, 178, 0.22)' },
        ]

  for (const lobe of lobes) {
    ctx.save()
    ctx.translate(lobe.x * w, lobe.y * h)
    ctx.scale(1, lobe.ry / lobe.rx)
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, lobe.rx)
    g.addColorStop(0, lobe.c)
    g.addColorStop(0.55, lobe.c.replace(/[\d.]+\)$/, '0.08)'))
    g.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, lobe.rx, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  return finalizeTexture(canvas)
}

export function createGlowTexture(innerColor = '#F6E3B4', midColor = '#D9AE63'): THREE.CanvasTexture {
  const size = 256
  const c = size / 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return finalizeTexture(canvas)

  const g = ctx.createRadialGradient(c, c, 2, c, c, c)
  g.addColorStop(0, innerColor)
  g.addColorStop(0.28, `${midColor}99`)
  g.addColorStop(0.62, `${midColor}28`)
  g.addColorStop(1, 'rgba(217, 174, 99, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  return finalizeTexture(canvas)
}

export function createShadowTexture(): THREE.CanvasTexture {
  const size = 256
  const c = size / 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return finalizeTexture(canvas)

  const g = ctx.createRadialGradient(c, c, 6, c, c, c)
  g.addColorStop(0, 'rgba(20, 33, 61, 0.34)')
  g.addColorStop(0.55, 'rgba(20, 33, 61, 0.14)')
  g.addColorStop(1, 'rgba(20, 33, 61, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  return finalizeTexture(canvas)
}

export function createClockFaceTexture(): THREE.CanvasTexture {
  const size = 256
  const c = size / 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return finalizeTexture(canvas)

  ctx.fillStyle = PALETTE.midnight
  ctx.beginPath()
  ctx.arc(c, c, c - 4, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = PALETTE.gold
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(c, c, c - 14, 0, Math.PI * 2)
  ctx.stroke()

  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const major = i % 3 === 0
    ctx.strokeStyle = major ? PALETTE.goldLight : PALETTE.gold
    ctx.lineWidth = major ? 6 : 3
    ctx.beginPath()
    ctx.moveTo(c + Math.cos(a) * (c - (major ? 44 : 32)), c + Math.sin(a) * (c - (major ? 44 : 32)))
    ctx.lineTo(c + Math.cos(a) * (c - 22), c + Math.sin(a) * (c - 22))
    ctx.stroke()
  }

  return finalizeTexture(canvas)
}

export function createCalendarFaceTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return finalizeTexture(canvas)

  ctx.fillStyle = PALETTE.midnight
  ctx.fillRect(0, 0, size, size)

  // Header bar in solid gold
  ctx.fillStyle = PALETTE.gold
  ctx.fillRect(0, 0, size, 64)

  // Crisp gold border
  ctx.strokeStyle = PALETTE.goldLight
  ctx.lineWidth = 8
  ctx.strokeRect(4, 4, size - 8, size - 8)

  // Minimalist grid of date dots
  ctx.fillStyle = PALETTE.goldLight
  for (let r = 0; r < 3; r++) {
    for (let col = 0; col < 4; col++) {
      const gx = 48 + col * 53
      const gy = 104 + r * 52
      if (r === 1 && col === 2) {
        ctx.fillStyle = PALETTE.gold
        ctx.beginPath()
        ctx.arc(gx, gy, 14, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = PALETTE.goldLight
      } else {
        ctx.beginPath()
        ctx.arc(gx, gy, 8, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  return finalizeTexture(canvas)
}
