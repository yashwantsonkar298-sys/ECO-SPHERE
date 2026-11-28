import { navigateTo } from '../data/api'
import { downloadEventIcs } from '../data/calendar'
import { showToast } from '../data/toast'

export default function EventCard({ event, status, highlighted = false, onInspect }) {
  const palette = Array.from(String(event.id ?? event.title)).reduce((n, char) => (n * 31 + char.charCodeAt(0)) >>> 0, 0)
  const formatTime = value => new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  const photoTotal = Number(event.photoCount || 0) + (Array.isArray(event.photos) ? event.photos.length : 0)
  const albumTotal = Number(event.albumCount || 0)
  const achieveTotal = Number(event.achievementCount || 0)
  const isClubEvent = !event.source
  const hasInterconnections = isClubEvent && (photoTotal > 0 || albumTotal > 0 || achieveTotal > 0)

  return (
    <article
      id={`event-${event.id}`}
      className={`${status ? 'event-tile' : 'agenda-entry'}${highlighted ? ' event-highlighted' : ''}`}
    >
      <div className={status ? 'tile-cover' : 'agenda-date'} style={status ? { '--hue': palette % 360, '--sun-x': (48 + palette % 40) + '%' } : undefined}>
        {status && event.cover && <img src={event.cover} alt="" loading="lazy" onError={e => { e.currentTarget.hidden = true }} />}
        {event.date && <time dateTime={event.date}>
          {new Date(event.date + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
        </time>}
      </div>
      <div className={status ? 'tile-body' : 'flex-1 min-w-0'}>
        <small>{status || (event.source ? 'UN observance' : 'Club event')}</small>
        <h3>{event.title}</h3>
        {event.start && event.end && <p>{formatTime(event.start)} – {formatTime(event.end)}</p>}
        {event.location && <p>{event.location}</p>}
        {event.description && <p>{event.description}</p>}
        {event.source && <a href={event.source} target="_blank" rel="noopener noreferrer">UN calendar ↗</a>}

        {isClubEvent && (
          <div className="flex flex-wrap items-center gap-2 mt-3 pt-2.5 border-t border-stone-200/80">
            {onInspect && (
              <button
                type="button"
                onClick={() => onInspect(event)}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
                style={{ backgroundColor: '#214E34', color: '#F8F7F2' }}
              >
                Details &amp; Media →
              </button>
            )}
            {event.date && (
              <button
                type="button"
                onClick={() => {
                  if (downloadEventIcs(event)) showToast(`Saved calendar invite for "${event.title}"`)
                }}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer"
                style={{ borderColor: '#8A9A5B', color: '#214E34', backgroundColor: '#fff' }}
              >
                + Calendar (.ics)
              </button>
            )}
            {hasInterconnections && (photoTotal > 0 || albumTotal > 0) && (
              <button
                type="button"
                onClick={() => navigateTo('gallery', { event: event.id })}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-opacity hover:opacity-85"
                style={{ backgroundColor: 'rgba(33, 78, 52, 0.1)', color: '#214E34' }}
              >
                📸 {photoTotal}{albumTotal ? ` · ${albumTotal} albums` : ''} ↗
              </button>
            )}
            {hasInterconnections && achieveTotal > 0 && (
              <button
                type="button"
                onClick={() => navigateTo('achievements', { event: event.id })}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-opacity hover:opacity-85"
                style={{ backgroundColor: 'rgba(197, 164, 109, 0.22)', color: '#6b4d1b' }}
              >
                🏆 {achieveTotal} ↗
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
