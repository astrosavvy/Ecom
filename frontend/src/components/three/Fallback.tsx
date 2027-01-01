import type { Planet } from '../../lib/dasha'

export interface FallbackProps {
  screen: 'who' | 'how' | 'get'
  activePlanet?: Planet | null
  shuffleKey?: number
}

const PLANET_DOTS: Array<{
  name: Planet
  angleDeg: number
  fill: string
  hasRing?: boolean
}> = [
  { name: 'Sun', angleDeg: -90, fill: '#F2B84B' },
  { name: 'Moon', angleDeg: -50, fill: '#E9EEF7' },
  { name: 'Mars', angleDeg: -10, fill: '#C96A52' },
  { name: 'Mercury', angleDeg: 30, fill: '#6CA88B' },
  { name: 'Jupiter', angleDeg: 70, fill: '#E2BA6B' },
  { name: 'Venus', angleDeg: 110, fill: '#EAD2C8' },
  { name: 'Saturn', angleDeg: 150, fill: '#B8A37E', hasRing: true },
  { name: 'Rahu', angleDeg: 190, fill: '#5C6BA8' },
  { name: 'Ketu', angleDeg: 230, fill: '#9C8A78' },
]

function WhoFallback({ shuffleKey = 0 }: { shuffleKey?: number }) {
  const cardAngles = [-24, -12, 0, 12, 24]
  const offset = shuffleKey % 5
  const motifs = ['sun', 'moon', 'star', 'compass', 'lotus'] as const

  return (
    <svg
      viewBox="0 0 360 320"
      width="100%"
      height="100%"
      className="mx-auto block max-w-[360px] select-none overflow-visible lg:max-w-[460px]"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="yy-fb-card" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0B1438" />
          <stop offset="55%" stopColor="#3A1C52" />
          <stop offset="100%" stopColor="#5C2050" />
        </linearGradient>
        <radialGradient id="yy-fb-glow" cx="50%" cy="52%" r="48%">
          <stop offset="0%" stopColor="#D9AE63" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#D9AE63" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="yy-fb-cloud" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F6D4A6" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#F6D4A6" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="180" cy="176" r="142" fill="url(#yy-fb-glow)" />

      {/* Outer astrolabe zodiac ring with 12 fine gold marker lines */}
      <circle cx="180" cy="176" r="134" fill="none" stroke="#D9AE63" strokeOpacity="0.52" strokeWidth="1.2" />
      <circle cx="180" cy="176" r="118" fill="none" stroke="#D9AE63" strokeOpacity="0.34" strokeWidth="0.9" strokeDasharray="3 6" />
      <circle cx="180" cy="176" r="102" fill="none" stroke="#F6E3B4" strokeOpacity="0.22" strokeWidth="0.9" />

      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * Math.PI * 2) / 12 - Math.PI / 2
        const x1 = 180 + Math.cos(a) * 102
        const y1 = 176 + Math.sin(a) * 102
        const x2 = 180 + Math.cos(a) * 134
        const y2 = 176 + Math.sin(a) * 134
        const dx = 180 + Math.cos(a + Math.PI / 12) * 118
        const dy = 176 + Math.sin(a + Math.PI / 12) * 118
        return (
          <g key={i}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#D9AE63" strokeOpacity="0.38" strokeWidth="0.9" />
            <circle cx={dx} cy={dy} r="2" fill="#F6E3B4" fillOpacity="0.78" />
          </g>
        )
      })}

      {/* 5 fanned tarot-inspired celestial cards */}
      {[0, 4, 1, 3, 2].map((idx) => {
        const angle = cardAngles[idx]
        const motif = motifs[(idx + offset) % motifs.length]
        const isCenter = idx === 2
        const yLift = isCenter ? -6 : Math.abs(angle) === 12 ? 0 : 8
        return (
          <g
            key={idx}
            transform={`translate(180 ${256 + yLift}) rotate(${angle})`}
          >
            <rect
              x="-38"
              y="-132"
              width="76"
              height="122"
              rx="8"
              fill="url(#yy-fb-card)"
              stroke="#D9AE63"
              strokeWidth={isCenter ? '1.8' : '1.3'}
            />
            <rect
              x="-32"
              y="-126"
              width="64"
              height="110"
              rx="5"
              fill="none"
              stroke="#F6E3B4"
              strokeOpacity="0.45"
              strokeWidth="0.8"
            />
            <g transform="translate(0 -72)" stroke="#F6E3B4" fill="none" strokeWidth="1.2">
              {motif === 'sun' && (
                <>
                  <circle cx="0" cy="0" r="10" stroke="#F6E3B4" />
                  <circle cx="0" cy="0" r="4" fill="#F6E3B4" stroke="none" />
                  {Array.from({ length: 8 }).map((__, r) => {
                    const ra = (r * Math.PI) / 4
                    return (
                      <line
                        key={r}
                        x1={Math.cos(ra) * 13}
                        y1={Math.sin(ra) * 13}
                        x2={Math.cos(ra) * 20}
                        y2={Math.sin(ra) * 20}
                      />
                    )
                  })}
                </>
              )}
              {motif === 'moon' && (
                <path
                  d="M4 -17 A17 17 0 1 0 12 14 A12 12 0 1 1 4 -17 Z"
                  fill="#F6E3B4"
                  fillOpacity="0.22"
                />
              )}
              {motif === 'star' && (
                <>
                  <circle cx="0" cy="0" r="22" stroke="#D9AE63" strokeOpacity="0.45" strokeWidth="0.8" />
                  <polygon
                    points="0,-20 5,-5 20,0 5,5 0,20 -5,5 -20,0 -5,-5"
                    fill="#F6E3B4"
                    fillOpacity="0.25"
                  />
                  <circle cx="0" cy="0" r="2.8" fill="#F6E3B4" stroke="none" />
                </>
              )}
              {motif === 'compass' && (
                <>
                  <circle cx="0" cy="0" r="19" stroke="#D9AE63" />
                  <polygon points="0,-19 4,0 0,19 -4,0" fill="#F6E3B4" fillOpacity="0.3" />
                  <polygon points="-19,0 0,-4 19,0 0,4" fill="none" stroke="#F6E3B4" strokeOpacity="0.8" />
                </>
              )}
              {motif === 'lotus' && (
                <>
                  <path d="M0 16 Q10 2 0 -18 Q-10 2 0 16 Z" fill="#F6E3B4" fillOpacity="0.22" />
                  <path d="M0 16 Q18 6 14 -10 Q4 -2 0 16 Z" />
                  <path d="M0 16 Q-18 6 -14 -10 Q-4 -2 0 16 Z" />
                  <line x1="-18" y1="20" x2="18" y2="20" stroke="#D9AE63" />
                </>
              )}
            </g>
            <circle cx="0" cy="-24" r="1.8" fill="#F6E3B4" fillOpacity="0.85" />
          </g>
        )
      })}

      {/* Soft static horizon cloud glow */}
      <ellipse cx="180" cy="274" rx="152" ry="30" fill="url(#yy-fb-cloud)" />
    </svg>
  )
}

