import { useCallback, useEffect, useRef, useState } from 'react'
import abesecLogo from '../abesec-logo.webp'
import eagleCallAudio from '../eagle-call.mp3'
import landscape from '../hero.png'

// Native hero.png dimensions & exact sunlit roof ridge crest on the river boathouse
const HERO_IMG_W = 1920
const HERO_IMG_H = 1100
const HOUSE_PERCH_U = 0.745
const HOUSE_PERCH_V = 0.744

const CYCLE_MS = 32000
const LANDING_START_T = 0.74
const PERCH_START_T = 0.80
const TAKEOFF_START_T = 0.975

const sunMotes = [
  { left: '14%', bottom: '18%', size: 4, delay: '0s', duration: '14s' },
  { left: '24%', bottom: '28%', size: 3, delay: '-3s', duration: '16s' },
  { left: '34%', bottom: '12%', size: 5, delay: '-6s', duration: '13s' },
  { left: '46%', bottom: '24%', size: 3, delay: '-2s', duration: '17s' },
  { left: '54%', bottom: '16%', size: 4, delay: '-8s', duration: '15s' },
  { left: '62%', bottom: '32%', size: 3, delay: '-5s', duration: '18s' },
  { left: '70%', bottom: '20%', size: 5, delay: '-1s', duration: '12s' },
  { left: '78%', bottom: '14%', size: 4, delay: '-9s', duration: '15s' },
  { left: '84%', bottom: '26%', size: 3, delay: '-4s', duration: '16s' },
  { left: '40%', bottom: '40%', size: 4, delay: '-11s', duration: '19s' },
  { left: '66%', bottom: '46%', size: 3, delay: '-7s', duration: '14s' },
  { left: '89%', bottom: '36%', size: 4, delay: '-10s', duration: '15s' },
]

function getHousePerchPoint(width, height) {
  const mobile = width <= 720
  const objX = mobile ? 0.62 : 0.52
  const objY = mobile ? 0.50 : 0.59
  const scale = Math.max(width / HERO_IMG_W, height / HERO_IMG_H)
  const renderedW = HERO_IMG_W * scale
  const renderedH = HERO_IMG_H * scale
  const offsetX = (width - renderedW) * objX
  const offsetY = (height - renderedH) * objY
  return {
    x: offsetX + renderedW * HOUSE_PERCH_U,
    y: offsetY + renderedH * HOUSE_PERCH_V,
  }
}

function evalCatmullRom(p0, p1, p2, p3, u) {
  const u2 = u * u
  const u3 = u2 * u
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * u +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * u +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u3),
    s:
      0.5 *
      (2 * p1.s +
        (-p0.s + p2.s) * u +
        (2 * p0.s - 5 * p1.s + 4 * p2.s - p3.s) * u2 +
        (-p0.s + 3 * p1.s - 3 * p2.s + p3.s) * u3),
  }
}

function sampleFlightState(t, width, height) {
  const perch = getHousePerchPoint(width, height)
  const perchScale = Math.max(0.55, Math.min(0.85, width / 1500))

  if (t >= PERCH_START_T && t < TAKEOFF_START_T) {
    return {
      x: perch.x,
      y: perch.y,
      scale: perchScale,
      facing: -1,
      tilt: 0,
      mode: 'perched',
    }
  }

  // Remap continuous takeoff -> sky & valley tour -> flare landing back to house
  const flightSpan = 1 - (TAKEOFF_START_T - PERCH_START_T)
  const rawU = t >= TAKEOFF_START_T ? (t - TAKEOFF_START_T) / flightSpan : (t + (1 - TAKEOFF_START_T)) / flightSpan
  const uClamped = Math.max(0, Math.min(1, rawU))

  const waypoints = [
    { x: perch.x, y: perch.y - 6, s: perchScale },
    { x: perch.x - width * 0.14, y: perch.y - height * 0.16, s: 0.92 },
    { x: width * 0.44, y: height * 0.72, s: 1.04 },
    { x: width * 0.15, y: height * 0.62, s: 0.95 },
    { x: width * 0.12, y: height * 0.34, s: 0.82 },
    { x: width * 0.30, y: height * 0.14, s: 0.66 },
    { x: width * 0.60, y: height * 0.12, s: 0.62 },
    { x: width * 0.86, y: height * 0.28, s: 0.78 },
    { x: width * 0.84, y: height * 0.56, s: 0.98 },
    { x: width * 0.50, y: height * 0.64, s: 1.08 },
    { x: perch.x - width * 0.08, y: Math.min(height * 0.82, perch.y - 26), s: 0.94 },
    { x: perch.x, y: perch.y - 2, s: perchScale },
  ]

  const n = waypoints.length - 1
  const scaled = uClamped * n
  const idx = Math.min(n - 1, Math.floor(scaled))
  const localU = scaled - idx

  const p0 = waypoints[Math.max(0, idx - 1)]
  const p1 = waypoints[idx]
  const p2 = waypoints[Math.min(n, idx + 1)]
  const p3 = waypoints[Math.min(n, idx + 2)]

  const pt = evalCatmullRom(p0, p1, p2, p3, localU)

  // Compute instantaneous tangent for realistic banking tilt & horizontal heading
  const nextPt = evalCatmullRom(p0, p1, p2, p3, Math.min(1, localU + 0.03))
  const vx = nextPt.x - pt.x
  const vy = nextPt.y - pt.y
  const facing = vx < -0.15 ? -1 : 1
  const climbAngle = (Math.atan2(vy, Math.abs(vx) + 0.35) * 180) / Math.PI
  const tilt = Math.max(24, Math.min(108, 62 + climbAngle * 0.65))

  let mode = 'soaring'
  if (t >= TAKEOFF_START_T || uClamped < 0.09) mode = 'takeoff'
  else if (t >= LANDING_START_T) mode = 'landing'

  return {
    x: pt.x,
    y: pt.y,
    scale: pt.s,
    facing,
    tilt,
    mode,
  }
}

