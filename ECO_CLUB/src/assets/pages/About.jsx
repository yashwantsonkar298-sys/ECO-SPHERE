import { useEffect, useState } from 'react'
import abesecBanner from '../abesec-banner.jpg'
import abesecCampus from '../abesec-campus.jpg'
import DualMediaInput from '../components/DualMediaInput'
import { navigateTo } from '../data/api'
import { showToast } from '../data/toast'

const FOREST = '#214E34'
const IVORY = '#F8F7F2'
const OLIVE = '#8A9A5B'
const GOLD = '#C5A46D'
const headingFont = '"DM Serif Text", Georgia, serif'
const bodyFont = '"DM Sans", "Segoe UI", sans-serif'

const ABOUT_COVER_KEY = 'eco-club.about-cover.v1'

const campusPresets = [
  {
    id: 'aryabhatta-lawn',
    label: 'Aryabhatta Block & Lawn',
    caption: 'ABES Engineering College · Aryabhatta Block, Ghaziabad',
    url: abesecBanner,
  },
  {
    id: 'main-courtyard',
    label: 'Main Campus Courtyard',
    caption: 'ABES Engineering College · Campus Courtyard, Ghaziabad',
    url: abesecCampus,
  },
]

function readSavedAboutCover() {
  try {
    const raw = localStorage.getItem(ABOUT_COVER_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed.url === 'string' && parsed.url.trim()) {
      return parsed
    }
  } catch {
    // Ignore storage read issues
  }
  return null
}

const defaultPillars = [
  {
    title: 'Campus Conservation',
    detail: 'Caring for native flora, campus green corridors, and ecological restoration drives led by ABESEC students.',
  },
  {
    title: 'Transparent Impact',
    detail: 'Every planting drive, audit, and cleanup is documented cleanly across Events, Gallery, and Achievements.',
  },
  {
    title: 'Community Action',
    detail: 'Workshops, awareness campaigns, and faculty-student mentorship built around measurable everyday habits.',
  },
]

