---
name: younoya-luxury-theme
description: Enforce Younoya's Cartier-grade modern Indian luxury visual system and eliminate generic 'AI slop' UI patterns across the e-commerce store. Use whenever designing, styling, reviewing, or refactoring storefront pages, components, product displays, or modals in younoya-web.
---

# Younoya Luxury Theme & Anti-Slop Design System

A master skill enforcing high-end, bespoke visual design for **YOUNOYA — For Every Chapter**. Fuses Cartier spatial luxury with modern Indian astrological intention and ritual craftsmanship.

## 1. Zero AI-Slop Rules (Strictly Enforced)

Any component looking like generic AI output will be immediately flagged and refactored.
- **NO Generic Cards Inside Cards**: Ban nested, border-heavy grey boxes with default 8px border-radius.
- **NO Loud Astrology / Mystical Slop**: Ban cheap neon zodiac glyphs, tacky crystal graphics, cartoon planets, or fear-based remedy imagery. Astrology is quiet, emotional, and operating in the background.
- **NO Default Tailwind / Bootstrap Defaults**: Ban default `#111827` slate backgrounds, bright blue buttons, purple-to-pink generic gradients, or raw sans-serif headers.
- **NO Wall-of-Text Slop**: Ban paragraphs of generic e-commerce filler. Use succinct, evocative, editorial prose with high-contrast serif headlines.

## 2. The Canonical Younoya Color System

All styles must strictly adhere to these CSS tokens:

| Token Name | Hex Value | Purpose & Application |
|---|---|---|
| `--color-bg-base` | `#080B14` | Primary deep ink-navy canvas background |
| `--color-bg-plum` | `#1A0A17` | Secondary royal plum velvet background |
| `--color-bg-aubergine` | `#120712` | Dark modal, drawer, and card surface |
| `--color-surface-velvet` | `#2D1429` | Layered cards, elevated panels, hover states |
| `--color-gold-muted` | `#D6B06A` | Primary Vedic gold: hairlines, borders, badges |
| `--color-gold-bright` | `#F0D08F` | Active glowing gold: cursor dots, button foot-glows, star sparks |
| `--color-gold-hairline` | `rgba(214, 176, 106, 0.16)` | Subtle luxury border dividing elements |
| `--color-ruby-signal` | `#A41517` | Signature accent: wax seal stamps, primary conversion triggers |
| `--color-text-primary` | `#FAF6EE` | Warm ivory display and headline typography |
| `--color-text-secondary`| `#C4B5A5` | Muted warm stone for body and description text |
| `--color-text-muted` | `#8C7E72` | Subtle captions, chapter labels, micro-tags |

## 3. Typography Architecture

- **Display & Emotional Headings**: `Cormorant Garamond` with alternating Roman & Italic weights.
  - *Example*: `Objects of Affection` / *`for every chapter.`*
  - Letter spacing: `-0.01em` to `0.01em`. Never use harsh uppercase on Garamond.
- **Editorial Sub-Headings**: `Playfair Display` or `Cinzel` (strictly reserved for Roman chapter numerals and brand badges e.g. `CHAPTER 01 / SANKALPA`).
- **UI, Navigation & Commerce**: `Plus Jakarta Sans` or `Inter`.
  - Body text: 15px–17px, line-height 1.6, clean tracking (`0.01em`).
  - Small uppercase labels: 10px–11px, `letter-spacing: 0.18em` to `0.22em`, `font-weight: 600`.

## 4. Tactile Luxury Components

1. **The Signature Foot-Glow Button**:
   - Dark glass surface (`background: rgba(255,255,255,0.04)`), gold hairline border (`1px solid rgba(214,176,106,0.3)`).
   - Bottom radial glow pooling at the base: `radial-gradient(ellipse at bottom, rgba(214,176,106,0.4) 0%, transparent 70%)`.
   - Subtle scale lift on hover (`transform: translateY(-1px)`).
2. **The Consecrated Keepsake Badge**:
   - 24px–28px height, rounded pill (`border-radius: 9999px`).
   - Frosted glass background with 1px gold hairline. Left icon: 4-point gold star (`✦`).
3. **The Celestial Glass Card**:
   - `background: linear-gradient(180deg, rgba(26,10,23,0.7) 0%, rgba(8,11,20,0.85) 100%)`.
   - `backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px)`.
   - Soft top border highlight: `border-top: 1px solid rgba(240,208,143,0.25)`.