function FlyingEagleSvg() {
  return (
    <div className="eagle-stage">
      {/* Left Articulated Wing */}
      <div className="eagle-wing eagle-wing-left">
        <svg viewBox="0 0 110 78" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="eagle-wing-top-l" x1="100%" y1="15%" x2="8%" y2="85%">
              <stop offset="0%" stopColor="#352014" />
              <stop offset="48%" stopColor="#5a3922" />
              <stop offset="82%" stopColor="#855835" />
              <stop offset="100%" stopColor="#26170e" />
            </linearGradient>
            <linearGradient id="eagle-coverts-l" x1="95%" y1="20%" x2="25%" y2="70%">
              <stop offset="0%" stopColor="#b07f48" />
              <stop offset="100%" stopColor="#5e3d24" />
            </linearGradient>
          </defs>
          <path
            d="M108 32 C84 13, 52 7, 25 14 C16 16, 8 15, 2 18 L14 23 L3 26 L16 30 L5 34 L19 36 L10 42 L26 42 L20 48 L41 44 C64 48, 86 50, 108 47 Z"
            fill="url(#eagle-wing-top-l)"
            stroke="#1d120b"
            strokeWidth="0.9"
          />
          <path
            d="M106 34 C82 22, 54 19, 32 25 C50 30, 78 36, 106 42 Z"
            fill="url(#eagle-coverts-l)"
            opacity="0.88"
          />
          <path
            d="M102 36 Q66 28 24 23 M94 40 Q62 35 28 33 M82 44 Q58 41 34 40"
            stroke="#25160e"
            strokeWidth="0.7"
            fill="none"
            opacity="0.55"
          />
        </svg>
      </div>

      {/* Torso, White Crown, Hooked Gold Beak & Fanned Tail */}
      <svg viewBox="0 0 46 88" className="eagle-body overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="eagle-chest" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#654128" />
            <stop offset="55%" stopColor="#3c2516" />
            <stop offset="100%" stopColor="#24150c" />
          </linearGradient>
          <linearGradient id="eagle-tail" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#f8f2e4" />
            <stop offset="80%" stopColor="#e3d5ba" />
            <stop offset="100%" stopColor="#3b2618" />
          </linearGradient>
        </defs>
        <path d="M18 52 L8 82 Q23 86 38 82 L28 52 Z" fill="url(#eagle-tail)" stroke="#2a1a10" strokeWidth="0.8" />
        <path d="M23 54 L23 83 M20 55 L14 82 M26 55 L32 82" stroke="#c8b99a" strokeWidth="0.7" opacity="0.7" />
        <ellipse cx="23" cy="39" rx="9" ry="18" fill="url(#eagle-chest)" stroke="#1e130c" strokeWidth="0.8" />
        <path d="M17 26 C17 16, 29 16, 29 26 C29 30, 17 30, 17 26 Z" fill="#f7f2e8" stroke="#362417" strokeWidth="0.7" />
        <path d="M21 18 C22 10, 26 9, 28 15 C26 16, 25 18, 22 19 Z" fill="#e6a82e" stroke="#4a3108" strokeWidth="0.6" />
        <circle cx="20.5" cy="21" r="1.15" fill="#1b140d" />
        <circle cx="26" cy="21" r="1.15" fill="#1b140d" />
      </svg>

      {/* Right Articulated Wing */}
      <div className="eagle-wing eagle-wing-right">
        <svg viewBox="0 0 110 78" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="eagle-wing-top-r" x1="0%" y1="15%" x2="92%" y2="85%">
              <stop offset="0%" stopColor="#352014" />
              <stop offset="48%" stopColor="#5a3922" />
              <stop offset="82%" stopColor="#855835" />
              <stop offset="100%" stopColor="#26170e" />
            </linearGradient>
            <linearGradient id="eagle-coverts-r" x1="5%" y1="20%" x2="75%" y2="70%">
              <stop offset="0%" stopColor="#b07f48" />
              <stop offset="100%" stopColor="#5e3d24" />
            </linearGradient>
          </defs>
          <path
            d="M2 32 C26 13, 58 7, 85 14 C94 16, 102 15, 108 18 L96 23 L107 26 L94 30 L105 34 L91 36 L100 42 L84 42 L90 48 L69 44 C46 48, 24 50, 2 47 Z"
            fill="url(#eagle-wing-top-r)"
            stroke="#1d120b"
            strokeWidth="0.9"
          />
          <path
            d="M4 34 C28 22, 56 19, 78 25 C60 30, 32 36, 4 42 Z"
            fill="url(#eagle-coverts-r)"
            opacity="0.88"
          />
          <path
            d="M8 36 Q44 28 86 23 M16 40 Q48 35 82 33 M28 44 Q52 41 76 40"
            stroke="#25160e"
            strokeWidth="0.7"
            fill="none"
            opacity="0.55"
          />
        </svg>
      </div>
    </div>
  )
}

