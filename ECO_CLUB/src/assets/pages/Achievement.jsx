import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AchievePlateCharter,
  AchievePlateLegacy,
  AchievePlateTrophy,
  ImpactVectorIcon,
} from '../components/AchievementArtwork'
import AchievementComposerModal from '../components/AchievementComposerModal'
import { api, getHashParts, navigateTo } from '../data/api'
import {
  filterByCategory,
  filterByEvent,
  filterByYear,
  getYears,
  searchItems,
} from '../data/achievements'
import { showToast } from '../data/toast'

const FOREST = '#214E34'
const IVORY = '#F8F7F2'
const OLIVE = '#8A9A5B'
const GOLD = '#C5A46D'

const headingFont = '"DM Serif Text", Georgia, serif'
const bodyFont = '"DM Sans", "Segoe UI", sans-serif'

const safe = arr => (Array.isArray(arr) ? arr : [])

const categoryPalette = {
  environmental: '#214E34',
  sustainability: '#3d6b4e',
  community: '#6a7d44',
  innovation: '#9c7d45',
  education: '#4f6d7a',
  leadership: '#8a5a36',
}

function getCategoryColor(cat = '') {
  return categoryPalette[cat.toLowerCase()] || OLIVE
}

function estimateReadTime(text = '') {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 180))
}

function isPdfSource(url = '') {
  const lower = String(url).toLowerCase()
  return lower.endsWith('.pdf') || lower.startsWith('data:application/pdf')
}

function MemberAvatarInner({ name, photoUrl }) {
  const [broken, setBroken] = useState(false)
  if (!photoUrl || broken) {
    return (
      <div className="hall-initials" aria-hidden="true">
        {(name || '?').trim().charAt(0).toUpperCase()}
      </div>
    )
  }
  return <img src={photoUrl} alt={name} loading="lazy" onError={() => setBroken(true)} />
}

function MemberAvatar(props) {
  return <MemberAvatarInner key={props.photoUrl || 'none'} {...props} />
}

