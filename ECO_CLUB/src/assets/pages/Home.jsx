import Hero from '../components/Hero'
import { navigateTo } from '../data/api'
import { getUpcomingObservances } from '../data/calendar'

const FOREST = '#214E34'
const IVORY = '#F8F7F2'
const OLIVE = '#8A9A5B'
const GOLD = '#C5A46D'
const headingFont = '"DM Serif Text", Georgia, serif'

export default function Home({ events = [], galleryData, achieveData }) {
  const photos = Array.isArray(galleryData?.photos) ? galleryData.photos : []
  const albums = Array.isArray(galleryData?.albums) ? galleryData.albums : []
  const awards = Array.isArray(achieveData?.awards) ? achieveData.awards : []
  const impactStats = Array.isArray(achieveData?.impactStats) ? achieveData.impactStats.slice(0, 4) : []

  const today = new Date()
  const upcomingEvents = events
    .filter(ev => ev.date && new Date((ev.end || ev.date + 'T23:59:59')) >= today)
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
    .slice(0, 3)

  const upcomingObservances = getUpcomingObservances(today, 3)
  const spotlightPhotos = photos.slice(0, 4)

  const sections = [
    [
      'Gallery',
      'Moments from our campus activities.',
      photos.length > 0 || albums.length > 0
        ? `${photos.length} photo${photos.length === 1 ? '' : 's'}${albums.length ? ` · ${albums.length} album${albums.length === 1 ? '' : 's'}` : ''}`
        : '',
    ],
    [
      'About',
      'The people and ideas behind Eco Club.',
      '',
    ],
    [
      'Achievements',
      'Milestones from our work together.',
      awards.length > 0 || impactStats.length > 0
        ? `${awards.length} recognition${awards.length === 1 ? '' : 's'}`
        : '',
    ],
  ]

  return (
    <>
      <Hero />
      <section className="shell club-index space-y-12" aria-labelledby="club-index-title">
        <div>
          <h2 id="club-index-title">Inside the <em>club.</em></h2>
          <div className="directory">
            {sections.map(([title, description, badge]) => (
              <a className={'club-card card-' + title.toLowerCase()} href={'#' + title.toLowerCase()} key={title}>
                {title === 'Gallery' ? (
                  <div className="gallery-print" aria-hidden="true" />
                ) : <span className="card-art" aria-hidden="true" />}
                <span className="card-arrow" aria-hidden="true">↗</span>
                <div className="card-copy">
                  {badge && (
                    <span
                      className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider mb-2"
                      style={
                        title === 'Gallery'
                          ? { backgroundColor: 'rgba(33, 78, 52, 0.1)', color: FOREST }
                          : { backgroundColor: 'rgba(255, 255, 255, 0.18)', color: '#fff8ed' }
                      }
                    >
                      {badge}
                    </span>
                  )}
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* Live Photo Strip (only when published photos exist) */}
        {spotlightPhotos.length > 0 && (
          <div className="p-6 sm:p-7 rounded-2xl border bg-[#fffdf8]" style={{ borderColor: '#ded5c5' }}>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] font-semibold" style={{ color: OLIVE }}>
                  Recent Visual Highlights
                </p>
                <h3 className="text-2xl" style={{ fontFamily: headingFont, color: FOREST }}>
                  From the Campus Archive
                </h3>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('gallery')}
                className="px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: FOREST, color: IVORY }}
              >
                Open Full Gallery →
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {spotlightPhotos.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigateTo('gallery', { photo: p.id })}
                  className="group relative aspect-4/3 rounded-xl overflow-hidden border p-0 bg-stone-100 cursor-pointer text-left"
                  style={{ borderColor: '#dfd7c7' }}
                >
                  <img
                    src={p.url}
                    alt={p.caption || 'Eco Club activity'}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute inset-x-0 bottom-0 p-2 text-[11px] font-medium text-white truncate bg-gradient-to-t from-black/75 to-transparent">
                    {p.caption || 'Campus Moment'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Live Schedule / Upcoming UN Observances & Verified Impact */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl border bg-[#fffdf8]" style={{ borderColor: '#ded5c5' }}>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] font-semibold" style={{ color: OLIVE }}>
                  {upcomingEvents.length > 0 ? 'Upcoming Club Schedule' : 'Global Eco Calendar'}
                </p>
                <h3 className="text-2xl" style={{ fontFamily: headingFont, color: FOREST }}>
                  {upcomingEvents.length > 0 ? 'Next Campus Gatherings' : 'Upcoming UN Nature Dates'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('events')}
                className="text-xs font-semibold underline underline-offset-4 cursor-pointer"
                style={{ color: FOREST }}
              >
                Events Board ↗
              </button>
            </div>

            {upcomingEvents.length > 0 ? (
              <div className="space-y-3">
                {upcomingEvents.map(ev => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => navigateTo('events', { event: ev.id })}
                    className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border text-left cursor-pointer hover:shadow-sm transition-shadow"
                    style={{ backgroundColor: IVORY, borderColor: '#e4ddd0' }}
                  >
                    <div className="min-w-0">
                      <strong className="text-sm block truncate" style={{ color: FOREST }}>{ev.title}</strong>
                      <span className="text-xs" style={{ color: '#5f5a4f' }}>
                        {ev.date}{ev.location ? ` · ${ev.location}` : ''}
                      </span>
                    </div>
                    <span className="text-xs font-semibold flex-none" style={{ color: FOREST }}>View →</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                {upcomingObservances.map(obs => (
                  <a
                    key={obs.id}
                    href={obs.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border no-underline hover:no-underline transition-colors"
                    style={{ backgroundColor: IVORY, borderColor: '#e4ddd0' }}
                  >
                    <div className="min-w-0">
                      <strong className="text-sm block truncate" style={{ color: FOREST }}>{obs.title}</strong>
                      <span className="text-xs" style={{ color: '#5f5a4f' }}>{obs.formattedDate}</span>
                    </div>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-bold flex-none"
                      style={{ backgroundColor: `${GOLD}33`, color: '#6b4d1b' }}
                    >
                      {obs.daysAway === 0 ? 'Today' : `In ${obs.daysAway}d`}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="p-6 rounded-2xl border bg-[#fffdf8] flex flex-col justify-between" style={{ borderColor: '#ded5c5' }}>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] font-semibold mb-1" style={{ color: OLIVE }}>
                Transparency &amp; Documentation
              </p>
              <h3 className="text-2xl mb-3" style={{ fontFamily: headingFont, color: FOREST }}>
                Verified Campus Impact
              </h3>
              {impactStats.length > 0 || events.length > 0 ? (
                <div className="flex flex-wrap gap-2.5">
                  {events.length > 0 && (
                    <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold" style={{ backgroundColor: IVORY, color: FOREST, border: `1px solid ${OLIVE}44` }}>
                      📅 {events.length} Club Event{events.length === 1 ? '' : 's'}
                    </span>
                  )}
                  {impactStats.map(stat => (
                    <span
                      key={stat.id}
                      className="px-3.5 py-1.5 rounded-full text-xs font-semibold"
                      style={{ backgroundColor: IVORY, color: FOREST, border: `1px solid ${GOLD}66` }}
                    >
                      {stat.icon || '🌱'} {Number(stat.value || 0).toLocaleString()} {stat.unit || ''} — {stat.label}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm leading-relaxed" style={{ color: '#5f5a4f' }}>
                  Every planting drive, campus audit, and volunteer milestone is recorded cleanly across Events, Gallery, and Achievements by Eco Club coordinators.
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5 pt-5 mt-5 border-t border-stone-200/80">
              <button
                type="button"
                onClick={() => navigateTo('achievements')}
                className="px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: FOREST, color: IVORY }}
              >
                Impact &amp; Awards →
              </button>
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                className="px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer"
                style={{ borderColor: FOREST, color: FOREST }}
              >
                Admin Portal ↗
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