function PerchedEagleSvg() {
  return (
    <div className="eagle-perched-wrap">
      <svg viewBox="0 0 64 82" className="w-full h-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="perch-body-grad" x1="20%" y1="10%" x2="80%" y2="90%">
            <stop offset="0%" stopColor="#654128" />
            <stop offset="60%" stopColor="#3c2516" />
            <stop offset="100%" stopColor="#23140b" />
          </linearGradient>
          <linearGradient id="perch-wing-fold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7a4f2f" />
            <stop offset="70%" stopColor="#462b19" />
            <stop offset="100%" stopColor="#26160d" />
          </linearGradient>
        </defs>
        {/* Subtle shadow cast onto house shingles */}
        <ellipse cx="32" cy="76" rx="14" ry="3.5" fill="rgba(0,0,0,0.45)" />
        {/* Folded white tail extending slightly behind roof edge */}
        <path d="M29 53 L39 74 L31 76 L24 55 Z" fill="#f3ebdc" stroke="#2f1e13" strokeWidth="0.7" />
        {/* Talons gripping the wooden shingle crest */}
        <path d="M25 65 L23 74 M27 65 L27 75 M33 65 L35 74" stroke="#e4a932" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M20 75 Q24 72 29 75 M31 75 Q35 72 38 75" stroke="#d59421" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        {/* Upright feathered chest */}
        <ellipse cx="29" cy="46" rx="11.5" ry="18" fill="url(#perch-body-grad)" stroke="#1e130c" strokeWidth="0.8" />
        {/* Folded primary wing neatly tucked */}
        <path d="M25 34 C36 33, 44 43, 41 64 C35 61, 29 53, 25 34 Z" fill="url(#perch-wing-fold)" stroke="#1d120b" strokeWidth="0.8" />
        <path d="M30 40 L37 57 M34 42 L39 55" stroke="#99683f" strokeWidth="0.7" opacity="0.65" />
        {/* Scanning head group */}
        <g className="eagle-perched-head">
          <path d="M21 29 C19 18, 28 11, 35 16 C39 19, 38 28, 33 32 Z" fill="#faf6ed" stroke="#362417" strokeWidth="0.7" />
          {/* Sharp hooked raptor beak */}
          <path d="M21 19 C15 19, 13 22, 16 25 C18 23, 20 22, 22 22 Z" fill="#e8ab30" stroke="#4a3108" strokeWidth="0.6" />
          <circle cx="25.5" cy="20" r="1.35" fill="#18120c" />
          <circle cx="25.1" cy="19.6" r="0.45" fill="#fff" />
        </g>
      </svg>
    </div>
  )
}

