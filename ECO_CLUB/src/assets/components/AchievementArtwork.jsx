const FOREST = '#214E34'
const GOLD = '#C5A46D'

/**
 * Editorial SVG visual plates unique to the Achievements module,
 * complementing user-uploaded awards, certificates, portraits, and stories
 * without reusing Event or Gallery photographs.
 */
export function AchievePlateTrophy() {
  return (
    <svg viewBox="0 0 420 460" className="w-full h-full object-cover block" role="img" aria-label="Eco Club botanical trophy and laurel emblem">
      <defs>
        <linearGradient id="ach-bg-1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1A3B27" />
          <stop offset="58%" stopColor="#26593B" />
          <stop offset="100%" stopColor="#356846" />
        </linearGradient>
        <radialGradient id="ach-glow-1" cx="72%" cy="28%" r="55%">
          <stop offset="0%" stopColor="#E6CC97" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#1A3B27" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ach-gold-1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EFE0BC" />
          <stop offset="55%" stopColor="#C5A46D" />
          <stop offset="100%" stopColor="#9A7942" />
        </linearGradient>
      </defs>
      <rect width="420" height="460" fill="url(#ach-bg-1)" />
      <rect width="420" height="460" fill="url(#ach-glow-1)" />

      {/* Architectural horizon rings */}
      <circle cx="210" cy="195" r="142" fill="none" stroke="rgba(239,224,188,0.16)" strokeWidth="1" />
      <circle cx="210" cy="195" r="112" fill="none" stroke="rgba(239,224,188,0.22)" strokeWidth="1" strokeDasharray="4 6" />

      {/* Plinth pedestal */}
      <path d="M136 336 h148 l14 28 H122 Z" fill="#142C1D" stroke="rgba(197,164,109,0.45)" strokeWidth="1.2" />
      <rect x="150" y="316" width="120" height="20" rx="4" fill="#1E412C" stroke="rgba(197,164,109,0.4)" strokeWidth="1" />

      {/* Sculptural leaf-cup trophy */}
      <path
        d="M170 158 C170 144, 250 144, 250 158 L238 232 C234 256, 222 270, 210 274 C198 270, 186 256, 182 232 Z"
        fill="url(#ach-gold-1)"
      />
      <path
        d="M170 170 C142 170, 140 212, 178 220 M250 170 C278 170, 280 212, 242 220"
        fill="none"
        stroke="#E8D3A4"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect x="203" y="272" width="14" height="44" fill="url(#ach-gold-1)" />

      {/* Center carved leaf relief */}
      <path d="M210 174 C196 190, 198 214, 210 228 C222 214, 224 190, 210 174 Z" fill="#214E34" opacity="0.88" />
      <path d="M210 178 L210 226" stroke="#EFE0BC" strokeWidth="1.4" strokeLinecap="round" />

      {/* Botanical laurel arcs */}
      <path d="M132 252 Q112 195 144 134" fill="none" stroke={GOLD} strokeWidth="2" opacity="0.7" strokeLinecap="round" />
      <path d="M288 252 Q308 195 276 134" fill="none" stroke={GOLD} strokeWidth="2" opacity="0.7" strokeLinecap="round" />
      {[0, 1, 2, 3].map(i => (
        <g key={i}>
          <ellipse cx={126 + i * 3} cy={228 - i * 24} rx="8" ry="4.5" transform={`rotate(-35 ${126 + i * 3} ${228 - i * 24})`} fill="#B9C992" opacity="0.85" />
          <ellipse cx={294 - i * 3} cy={228 - i * 24} rx="8" ry="4.5" transform={`rotate(35 ${294 - i * 3} ${228 - i * 24})`} fill="#B9C992" opacity="0.85" />
        </g>
      ))}
    </svg>
  )
}