function HowFallback({ activePlanet }: { activePlanet?: Planet | null }) {
  const highlighted: Planet = activePlanet ?? 'Jupiter'
  const cx = 180
  const cy = 168
  const rx = 118
  const ry = 48

  return (
    <svg
      viewBox="0 0 360 300"
      width="100%"
      height="100%"
      className="mx-auto block max-w-[360px] select-none overflow-visible lg:max-w-[460px]"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="yy-fb-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F6E3B4" stopOpacity="0.85" />
          <stop offset="45%" stopColor="#D9AE63" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#D9AE63" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Curved dashed paths from Calendar, Clock, Map Pin into the ring */}
      <path
        d="M58 64 Q102 90 128 130"
        fill="none"
        stroke="#D9AE63"
        strokeOpacity="0.58"
        strokeWidth="1.1"
        strokeDasharray="3 5"
      />
      <path
        d="M180 42 Q188 76 184 120"
        fill="none"
        stroke="#D9AE63"
        strokeOpacity="0.58"
        strokeWidth="1.1"
        strokeDasharray="3 5"
      />
      <path
        d="M302 68 Q262 94 234 132"
        fill="none"
        stroke="#D9AE63"
        strokeOpacity="0.58"
        strokeWidth="1.1"
        strokeDasharray="3 5"
      />

      {/* Minimal gold Calendar icon */}
      <g transform="translate(52 54)">
        <rect x="-13" y="-11" width="26" height="24" rx="4" fill="#0B1438" stroke="#D9AE63" strokeWidth="1.4" />
        <rect x="-13" y="-11" width="26" height="7" rx="2" fill="#D9AE63" />
        <circle cx="-5" cy="4" r="1.5" fill="#F6E3B4" />
        <circle cx="0" cy="4" r="1.5" fill="#F6E3B4" />
        <circle cx="5" cy="4" r="1.5" fill="#F6E3B4" />
        <circle cx="-5" cy="9" r="1.5" fill="#F6E3B4" />
        <circle cx="0" cy="9" r="1.5" fill="#D9AE63" />
      </g>

      {/* Minimal gold Clock icon */}
      <g transform="translate(180 34)">
        <circle cx="0" cy="0" r="13" fill="#0B1438" stroke="#D9AE63" strokeWidth="1.4" />
        <line x1="0" y1="0" x2="0" y2="-7" stroke="#F6E3B4" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="0" y1="0" x2="5" y2="3" stroke="#D9AE63" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="0" cy="0" r="1.6" fill="#F6E3B4" />
      </g>

      {/* Minimal gold Map Pin icon */}
      <g transform="translate(308 56)">
        <path
          d="M0 -13 C7 -13 11 -8 11 -2 C11 6 0 15 0 15 C0 15 -11 6 -11 -2 C-11 -8 -7 -13 0 -13 Z"
          fill="#0B1438"
          stroke="#D9AE63"
          strokeWidth="1.4"
        />
        <circle cx="0" cy="-2" r="4" fill="none" stroke="#F6E3B4" strokeWidth="1.4" />
      </g>

      {/* Tilted Dasha ellipse ring */}
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx + 14}
        ry={ry + 7}
        fill="none"
        stroke="#D9AE63"
        strokeOpacity="0.28"
        strokeWidth="0.9"
        transform={`rotate(-8 ${cx} ${cy})`}
      />
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        fill="none"
        stroke="#D9AE63"
        strokeOpacity="0.88"
        strokeWidth="1.6"
        transform={`rotate(-8 ${cx} ${cy})`}
      />

      {/* 9 planetary spheres */}
      <g transform={`rotate(-8 ${cx} ${cy})`}>
        {PLANET_DOTS.map((planet) => {
          const rad = (planet.angleDeg * Math.PI) / 180
          const px = cx + Math.cos(rad) * rx
          const py = cy + Math.sin(rad) * ry
          const isActive = planet.name === highlighted
          const baseR = planet.name === 'Sun' ? 10 : planet.name === 'Jupiter' ? 9 : 7.5
          const r = isActive ? baseR * 1.35 : baseR
          return (
            <g key={planet.name}>
              {isActive && (
                <circle cx={px} cy={py} r={r * 2.4} fill="url(#yy-fb-halo)" />
              )}
              {planet.hasRing && (
                <ellipse
                  cx={px}
                  cy={py}
                  rx={r * 1.85}
                  ry={r * 0.52}
                  fill="none"
                  stroke="#F6E3B4"
                  strokeOpacity="0.8"
                  strokeWidth="1.1"
                  transform={`rotate(-22 ${px} ${py})`}
                />
              )}
              <circle
                cx={px}
                cy={py}
                r={r}
                fill={planet.fill}
                stroke={isActive ? '#FBF7EC' : '#D9AE63'}
                strokeWidth={isActive ? '1.6' : '0.8'}
              />
            </g>
          )
        })}
      </g>
    </svg>
  )
}