export default function Hero() {
  const heroRef = useRef(null)
  const audioRef = useRef(null)
  const stopTimerRef = useRef(0)
  const eagleAnchorRef = useRef(null)
  const eagleBodyRef = useRef(null)
  const phaseStartRef = useRef(0)
  const prevModeRef = useRef('soaring')

  const [soundEnabled, setSoundEnabled] = useState(true)
  const [isCalling, setIsCalling] = useState(false)
  const [unlocked, setUnlocked] = useState(false)
  const [eagleMode, setEagleMode] = useState('soaring')

  const soundEnabledRef = useRef(soundEnabled)
  useEffect(() => {
    soundEnabledRef.current = soundEnabled
  }, [soundEnabled])

  const playEagleCall = useCallback((forceUnmute = false) => {
    const audio = audioRef.current
    if (!audio) return
    if (forceUnmute && !soundEnabledRef.current) {
      soundEnabledRef.current = true
      setSoundEnabled(true)
    }
    if (!soundEnabledRef.current && !forceUnmute) return

    window.clearTimeout(stopTimerRef.current)
    audio.currentTime = 0
    audio.volume = 0.88
    audio.play()
      .then(() => {
        setUnlocked(true)
        setIsCalling(true)
        stopTimerRef.current = window.setTimeout(() => {
          audio.pause()
          audio.currentTime = 0
          setIsCalling(false)
        }, 5000)
      })
      .catch(() => {
        // Browser blocked unmuted autoplay until user gesture.
      })
  }, [])

  // Initial sound unlock + periodic call when sweeping sky
  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      playEagleCall(false)
    }, 550)

    const onFirstInteract = () => {
      if (!soundEnabledRef.current) return
      const audio = audioRef.current
      if (audio && audio.paused) {
        playEagleCall(false)
      }
      window.removeEventListener('pointerdown', onFirstInteract)
      window.removeEventListener('keydown', onFirstInteract)
    }

    window.addEventListener('pointerdown', onFirstInteract, { passive: true })
    window.addEventListener('keydown', onFirstInteract, { passive: true })

    return () => {
      window.clearTimeout(initialTimer)
      window.clearTimeout(stopTimerRef.current)
      window.removeEventListener('pointerdown', onFirstInteract)
      window.removeEventListener('keydown', onFirstInteract)
    }
  }, [playEagleCall])

  // Real-time 60fps full-viewport spline flight + river boathouse rooftop perching
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    let rafId = 0
    phaseStartRef.current = performance.now() - CYCLE_MS * 0.14

    function tick(now) {
      const heroEl = heroRef.current
      const anchorEl = eagleAnchorRef.current
      const bodyEl = eagleBodyRef.current

      if (heroEl && anchorEl && bodyEl) {
        const w = heroEl.clientWidth || 1280
        const h = heroEl.clientHeight || 640
        const t = reduced ? 0.85 : ((now - phaseStartRef.current) % CYCLE_MS + CYCLE_MS) % CYCLE_MS / CYCLE_MS
        const state = sampleFlightState(t, w, h)

        anchorEl.style.transform = `translate3d(${state.x.toFixed(1)}px, ${state.y.toFixed(1)}px, 0)`

        if (state.mode === 'perched') {
          bodyEl.style.transform = `translate(-50%, -91.5%) scale(${state.scale.toFixed(3)})`
        } else {
          bodyEl.style.transform = `translate(-50%, -50%) scale(${state.scale.toFixed(3)}) scaleX(${state.facing}) rotate(${state.tilt.toFixed(1)}deg)`
        }

        if (prevModeRef.current !== state.mode) {
          const prev = prevModeRef.current
          prevModeRef.current = state.mode
          setEagleMode(state.mode)

          // Play authentic 5-second eagle cry as it takes off or swoops in to perch while visible
          if ((state.mode === 'takeoff' || (state.mode === 'landing' && prev === 'soaring')) && document.visibilityState === 'visible') {
            const rect = heroEl.getBoundingClientRect()
            if (rect.bottom > 120 && rect.top < window.innerHeight && soundEnabledRef.current) {
              playEagleCall(false)
            }
          }
        }
      }
      if (!reduced) {
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [playEagleCall])

  function jumpToBoathouseLanding() {
    phaseStartRef.current = performance.now() - CYCLE_MS * (LANDING_START_T - 0.025)
    playEagleCall(true)
  }

  function launchSkyFlight() {
    phaseStartRef.current = performance.now() - CYCLE_MS * TAKEOFF_START_T
    playEagleCall(true)
  }

  function handleEagleClick() {
    playEagleCall(true)
    if (eagleMode === 'perched') {
      launchSkyFlight()
    }
  }

  function toggleMute() {
    const next = !soundEnabled
    soundEnabledRef.current = next
    setSoundEnabled(next)
    const audio = audioRef.current
    if (!next && audio) {
      window.clearTimeout(stopTimerRef.current)
      audio.pause()
      audio.currentTime = 0
      setIsCalling(false)
    } else if (next) {
      playEagleCall(true)
    }
  }

  return (
    <section
      ref={heroRef}
      className="hero"
      aria-labelledby="home-title"
    >
      <audio
        ref={audioRef}
        src={eagleCallAudio}
        preload="auto"
        onEnded={() => setIsCalling(false)}
        onPause={() => setIsCalling(false)}
      />

      {/* Hidden SVG turbulence displacement filter for realistic misty clouds */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="hero-real-cloud-filter" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency="0.011 0.021" numOctaves="4" seed="17" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="38" xChannelSelector="R" yChannelSelector="G" result="displaced" />
            <feGaussianBlur in="displaced" stdDeviation="6" />
          </filter>
        </defs>
      </svg>

      <img
        className="cover-photo"
        src={landscape}
        alt="Clouds lifting over an alpine lake and a wooden boathouse"
        fetchPriority="high"
      />

      {/* Realistic Volumetric Drifting Cloud & Mountain Mist Layers */}
      <div className="hero-clouds-layer" aria-hidden="true">
        <div className="hero-cloud-band hero-cloud-high">
          <svg viewBox="0 0 3600 320" preserveAspectRatio="none" className="w-full h-full">
            <g filter="url(#hero-real-cloud-filter)" opacity="0.62">
              {[0, 1800].map(offset => (
                <g key={offset} transform={`translate(${offset}, 0)`}>
                  <ellipse cx="260" cy="140" rx="230" ry="62" fill="rgba(255,250,242,0.52)" />
                  <ellipse cx="420" cy="118" rx="180" ry="54" fill="rgba(255,252,246,0.45)" />
                  <ellipse cx="780" cy="160" rx="280" ry="68" fill="rgba(255,248,238,0.42)" />
                  <ellipse cx="1180" cy="128" rx="250" ry="56" fill="rgba(255,251,244,0.5)" />
                  <ellipse cx="1520" cy="150" rx="230" ry="62" fill="rgba(255,249,240,0.42)" />
                </g>
              ))}
            </g>
          </svg>
        </div>

        <div className="hero-cloud-band hero-cloud-mid">
          <svg viewBox="0 0 3600 300" preserveAspectRatio="none" className="w-full h-full">
            <g filter="url(#hero-real-cloud-filter)" opacity="0.54">
              {[0, 1800].map(offset => (
                <g key={offset} transform={`translate(${offset}, 0)`}>
                  <ellipse cx="220" cy="160" rx="260" ry="74" fill="rgba(244,247,244,0.48)" />
                  <ellipse cx="640" cy="145" rx="310" ry="68" fill="rgba(255,250,242,0.42)" />
                  <ellipse cx="1090" cy="175" rx="270" ry="72" fill="rgba(240,246,241,0.46)" />
                  <ellipse cx="1560" cy="150" rx="240" ry="64" fill="rgba(255,250,242,0.4)" />
                </g>
              ))}
            </g>
          </svg>
        </div>

        <div className="hero-cloud-band hero-cloud-lake">
          <svg viewBox="0 0 3600 220" preserveAspectRatio="none" className="w-full h-full">
            <g filter="url(#hero-real-cloud-filter)" opacity="0.45">
              {[0, 1800].map(offset => (
                <g key={offset} transform={`translate(${offset}, 0)`}>
                  <ellipse cx="320" cy="120" rx="310" ry="44" fill="rgba(245,248,244,0.52)" />
                  <ellipse cx="940" cy="108" rx="350" ry="48" fill="rgba(255,249,240,0.4)" />
                  <ellipse cx="1490" cy="124" rx="280" ry="42" fill="rgba(245,248,244,0.48)" />
                </g>
              ))}
            </g>
          </svg>
        </div>
      </div>

      {/* Alpine Lake Reflection Shimmer & Sunlit Beams */}
      <div className="hero-lake-shimmer" aria-hidden="true" />

      <div className="hero-atmosphere" aria-hidden="true">
        <span className="hero-sunbeam hero-sunbeam-1" />
        <span className="hero-sunbeam hero-sunbeam-2" />
        {sunMotes.map((mote, idx) => (
          <span
            key={idx}
            className="hero-mote"
            style={{
              left: mote.left,
              bottom: mote.bottom,
              width: `${mote.size}px`,
              height: `${mote.size}px`,
              animationDelay: mote.delay,
              animationDuration: mote.duration,
            }}
          />
        ))}
      </div>

      {/* Distant Hawks & Main Full-Screen Eagle Landing on River House */}
      <div className="hero-raptors">
        <svg className="distant-hawk distant-hawk-1" viewBox="0 0 48 22" aria-hidden="true">
          <path
            d="M24 12 C18 4, 8 4, 1 9 C9 8, 17 10, 22 15 L24 19 L26 15 C31 10, 39 8, 47 9 C40 4, 30 4, 24 12 Z"
            fill="rgba(26, 33, 28, 0.58)"
          />
        </svg>
        <svg className="distant-hawk distant-hawk-2" viewBox="0 0 48 22" aria-hidden="true">
          <path
            d="M24 12 C18 4, 8 4, 1 9 C9 8, 17 10, 22 15 L24 19 L26 15 C31 10, 39 8, 47 9 C40 4, 30 4, 24 12 Z"
            fill="rgba(26, 33, 28, 0.45)"
          />
        </svg>

        <div ref={eagleAnchorRef} className="eagle-anchor">
          <button
            ref={eagleBodyRef}
            type="button"
            onClick={handleEagleClick}
            className={`eagle-sprite mode-${eagleMode}${isCalling ? ' is-calling' : ''}`}
            aria-label={eagleMode === 'perched' ? 'Eagle perched on river house — click to soar & play call' : 'Soaring eagle — click to hear 5-second call'}
            title={eagleMode === 'perched' ? 'Perched on boathouse! Click to soar & call' : 'Click eagle for 5s cry'}
          >
            {isCalling && <span className="eagle-call-ripple" aria-hidden="true" />}
            {eagleMode === 'perched' ? <PerchedEagleSvg /> : <FlyingEagleSvg />}
          </button>
        </div>
      </div>

      {/* Corner Official ABESEC Ghaziabad Logo Crest */}
      <a
        href="#about"
        className="hero-abesec-corner"
        aria-label="ABES Engineering College Ghaziabad — View About page"
        title="Eco Club · ABES Engineering College, Ghaziabad"
      >
        <img src={abesecLogo} alt="ABES Engineering College Ghaziabad" />
      </a>

      {/* Sleek Bottom-Right Eagle Sound & Boathouse Perch HUD */}
      <div className="hero-sound-hud">
        <button
          type="button"
          onClick={eagleMode === 'perched' ? launchSkyFlight : jumpToBoathouseLanding}
          className="hero-sound-btn"
          title={eagleMode === 'perched' ? 'Launch eagle into full-sky flight' : 'Guide eagle onto river boathouse roof'}
        >
          <span>{eagleMode === 'perched' ? 'Soar Sky ↑' : 'Land on House ↘'}</span>
        </button>
        <button
          type="button"
          onClick={() => playEagleCall(true)}
          className={`hero-sound-btn${isCalling ? ' calling' : ''}`}
          aria-label="Play 5-second soaring eagle cry"
        >
          <span className="sound-bars" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>{isCalling ? 'Calling…' : unlocked ? 'Eagle Call' : 'Hear Eagle (5s)'}</span>
        </button>
        <button
          type="button"
          onClick={toggleMute}
          className="hero-mute-btn"
          aria-pressed={!soundEnabled}
          aria-label={soundEnabled ? 'Mute eagle sound' : 'Unmute eagle sound'}
          title={soundEnabled ? 'Mute eagle sound' : 'Unmute eagle sound'}
        >
          {soundEnabled ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M22 9l-6 6M16 9l6 6" />
            </svg>
          )}
        </button>
      </div>

      <div className="shell hero-copy">
        <p className="eyebrow">Student environment club · ABESEC Ghaziabad</p>
        <h1 id="home-title">Closer to<br /><em>the wild.</em></h1>
        <p className="intro">Meet the students caring for the natural spaces on our campus and beyond.</p>
        <div className="hero-links">
          <a className="button" href="#events">Explore events <span aria-hidden="true">→</span></a>
          <a className="text-link" href="#about">Meet the club</a>
        </div>
      </div>
    </section>
  )
}
