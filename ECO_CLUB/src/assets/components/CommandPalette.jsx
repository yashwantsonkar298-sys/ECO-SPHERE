import { useEffect, useMemo, useRef, useState } from 'react'
import { navigateTo } from '../data/api'

const FOREST = '#214E34'
const IVORY = '#F8F7F2'
const OLIVE = '#8A9A5B'
const GOLD = '#C5A46D'
const headingFont = '"DM Serif Text", Georgia, serif'

const safe = arr => (Array.isArray(arr) ? arr : [])

export default function CommandPalette({ open, onClose, pages = [], events = [], galleryData, achieveData }) {
  const [query, setQuery] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)
  const inputRef = useRef(null)

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [open])

  const allEntries = useMemo(() => {
    const items = []

    pages.forEach(name => {
      items.push({
        id: `page-${name}`,
        group: 'Page',
        icon: '🧭',
        title: name,
        subtitle: `Navigate to ${name} section`,
        action: () => navigateTo(name),
      })
    })

    safe(events).forEach(ev => {
      items.push({
        id: `ev-${ev.id}`,
        group: 'Event',
        icon: '📅',
        title: ev.title,
        subtitle: [ev.date || 'Date TBD', ev.location].filter(Boolean).join(' · '),
        searchText: `${ev.title} ${ev.location || ''} ${ev.description || ''}`,
        action: () => navigateTo('events', { event: ev.id }),
      })
    })

    safe(galleryData?.albums).forEach(al => {
      items.push({
        id: `al-${al.id}`,
        group: 'Album',
        icon: '📁',
        title: al.title,
        subtitle: `${al.photoCount || 0} photos${al.year ? ` · ${al.year}` : ''}`,
        searchText: `${al.title} ${al.description || ''} ${al.eventTitle || ''}`,
        action: () => navigateTo('gallery', { album: al.id }),
      })
    })

    safe(galleryData?.photos).forEach(p => {
      items.push({
        id: `ph-${p.id}`,
        group: 'Photo',
        icon: '📷',
        title: p.caption || 'Gallery Photo',
        subtitle: [p.category, p.year, p.eventTitle].filter(Boolean).join(' · '),
        searchText: `${p.caption || ''} ${p.category || ''} ${p.eventTitle || ''} ${safe(p.tags).join(' ')}`,
        action: () => navigateTo('gallery', { photo: p.id }),
      })
    })

    safe(achieveData?.awards).forEach(a => {
      items.push({
        id: `aw-${a.id}`,
        group: 'Award',
        icon: '🏆',
        title: a.title,
        subtitle: [a.organization, a.year, a.category].filter(Boolean).join(' · '),
        searchText: `${a.title} ${a.organization || ''} ${a.description || ''} ${a.impactMetric || ''}`,
        action: () => navigateTo('achievements', { award: a.id }),
      })
    })

    safe(achieveData?.certificates).forEach(c => {
      items.push({
        id: `ce-${c.id}`,
        group: 'Certificate',
        icon: '📜',
        title: c.title,
        subtitle: [c.issuedBy, c.recipientName, c.year].filter(Boolean).join(' · '),
        searchText: `${c.title} ${c.issuedBy || ''} ${c.recipientName || ''}`,
        action: () => navigateTo('achievements', { cert: c.id }),
      })
    })

    safe(achieveData?.hallOfFame).forEach(h => {
      items.push({
        id: `hof-${h.id}`,
        group: 'Honoree',
        icon: '⭐',
        title: h.name,
        subtitle: [h.role, h.honorBadge, h.year].filter(Boolean).join(' · '),
        searchText: `${h.name} ${h.role || ''} ${h.contribution || ''}`,
        action: () => navigateTo('achievements'),
      })
    })

    safe(achieveData?.stories).forEach(s => {
      items.push({
        id: `st-${s.id}`,
        group: 'Story',
        icon: '📖',
        title: s.title,
        subtitle: [s.authorName, s.year].filter(Boolean).join(' · '),
        searchText: `${s.title} ${s.content || ''} ${s.authorName || ''}`,
        action: () => navigateTo('achievements'),
      })
    })

    return items
  }, [pages, events, galleryData, achieveData])

  const results = useMemo(() => {
    const q = query.toLowerCase().trim()
    if (!q) return allEntries.slice(0, 12)
    return allEntries
      .filter(entry =>
        (entry.searchText || `${entry.title} ${entry.subtitle}`).toLowerCase().includes(q)
      )
      .slice(0, 16)
  }, [allEntries, query])

  const activeIdx = results.length > 0 ? Math.min(selectedIdx, results.length - 1) : 0

  function trigger(item) {
    if (!item) return
    item.action()
    setQuery('')
    onClose()
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIdx(i => (results.length ? (i + 1) % results.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIdx(i => (results.length ? (i - 1 + results.length) % results.length : 0))
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault()
      trigger(results[activeIdx])
    }
  }

  if (!open) return null

  return (
    <div
      className="cmd-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Global quick search"
      onClick={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="cmd-dialog" onKeyDown={handleKeyDown}>
        <div className="flex items-center gap-3 px-4 py-3 border-b" style={{ borderColor: '#e4ddd0', backgroundColor: IVORY }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={FOREST} strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={e => {
              setQuery(e.target.value)
              setSelectedIdx(0)
            }}
            placeholder="Search pages, events, gallery photos, awards, certificates..."
            aria-label="Quick search across Eco Club"
            className="flex-1 bg-transparent text-sm outline-none"
            style={{ color: FOREST }}
          />
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 rounded text-xs font-semibold border cursor-pointer"
            style={{ borderColor: '#cfc7b7', color: '#5f5a4f' }}
          >
            Esc
          </button>
        </div>

        <div className="cmd-results" role="listbox" aria-label="Search results">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm" style={{ color: '#6b6558' }}>
              No matching pages, events, or archive records for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={idx === activeIdx}
                className={`cmd-item${idx === activeIdx ? ' selected' : ''}`}
                onMouseEnter={() => setSelectedIdx(idx)}
                onClick={() => trigger(item)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-lg flex-none" aria-hidden="true">{item.icon}</span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate" style={{ fontFamily: item.group === 'Page' ? headingFont : undefined, color: FOREST }}>
                      {item.title}
                    </div>
                    {item.subtitle && (
                      <div className="text-xs truncate" style={{ color: '#6b6558' }}>
                        {item.subtitle}
                      </div>
                    )}
                  </div>
                </div>
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex-none"
                  style={{ backgroundColor: `${GOLD}33`, color: '#6d5426' }}
                >
                  {item.group}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2 border-t text-[11px] flex flex-wrap justify-between gap-2" style={{ borderColor: '#e4ddd0', backgroundColor: IVORY, color: OLIVE }}>
          <span>↑↓ Navigate · Enter Open · Esc Close</span>
          <span>Eco Club Quick Command</span>
        </div>
      </div>
    </div>
  )
}