function GetFallback() {
  return (
    <svg
      viewBox="0 0 360 300"
      width="100%"
      height="100%"
      className="mx-auto block max-w-[360px] select-none overflow-visible lg:max-w-[460px]"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="yy-fb-lid" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#070D24" />
          <stop offset="45%" stopColor="#3A1C52" />
          <stop offset="76%" stopColor="#8A2258" />
          <stop offset="100%" stopColor="#16235A" />
        </linearGradient>
        <linearGradient id="yy-fb-left" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0B1438" />
          <stop offset="100%" stopColor="#261742" />
        </linearGradient>
        <linearGradient id="yy-fb-right" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3A1C52" />
          <stop offset="100%" stopColor="#070D24" />
        </linearGradient>
        <radialGradient id="yy-fb-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#14213D" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#14213D" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft contact shadow on ivory */}
      <ellipse cx="180" cy="242" rx="108" ry="20" fill="url(#yy-fb-shadow)" />

      {/* Closed orbit ellipse hairline */}
      <ellipse
        cx="180"
        cy="152"
        rx="138"
        ry="54"
        fill="none"
        stroke="#D9AE63"
        strokeOpacity="0.45"
        strokeWidth="1"
        strokeDasharray="3 5"
      />

      {/* CLOSED luxury galaxy gift box (isometric view, NEVER opened) */}
      <g>
        {/* Base walls */}
        <polygon points="94,142 180,188 180,236 94,190" fill="url(#yy-fb-left)" stroke="#D9AE63" strokeWidth="1.2" />
        <polygon points="266,142 180,188 180,236 266,190" fill="url(#yy-fb-right)" stroke="#D9AE63" strokeWidth="1.2" />

        {/* Lid rim */}
        <polygon points="88,128 180,176 180,196 88,148" fill="#10183A" stroke="#D9AE63" strokeWidth="1.3" />
        <polygon points="272,128 180,176 180,196 272,148" fill="#2A1744" stroke="#D9AE63" strokeWidth="1.3" />

        {/* Sealed galaxy lid top */}
        <polygon
          points="180,82 272,128 180,176 88,128"
          fill="url(#yy-fb-lid)"
          stroke="#D9AE63"
          strokeWidth="1.8"
        />
        <polygon
          points="180,92 254,128 180,166 106,128"
          fill="none"
          stroke="#F6E3B4"
          strokeOpacity="0.52"
          strokeWidth="0.9"
        />

        {/* Subtle lid stars */}
        <circle cx="144" cy="122" r="1.5" fill="#F8EDD0" />
        <circle cx="212" cy="116" r="1.2" fill="#F8EDD0" />
        <circle cx="164" cy="144" r="1.1" fill="#F6E3B4" />
        <circle cx="228" cy="134" r="1.4" fill="#F8EDD0" />
        <circle cx="176" cy="108" r="1.2" fill="#F6E3B4" />

        {/* Minimalist gold crest & wordmark */}
        <polygon points="180,111 189,120 180,129 171,120" fill="none" stroke="#F6E3B4" strokeWidth="1.2" />
        <text
          x="180"
          y="141"
          textAnchor="middle"
          fill="#F6E3B4"
          fontSize="11"
          fontWeight="600"
          letterSpacing="2.2"
          style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
        >
          YOUNOYA
        </text>

        {/* Gold clasp detail */}
        <rect x="174" y="176" width="12" height="10" rx="2" fill="#D9AE63" />
      </g>

      {/* Three static orbiting primitive symbols: gem, card, open hand */}
      {/* 1. Gem */}
      <g transform="translate(56 130)">
        <polygon points="0,-13 11,0 0,13 -11,0" fill="#F6E3B4" fillOpacity="0.45" stroke="#D9AE63" strokeWidth="1.4" />
        <line x1="-11" y1="0" x2="11" y2="0" stroke="#D9AE63" strokeWidth="0.9" />
      </g>

      {/* 2. Card */}
      <g transform="translate(298 118) rotate(12)">
        <rect x="-10" y="-14" width="20" height="28" rx="3" fill="#16235A" stroke="#D9AE63" strokeWidth="1.4" />
        <polygon points="0,-5 2,0 0,5 -2,0" fill="#F6E3B4" />
      </g>

      {/* 3. Open hand */}
      <g transform="translate(274 214)" stroke="#D9AE63" fill="#F6E3B4" fillOpacity="0.22" strokeWidth="1.2" strokeLinecap="round">
        <path d="M-8 4 C-8 -2 8 -2 8 4 L6 12 C4 14 -4 14 -6 12 Z" />
        <line x1="-7" y1="2" x2="-10" y2="-8" />
        <line x1="-3.5" y1="0" x2="-4" y2="-12" />
        <line x1="0" y1="-1" x2="0" y2="-13" />
        <line x1="3.5" y1="0" x2="4" y2="-11" />
        <line x1="7" y1="3" x2="11" y2="-4" />
      </g>
    </svg>
  )
}

export function Fallback({ screen, activePlanet = null, shuffleKey = 0 }: FallbackProps) {
  return (
    <div
      className="pointer-events-none flex h-full w-full items-center justify-center px-4"
      aria-hidden="true"
    >
      {screen === 'who' && <WhoFallback shuffleKey={shuffleKey} />}
      {screen === 'how' && <HowFallback activePlanet={activePlanet} />}
      {screen === 'get' && <GetFallback />}
    </div>
  )
}

export default Fallback