export default function About({ team = [], clubProfile = {}, currentUser = null, backendAvailable = true }) {
  const [savedCover, setSavedCover] = useState(readSavedAboutCover)
  const [coverModalOpen, setCoverModalOpen] = useState(false)
  const [draftUrl, setDraftUrl] = useState('')
  const [draftCaption, setDraftCaption] = useState('ABES Engineering College · NH-09, Ghaziabad')

  const canUploadBackend = Boolean(
    currentUser && backendAvailable && (currentUser.role === 'admin' || currentUser.role === 'editor')
  )

  const activeCoverUrl = savedCover?.url || campusPresets[0].url
  const activeCoverCaption = savedCover?.caption || campusPresets[0].caption
  const campusLocation = clubProfile?.location || 'ABES Engineering College, Ghaziabad'
  const visionText =
    clubProfile?.vision ||
    'We want students at ABES Engineering College, Ghaziabad to feel responsible for the green spaces around them and learn how everyday choices shape our campus environment.'

  useEffect(() => {
    if (!coverModalOpen) return
    const onKey = e => {
      if (e.key === 'Escape') setCoverModalOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [coverModalOpen])

  function openCoverModal() {
    setDraftUrl(savedCover?.url || '')
    setDraftCaption(savedCover?.caption || campusLocation)
    setCoverModalOpen(true)
  }

  function applyPreset(preset) {
    const next = { url: preset.url, caption: preset.caption }
    localStorage.setItem(ABOUT_COVER_KEY, JSON.stringify(next))
    setSavedCover(next)
    setCoverModalOpen(false)
    showToast(`Campus cover updated to "${preset.label}"`)
  }

  function handleSaveCustomCover(e) {
    e.preventDefault()
    if (!draftUrl.trim()) {
      showToast('Paste an image URL or upload a campus cover photo.', 'error')
      return
    }
    const next = {
      url: draftUrl.trim(),
      caption: draftCaption.trim() || campusLocation,
    }
    localStorage.setItem(ABOUT_COVER_KEY, JSON.stringify(next))
    setSavedCover(next)
    setCoverModalOpen(false)
    showToast('About campus background cover updated!')
  }

  function resetToOfficialDefault() {
    localStorage.removeItem(ABOUT_COVER_KEY)
    setSavedCover(null)
    setCoverModalOpen(false)
    showToast('Restored official ABESEC Ghaziabad cover.')
  }

  return (
    <div className="module-page" style={{ backgroundColor: IVORY, fontFamily: bodyFont, minHeight: '100%' }}>
      {/* ═══════ ABESEC GHAZIABAD FULL-BLEED CAMPUS COVER HERO ═══════ */}
      <header
        className="about-campus-hero"
        style={{ backgroundImage: `url(${activeCoverUrl})` }}
      >
        <div className="about-campus-scrim" aria-hidden="true" />
        <div className="shell relative z-10 w-full flex flex-col">
          <div className="max-w-2xl text-left">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] mb-3" style={{ color: '#e6cc97' }}>
              Vision · People · ABESEC Ghaziabad
            </p>
            <h1>
              About <em>the club.</em>
            </h1>
            <p className="mt-4 text-base sm:text-lg leading-relaxed" style={{ color: '#f2eee5' }}>
              {visionText}
            </p>

            <div className="flex flex-wrap items-center gap-2.5 mt-6">
              <span
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: 'rgba(248, 247, 242, 0.14)',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  color: '#fff',
                  backdropFilter: 'blur(6px)',
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M12 21s-6-5.7-6-11a6 6 0 1 1 12 0c0 5.3-6 11-6 11z" />
                  <circle cx="12" cy="10" r="2.2" />
                </svg>
                {campusLocation}
              </span>

              {clubProfile?.email && (
                <a
                  href={`mailto:${clubProfile.email}`}
                  className="px-3.5 py-2 rounded-full text-xs font-semibold no-underline transition-transform hover:scale-[1.02]"
                  style={{ backgroundColor: GOLD, color: '#1b271e' }}
                >
                  {clubProfile.email}
                </a>
              )}

              <button
                type="button"
                onClick={() => navigateTo('events')}
                className="px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-colors"
                style={{ backgroundColor: '#fffdf8', color: FOREST }}
              >
                Explore Events →
              </button>
            </div>
          </div>

          <div className="about-cover-badge">
            <span className="truncate max-w-[16rem] sm:max-w-xs">{activeCoverCaption}</span>
            <button
              type="button"
              onClick={openCoverModal}
              className="px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors"
              style={{ backgroundColor: FOREST, color: IVORY }}
            >
              Change Cover
            </button>
          </div>
        </div>
      </header>

      <div className="page-content space-y-14">
        <section aria-labelledby="vision-heading">
          <h2 id="vision-heading" className="section-title">
            Our <span className="gold-accent">Vision</span>
          </h2>
          {clubProfile?.mission && (
            <p className="text-base leading-relaxed mb-6 max-w-3xl" style={{ color: '#474236' }}>
              {clubProfile.mission}
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {defaultPillars.map((p, idx) => (
              <article
                key={p.title}
                className="p-6 rounded-2xl border bg-[#fffdf8] premium-card-glow"
                style={{ borderColor: '#e4ddd0', borderTop: `3px solid ${GOLD}` }}
              >
                <span className="text-xs font-bold tracking-widest uppercase block mb-2" style={{ color: OLIVE }}>
                  0{idx + 1}
                </span>
                <h3 className="text-xl mb-2" style={{ fontFamily: headingFont, color: FOREST }}>
                  {p.title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: '#5f5a4f' }}>{p.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="team-heading">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h2 id="team-heading" className="section-title mb-0">
              Faculty &amp; <span className="gold-accent">Members</span>
            </h2>
            {canUploadBackend && (
              <button
                type="button"
                onClick={() => navigateTo('admin', { tab: 'directory' })}
                className="text-xs font-semibold underline underline-offset-4 cursor-pointer"
                style={{ color: FOREST }}
              >
                Update Directory ↗
              </button>
            )}
          </div>
          {team.length ? (
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 list-none p-0 m-0">
              {team.map(person => (
                <li
                  key={person.id}
                  className="p-5 rounded-xl border bg-[#fffdf8] premium-card-glow"
                  style={{ borderColor: '#e4ddd0', borderLeft: `4px solid ${GOLD}` }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <strong className="text-lg block" style={{ fontFamily: headingFont, color: FOREST }}>
                      {person.name}
                    </strong>
                    {person.category && (
                      <span className="cat-badge">{person.category}</span>
                    )}
                  </div>
                  <p className="text-sm font-semibold mt-0.5" style={{ color: '#8f6b2f' }}>{person.role}</p>
                  {person.bio && (
                    <p className="text-xs mt-2 leading-relaxed" style={{ color: '#5f5a4f' }}>{person.bio}</p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div
              className="p-8 rounded-2xl text-center"
              style={{ border: '1px solid #dfd7c7', backgroundColor: '#fffdf8' }}
            >
              <p className="text-sm mb-4" style={{ color: '#5f5a4f' }}>
                The ABESEC Eco Club directory hasn’t been published yet.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigateTo('events')}
                  className="px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: FOREST, color: IVORY }}
                >
                  Browse Events →
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('achievements')}
                  className="px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer"
                  style={{ borderColor: FOREST, color: FOREST }}
                >
                  Explore Achievements →
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* ═══════ CUSTOMIZE ABESEC CAMPUS COVER MODAL ═══════ */}
      {coverModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Customize About campus cover"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
          style={{ backgroundColor: 'rgba(15, 22, 18, 0.78)' }}
          onClick={e => {
            if (e.target === e.currentTarget) setCoverModalOpen(false)
          }}
        >
          <div
            className="w-full max-w-xl rounded-2xl p-6 sm:p-7 relative shadow-2xl page-enter my-auto"
            style={{ backgroundColor: IVORY, border: '1px solid #d5ccb9' }}
          >
            <button
              type="button"
              onClick={() => setCoverModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center border border-stone-300 bg-white cursor-pointer"
              aria-label="Close campus cover settings"
            >
              ✕
            </button>

            <p className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: OLIVE }}>
              ABESEC Ghaziabad · Campus Backdrop
            </p>
            <h2 className="text-2xl mt-1" style={{ fontFamily: headingFont, color: FOREST }}>
              Choose About Cover Photo
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-4">
              {campusPresets.map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="text-left rounded-xl overflow-hidden border transition-all cursor-pointer bg-white hover:shadow-md"
                  style={{
                    borderColor: activeCoverUrl === preset.url ? FOREST : '#d8cebd',
                    boxShadow: activeCoverUrl === preset.url ? `0 0 0 2px ${FOREST}` : undefined,
                  }}
                >
                  <img src={preset.url} alt={preset.label} className="w-full h-24 object-cover" />
                  <div className="p-2.5">
                    <span className="text-xs font-bold block" style={{ color: FOREST }}>{preset.label}</span>
                    <span className="text-[11px]" style={{ color: '#6b6558' }}>Official ABESEC Ghaziabad</span>
                  </div>
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveCustomCover} className="space-y-3 pt-3 border-t border-stone-300">
              <DualMediaInput
                label="Or Use Your Own Photo (Link or Upload)"
                value={draftUrl}
                onChange={setDraftUrl}
                kind="image"
                accept="image/*"
                placeholder="Paste ABESEC campus photo URL or upload/drop file"
                canUploadBackend={canUploadBackend}
              />
              <label className="block space-y-1">
                <span className="text-xs font-semibold" style={{ color: FOREST }}>Cover Caption</span>
                <input
                  type="text"
                  value={draftCaption}
                  onChange={e => setDraftCaption(e.target.value)}
                  placeholder="ABES Engineering College · Ghaziabad"
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                  style={{ borderColor: `${OLIVE}66` }}
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetToOfficialDefault}
                  className="text-xs font-semibold underline underline-offset-4 cursor-pointer"
                  style={{ color: '#6b6558' }}
                >
                  Reset Default
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCoverModalOpen(false)}
                    className="px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer bg-white"
                    style={{ borderColor: OLIVE, color: FOREST }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: FOREST, color: IVORY }}
                  >
                    Apply Cover
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