export function AchievePlateCharter() {
  return (
    <svg viewBox="0 0 380 220" className="w-full h-full object-cover block" role="img" aria-label="Verified eco-charter accreditation seal">
      <defs>
        <linearGradient id="ach-parch" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FAF6EC" />
          <stop offset="100%" stopColor="#EAE0CA" />
        </linearGradient>
      </defs>
      <rect width="380" height="220" fill="url(#ach-parch)" />
      <rect x="18" y="16" width="344" height="188" rx="14" fill="none" stroke="#C5A46D" strokeWidth="1.2" opacity="0.75" />
      <rect x="25" y="23" width="330" height="174" rx="10" fill="none" stroke="#8A9A5B" strokeWidth="0.8" strokeDasharray="3 4" opacity="0.75" />

      {/* Ribbon & wax seal */}
      <path d="M266 112 L252 178 L272 164 L290 178 Z" fill={FOREST} />
      <path d="M292 112 L306 178 L288 164 L272 178 Z" fill="#3B6D4E" />
      <circle cx="280" cy="96" r="34" fill={GOLD} />
      <circle cx="280" cy="96" r="27" fill="none" stroke="#FFF8EA" strokeWidth="1.4" strokeDasharray="2 3" />
      <path d="M280 79 C270 90, 271 103, 280 112 C289 103, 290 90, 280 79 Z" fill="#214E34" />

      {/* Editorial document lines */}
      <line x1="48" y1="62" x2="196" y2="62" stroke={FOREST} strokeWidth="6" strokeLinecap="round" opacity="0.85" />
      <line x1="48" y1="84" x2="216" y2="84" stroke="#8A9A5B" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
      <line x1="48" y1="100" x2="180" y2="100" stroke="#8A9A5B" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
      <line x1="48" y1="138" x2="146" y2="138" stroke="#9A7942" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}

export function AchievePlateLegacy() {
  return (
    <svg viewBox="0 0 380 220" className="w-full h-full object-cover block" role="img" aria-label="Sustainable watershed and campus ecological elevation">
      <defs>
        <linearGradient id="ach-sky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#DCE7DB" />
          <stop offset="55%" stopColor="#EEF3EA" />
          <stop offset="100%" stopColor="#F5ECD7" />
        </linearGradient>
      </defs>
      <rect width="380" height="220" fill="url(#ach-sky)" />
      {/* Sun & rings */}
      <circle cx="298" cy="58" r="28" fill="#E8C686" opacity="0.9" />
      <circle cx="298" cy="58" r="46" fill="none" stroke="#C5A46D" strokeWidth="1" opacity="0.5" />
      {/* Rolling terraced campus hills */}
      <path d="M0 142 Q96 98 192 132 T380 116 L380 220 L0 220 Z" fill="#8A9A5B" opacity="0.65" />
      <path d="M0 162 Q115 126 230 156 T380 144 L380 220 L0 220 Z" fill={FOREST} opacity="0.88" />
      {/* Stylized botanical canopy silhouettes */}
      <circle cx="88" cy="144" r="22" fill="#2A5E40" />
      <circle cx="114" cy="148" r="18" fill="#3A7150" />
      <circle cx="242" cy="136" r="20" fill="#2A5E40" />
      <path d="M88 156 V178 M242 148 V174" stroke="#F8F7F2" strokeWidth="1.5" opacity="0.55" />
    </svg>
  )
}

/**
 * Clean inline SVG icon mapper for Impact KPI cards (supports icon keys and legacy text icons).
 */
export function ImpactVectorIcon({ icon = 'leaf' }) {
  const key = String(icon || 'leaf').trim().toLowerCase()
  const props = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: FOREST, strokeWidth: 1.85, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }

  if (key === 'water' || key === 'droplet') {
    return (
      <svg {...props}>
        <path d="M12 3s6 7.1 6 11a6 6 0 1 1-12 0c0-3.9 6-11 6-11z" />
      </svg>
    )
  }
  if (key === 'solar' || key === 'sun' || key === 'energy') {
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </svg>
    )
  }
  if (key === 'recycle' || key === 'waste') {
    return (
      <svg {...props}>
        <path d="M7 19H4.8a1.8 1.8 0 0 1-1.56-2.7l3.1-5.4M17 19h2.2a1.8 1.8 0 0 0 1.56-2.7l-3.1-5.4M10.44 4.3a1.8 1.8 0 0 1 3.12 0l2.2 3.8M14 19l-2 2-2-2M5 10l2-2 2 2" />
      </svg>
    )
  }
  if (key === 'trophy' || key === 'award') {
    return (
      <svg {...props}>
        <path d="M8 4h8v5a4 4 0 0 1-8 0V4z" />
        <path d="M6 5H4a2 2 0 0 0 0 4h2M18 5h2a2 2 0 0 1 0 4h-2M12 13v5M8 21h8" />
      </svg>
    )
  }
  if (key === 'community' || key === 'users') {
    return (
      <svg {...props}>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 19a6 6 0 0 1 12 0" />
        <circle cx="17" cy="9" r="2.2" />
        <path d="M16 14a4.5 4.5 0 0 1 5 5" />
      </svg>
    )
  }
  if (key === 'leaf' || key === 'tree' || key === 'plant') {
    return (
      <svg {...props}>
        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" />
        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
      </svg>
    )
  }
  if (/[^\u0020-\u007E]/.test(icon) || icon.length <= 2) {
    return <span aria-hidden="true">{icon}</span>
  }
  return (
    <svg {...props}>
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" />
    </svg>
  )
}
