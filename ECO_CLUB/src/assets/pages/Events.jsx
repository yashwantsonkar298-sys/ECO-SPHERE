import { useEffect, useRef, useState } from 'react'
import EventCard from '../components/EventCard'
import { api, getHashParts, navigateTo } from '../data/api'
import { downloadEventIcs } from '../data/calendar'
import { imageAddress, imageKey, natureDates } from '../data/events'
import { showToast } from '../data/toast'
import woodland from '../events-woodland.jpg'
import homeCover from '../hero.png'

const FOREST = '#214E34'
const IVORY = '#F8F7F2'
const OLIVE = '#8A9A5B'
const GOLD = '#C5A46D'
const headingFont = '"DM Serif Text", Georgia, serif'
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function dateKey(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

function readDate(value) {
  if (!value) return null
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value + 'T12:00:00' : value)
  return Number.isNaN(date.getTime()) ? null : date
}

function observances(year) {
  return natureDates.map(([day, title, slug]) => ({
    id: 'un-' + slug, title, date: year + '-' + day,
    source: 'https://www.un.org/en/observances/list-days-weeks',
  }))
}

function EventEditor({ mode, banner, usedImages, canUpload, onSave, onClose }) {
  const dialog = useRef(null)
  useEffect(() => {
    const panel = dialog.current
    panel.showModal()
    return () => panel.close()
  }, [])
  const creating = mode === 'create'
  const [input, setInput] = useState(creating ? '' : banner)
  const [preview, setPreview] = useState('')
  const [imageFailed, setImageFailed] = useState(false)
  const [error, setError] = useState('')
  const [start, setStart] = useState('')
  const [uploading, setUploading] = useState(false)

  let url = ''
  if (input.startsWith('/uploads/')) {
    url = input
  } else {
    try { url = imageAddress(input) } catch { /* Incomplete URL while typing. */ }
  }

  function alreadyUsed(value) {
    return value && !value.startsWith('/uploads/') && (creating || value !== banner) && usedImages.includes(imageKey(value))
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const res = await api.uploadFile(file, 'image')
      setInput(res.url)
      setPreview(res.url)
      setImageFailed(false)
      showToast(`Uploaded ${file.name}`)
    } catch (err) {
      setError(err.message || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  async function submit(e) {
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    const title = fields.get('title')?.trim()
    const end = fields.get('end')
    if (creating && (!title || !start || !end || end <= start)) {
      setError('Enter an event name and an end time after the start.')
      return
    }
    if (input.trim() && (!url || (!url.startsWith('/uploads/') && preview !== url) || alreadyUsed(url))) {
      setError('Choose a different image with a working preview.')
      return
    }
    const event = creating ? {
      id: 'local-' + crypto.randomUUID(), title, date: start.slice(0, 10), start, end,
      location: fields.get('location').trim(), description: fields.get('description').trim(), cover: url,
    } : null
    try {
      await onSave(event, url)
    } catch (failure) {
      setError(failure.message === 'duplicate' ? 'This picture is already used. Choose another image.' : failure.message || 'Could not save. Check browser storage and try again.')
    }
  }

  return (
    <dialog className="editor-dialog" ref={dialog} onCancel={onClose} aria-labelledby="editor-title">
      <form className="event-editor" onSubmit={submit}>
        <div className="editor-heading"><h2 id="editor-title">{creating ? 'Create a club event' : 'Change background'}</h2>
          <button type="button" onClick={onClose} aria-label="Close editor">×</button></div>
        {creating && <>
          <label>Event name<input name="title" required maxLength="120" autoFocus /></label>
          <div className="editor-dates">
            <label>Starts<input name="start" type="datetime-local" required value={start} onChange={e => setStart(e.target.value)} /></label>
            <label>Ends<input name="end" type="datetime-local" required min={start} /></label>
          </div>
          <label>Location<input name="location" maxLength="180" /></label>
          <label>Description<textarea name="description" rows="2" maxLength="2000" /></label>
        </>}
        <label>{creating ? 'Event cover image (optional)' : 'Background image URL'}<input type="text" value={input} autoFocus={!creating} placeholder="https://… or upload below" onChange={e => {
          setInput(e.target.value); setPreview(''); setImageFailed(false); setError('')
        }} /></label>
        {canUpload && (
          <div className="mt-2">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer" style={{ backgroundColor: FOREST, color: IVORY, width: 'auto', marginTop: 0 }}>
              {uploading ? 'Uploading...' : '⬆ Upload Cover Image'}
              <input type="file" accept="image/*" onChange={handleFileUpload} disabled={uploading} className="hidden" />
            </label>
          </div>
        )}
        <p>In Google Images, open the picture and choose “Copy image address”.</p>
        {input.trim() && (!url || imageFailed || alreadyUsed(url)) && <p role="alert">{alreadyUsed(url) ? 'This picture is already used. Choose another image.' : 'Use a public link that opens the image itself.'}</p>}
        {url && !alreadyUsed(url) && <img className="cover-preview" key={input} src={url} alt="Background preview"
          onLoad={() => setPreview(url)} onError={() => { setPreview(''); setImageFailed(true) }} />}
        {error && <p role="alert">{error}</p>}
        <p>Synced to Eco Club database when signed in as Editor/Admin, or saved locally in this browser.</p>
        <div className="editor-actions"><button className="button" type="submit">{creating ? 'Create event' : 'Save background'}</button>
          <button type="button" onClick={onClose}>Cancel</button></div>
      </form>
    </dialog>
  )
}

export default function Events({
  events = [],
  banner = '',
  imageHistory = [],
  saveBoard,
  currentUser = null,
  backendAvailable = true,
  galleryData,
  achieveData,
  refreshAll,
}) {
  const [today, setToday] = useState(() => new Date())
  useEffect(() => {
    const refresh = () => setToday(new Date())
    const timer = window.setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [])
  const [editor, setEditor] = useState('')
  const [notice, setNotice] = useState('')
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [highlightEventId, setHighlightEventId] = useState('')
  const [detailModal, setDetailModal] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const todayKey = dateKey(today)
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [selected, setSelected] = useState('')
  const boardRef = useRef(null)

  useEffect(() => {
    function checkHighlight() {
      const { route, params } = getHashParts()
      if (route !== 'events') return
      const targetId = params.get('event') || ''
      setHighlightEventId(targetId)
      if (targetId) {
        requestAnimationFrame(() => {
          document.getElementById(`event-${targetId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        })
      }
    }
    checkHighlight()
    window.addEventListener('hashchange', checkHighlight)
    return () => window.removeEventListener('hashchange', checkHighlight)
  }, [events.length])

  useEffect(() => {
    if (!detailModal) return
    const onKey = e => {
      if (e.key === 'Escape') setDetailModal(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [detailModal])

  async function inspectEvent(ev) {
    const fallbackDetail = {
      event: ev,
      gallery: {
        photos: (galleryData?.photos || []).filter(p => p.eventId === ev.id),
        albums: (galleryData?.albums || []).filter(a => a.eventId === ev.id),
        videos: (galleryData?.videos || []).filter(v => v.eventId === ev.id),
        beforeAfter: (galleryData?.beforeAfter || []).filter(b => b.eventId === ev.id),
      },
      achievements: {
        awards: (achieveData?.awards || []).filter(a => a.eventId === ev.id),
        certificates: (achieveData?.certificates || []).filter(c => c.eventId === ev.id),
        timeline: (achieveData?.timeline || []).filter(t => t.eventId === ev.id),
        stories: (achieveData?.stories || []).filter(s => s.eventId === ev.id),
      },
    }
    setDetailModal(fallbackDetail)
    if (!backendAvailable || !ev.id || ev.id.startsWith('local-')) return
    setDetailLoading(true)
    try {
      const remote = await api.getEventDetail(ev.id)
      setDetailModal(remote)
    } catch {
      // Fallback already shown cleanly.
    } finally {
      setDetailLoading(false)
    }
  }

  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const monthLabel = month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const clubs = events.map(event => {
    const date = readDate(event.date)
    return { ...event, date: date ? dateKey(date) : '', source: null }
  })
  const byDate = (a, b) => a.date.localeCompare(b.date)
  const scheduled = clubs.filter(event => event.date).sort((a, b) => (a.start || a.date).localeCompare(b.start || b.date))
  const active = [], upcoming = [], past = []
  for (const event of scheduled) {
    const start = new Date(event.start || event.date + 'T00:00')
    const end = new Date(event.end || event.date + 'T23:59:59.999')
    if (start > today) upcoming.push(event)
    else if (end > today) active.push(event)
    else past.push(event)
  }
  const usedImages = [
    ...imageHistory, banner, ...events.flatMap(event => [event.cover, ...(event.photos || []).map(photo => photo?.url)]),
    new URL(woodland, document.baseURI).href, new URL(homeCover, document.baseURI).href,
    'https://images.unsplash.com/photo-1441974231531-c6227db76b6e',
    'https://images.unsplash.com/photo-1470770841072-f978cf4d019e',
  ].map(imageKey).filter(Boolean)

  const canManage = Boolean(currentUser && (currentUser.role === 'admin' || currentUser.role === 'editor'))

  async function save(event, url) {
    if (canManage && backendAvailable) {
      if (event) {
        await api.createEvent(event)
      } else {
        const nextHistory = [...new Set([...usedImages, url].filter(Boolean))]
        await api.updateSettings({ banner: url, imageHistory: nextHistory })
      }
      await refreshAll?.()
      const msg = event ? 'Event saved to Eco Club database.' : 'Events background updated in database.'
      setNotice(msg)
      showToast(msg)
    } else {
      saveBoard(board => {
        const history = [...new Set([...usedImages, ...(board.imageHistory || []), imageKey(board.banner), ...board.localEvents.map(item => imageKey(item.cover))].filter(Boolean))]
        if (url && history.includes(imageKey(url)) && (event || board.banner !== url)) throw new Error('duplicate')
        if (url) history.push(imageKey(url))
        return { ...board, imageHistory: [...new Set(history)], banner: event ? board.banner : url, localEvents: event ? [...board.localEvents, event] : board.localEvents }
      })
      const msg = event ? 'Event saved in this browser.' : 'Events background updated.'
      setNotice(msg)
      showToast(msg)
    }
    setToday(new Date())
    setEditor('')
    if (event) {
      setFilter(new Date(event.end) <= new Date() ? 'Past' : 'All')
      requestAnimationFrame(() => boardRef.current?.scrollIntoView({ block: 'start' }))
    }
  }
  const lastDay = dateKey(new Date(year, monthIndex + 1, 0))
  const inMonth = [...clubs, ...observances(year)].filter(event => event.date && event.date <= lastDay && (event.end?.slice(0, 10) || event.date) >= dateKey(month)).sort(byDate)
  const onDay = (event, key) => event.date <= key && (event.end?.slice(0, 10) || event.date) >= key
  const agenda = selected ? inMonth.filter(event => onDay(event, selected)) : inMonth
  const undated = clubs.filter(event => !event.date)
  const offset = (month.getDay() + 6) % 7
  const days = new Date(year, monthIndex + 1, 0).getDate()

  function changeMonth(delta) {
    setMonth(new Date(year, monthIndex + delta, 1))
    setSelected('')
  }

  const lists = { 'Live now': active, Upcoming: upcoming, Past: past.slice().reverse() }
  const q = search.toLowerCase().trim()
  const entries = Object.entries(lists)
    .filter(([label]) => filter === 'All' || filter === label)
    .flatMap(([status, items]) => items.map(event => ({ status, event })))
    .filter(({ event }) =>
      !q ||
      (event.title || '').toLowerCase().includes(q) ||
      (event.location || '').toLowerCase().includes(q) ||
      (event.description || '').toLowerCase().includes(q)
    )

  return (
    <section className="events-page">
      <header className="events-cover">
        <div className="events-intro">
          <time className="today-label" dateTime={todayKey}>{today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</time>
          <h1>Club <em>events.</em></h1>
          <p>Find your next campus gathering, download calendar invites, or bring people together for one of your own.</p>
          <div className="board-actions">
            <button className="button" type="button" onClick={() => setEditor('create')}>+ Create event</button>
            <button
              type="button"
              onClick={() => navigateTo('admin', { tab: 'events' })}
              className="text-link"
            >
              Manage in Admin ↗
            </button>
          </div>
        </div>
        <div className="event-cover-print">
          <img key={banner} src={banner || woodland} alt="" onError={e => { if (banner && e.currentTarget.getAttribute('src') !== woodland) e.currentTarget.src = woodland }} />
          <button className="picture-action" type="button" onClick={() => setEditor('banner')}>Change background ↗</button>
        </div>
      </header>
      {editor && <EventEditor key={editor} mode={editor} banner={banner} usedImages={usedImages} canUpload={canManage && backendAvailable} onSave={save} onClose={() => setEditor('')} />}
      <p className="board-notice" role="status">{notice}</p>

      <section className="schedule-board" ref={boardRef} aria-label="Club schedule">
        <div className="schedule-bar">
          <h2>Event board</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="search"
              aria-label="Search events"
              placeholder="Search title or location..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="filter-search"
            />
            <div className="board-filters" role="group" aria-label="Filter club events">
              {['All', ...Object.keys(lists)].map(label => (
                <button key={label} type="button" aria-pressed={filter === label} onClick={() => setFilter(label)}>
                  {label} <span>{label === 'All' ? scheduled.length : lists[label].length}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {entries.length ? (
          <div className="event-tiles">
            {entries.map(({ event, status }) => (
              <EventCard
                key={event.id}
                event={event}
                status={status}
                highlighted={highlightEventId === event.id}
                onInspect={inspectEvent}
              />
            ))}
          </div>
        ) : (
          <div className="empty-board">
            <div className="ticket-art" aria-hidden="true"><i /><i /></div>
            <div>
              <h3>{search ? 'No matching events found' : filter === 'All' ? 'Plan the first event' : { 'Live now': 'No event is live right now', Upcoming: 'No upcoming events yet', Past: 'No past events yet' }[filter]}</h3>
              <p>{search ? 'Try clearing the search box or switching status filter.' : filter === 'All' ? 'Pick a date, add a cover and invite the club.' : 'Create an event or browse the full board.'}</p>
            </div>
            <button type="button" onClick={() => (search ? setSearch('') : setEditor('create'))}>
              {search ? 'Clear search' : <>Create event <span aria-hidden="true">↗</span></>}
            </button>
          </div>
        )}
      </section>

      <button type="button" className="calendar-toggle" aria-expanded={calendarOpen} aria-controls="event-calendar" onClick={() => setCalendarOpen(!calendarOpen)}>
        Monthly calendar <span aria-hidden="true">{calendarOpen ? '−' : '+'}</span>
      </button>
      <div id="event-calendar" className="event-desk" hidden={!calendarOpen}>
        <section aria-label="Monthly calendar" className="month-panel">
          <div className="month-bar">
            <h2 aria-live="polite">{monthLabel}</h2>
            <div>
              <button type="button" aria-label="Previous month" onClick={() => changeMonth(-1)}>←</button>
              <button type="button" aria-label="Next month" onClick={() => changeMonth(1)}>→</button>
            </div>
          </div>
          <div className="month-grid">
            {weekdays.map(day => <small key={day}>{day}</small>)}
            {Array.from({ length: offset }, (_, i) => <span key={'space-' + i} />)}
            {Array.from({ length: days }, (_, i) => {
              const day = i + 1
              const key = dateKey(new Date(year, monthIndex, day))
              const items = inMonth.filter(event => onDay(event, key))
              return items.length ? (
                <button type="button" key={key} aria-pressed={selected === key} aria-label={key + ': ' + items.map(event => event.title).join(', ')}
                  onClick={() => setSelected(selected === key ? '' : key)}>{day}</button>
              ) : <span key={key} aria-current={key === todayKey ? 'date' : undefined}>{day}</span>
            })}
          </div>
          <p className="calendar-key">Marked dates have events</p>
        </section>
        <section className="agenda-panel" aria-live="polite">
          <div className="agenda-heading">
            <h2>{selected ? readDate(selected).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : 'Month at a glance'}</h2>
            {selected && <button type="button" onClick={() => setSelected('')}>Show month</button>}
          </div>
          {agenda.map(event => <EventCard key={event.id} event={event} highlighted={highlightEventId === event.id} onInspect={event.source ? undefined : inspectEvent} />)}
          {!agenda.length && <p>No dates listed for {monthLabel}.</p>}
          {!events.length && <p className="club-notice">Club events will appear here when announced.</p>}
        </section>
      </div>
      {undated.length > 0 && <section className="agenda-panel"><h2>Dates to be confirmed</h2><div className="event-tiles">{undated.map(event => <EventCard key={event.id} event={event} status="Date pending" highlighted={highlightEventId === event.id} onInspect={inspectEvent} />)}</div></section>}

      {/* Event Detail & Interconnected Media Modal */}
      {detailModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Event details: ${detailModal.event.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(15, 22, 18, 0.78)' }}
          onClick={e => {
            if (e.target === e.currentTarget) setDetailModal(null)
          }}
        >
          <div className="max-w-2xl w-full max-h-[88vh] overflow-y-auto rounded-2xl p-6 sm:p-8 relative shadow-2xl page-enter" style={{ backgroundColor: IVORY }}>
            <button
              type="button"
              onClick={() => setDetailModal(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center border border-stone-300 cursor-pointer bg-white"
              aria-label="Close event details"
            >
              ✕
            </button>

            {detailModal.event.cover && (
              <img
                src={detailModal.event.cover}
                alt={detailModal.event.title}
                className="w-full h-48 object-cover rounded-xl mb-4 border border-stone-200"
              />
            )}

            <div className="flex flex-wrap gap-2 mb-2">
              {detailModal.event.date && <span className="year-badge">{detailModal.event.date}</span>}
              {detailModal.event.location && <span className="cat-badge">📍 {detailModal.event.location}</span>}
            </div>

            <h3 className="text-2xl sm:text-3xl mb-2" style={{ fontFamily: headingFont, color: FOREST }}>
              {detailModal.event.title}
            </h3>

            {detailModal.event.description && (
              <p className="text-sm leading-relaxed mb-4" style={{ color: '#474236' }}>
                {detailModal.event.description}
              </p>
            )}

            <div className="flex flex-wrap gap-2 mb-6">
              {detailModal.event.date && (
                <button
                  type="button"
                  onClick={() => {
                    if (downloadEventIcs(detailModal.event)) showToast('Downloaded calendar file (.ics)')
                  }}
                  className="px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: FOREST, color: IVORY }}
                >
                  ⬇ Add to Calendar (.ics)
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const id = detailModal.event.id
                  setDetailModal(null)
                  navigateTo('gallery', { event: id })
                }}
                className="px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                style={{ borderColor: OLIVE, color: FOREST }}
              >
                Open Event in Gallery ↗
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = detailModal.event.id
                  setDetailModal(null)
                  navigateTo('achievements', { event: id })
                }}
                className="px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                style={{ borderColor: GOLD, color: '#6b4d1b' }}
              >
                Open Event Achievements ↗
              </button>
            </div>

            {detailLoading && <p className="text-xs mb-3" style={{ color: OLIVE }}>Loading interconnected records…</p>}

            {/* Linked Gallery Photos */}
            {detailModal.gallery?.photos?.length > 0 && (
              <div className="mb-5">
                <h4 className="text-sm font-bold uppercase tracking-wider mb-2" style={{ color: FOREST }}>
                  Linked Photos ({detailModal.gallery.photos.length})
                </h4>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {detailModal.gallery.photos.slice(0, 8).map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setDetailModal(null)
                        navigateTo('gallery', { photo: p.id })
                      }}
                      className="aspect-square rounded-lg overflow-hidden border border-stone-200 p-0 cursor-pointer"
                    >
                      <img src={p.url} alt={p.caption || 'Event photo'} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Linked Achievements */}
            {(detailModal.achievements?.awards?.length > 0 ||
              detailModal.achievements?.timeline?.length > 0 ||
              detailModal.achievements?.stories?.length > 0) && (
              <div className="pt-4 border-t border-stone-300 space-y-2">
                <h4 className="text-sm font-bold uppercase tracking-wider" style={{ color: FOREST }}>
                  Documented Outcomes
                </h4>
                {detailModal.achievements.awards.map(a => (
                  <div key={a.id} className="p-2.5 rounded-lg bg-white border border-stone-200 text-xs">
                    <strong>🏆 {a.title}</strong>
                    {a.impactMetric && <span className="block mt-0.5" style={{ color: FOREST }}>{a.impactMetric}</span>}
                  </div>
                ))}
                {detailModal.achievements.timeline.map(t => (
                  <div key={t.id} className="p-2.5 rounded-lg bg-white border border-stone-200 text-xs">
                    <strong>📅 {t.title}</strong>
                  </div>
                ))}
                {detailModal.achievements.stories.map(s => (
                  <div key={s.id} className="p-2.5 rounded-lg bg-white border border-stone-200 text-xs">
                    <strong>📖 {s.title}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
