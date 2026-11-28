import { natureDates } from './events'

function toIcsTimestamp(dateStr, fallbackHour = '09:00') {
  if (!dateStr) return ''
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T${fallbackHour}` : dateStr
  const dt = new Date(normalized)
  if (Number.isNaN(dt.getTime())) return ''
  return dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function escapeIcsText(value = '') {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/[,;]/g, match => '\\' + match)
}

/**
 * Generate and download an RFC 5545 .ics calendar file for an Eco Club event.
 * @param {object} event
 */
export function downloadEventIcs(event) {
  if (!event) return false
  const startStamp = toIcsTimestamp(event.start || event.date, '09:00')
  const endStamp = toIcsTimestamp(event.end || event.date, '12:00') || startStamp
  if (!startStamp) return false

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Eco Club//Campus Events//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${event.id || Date.now()}@ecoclub.local`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')}`,
    `DTSTART:${startStamp}`,
    `DTEND:${endStamp}`,
    `SUMMARY:${escapeIcsText(event.title || 'Eco Club Event')}`,
    event.location ? `LOCATION:${escapeIcsText(event.location)}` : '',
    event.description ? `DESCRIPTION:${escapeIcsText(event.description)}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean)

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${(event.title || 'eco-club-event').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  return true
}

/**
 * Return upcoming UN nature observances sorted by nearest date from referenceDate.
 * @param {Date} [referenceDate]
 * @param {number} [limit=3]
 */
export function getUpcomingObservances(referenceDate = new Date(), limit = 3) {
  const year = referenceDate.getFullYear()
  const startOfToday = new Date(year, referenceDate.getMonth(), referenceDate.getDate())

  return natureDates
    .map(([mmdd, title, slug]) => {
      let target = new Date(`${year}-${mmdd}T00:00:00`)
      if (target < startOfToday) {
        target = new Date(`${year + 1}-${mmdd}T00:00:00`)
      }
      const daysAway = Math.round((target - startOfToday) / 86400000)
      return {
        id: 'un-' + slug,
        title,
        date: target,
        daysAway,
        formattedDate: target.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        source: 'https://www.un.org/en/observances/list-days-weeks',
      }
    })
    .sort((a, b) => a.daysAway - b.daysAway)
    .slice(0, limit)
}