function EmptyState({ title, message, actionLabel, onAction }) {
  return (
    <div
      className="text-center py-12 px-6 rounded-2xl"
      style={{ border: '1px solid #dfd7c7', backgroundColor: '#fffdf8' }}
    >
      <div
        className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4"
        style={{ backgroundColor: '#f2ede0', color: FOREST }}
        aria-hidden="true"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M8 4h8v5a4 4 0 01-8 0V4z" />
          <path d="M6 5H4a2 2 0 000 4h2M18 5h2a2 2 0 010 4h-2M12 13v5M8 21h8" />
        </svg>
      </div>
      <h3 className="text-2xl mb-2" style={{ fontFamily: headingFont, color: FOREST }}>{title}</h3>
      <p className="text-sm max-w-md mx-auto mb-5 leading-relaxed" style={{ color: '#5f5a4f' }}>{message}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
          style={{ backgroundColor: FOREST, color: IVORY }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}

export default function Achievement({
  achievements = [],
  achieveData,
  events = [],
  loading = false,
  apiError = '',
  onRetry,
  currentUser = null,
  backendAvailable = true,
  onAddLocalAchievement,
  onRemoveLocalAchievement,
  refreshAll,
}) {
  const canManageBackend = Boolean(
    currentUser && backendAvailable && (currentUser.role === 'admin' || currentUser.role === 'editor')
  )

  const impactStats = useMemo(() => safe(achieveData?.impactStats), [achieveData?.impactStats])

  const awards = useMemo(() => {
    const dbAwards = safe(achieveData?.awards)
    if (!achievements.length) return dbAwards
    const ids = new Set(dbAwards.map(a => a.id))
    const legacy = achievements
      .filter(a => !ids.has(a.id))
      .map(a => ({ ...a, category: a.category || 'environmental', status: 'published' }))
    return [...dbAwards, ...legacy]
  }, [achieveData?.awards, achievements])

  const certificates = useMemo(() => safe(achieveData?.certificates), [achieveData?.certificates])
  const timeline = useMemo(() => safe(achieveData?.timeline), [achieveData?.timeline])
  const hallOfFame = useMemo(() => safe(achieveData?.hallOfFame), [achieveData?.hallOfFame])
  const stories = useMemo(() => safe(achieveData?.stories), [achieveData?.stories])

  // Filters
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedYear, setSelectedYear] = useState('')
  const [selectedEvent, setSelectedEvent] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [timelineSort, setTimelineSort] = useState('asc')

  // Interactive modals & composer state
  const [detailAward, setDetailAward] = useState(null)
  const [previewCert, setPreviewCert] = useState(null)
  const [certNotice, setCertNotice] = useState('')
  const [activeTimelineId, setActiveTimelineId] = useState('')
  const [expandedStories, setExpandedStories] = useState({})
  const [composerKind, setComposerKind] = useState(null)

  const counterRef = useRef(null)
  const awardsRef = useRef(null)
  const certsRef = useRef(null)
  const timelineRef = useRef(null)
  const hallRef = useRef(null)
  const storiesRef = useRef(null)

  const [countersVisible, setCountersVisible] = useState(() =>
    typeof IntersectionObserver === 'undefined' ||
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  )
  const [counterValues, setCounterValues] = useState({})

  useEffect(() => {
    function syncFromHash() {
      const { route, params } = getHashParts()
      if (route !== 'achievements') return
      setSelectedEvent(params.get('event') || '')
      setSelectedYear(params.get('year') || '')
      setSelectedCategory(params.get('category') || 'All')
    }
    syncFromHash()
    window.addEventListener('hashchange', syncFromHash)
    return () => window.removeEventListener('hashchange', syncFromHash)
  }, [])

  useEffect(() => {
    const { route, params } = getHashParts()
    if (route !== 'achievements') return
    const targetAwardId = params.get('award')
    const targetCertId = params.get('cert')
    if (!targetAwardId && !targetCertId) return
    const frame = requestAnimationFrame(() => {
      if (targetAwardId) {
        const match = awards.find(a => a.id === targetAwardId)
        if (match) setDetailAward(match)
      }
      if (targetCertId) {
        const match = certificates.find(c => c.id === targetCertId)
        if (match) setPreviewCert(match)
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [awards, certificates])

  useEffect(() => {
    if (loading) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || typeof IntersectionObserver === 'undefined') {
      return
    }
    const sections = Array.from(document.querySelectorAll('.module-page section'))
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.05, rootMargin: '0px 0px -20px 0px' }
    )
    sections.forEach(el => {
      const rect = el.getBoundingClientRect()
      if (rect.top < window.innerHeight * 0.95) {
        el.classList.add('reveal-section', 'revealed')
      } else {
        el.classList.add('reveal-section')
        observer.observe(el)
      }
    })
    const safetyTimer = window.setTimeout(() => {
      sections.forEach(el => el.classList.add('revealed'))
    }, 1200)
    return () => {
      observer.disconnect()
      window.clearTimeout(safetyTimer)
    }
  }, [loading])

  useEffect(() => {
    const el = counterRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setCountersVisible(true)
      },
      { threshold: 0.15 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!countersVisible || impactStats.length === 0) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    if (reduced) return

    let rafId = 0
    const duration = 1400
    const startTime = performance.now()
    const targets = impactStats.map(s => ({ id: s.id, value: Number(s.value) || 0 }))

    const animate = now => {
      const progress = Math.min((now - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      const next = {}
      for (const item of targets) {
        next[item.id] = Math.round(item.value * eased)
      }
      setCounterValues(next)
      if (progress < 1) rafId = requestAnimationFrame(animate)
    }
    rafId = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(rafId)
  }, [countersVisible, impactStats])

  useEffect(() => {
    if (!previewCert && !detailAward && !composerKind) return
    const handler = e => {
      if (e.key === 'Escape') {
        setPreviewCert(null)
        setDetailAward(null)
        setComposerKind(null)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [previewCert, detailAward, composerKind])

  useEffect(() => {
    document.body.style.overflow = previewCert || detailAward || composerKind ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [previewCert, detailAward, composerKind])

  const populatedCategories = useMemo(() => {
    const found = new Set()
    ;[...awards, ...timeline, ...stories].forEach(item => {
      if (item?.category) found.add(String(item.category).toLowerCase())
    })
    return [...found].sort()
  }, [awards, timeline, stories])

  const years = useMemo(
    () => getYears([...awards, ...certificates, ...timeline, ...hallOfFame, ...stories, ...impactStats]),
    [awards, certificates, timeline, hallOfFame, stories, impactStats]
  )

  const linkedEvents = useMemo(() => {
    const ids = new Set([...awards, ...certificates, ...timeline, ...stories].map(i => i.eventId).filter(Boolean))
    return events.filter(ev => ids.has(ev.id))
  }, [events, awards, certificates, timeline, stories])

  const filteredImpactStats = useMemo(() => {
    let result = impactStats
    if (selectedYear) result = filterByYear(result, selectedYear)
    if (searchQuery) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(
        s =>
          (s.label || '').toLowerCase().includes(q) ||
          (s.description || '').toLowerCase().includes(q) ||
          (s.unit || '').toLowerCase().includes(q)
      )
    }
    return result
  }, [impactStats, selectedYear, searchQuery])

  const applyFilters = useCallback(
    items => {
      let result = items
      if (selectedCategory && selectedCategory !== 'All') {
        result = filterByCategory(result, selectedCategory)
      }
      if (selectedYear) {
        result = filterByYear(result, selectedYear)
      }
      if (selectedEvent) {
        result = filterByEvent(result, selectedEvent)
      }
      if (searchQuery) {
        result = searchItems(result, searchQuery)
      }
      return result
    },
    [selectedCategory, selectedYear, selectedEvent, searchQuery]
  )

  const filteredAwards = useMemo(() => applyFilters(awards), [applyFilters, awards])
  const filteredTimeline = useMemo(() => {
    const items = applyFilters(timeline)
    return [...items].sort((a, b) => {
      const da = a.date ? new Date(a.date).getTime() : new Date(a.year || 0, 0).getTime()
      const db = b.date ? new Date(b.date).getTime() : new Date(b.year || 0, 0).getTime()
      return timelineSort === 'asc' ? da - db : db - da
    })
  }, [applyFilters, timeline, timelineSort])

  const filteredStories = useMemo(() => applyFilters(stories), [applyFilters, stories])

  const filteredCertificates = useMemo(() => {
    let result = certificates
    if (selectedYear) result = filterByYear(result, selectedYear)
    if (selectedEvent) result = filterByEvent(result, selectedEvent)
    if (searchQuery) result = searchItems(result, searchQuery)
    return result
  }, [certificates, selectedYear, selectedEvent, searchQuery])

  const filteredHallOfFame = useMemo(() => {
    let result = hallOfFame
    if (selectedYear) result = filterByYear(result, selectedYear)
    if (searchQuery) result = searchItems(result, searchQuery)
    return result
  }, [hallOfFame, selectedYear, searchQuery])

  async function handleDeleteItem(bucket, item) {
    if (!item?.id) return
    if (item.localOnly) {
      onRemoveLocalAchievement?.(bucket, item.id)
      showToast('Removed from achievements archive.')
      return
    }
    if (!canManageBackend) return
    try {
      if (bucket === 'impactStats') await api.deleteStat(item.id)
      else if (bucket === 'awards') await api.deleteAward(item.id)
      else if (bucket === 'certificates') await api.deleteCertificate(item.id)
      else if (bucket === 'timeline') await api.deleteTimeline(item.id)
      else if (bucket === 'hallOfFame') await api.deleteHallOfFame(item.id)
      else if (bucket === 'stories') await api.deleteStory(item.id)
      await refreshAll?.()
      showToast('Achievement item removed.')
    } catch (err) {
      showToast(err.message || 'Could not remove item.', 'error')
    }
  }

  async function handleCertificateDownload(cert) {
    setCertNotice('')
    if (cert.localOnly) {
      if (cert.allowDownload === false || cert.downloadPolicy === 'restricted') {
        setCertNotice('Download is restricted for this certificate.')
        showToast('Download is restricted for this certificate.', 'error')
        return
      }
      const target = cert.downloadUrl || cert.imageUrl
      if (!target) {
        showToast('No file or URL attached to this certificate.', 'info')
        return
      }
      const link = document.createElement('a')
      link.href = target
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.download = (cert.title || 'certificate').replace(/[^\w.-]+/g, '_')
      document.body.appendChild(link)
      link.click()
      link.remove()
      showToast(`Downloading "${cert.title}"`)
      return
    }

    try {
      const result = await api.checkCertificateDownload(cert.id)
      const link = document.createElement('a')
      link.href = result.url
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.download = (cert.title || 'certificate').replace(/[^\w.-]+/g, '_')
      document.body.appendChild(link)
      link.click()
      link.remove()
      showToast(`Downloading "${cert.title}"`)
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        setCertNotice(err.message)
        showToast(err.message, 'error')
      } else if (cert.allowDownload !== false && cert.downloadPolicy !== 'restricted') {
        const target = cert.downloadUrl || cert.imageUrl
        if (target) {
          window.open(target, '_blank', 'noopener,noreferrer')
          showToast(`Opening "${cert.title}"`)
        }
      } else {
        setCertNotice('Download is restricted for this certificate.')
        showToast('Download is restricted for this certificate.', 'error')
      }
    }
  }

  function handleCopyCitation(award) {
    const shareUrl = `${window.location.origin}${window.location.pathname}#achievements?award=${encodeURIComponent(award?.id || '')}`
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(`${award?.title || 'Achievement'} — Eco Club (${shareUrl})`).then(
        () => showToast('Citation link copied to clipboard.'),
        () => showToast('Clipboard unavailable.', 'info')
      )
    }
  }

  function clearFilters() {
    setSelectedCategory('All')
    setSelectedYear('')
    setSelectedEvent('')
    setSearchQuery('')
    navigateTo('achievements')
  }

  const totalCount =
    impactStats.length +
    awards.length +
    certificates.length +
    timeline.length +
    hallOfFame.length +
    stories.length

  const hasFilters = Boolean(selectedCategory !== 'All' || selectedYear || selectedEvent || searchQuery)
  const featuredStories = filteredStories.filter(s => s.featured)
  const regularStories = filteredStories.filter(s => !s.featured)

  const jumpSections = [
    filteredImpactStats.length > 0 && { label: 'Impact', count: filteredImpactStats.length, targetId: 'impact-section' },
    filteredAwards.length > 0 && { label: 'Awards', count: filteredAwards.length, targetId: 'awards-section' },
    filteredCertificates.length > 0 && { label: 'Certificates', count: filteredCertificates.length, targetId: 'certs-section' },
    filteredTimeline.length > 0 && { label: 'Timeline', count: filteredTimeline.length, targetId: 'timeline-section' },
    filteredHallOfFame.length > 0 && { label: 'Hall of Fame', count: filteredHallOfFame.length, targetId: 'hall-section' },
    filteredStories.length > 0 && { label: 'Stories', count: filteredStories.length, targetId: 'stories-section' },
  ].filter(Boolean)

  // Dynamically promote user-added images (story covers, certificates, member portraits) into the Hero collage,
  // while keeping distinct bespoke botanical plates when empty.
  const heroPlates = useMemo(() => {
    const dynamic = []
    stories.forEach(s => {
      if (s?.imageUrl) dynamic.push({ imageUrl: s.imageUrl, tag: 'Story', caption: s.title, targetId: 'stories-section' })
    })
    certificates.forEach(c => {
      if (c?.imageUrl && !isPdfSource(c.imageUrl)) {
        dynamic.push({ imageUrl: c.imageUrl, tag: 'Certificate', caption: c.title, cert: c })
      }
    })
    hallOfFame.forEach(h => {
      if (h?.photoUrl) dynamic.push({ imageUrl: h.photoUrl, tag: 'Honoree', caption: h.name, targetId: 'hall-section' })
    })

    const defaults = [
      { Plate: AchievePlateTrophy, tag: 'Honors', caption: 'Recognitions & Awards', actionLabel: '+ Award', defaultKind: 'award' },
      { Plate: AchievePlateCharter, tag: 'Verified', caption: 'Accredited Certificates', actionLabel: '+ Cert', defaultKind: 'certificate' },
      { Plate: AchievePlateLegacy, tag: 'Stewardship', caption: 'Ecosystem Outcomes', actionLabel: '+ Metric', defaultKind: 'stat' },
    ]
    return [0, 1, 2].map(idx => (dynamic[idx] ? { ...dynamic[idx], isPhoto: true } : defaults[idx]))
  }, [stories, certificates, hallOfFame])

  function handleHeroTileClick(tile) {
    if (!tile.isPhoto) {
      setComposerKind(tile.defaultKind)
      return
    }
    if (tile.cert) {
      setPreviewCert(tile.cert)
    } else if (tile.targetId) {
      document.getElementById(tile.targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const studioCards = [
    {
      kind: 'award',
      title: 'Add Award & Honor',
      desc: 'Record competitions won, sustainability citations, outcome badges & linked events.',
      badge: 'Honors & Citations',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M8 4h8v5a4 4 0 01-8 0V4z" />
          <path d="M6 5H4a2 2 0 000 4h2M18 5h2a2 2 0 010 4h-2M12 13v5M8 21h8" />
        </svg>
      ),
    },
    {
      kind: 'stat',
      title: 'Log Impact Metric',
      desc: 'Publish animated circular KPI rings for saplings planted, water saved, or waste diverted.',
      badge: 'Animated KPI Counter',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      ),
    },
    {
      kind: 'certificate',
      title: 'Upload Certificate',
      desc: 'Attach accredited certificate images or PDFs by pasting a link or dropping files.',
      badge: 'Link + File / PDF',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="2.5" />
          <path d="M8 9h8M8 13h5M15 14l2 2 3-3" />
        </svg>
      ),
    },
    {
      kind: 'timeline',
      title: 'Log Timeline Milestone',
      desc: 'Plot dated campus breakthroughs along an expandable chronological spine.',
      badge: 'Chronological Archive',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M12 3v18" />
          <circle cx="12" cy="7" r="2.2" />
          <circle cx="12" cy="17" r="2.2" />
          <path d="M15 7h5M4 17h5" />
        </svg>
      ),
    },
    {
      kind: 'hall',
      title: 'Induct Hall of Fame',
      desc: 'Celebrate dedicated student stewards & mentors with portraits via link or upload.',
      badge: 'Portrait Link + File',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 20a7 7 0 0114 0" />
        </svg>
      ),
    },
    {
      kind: 'story',
      title: 'Publish Success Story',
      desc: 'Share illustrated restoration narratives with cover image links or uploads.',
      badge: 'Cover Link + File',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M4 5.5A2.5 2.5 0 016.5 3H20v17H6.5A2.5 2.5 0 004 22z" />
          <path d="M8 7h8M8 11h8M8 15h5" />
        </svg>
      ),
    },
  ]

  return (
    <div className="module-page" style={{ backgroundColor: IVORY, fontFamily: bodyFont, minHeight: '100%' }}>
      {/* ═══════ 1. SPLIT HONOR WALL HERO SECTION ═══════ */}
      <header className="module-hero">
        <div className="shell grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          <div className="lg:col-span-6 text-left">
            <p className="module-hero-eyebrow">Impact · Recognition · Legacy</p>
            <h1>
              Our <em>achievements.</em>
            </h1>
            <p className="hero-sub">
              Documented environmental outcomes, awards, verified certificates, and the members driving lasting change across campus.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 mt-6">
              <button
                type="button"
                onClick={() => setComposerKind('award')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-transform hover:scale-[1.02] shadow-sm"
                style={{ backgroundColor: FOREST, color: IVORY }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add Award
              </button>
              <button
                type="button"
                onClick={() => setComposerKind('stat')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors hover:bg-[#ebe4d4]"
                style={{ borderColor: '#c8bea9', color: FOREST, backgroundColor: '#fffdf8' }}
              >
                + Impact Stat
              </button>
              <button
                type="button"
                onClick={() => setComposerKind('certificate')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors hover:bg-[#ebe4d4]"
                style={{ borderColor: '#c8bea9', color: FOREST, backgroundColor: '#fffdf8' }}
              >
                + Certificate
              </button>
              <button
                type="button"
                onClick={() => navigateTo('gallery')}
                className="px-4 py-2.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors hover:bg-[#ebe4d4]"
                style={{ borderColor: '#dcd3c1', color: '#4d4a40', backgroundColor: 'transparent' }}
              >
                Explore Gallery →
              </button>
              {totalCount > 0 && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors hover:bg-[#ebe4d4]"
                  style={{ borderColor: '#dcd3c1', color: FOREST, backgroundColor: '#fffdf8' }}
                >
                  Print Report
                </button>
              )}
            </div>

            {totalCount > 0 && (
              <div className="flex flex-wrap gap-4 mt-6 pt-4 border-t border-[#dcd3c1] text-xs font-semibold" style={{ color: '#5b5549' }}>
                {impactStats.length > 0 && <span>{impactStats.length} Impact Metric{impactStats.length === 1 ? '' : 's'}</span>}
                {awards.length > 0 && <span>{awards.length} Award{awards.length === 1 ? '' : 's'}</span>}
                {certificates.length > 0 && <span>{certificates.length} Certificate{certificates.length === 1 ? '' : 's'}</span>}
                {hallOfFame.length > 0 && <span>{hallOfFame.length} Honoree{hallOfFame.length === 1 ? '' : 's'}</span>}
                {stories.length > 0 && <span>{stories.length} Stor{stories.length === 1 ? 'y' : 'ies'}</span>}
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            <div className="hero-bento-grid" aria-label="Eco Club recognition plates and visual highlights">
              {heroPlates.map((tile, idx) => {
                const tileClass =
                  idx === 0 ? 'hero-bento-tile hero-bento-lead' : idx === 1 ? 'hero-bento-tile hero-bento-sub-top' : 'hero-bento-tile hero-bento-sub-bottom'
                const PlateComp = tile.Plate
                return (
                  <div key={`${tile.caption}-${idx}`} className={tileClass}>
                    {tile.isPhoto ? (
                      <button
                        type="button"
                        onClick={() => handleHeroTileClick(tile)}
                        className="w-full h-full block p-0 border-0 bg-transparent cursor-pointer"
                        aria-label={`Open ${tile.caption}`}
                      >
                        <img src={tile.imageUrl} alt={tile.caption} className="w-full h-full object-cover" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleHeroTileClick(tile)}
                        className="w-full h-full block p-0 border-0 bg-transparent cursor-pointer"
                        aria-label={`${tile.caption} — click to add`}
                      >
                        <PlateComp />
                      </button>
                    )}
                    {idx === 0 && <span className="hero-bento-tag">{tile.tag}</span>}
                    <div className="hero-bento-caption">
                      <span className="truncate">{tile.caption}</span>
                      <button
                        type="button"
                        onClick={() => handleHeroTileClick(tile)}
                        className="underline underline-offset-2 flex-none cursor-pointer"
                        style={{ color: FOREST }}
                      >
                        {tile.isPhoto ? 'View ↗' : tile.actionLabel}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </header>

      {/* ═══════ 2. WORKING-ONLY FILTER BAR + QUICK COMPOSER ═══════ */}
      {totalCount > 0 && (
        <div className="sticky top-0 z-30 py-3.5 px-4 glass-filter-bar">
          <div className="shell space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                <input
                  type="search"
                  aria-label="Search achievements"
                  placeholder="Search awards, members, stories..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="filter-search"
                />

                {years.length > 0 && (
                  <select
                    aria-label="Filter by year"
                    value={selectedYear}
                    onChange={e => setSelectedYear(e.target.value)}
                    className="filter-select cursor-pointer"
                  >
                    <option value="">All Years</option>
                    {years.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                )}

                {linkedEvents.length > 0 && (
                  <select
                    aria-label="Filter by event"
                    value={selectedEvent}
                    onChange={e => setSelectedEvent(e.target.value)}
                    className="filter-select cursor-pointer max-w-[13rem]"
                  >
                    <option value="">All Events</option>
                    {linkedEvents.map(ev => (
                      <option key={ev.id} value={ev.id}>{ev.title}</option>
                    ))}
                  </select>
                )}

                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-9 px-3.5 rounded-full text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: GOLD, color: '#1b271e' }}
                  >
                    Reset
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setComposerKind('award')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-transform hover:scale-[1.02]"
                style={{ backgroundColor: FOREST, color: IVORY }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add Milestone
              </button>
            </div>

            {(populatedCategories.length > 1 || jumpSections.length > 1) && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                {populatedCategories.length > 1 && (
                  <div className="flex gap-1.5 overflow-x-auto pb-0.5" role="group" aria-label="Filter achievements by category">
                    {['All', ...populatedCategories].map(cat => {
                      const active = selectedCategory.toLowerCase() === cat.toLowerCase()
                      return (
                        <button
                          key={cat}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedCategory(cat)}
                          className="filter-pill whitespace-nowrap"
                        >
                          {cat}
                        </button>
                      )
                    })}
                  </div>
                )}

                {jumpSections.length > 1 && (
                  <div className="section-jump-bar" aria-label="Jump to achievements section">
                    {jumpSections.map(sec => (
                      <button
                        key={sec.label}
                        type="button"
                        className="jump-chip"
                        onClick={() => document.getElementById(sec.targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                      >
                        {sec.label} <span className="chip-count">{sec.count}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════ MAIN CONTENT ═══════ */}
      <div className="page-content space-y-14">
        {apiError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border"
            style={{ backgroundColor: '#fef6ee', borderColor: '#d9a47c', color: '#6b3316' }}
          >
            <span>{apiError}</span>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: '#6b3316', color: '#fff' }}
              >
                Retry
              </button>
            )}
          </div>
        )}

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true" aria-label="Loading achievements">
            {[1, 2, 3, 4, 5, 6].map(n => (
              <div key={n} className="h-44 shimmer-skeleton" />
            ))}
          </div>
        )}

        {/* Interactive 6-Card Direct Recognition Studio when empty */}
        {!loading && totalCount === 0 && (
          <section
            aria-labelledby="achieve-studio-heading"
            className="rounded-3xl p-6 sm:p-8"
            style={{ border: '1px solid #dfd7c7', backgroundColor: '#fffdf8' }}
          >
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div className="max-w-2xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: OLIVE }}>
                  Direct Recognition Studio
                </p>
                <h2
                  id="achieve-studio-heading"
                  className="text-2xl sm:text-3xl font-bold mt-1.5"
                  style={{ fontFamily: headingFont, color: FOREST }}
                >
                  Document environmental outcomes &amp; honors
                </h2>
                <p className="text-sm mt-2 leading-relaxed" style={{ color: '#5b5549' }}>
                  Add awards, quantified KPI rings, downloadable certificates (image or PDF links &amp; uploads), timeline milestones, Hall of Fame members, and success stories right here.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('events')}
                className="px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer transition-colors hover:bg-[#ebe4d4]"
                style={{ borderColor: '#cfc6b4', color: FOREST, backgroundColor: IVORY }}
              >
                View Club Events →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {studioCards.map(card => (
                <button
                  key={card.kind}
                  type="button"
                  onClick={() => setComposerKind(card.kind)}
                  className="studio-starter-card flex flex-col justify-between group"
                >
                  <div>
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center mb-3.5"
                      style={{ backgroundColor: '#eef3ea', color: FOREST }}
                    >
                      {card.icon}
                    </div>
                    <h3 className="text-base font-bold" style={{ fontFamily: headingFont, color: FOREST }}>
                      {card.title}
                    </h3>
                    <p className="text-xs mt-1.5 leading-relaxed" style={{ color: '#5f5a4f' }}>
                      {card.desc}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-[#ece4d5]">
                    <span className="text-[11px] font-semibold" style={{ color: OLIVE }}>
                      {card.badge}
                    </span>
                    <span className="text-xs font-bold transition-transform group-hover:translate-x-0.5" style={{ color: FOREST }}>
                      Open +
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {!loading && totalCount > 0 && (
          <>
            {/* Executive Summary Ledger */}
            <section aria-label="Achievements archive summary" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {[
                { label: 'Quantified Outcomes', count: impactStats.length, sub: 'Tracked KPI counters', action: () => setComposerKind('stat') },
                { label: 'Awards & Citations', count: awards.length, sub: 'Recognized honors', action: () => setComposerKind('award') },
                { label: 'Certificates & Docs', count: certificates.length, sub: 'Verified credentials', action: () => setComposerKind('certificate') },
                { label: 'Legacy & Stories', count: timeline.length + hallOfFame.length + stories.length, sub: 'Timeline, people & tales', action: () => setComposerKind('story') },
              ].map(kpi => (
                <div
                  key={kpi.label}
                  className="rounded-2xl p-4 sm:p-5 border flex flex-col justify-between"
                  style={{ borderColor: '#dfd6c6', backgroundColor: '#fffdf8' }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: '#6b6558' }}>
                      {kpi.label}
                    </span>
                    <button
                      type="button"
                      onClick={kpi.action}
                      className="text-[11px] font-bold px-2 py-0.5 rounded-full border cursor-pointer transition-colors hover:bg-[#eef3ea]"
                      style={{ borderColor: '#d4cab6', color: FOREST }}
                    >
                      + Add
                    </button>
                  </div>
                  <div className="mt-2">
                    <div className="text-3xl font-normal tabular-nums" style={{ fontFamily: headingFont, color: FOREST }}>
                      {kpi.count}
                    </div>
                    <p className="text-[11px] mt-0.5" style={{ color: OLIVE }}>{kpi.sub}</p>
                  </div>
                </div>
              ))}
            </section>

            {hasFilters && jumpSections.length === 0 && (
              <EmptyState
                title="No matching achievements found"
                message="Try clearing category, year, event, or search filters."
                actionLabel="Reset All Filters"
                onAction={clearFilters}
              />
            )}

            {/* ═══════ 3. ENVIRONMENTAL IMPACT COUNTERS ═══════ */}
            {filteredImpactStats.length > 0 && (
              <section id="impact-section" ref={counterRef} aria-labelledby="impact-heading">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <h2 id="impact-heading" className="section-title mb-0">
                    Environmental <span className="gold-accent">Impact</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setComposerKind('stat')}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                    style={{ borderColor: '#cfc6b4', color: FOREST, backgroundColor: '#fffdf8' }}
                  >
                    + Add Metric
                  </button>
                </div>
                <div className="impact-grid">
                  {filteredImpactStats.map(stat => {
                    const targetVal = Number(stat.value || 0)
                    const displayVal = counterValues[stat.id] ?? (countersVisible ? targetVal : 0)
                    const ringRatio = targetVal > 0 ? Math.min(displayVal / targetVal, 1) : 1
                    const dashOffset = 251.3 - 251.3 * ringRatio
                    return (
                      <article key={stat.id} className="impact-card premium-card-glow group">
                        {(stat.localOnly || canManageBackend) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteItem('impactStats', stat)}
                            className="gallery-remove-btn top-2.5 right-2.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                            aria-label={`Remove metric: ${stat.label}`}
                            title="Remove metric"
                          >
                            ×
                          </button>
                        )}
                        <div className="impact-ring-wrap" aria-hidden="true">
                          <svg viewBox="0 0 88 88">
                            <circle className="impact-ring-bg" cx="44" cy="44" r="40" />
                            <circle
                              className="impact-ring-progress"
                              cx="44"
                              cy="44"
                              r="40"
                              style={{
                                strokeDasharray: '251.3',
                                strokeDashoffset: countersVisible ? String(dashOffset) : '251.3',
                              }}
                            />
                          </svg>
                          <span className="ring-icon">
                            <ImpactVectorIcon icon={stat.icon} />
                          </span>
                        </div>
                        <div className="impact-value">{Number(displayVal).toLocaleString()}</div>
                        {stat.unit && <div className="impact-unit">{stat.unit}</div>}
                        <h3 className="impact-label font-semibold" style={{ color: FOREST }}>{stat.label}</h3>
                        {stat.description && (
                          <p className="text-xs mt-1.5" style={{ color: '#6b6558' }}>{stat.description}</p>
                        )}
                        {stat.year && (
                          <span className="inline-block mt-2 text-[11px] font-semibold" style={{ color: OLIVE }}>
                            {stat.year}
                          </span>
                        )}
                      </article>
                    )
                  })}
                </div>
              </section>
            )}

            {/* ═══════ 4. AWARDS & RECOGNITION SHOWCASE ═══════ */}
            {filteredAwards.length > 0 && (
              <section id="awards-section" ref={awardsRef} aria-labelledby="awards-heading">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <h2 id="awards-heading" className="section-title mb-0">
                    Awards &amp; <span className="gold-accent">Recognition</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setComposerKind('award')}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                    style={{ borderColor: '#cfc6b4', color: FOREST, backgroundColor: '#fffdf8' }}
                  >
                    + Add Award
                  </button>
                </div>
                {(() => {
                  const counts = {}
                  filteredAwards.forEach(a => {
                    const k = (a.category || 'other').toLowerCase()
                    counts[k] = (counts[k] || 0) + 1
                  })
                  const entries = Object.entries(counts)
                  if (entries.length < 2) return null
                  return (
                    <div className="mb-6 p-4 rounded-xl border bg-[#fffdf8]" style={{ borderColor: '#e4ddd0' }}>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-bold uppercase tracking-wider" style={{ color: FOREST }}>
                          Category Breakdown ({filteredAwards.length})
                        </span>
                        <div className="flex flex-wrap gap-3 text-[11px] font-semibold">
                          {entries.map(([cat, count]) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setSelectedCategory(cat)}
                              className="flex items-center gap-1.5 capitalize cursor-pointer"
                              style={{ color: '#474236' }}
                            >
                              <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: getCategoryColor(cat) }} />
                              {cat} ({count})
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden flex" style={{ backgroundColor: '#ebe5d7' }} aria-hidden="true">
                        {entries.map(([cat, count]) => (
                          <div
                            key={cat}
                            style={{
                              width: `${(count / filteredAwards.length) * 100}%`,
                              backgroundColor: getCategoryColor(cat),
                            }}
                            title={`${cat}: ${count}`}
                          />
                        ))}
                      </div>
                    </div>
                  )
                })()}
                <div className="award-grid pt-2">
                  {filteredAwards.map(award => (
                    <article key={award.id} className="award-card medal-card premium-card-glow flex flex-col justify-between group">
                      <div>
                        <span className="award-medal" aria-hidden="true">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M8 4h8v5a4 4 0 01-8 0V4z" />
                            <path d="M6 5H4a2 2 0 000 4h2M18 5h2a2 2 0 010 4h-2M12 13v5M8 21h8" />
                          </svg>
                        </span>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pr-10">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {award.year && <span className="year-badge">{award.year}</span>}
                            {award.category && (
                              <span
                                className="cat-badge"
                                style={{
                                  backgroundColor: `${getCategoryColor(award.category)}18`,
                                  color: getCategoryColor(award.category),
                                }}
                              >
                                {award.category}
                              </span>
                            )}
                            {award.featured && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold" style={{ backgroundColor: GOLD, color: '#1b271e' }}>
                                Featured
                              </span>
                            )}
                          </div>
                          {award.status === 'draft' && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                              Draft
                            </span>
                          )}
                        </div>
                        <h3>{award.title}</h3>
                        {award.organization && <p className="award-org">{award.organization}</p>}
                        {award.impactMetric && (
                          <p className="text-xs font-semibold mb-2 px-2.5 py-1 rounded-md inline-block" style={{ backgroundColor: IVORY, color: FOREST }}>
                            Outcome: {award.impactMetric}
                          </p>
                        )}
                        {award.description && <p className="award-desc">{award.description}</p>}
                      </div>

                      <div className="pt-4 mt-4 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setDetailAward(award)}
                            className="text-xs font-semibold underline underline-offset-4 cursor-pointer"
                            style={{ color: FOREST }}
                          >
                            View Details →
                          </button>
                          {(award.localOnly || canManageBackend) && (
                            <button
                              type="button"
                              onClick={() => handleDeleteItem('awards', award)}
                              className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        {award.eventId && (
                          <button
                            type="button"
                            onClick={() => navigateTo('events', { event: award.eventId })}
                            className="text-xs font-medium cursor-pointer"
                            style={{ color: OLIVE }}
                          >
                            {award.eventTitle || 'Related Event'} ↗
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* ═══════ 5. CERTIFICATES WITH PREVIEW & PERMITTED DOWNLOAD ═══════ */}
            {filteredCertificates.length > 0 && (
              <section id="certs-section" ref={certsRef} aria-labelledby="certificates-heading">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h2 id="certificates-heading" className="section-title mb-0">
                    Verified <span className="gold-accent">Certificates</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setComposerKind('certificate')}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                    style={{ borderColor: '#cfc6b4', color: FOREST, backgroundColor: '#fffdf8' }}
                  >
                    + Add Certificate
                  </button>
                </div>
                {certNotice && (
                  <div
                    role="status"
                    className="mb-5 p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-sm"
                    style={{ backgroundColor: '#fff8eb', borderColor: GOLD, color: '#5c4317' }}
                  >
                    <span>{certNotice}</span>
                    {!currentUser && (
                      <button
                        type="button"
                        onClick={() => navigateTo('admin')}
                        className="px-3 py-1 rounded-full text-xs font-semibold cursor-pointer"
                        style={{ backgroundColor: FOREST, color: IVORY }}
                      >
                        Sign In ↗
                      </button>
                    )}
                  </div>
                )}

                <div className="cert-grid">
                  {filteredCertificates.map(cert => {
                    const isPdf = isPdfSource(cert.downloadUrl || cert.imageUrl)
                    const recipient = cert.recipientName || cert.recipient
                    const policyLabel =
                      cert.downloadPolicy === 'restricted' || !cert.allowDownload
                        ? 'Preview only'
                        : cert.downloadPolicy === 'members'
                        ? 'Members download'
                        : 'Public download'

                    return (
                      <article key={cert.id} className="cert-card premium-cert flex flex-col justify-between relative group">
                        <div>
                          <div
                            className="cert-thumb relative cursor-pointer"
                            onClick={() => setPreviewCert(cert)}
                          >
                            {cert.imageUrl && !isPdfSource(cert.imageUrl) ? (
                              <img src={cert.imageUrl} alt={cert.title} loading="lazy" />
                            ) : (
                              <div className="w-full h-full relative">
                                <AchievePlateCharter />
                                <span
                                  className="absolute bottom-2.5 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                                  style={{ backgroundColor: 'rgba(255,255,255,0.9)', color: FOREST }}
                                >
                                  {isPdf ? 'PDF Certificate' : 'Accredited Record'}
                                </span>
                              </div>
                            )}
                            <span
                              className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[11px] font-semibold"
                              style={{ backgroundColor: 'rgba(33,78,52,0.92)', color: IVORY }}
                            >
                              {policyLabel}
                            </span>
                          </div>
                          {(cert.localOnly || canManageBackend) && (
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation()
                                handleDeleteItem('certificates', cert)
                              }}
                              className="gallery-remove-btn top-2 left-2 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                              aria-label={`Remove certificate: ${cert.title}`}
                              title="Remove certificate"
                            >
                              ×
                            </button>
                          )}
                          <div className="cert-body">
                            <h3>{cert.title}</h3>
                            {cert.issuedBy && <p>Issued by: {cert.issuedBy}</p>}
                            {recipient && <p>Recipient: {recipient}</p>}
                            {cert.year && <p className="font-semibold mt-1" style={{ color: '#9c7d45' }}>{cert.year}</p>}
                            {cert.description && <p className="mt-1">{cert.description}</p>}
                          </div>
                        </div>

                        <div className="px-4 pb-4">
                          <div className="cert-actions">
                            <button
                              type="button"
                              onClick={() => setPreviewCert(cert)}
                              className="cert-btn view flex-1"
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCertificateDownload(cert)}
                              className="cert-btn download flex-1"
                              disabled={!cert.allowDownload || cert.downloadPolicy === 'restricted'}
                              style={
                                !cert.allowDownload || cert.downloadPolicy === 'restricted'
                                  ? { opacity: 0.5, cursor: 'not-allowed' }
                                  : undefined
                              }
                            >
                              {!cert.allowDownload || cert.downloadPolicy === 'restricted' ? 'Restricted' : 'Download'}
                            </button>
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </section>
            )}

            {/* ═══════ 6. INTERACTIVE ACHIEVEMENT TIMELINE ═══════ */}
            {filteredTimeline.length > 0 && (
              <section id="timeline-section" ref={timelineRef} aria-labelledby="timeline-heading">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                  <h2 id="timeline-heading" className="section-title mb-0">
                    Interactive <span className="gold-accent">Timeline</span>
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setComposerKind('timeline')}
                      className="px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                      style={{ borderColor: '#cfc6b4', color: FOREST, backgroundColor: '#fffdf8' }}
                    >
                      + Add Milestone
                    </button>
                    {timeline.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setTimelineSort(s => (s === 'asc' ? 'desc' : 'asc'))}
                        className="px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                        style={{ borderColor: '#cfc6b4', color: FOREST, backgroundColor: '#fffdf8' }}
                      >
                        Order: {timelineSort === 'asc' ? 'Oldest → Newest' : 'Newest → Oldest'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="timeline-container premium max-w-4xl mx-auto">
                  <div className="timeline-line" aria-hidden="true" />
                  {(() => {
                    let lastYear = null
                    const nodes = []
                    filteredTimeline.forEach((entry, idx) => {
                      const entryYear = entry.year || (entry.date ? Number(entry.date.slice(0, 4)) : null)
                      if (entryYear && entryYear !== lastYear) {
                        lastYear = entryYear
                        nodes.push(
                          <div key={`year-${entryYear}`} className="timeline-year-marker">
                            <span>{entryYear}</span>
                          </div>
                        )
                      }
                      const isOpen = activeTimelineId === entry.id
                      const sideClass = idx % 2 === 0 ? 'timeline-left' : 'timeline-right'
                      nodes.push(
                        <div key={entry.id} className={`timeline-entry ${sideClass}`}>
                          <div className="timeline-dot" aria-hidden="true" />
                          <div className="timeline-content text-left">
                            <button
                              type="button"
                              onClick={() => setActiveTimelineId(isOpen ? '' : entry.id)}
                              className="w-full text-left bg-transparent border-0 p-0 cursor-pointer"
                              aria-expanded={isOpen}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                                <time dateTime={entry.date || String(entryYear || '')}>
                                  {entry.date
                                    ? new Date(entry.date + 'T12:00:00').toLocaleDateString('en-GB', {
                                        day: 'numeric',
                                        month: 'short',
                                        year: 'numeric',
                                      })
                                    : entryYear || 'Milestone'}
                                </time>
                                <div className="flex items-center gap-1.5">
                                  {entry.category && <span className="cat-badge">{entry.category}</span>}
                                  <span className="text-xs font-bold" style={{ color: OLIVE }} aria-hidden="true">
                                    {isOpen ? '−' : '+'}
                                  </span>
                                </div>
                              </div>
                              <h3>{entry.title}</h3>
                            </button>
                            {entry.description && (
                              <p>{!isOpen && entry.description.length > 140 ? `${entry.description.slice(0, 140)}…` : entry.description}</p>
                            )}
                            {isOpen && (
                              <div className="mt-3 pt-2.5 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold">
                                <div className="flex flex-wrap items-center gap-3">
                                  {entry.eventId ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => navigateTo('events', { event: entry.eventId })}
                                        className="underline underline-offset-4 cursor-pointer"
                                        style={{ color: FOREST }}
                                      >
                                        Event: {entry.eventTitle || 'View Event'} ↗
                                      </button>
                                      {entry.galleryCount > 0 && (
                                        <button
                                          type="button"
                                          onClick={() => navigateTo('gallery', { event: entry.eventId })}
                                          className="underline underline-offset-4 cursor-pointer"
                                          style={{ color: OLIVE }}
                                        >
                                          {entry.galleryCount} Event Photo{entry.galleryCount === 1 ? '' : 's'} ↗
                                        </button>
                                      )}
                                    </>
                                  ) : (
                                    <span style={{ color: '#6b6558' }}>Recorded milestone in Eco Club archive</span>
                                  )}
                                </div>
                                {(entry.localOnly || canManageBackend) && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteItem('timeline', entry)}
                                    className="text-red-700 hover:underline cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })
                    return nodes
                  })()}
                </div>
              </section>
            )}

            {/* ═══════ 7. HALL OF FAME ═══════ */}
            {filteredHallOfFame.length > 0 && (
              <section id="hall-section" ref={hallRef} aria-labelledby="hall-heading">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <h2 id="hall-heading" className="section-title mb-0">
                    Hall of <span className="gold-accent">Fame</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setComposerKind('hall')}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                    style={{ borderColor: '#cfc6b4', color: FOREST, backgroundColor: '#fffdf8' }}
                  >
                    + Induct Member
                  </button>
                </div>
                <div className="hall-grid">
                  {filteredHallOfFame.map(member => (
                    <article key={member.id} className="hall-card premium premium-card-glow group relative">
                      {(member.localOnly || canManageBackend) && (
                        <button
                          type="button"
                          onClick={() => handleDeleteItem('hallOfFame', member)}
                          className="gallery-remove-btn top-2.5 right-2.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                          aria-label={`Remove honoree: ${member.name}`}
                          title="Remove honoree"
                        >
                          ×
                        </button>
                      )}
                      <div className="hall-avatar">
                        <MemberAvatar name={member.name} photoUrl={member.photoUrl} />
                      </div>
                      <h3>{member.name}</h3>
                      {member.role && <p className="hall-role">{member.role}</p>}
                      <div className="flex items-center justify-center gap-2 mt-1">
                        {member.year && <span className="year-badge">{member.year}</span>}
                        {member.honorBadge && <span className="cat-badge">{member.honorBadge}</span>}
                      </div>
                      {member.contribution && <p className="hall-contrib">{member.contribution}</p>}
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* ═══════ 8. FEATURED ACHIEVEMENTS & SUCCESS STORIES ═══════ */}
            {filteredStories.length > 0 && (
              <section id="stories-section" ref={storiesRef} aria-labelledby="stories-heading">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <h2 id="stories-heading" className="section-title mb-0">
                    Success <span className="gold-accent">Stories</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setComposerKind('story')}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                    style={{ borderColor: '#cfc6b4', color: FOREST, backgroundColor: '#fffdf8' }}
                  >
                    + Publish Story
                  </button>
                </div>
                <div className="story-grid">
                  {featuredStories.map(story => {
                    const expanded = Boolean(expandedStories[story.id])
                    const content = story.content || ''
                    const author = story.authorName || story.author
                    const readMins = estimateReadTime(content)
                    return (
                      <article key={story.id} className="story-card featured premium-story relative group">
                        {(story.localOnly || canManageBackend) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteItem('stories', story)}
                            className="gallery-remove-btn top-3 right-3 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                            aria-label={`Remove story: ${story.title}`}
                            title="Remove story"
                          >
                            ×
                          </button>
                        )}
                        <div className="story-img">
                          {story.imageUrl ? (
                            <img src={story.imageUrl} alt={story.title} loading="lazy" />
                          ) : (
                            <AchievePlateLegacy />
                          )}
                        </div>
                        <div className="story-body flex flex-col justify-center">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <span
                              className="inline-block px-3 py-0.5 rounded-full text-xs font-bold"
                              style={{ backgroundColor: GOLD, color: '#1b271e' }}
                            >
                              Featured Story
                            </span>
                            <span className="text-xs font-semibold" style={{ color: OLIVE }}>
                              {readMins} min read
                            </span>
                          </div>
                          <h3 className="text-2xl">{story.title}</h3>
                          <div className="story-meta">
                            {author && <span>By {author}</span>}
                            {story.year && <span>• {story.year}</span>}
                            {story.category && <span className="capitalize">• {story.category}</span>}
                          </div>
                          <p>{expanded || content.length <= 280 ? content : content.slice(0, 280) + '…'}</p>
                          <div className="flex flex-wrap items-center gap-4 mt-3">
                            {content.length > 280 && (
                              <button
                                type="button"
                                className="read-more mt-0"
                                onClick={() => setExpandedStories(p => ({ ...p, [story.id]: !p[story.id] }))}
                              >
                                {expanded ? 'Show less' : 'Read full story'}
                              </button>
                            )}
                            {story.eventId && (
                              <button
                                type="button"
                                onClick={() => navigateTo('events', { event: story.eventId })}
                                className="text-xs font-semibold underline underline-offset-4 cursor-pointer"
                                style={{ color: OLIVE }}
                              >
                                Related Event: {story.eventTitle || 'View'} ↗
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    )
                  })}

                  {regularStories.map(story => {
                    const expanded = Boolean(expandedStories[story.id])
                    const content = story.content || ''
                    const author = story.authorName || story.author
                    return (
                      <article key={story.id} className="story-card premium-card-glow relative group">
                        {(story.localOnly || canManageBackend) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteItem('stories', story)}
                            className="gallery-remove-btn top-2.5 right-2.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                            aria-label={`Remove story: ${story.title}`}
                            title="Remove story"
                          >
                            ×
                          </button>
                        )}
                        {story.imageUrl && (
                          <div className="story-img">
                            <img src={story.imageUrl} alt={story.title} loading="lazy" />
                          </div>
                        )}
                        <div className="story-body">
                          <div className="story-meta">
                            {story.category && <span className="cat-badge">{story.category}</span>}
                            {story.year && <span className="year-badge">{story.year}</span>}
                          </div>
                          <h3>{story.title}</h3>
                          {author && <p className="text-xs mb-2" style={{ color: '#7b7466' }}>By {author}</p>}
                          <p>{expanded || content.length <= 160 ? content : content.slice(0, 160) + '…'}</p>
                          <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                            {content.length > 160 && (
                              <button
                                type="button"
                                className="read-more mt-0"
                                onClick={() => setExpandedStories(p => ({ ...p, [story.id]: !p[story.id] }))}
                              >
                                {expanded ? 'Show less' : 'Read more'}
                              </button>
                            )}
                            {story.eventId && (
                              <button
                                type="button"
                                onClick={() => navigateTo('events', { event: story.eventId })}
                                className="text-xs font-semibold underline underline-offset-4 cursor-pointer"
                                style={{ color: OLIVE }}
                              >
                                Event ↗
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </section>
            )}
          </>
        )}

        {/* ═══════ INTERCONNECTED CTA BAND ═══════ */}
        <section
          className="rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 border"
          style={{ backgroundColor: '#fffdf8', borderColor: '#d8cebd' }}
        >
          <div>
            <h2 className="text-2xl mb-1" style={{ fontFamily: headingFont, color: FOREST }}>
              Record New Milestones or Explore Field Archives
            </h2>
            <p className="text-sm" style={{ color: '#5f5a4f' }}>
              Publish awards, certificates, Hall of Fame members &amp; impact stories, or jump into Events &amp; Gallery.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setComposerKind('award')}
              className="px-4 py-2 rounded-full text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: FOREST, color: IVORY }}
            >
              + Add Achievement
            </button>
            <button
              type="button"
              onClick={() => navigateTo('gallery', selectedEvent ? { event: selectedEvent } : {})}
              className="px-4 py-2 rounded-full text-sm font-semibold border cursor-pointer"
              style={{ borderColor: '#cfc6b4', color: FOREST, backgroundColor: IVORY }}
            >
              Open Gallery →
            </button>
            <button
              type="button"
              onClick={() => navigateTo('events', selectedEvent ? { event: selectedEvent } : {})}
              className="px-4 py-2 rounded-full text-sm font-semibold border cursor-pointer"
              style={{ borderColor: '#cfc6b4', color: FOREST, backgroundColor: IVORY }}
            >
              View Events →
            </button>
          </div>
        </section>
      </div>

      {/* ═══════ AWARD DETAIL MODAL ═══════ */}
      {detailAward && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Achievement details: ${detailAward.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(15, 22, 18, 0.78)' }}
          onClick={e => {
            if (e.target === e.currentTarget) setDetailAward(null)
          }}
        >
          <div className="max-w-lg w-full rounded-2xl p-6 sm:p-8 relative shadow-2xl page-enter" style={{ backgroundColor: IVORY }}>
            <button
              type="button"
              onClick={() => setDetailAward(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center border border-stone-300 cursor-pointer"
              aria-label="Close detail dialog"
            >
              ✕
            </button>
            <div className="flex flex-wrap gap-2 mb-3">
              {detailAward.year && <span className="year-badge">{detailAward.year}</span>}
              {detailAward.category && <span className="cat-badge">{detailAward.category}</span>}
            </div>
            <h3 className="text-2xl mb-1" style={{ fontFamily: headingFont, color: FOREST }}>
              {detailAward.title}
            </h3>
            {detailAward.organization && (
              <p className="text-sm font-semibold mb-3" style={{ color: '#9c7d45' }}>
                {detailAward.organization}
              </p>
            )}
            {detailAward.recipient && (
              <p className="text-xs mb-2" style={{ color: '#5f5a4f' }}>
                <strong>Recipient:</strong> {detailAward.recipient}
              </p>
            )}
            {detailAward.impactMetric && (
              <p className="text-xs mb-3 px-3 py-1.5 rounded-lg font-semibold" style={{ backgroundColor: '#fff', color: FOREST }}>
                Measured Outcome: {detailAward.impactMetric}
              </p>
            )}
            {detailAward.description && (
              <p className="text-sm leading-relaxed mb-5" style={{ color: '#454138' }}>
                {detailAward.description}
              </p>
            )}
            <div className="flex flex-wrap gap-2 pt-3 border-t border-stone-300">
              <button
                type="button"
                onClick={() => handleCopyCitation(detailAward)}
                className="px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                style={{ borderColor: GOLD, color: '#6d5426', backgroundColor: '#fff' }}
              >
                Share Citation ↗
              </button>
              {detailAward.eventId && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setDetailAward(null)
                      navigateTo('events', { event: detailAward.eventId })
                    }}
                    className="px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: FOREST, color: IVORY }}
                  >
                    View Event: {detailAward.eventTitle || 'Open'} ↗
                  </button>
                  {detailAward.galleryCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDetailAward(null)
                        navigateTo('gallery', { event: detailAward.eventId })
                      }}
                      className="px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                      style={{ borderColor: FOREST, color: FOREST }}
                    >
                      Event Photos ({detailAward.galleryCount}) ↗
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══════ CERTIFICATE PREVIEW MODAL ═══════ */}
      {previewCert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Certificate preview: ${previewCert.title}`}
          className="cert-preview p-4"
          onClick={e => {
            if (e.target === e.currentTarget) setPreviewCert(null)
          }}
        >
          <div className="max-w-4xl w-full flex flex-col items-center relative">
            <button
              type="button"
              onClick={() => setPreviewCert(null)}
              className="viewer-close"
              aria-label="Close certificate preview"
            >
              ✕
            </button>
            {isPdfSource(previewCert.imageUrl) ||
            (!previewCert.imageUrl && isPdfSource(previewCert.downloadUrl)) ? (
              <iframe
                src={previewCert.imageUrl || previewCert.downloadUrl}
                title={previewCert.title}
                className="w-full h-[72vh] rounded-lg bg-white"
              />
            ) : previewCert.imageUrl ? (
              <img src={previewCert.imageUrl} alt={previewCert.title} />
            ) : isPdfSource(previewCert.downloadUrl) ? (
              <iframe
                src={previewCert.downloadUrl}
                title={previewCert.title}
                className="w-full h-[72vh] rounded-lg bg-white"
              />
            ) : (
              <div className="p-10 rounded-xl bg-white text-center max-w-md w-full">
                <AchievePlateCharter />
                <p className="text-xs font-semibold mt-4" style={{ color: FOREST }}>
                  Accredited record verified in Eco Club archive
                </p>
              </div>
            )}
            <div className="mt-4 text-center text-white">
              <h3 className="text-xl mb-1" style={{ fontFamily: headingFont }}>{previewCert.title}</h3>
              <p className="text-xs text-white/75 mb-3">
                {previewCert.issuedBy ? `Issued by ${previewCert.issuedBy}` : 'Verified Certificate'}
                {previewCert.recipientName ? ` · Recipient: ${previewCert.recipientName}` : ''}
                {previewCert.id ? ` · Verification ID: ${previewCert.id.slice(0, 12)}` : ''}
              </p>
              <button
                type="button"
                onClick={() => handleCertificateDownload(previewCert)}
                disabled={!previewCert.allowDownload || previewCert.downloadPolicy === 'restricted'}
                className="px-5 py-2 rounded-full text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: GOLD,
                  color: '#1b271e',
                  opacity: !previewCert.allowDownload || previewCert.downloadPolicy === 'restricted' ? 0.5 : 1,
                }}
              >
                {!previewCert.allowDownload || previewCert.downloadPolicy === 'restricted'
                  ? 'Preview Only (Download Restricted)'
                  : 'Download Certificate'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════ DIRECT ACHIEVEMENTS COMPOSER MODAL (LINK + FILE UPLOAD) ═══════ */}
      {composerKind && (
        <AchievementComposerModal
          initialKind={composerKind}
          events={events}
          canManageBackend={canManageBackend}
          onAddLocal={onAddLocalAchievement}
          onRefreshBackend={refreshAll}
          onClose={() => setComposerKind(null)}
        />
      )}
    </div>
  )
}
