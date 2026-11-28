import { useEffect, useState } from 'react'
import { api } from '../data/api'
import { generateId, getCategories } from '../data/gallery'
import { showToast } from '../data/toast'
import DualMediaInput from './DualMediaInput'

const FOREST = '#214E34'
const IVORY = '#F8F7F2'
const OLIVE = '#8A9A5B'
const headingFont = '"DM Serif Text", Georgia, serif'

export default function GalleryComposerModal({
  initialKind = 'photo',
  events = [],
  albums = [],
  canManageBackend = false,
  onAddLocal,
  onRefreshBackend,
  onClose,
}) {
  const [kind, setKind] = useState(initialKind)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const currentYear = new Date().getFullYear()
  const [photoForm, setPhotoForm] = useState({
    url: '',
    caption: '',
    category: 'plantation',
    year: currentYear,
    tags: '',
    eventId: '',
    albumId: '',
    pinFeatured: false,
  })
  const [videoForm, setVideoForm] = useState({
    title: '',
    url: '',
    thumbnailUrl: '',
    category: 'campus',
    year: currentYear,
    duration: '',
    eventId: '',
    description: '',
  })
  const [albumForm, setAlbumForm] = useState({
    title: '',
    coverUrl: '',
    year: currentYear,
    eventId: '',
    description: '',
  })
  const [baForm, setBaForm] = useState({
    title: '',
    beforeUrl: '',
    afterUrl: '',
    year: currentYear,
    eventId: '',
    description: '',
  })

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function findEventTitle(id) {
    return events.find(e => e.id === id)?.title || ''
  }

  function findAlbumTitle(id) {
    return albums.find(a => a.id === id)?.title || ''
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)

    try {
      if (kind === 'photo') {
        if (!photoForm.url.trim()) throw new Error('Provide an image link or upload a photo file.')
        const tags = photoForm.tags
          .split(',')
          .map(t => t.trim())
          .filter(Boolean)
        const payload = {
          url: photoForm.url.trim(),
          caption: photoForm.caption.trim() || 'Eco Club Campus Moment',
          category: photoForm.category || 'plantation',
          year: Number(photoForm.year) || currentYear,
          eventId: photoForm.eventId || '',
          eventTitle: findEventTitle(photoForm.eventId),
          albumId: photoForm.albumId || '',
          albumTitle: findAlbumTitle(photoForm.albumId),
          tags,
          status: 'published',
        }

        if (canManageBackend) {
          const res = await api.createPhoto(payload)
          if (photoForm.pinFeatured && res?.photo?.id) {
            await api.createFeatured({ photoId: res.photo.id, caption: payload.caption, order: 0 })
          }
          await onRefreshBackend?.()
          showToast('Photo published to Eco Club archive!')
        } else {
          const id = generateId()
          onAddLocal?.('photos', { ...payload, id })
          if (photoForm.pinFeatured) {
            onAddLocal?.('featured', {
              id: generateId(),
              photoId: id,
              url: payload.url,
              caption: payload.caption,
              category: payload.category,
              eventId: payload.eventId,
              eventTitle: payload.eventTitle,
              order: 0,
            })
          }
          showToast('Photo added to your Gallery!')
        }
      } else if (kind === 'video') {
        if (!videoForm.title.trim() || !videoForm.url.trim()) {
          throw new Error('Provide both video title and video URL or file.')
        }
        const payload = {
          title: videoForm.title.trim(),
          url: videoForm.url.trim(),
          thumbnailUrl: videoForm.thumbnailUrl.trim(),
          category: videoForm.category || 'campus',
          year: Number(videoForm.year) || currentYear,
          duration: videoForm.duration.trim(),
          eventId: videoForm.eventId || '',
          eventTitle: findEventTitle(videoForm.eventId),
          description: videoForm.description.trim(),
          status: 'published',
        }
        if (canManageBackend) {
          await api.createVideo(payload)
          await onRefreshBackend?.()
          showToast('Highlight video published!')
        } else {
          onAddLocal?.('videos', { ...payload, id: generateId() })
          showToast('Video added to Gallery!')
        }
      } else if (kind === 'album') {
        if (!albumForm.title.trim()) throw new Error('Album title is required.')
        const payload = {
          title: albumForm.title.trim(),
          coverUrl: albumForm.coverUrl.trim(),
          year: Number(albumForm.year) || currentYear,
          eventId: albumForm.eventId || '',
          eventTitle: findEventTitle(albumForm.eventId),
          description: albumForm.description.trim(),
          status: 'published',
        }
        if (canManageBackend) {
          await api.createAlbum(payload)
          await onRefreshBackend?.()
          showToast('Album created!')
        } else {
          onAddLocal?.('albums', { ...payload, id: generateId(), photoCount: 0 })
          showToast('Album added to Gallery!')
        }
      } else if (kind === 'beforeAfter') {
        if (!baForm.beforeUrl.trim() || !baForm.afterUrl.trim()) {
          throw new Error('Both Before and After images are required.')
        }
        const payload = {
          title: baForm.title.trim() || 'Campus Transformation',
          beforeUrl: baForm.beforeUrl.trim(),
          afterUrl: baForm.afterUrl.trim(),
          year: Number(baForm.year) || currentYear,
          eventId: baForm.eventId || '',
          eventTitle: findEventTitle(baForm.eventId),
          description: baForm.description.trim(),
          status: 'published',
        }
        if (canManageBackend) {
          await api.createBeforeAfter(payload)
          await onRefreshBackend?.()
          showToast('Before & After comparison published!')
        } else {
          onAddLocal?.('beforeAfter', { ...payload, id: generateId() })
          showToast('Before & After comparison added!')
        }
      }

      onClose()
    } catch (err) {
      setError(err.message || 'Could not save media item.')
    } finally {
      setSaving(false)
    }
  }

  const tabs = [
    { id: 'photo', label: 'Add Photo' },
    { id: 'video', label: 'Add Video' },
    { id: 'album', label: 'Create Album' },
    { id: 'beforeAfter', label: 'Before & After' },
  ]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add media to Eco Club Gallery"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(15, 22, 18, 0.72)' }}
      onClick={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-2xl p-6 sm:p-7 shadow-2xl border space-y-5 page-enter"
        style={{ backgroundColor: IVORY, borderColor: '#d8cebd' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: OLIVE }}>
              Gallery Studio
            </p>
            <h2 className="text-2xl" style={{ fontFamily: headingFont, color: FOREST }}>
              Add Visual Content
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery composer"
            className="w-8 h-8 rounded-full border border-stone-300 bg-white flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Media Type Tabs */}
        <div className="flex flex-wrap gap-1.5 pb-3 border-b border-stone-300/80" role="tablist" aria-label="Media type">
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={kind === t.id}
              onClick={() => {
                setKind(t.id)
                setError('')
              }}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors"
              style={
                kind === t.id
                  ? { backgroundColor: FOREST, color: IVORY }
                  : { backgroundColor: '#fffdf8', color: FOREST, border: '1px solid #cfc6b4' }
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* PHOTO FORM */}
        {kind === 'photo' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <DualMediaInput
                label="Photo Source (Link or Image File)"
                value={photoForm.url}
                onChange={url => setPhotoForm(f => ({ ...f, url }))}
                kind="image"
                accept="image/*"
                canUploadBackend={canManageBackend}
                required
              />
            </div>
            <label className="block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Caption</span>
              <input
                value={photoForm.caption}
                onChange={e => setPhotoForm(f => ({ ...f, caption: e.target.value }))}
                placeholder="e.g. Neem saplings planted by volunteers"
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                style={{ borderColor: `${OLIVE}66` }}
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Category</span>
              <select
                value={photoForm.category}
                onChange={e => setPhotoForm(f => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white capitalize"
                style={{ borderColor: `${OLIVE}66` }}
              >
                {getCategories().map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Year</span>
              <input
                type="number"
                value={photoForm.year}
                onChange={e => setPhotoForm(f => ({ ...f, year: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                style={{ borderColor: `${OLIVE}66` }}
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Tags (comma separated)</span>
              <input
                value={photoForm.tags}
                onChange={e => setPhotoForm(f => ({ ...f, tags: e.target.value }))}
                placeholder="trees, monsoon, campus"
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                style={{ borderColor: `${OLIVE}66` }}
              />
            </label>
            {albums.length > 0 && (
              <label className="block">
                <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Add to Album</span>
                <select
                  value={photoForm.albumId}
                  onChange={e => setPhotoForm(f => ({ ...f, albumId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                  style={{ borderColor: `${OLIVE}66` }}
                >
                  <option value="">None</option>
                  {albums.map(al => (
                    <option key={al.id} value={al.id}>{al.title}</option>
                  ))}
                </select>
              </label>
            )}
            {events.length > 0 && (
              <label className="block">
                <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Link to Event</span>
                <select
                  value={photoForm.eventId}
                  onChange={e => setPhotoForm(f => ({ ...f, eventId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                  style={{ borderColor: `${OLIVE}66` }}
                >
                  <option value="">None</option>
                  {events.map(ev => (
                    <option key={ev.id} value={ev.id}>{ev.title}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="sm:col-span-2 flex items-center gap-2 text-xs font-semibold cursor-pointer" style={{ color: FOREST }}>
              <input
                type="checkbox"
                checked={photoForm.pinFeatured}
                onChange={e => setPhotoForm(f => ({ ...f, pinFeatured: e.target.checked }))}
                className="w-4 h-4 accent-[#214E34]"
              />
              Spotlight in Featured Moments Carousel
            </label>
          </div>
        )}

        {/* VIDEO FORM */}
        {kind === 'video' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="sm:col-span-2 block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Video Title *</span>
              <input
                required
                value={videoForm.title}
                onChange={e => setVideoForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Campus Tree Plantation Highlights"
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                style={{ borderColor: `${OLIVE}66` }}
              />
            </label>
            <div className="sm:col-span-2">
              <DualMediaInput
                label="Video Link (YouTube, Vimeo, MP4 URL) or Video File"
                value={videoForm.url}
                onChange={url => setVideoForm(f => ({ ...f, url }))}
                kind="video"
                accept="video/mp4,video/webm,video/*"
                placeholder="https://youtube.com/watch?v=... or upload MP4/WebM"
                canUploadBackend={canManageBackend}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <DualMediaInput
                label="Cover Thumbnail (Optional Link or Image File)"
                value={videoForm.thumbnailUrl}
                onChange={thumbnailUrl => setVideoForm(f => ({ ...f, thumbnailUrl }))}
                kind="image"
                accept="image/*"
                canUploadBackend={canManageBackend}
              />
            </div>
            <label className="block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Category</span>
              <select
                value={videoForm.category}
                onChange={e => setVideoForm(f => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white capitalize"
                style={{ borderColor: `${OLIVE}66` }}
              >
                {getCategories().map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Duration (e.g. 2:30)</span>
              <input
                value={videoForm.duration}
                onChange={e => setVideoForm(f => ({ ...f, duration: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                style={{ borderColor: `${OLIVE}66` }}
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Year</span>
              <input
                type="number"
                value={videoForm.year}
                onChange={e => setVideoForm(f => ({ ...f, year: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                style={{ borderColor: `${OLIVE}66` }}
              />
            </label>
            {events.length > 0 && (
              <label className="block">
                <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Link to Event</span>
                <select
                  value={videoForm.eventId}
                  onChange={e => setVideoForm(f => ({ ...f, eventId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                  style={{ borderColor: `${OLIVE}66` }}
                >
                  <option value="">None</option>
                  {events.map(ev => (
                    <option key={ev.id} value={ev.id}>{ev.title}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="sm:col-span-2 block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Description</span>
              <textarea
                rows={2}
                value={videoForm.description}
                onChange={e => setVideoForm(f => ({ ...f, description: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                style={{ borderColor: `${OLIVE}66` }}
              />
            </label>
          </div>
        )}

        {/* ALBUM FORM */}
        {kind === 'album' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Album Title *</span>
              <input
                required
                value={albumForm.title}
                onChange={e => setAlbumForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Monsoon Plantation Drive 2026"
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                style={{ borderColor: `${OLIVE}66` }}
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Year</span>
              <input
                type="number"
                value={albumForm.year}
                onChange={e => setAlbumForm(f => ({ ...f, year: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                style={{ borderColor: `${OLIVE}66` }}
              />
            </label>
            <div className="sm:col-span-2">
              <DualMediaInput
                label="Album Cover Image (Link or File)"
                value={albumForm.coverUrl}
                onChange={coverUrl => setAlbumForm(f => ({ ...f, coverUrl }))}
                kind="image"
                accept="image/*"
                canUploadBackend={canManageBackend}
              />
            </div>
            {events.length > 0 && (
              <label className="sm:col-span-2 block">
                <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Link to Event</span>
                <select
                  value={albumForm.eventId}
                  onChange={e => setAlbumForm(f => ({ ...f, eventId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                  style={{ borderColor: `${OLIVE}66` }}
                >
                  <option value="">None</option>
                  {events.map(ev => (
                    <option key={ev.id} value={ev.id}>{ev.title}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="sm:col-span-2 block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Description</span>
              <textarea
                rows={2}
                value={albumForm.description}
                onChange={e => setAlbumForm(f => ({ ...f, description: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                style={{ borderColor: `${OLIVE}66` }}
              />
            </label>
          </div>
        )}

        {/* BEFORE & AFTER FORM */}
        {kind === 'beforeAfter' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Transformation Title</span>
              <input
                value={baForm.title}
                onChange={e => setBaForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. North Ridge Cleanup & Rewilding"
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                style={{ borderColor: `${OLIVE}66` }}
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Year</span>
              <input
                type="number"
                value={baForm.year}
                onChange={e => setBaForm(f => ({ ...f, year: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                style={{ borderColor: `${OLIVE}66` }}
              />
            </label>
            <div className="sm:col-span-2">
              <DualMediaInput
                label="Before Photo (Link or File)"
                value={baForm.beforeUrl}
                onChange={beforeUrl => setBaForm(f => ({ ...f, beforeUrl }))}
                kind="image"
                accept="image/*"
                canUploadBackend={canManageBackend}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <DualMediaInput
                label="After Photo (Link or File)"
                value={baForm.afterUrl}
                onChange={afterUrl => setBaForm(f => ({ ...f, afterUrl }))}
                kind="image"
                accept="image/*"
                canUploadBackend={canManageBackend}
                required
              />
            </div>
            {events.length > 0 && (
              <label className="sm:col-span-2 block">
                <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Link to Event</span>
                <select
                  value={baForm.eventId}
                  onChange={e => setBaForm(f => ({ ...f, eventId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                  style={{ borderColor: `${OLIVE}66` }}
                >
                  <option value="">None</option>
                  {events.map(ev => (
                    <option key={ev.id} value={ev.id}>{ev.title}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="sm:col-span-2 block">
              <span className="text-xs font-semibold block mb-1" style={{ color: FOREST }}>Description</span>
              <textarea
                rows={2}
                value={baForm.description}
                onChange={e => setBaForm(f => ({ ...f, description: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                style={{ borderColor: `${OLIVE}66` }}
              />
            </label>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
            {error}
          </p>
        )}

        <p className="text-xs" style={{ color: '#6b6558' }}>
          {canManageBackend
            ? 'Signed in — this item will be published directly to the Eco Club database.'
            : 'Saved directly in this browser so you can preview immediately (sign in via Admin tab for multi-user database publishing).'}
        </p>

        <div className="flex flex-wrap justify-end gap-3 pt-2 border-t border-stone-300/80">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer"
            style={{ borderColor: OLIVE, color: FOREST }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-full text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: FOREST, color: IVORY, opacity: saving ? 0.65 : 1 }}
          >
            {saving ? 'Saving...' : 'Save to Gallery'}
          </button>
        </div>
      </form>
    </div>
  )
}
