import { useEffect, useState } from 'react'
import { api } from '../data/api'
import { generateId, getAwardCategories } from '../data/achievements'
import { showToast } from '../data/toast'
import DualMediaInput from './DualMediaInput'

const FOREST = '#214E34'
const IVORY = '#F8F7F2'
const OLIVE = '#8A9A5B'
const headingFont = '"DM Serif Text", Georgia, serif'

const tabs = [
  { id: 'award', label: 'Award' },
  { id: 'stat', label: 'Impact Stat' },
  { id: 'certificate', label: 'Certificate' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'hall', label: 'Hall of Fame' },
  { id: 'story', label: 'Story' },
]

const iconOptions = [
  { id: 'leaf', label: 'Flora / Trees' },
  { id: 'water', label: 'Water Saved' },
  { id: 'solar', label: 'Clean Energy' },
  { id: 'recycle', label: 'Zero Waste' },
  { id: 'trophy', label: 'Honors' },
  { id: 'community', label: 'Volunteers' },
]

export default function AchievementComposerModal({
  initialKind = 'award',
  events = [],
  canManageBackend = false,
  onAddLocal,
  onRefreshBackend,
  onClose,
}) {
  const [kind, setKind] = useState(initialKind)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const currentYear = new Date().getFullYear()
  const [statForm, setStatForm] = useState({
    label: '',
    value: '',
    unit: '',
    icon: 'leaf',
    year: currentYear,
    description: '',
  })
  const [awardForm, setAwardForm] = useState({
    title: '',
    organization: '',
    recipient: '',
    impactMetric: '',
    category: 'environmental',
    year: currentYear,
    eventId: '',
    featured: true,
    description: '',
  })
  const [certForm, setCertForm] = useState({
    title: '',
    issuedBy: '',
    recipientName: '',
    year: currentYear,
    imageUrl: '',
    downloadUrl: '',
    downloadPolicy: 'public',
    eventId: '',
    description: '',
  })
  const [tlForm, setTlForm] = useState({
    title: '',
    date: '',
    year: currentYear,
    category: 'environmental',
    eventId: '',
    description: '',
  })
  const [hallForm, setHallForm] = useState({
    name: '',
    role: '',
    honorBadge: '',
    year: currentYear,
    photoUrl: '',
    contribution: '',
  })
  const [storyForm, setStoryForm] = useState({
    title: '',
    authorName: '',
    category: 'sustainability',
    year: currentYear,
    imageUrl: '',
    featured: false,
    eventId: '',
    content: '',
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

  async function saveRecord(bucket, backendCall, payload, message) {
    if (canManageBackend) {
      await backendCall(payload)
      await onRefreshBackend?.()
    } else {
      onAddLocal?.(bucket, { ...payload, id: generateId(), status: 'published' })
    }
    showToast(message)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)

    try {
      if (kind === 'stat') {
        if (!statForm.label.trim()) throw new Error('Impact statistic label is required.')
        const payload = {
          label: statForm.label.trim(),
          value: Number(statForm.value) || 0,
          unit: statForm.unit.trim(),
          icon: statForm.icon || 'leaf',
          year: Number(statForm.year) || currentYear,
          description: statForm.description.trim(),
          status: 'published',
        }
        await saveRecord('impactStats', api.createStat, payload, 'Impact metric recorded!')
      } else if (kind === 'award') {
        if (!awardForm.title.trim()) throw new Error('Award title is required.')
        const payload = {
          title: awardForm.title.trim(),
          organization: awardForm.organization.trim(),
          recipient: awardForm.recipient.trim(),
          impactMetric: awardForm.impactMetric.trim(),
          category: awardForm.category || 'environmental',
          year: Number(awardForm.year) || currentYear,
          eventId: awardForm.eventId || '',
          eventTitle: findEventTitle(awardForm.eventId),
          featured: Boolean(awardForm.featured),
          description: awardForm.description.trim(),
          status: 'published',
        }
        await saveRecord('awards', api.createAward, payload, 'Award added to Honors!')
      } else if (kind === 'certificate') {
        if (!certForm.title.trim()) throw new Error('Certificate title is required.')
        const policy = certForm.downloadPolicy || 'public'
        const allowDownload = policy !== 'restricted'
        const payload = {
          title: certForm.title.trim(),
          issuedBy: certForm.issuedBy.trim(),
          recipientName: certForm.recipientName.trim(),
          year: Number(certForm.year) || currentYear,
          imageUrl: certForm.imageUrl.trim(),
          downloadUrl: (certForm.downloadUrl || certForm.imageUrl).trim(),
          downloadPolicy: policy,
          allowDownload,
          eventId: certForm.eventId || '',
          eventTitle: findEventTitle(certForm.eventId),
          description: certForm.description.trim(),
          status: 'published',
        }
        await saveRecord('certificates', api.createCertificate, payload, 'Verified certificate added!')
      } else if (kind === 'timeline') {
        if (!tlForm.title.trim()) throw new Error('Timeline milestone title is required.')
        const inferredYear = tlForm.date ? Number(tlForm.date.slice(0, 4)) : currentYear
        const payload = {
          title: tlForm.title.trim(),
          date: tlForm.date.trim(),
          year: Number(tlForm.year) || inferredYear,
          category: tlForm.category || 'environmental',
          eventId: tlForm.eventId || '',
          eventTitle: findEventTitle(tlForm.eventId),
          description: tlForm.description.trim(),
          status: 'published',
        }
        await saveRecord('timeline', api.createTimeline, payload, 'Timeline milestone logged!')
      } else if (kind === 'hall') {
        if (!hallForm.name.trim()) throw new Error('Honoree name is required.')
        const payload = {
          name: hallForm.name.trim(),
          role: hallForm.role.trim(),
          honorBadge: hallForm.honorBadge.trim(),
          year: Number(hallForm.year) || currentYear,
          photoUrl: hallForm.photoUrl.trim(),
          contribution: hallForm.contribution.trim(),
          status: 'published',
        }
        await saveRecord('hallOfFame', api.createHallOfFame, payload, 'Added to Hall of Fame!')
      } else if (kind === 'story') {
        if (!storyForm.title.trim()) throw new Error('Story title is required.')
        const payload = {
          title: storyForm.title.trim(),
          authorName: storyForm.authorName.trim() || 'Eco Club Editorial',
          category: storyForm.category || 'sustainability',
          year: Number(storyForm.year) || currentYear,
          imageUrl: storyForm.imageUrl.trim(),
          featured: Boolean(storyForm.featured),
          eventId: storyForm.eventId || '',
          eventTitle: findEventTitle(storyForm.eventId),
          content: storyForm.content.trim(),
          status: 'published',
        }
        await saveRecord('stories', api.createStory, payload, 'Success story published!')
      }
      onClose()
    } catch (err) {
      const msg = err.message || 'Could not save achievement item.'
      setError(msg)
      showToast(msg, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add to Eco Club Achievements"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      style={{ backgroundColor: 'rgba(15, 22, 18, 0.78)' }}
      onClick={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="w-full max-w-2xl rounded-2xl p-6 sm:p-7 relative shadow-2xl page-enter my-auto max-h-[92vh] overflow-y-auto"
        style={{ backgroundColor: IVORY, border: '1px solid #d5ccb9' }}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center border border-stone-300 bg-white cursor-pointer"
          aria-label="Close achievements composer"
        >
          ✕
        </button>

        <p className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: OLIVE }}>
          Achievements Studio · Direct Publish
        </p>
        <h2 className="text-2xl mt-1" style={{ fontFamily: headingFont, color: FOREST }}>
          Record Milestone, Recognition or Story
        </h2>
        <p className="text-xs mt-1 mb-4" style={{ color: '#5f5a4f' }}>
          {canManageBackend
            ? 'Signed-in workspace: items and uploads save directly to the club database.'
            : 'Saves immediately in this browser archive. Certificates, portraits & story covers accept both links and files.'}
        </p>

        <div className="flex flex-wrap gap-1.5 pb-4 mb-5 border-b border-stone-300" role="tablist" aria-label="Achievement entry types">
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
              className="px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors"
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

        <form onSubmit={handleSubmit} className="space-y-4">
          {kind === 'stat' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Metric Label *</span>
                  <input
                    type="text"
                    required
                    value={statForm.label}
                    onChange={e => setStatForm(p => ({ ...p, label: e.target.value }))}
                    placeholder="e.g. Native Saplings Planted"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Numeric Value *</span>
                  <input
                    type="number"
                    required
                    min="0"
                    value={statForm.value}
                    onChange={e => setStatForm(p => ({ ...p, value: e.target.value }))}
                    placeholder="e.g. 1250"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Unit</span>
                  <input
                    type="text"
                    value={statForm.unit}
                    onChange={e => setStatForm(p => ({ ...p, unit: e.target.value }))}
                    placeholder="trees, kg, kWh..."
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Vector Icon</span>
                  <select
                    value={statForm.icon}
                    onChange={e => setStatForm(p => ({ ...p, icon: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  >
                    {iconOptions.map(opt => (
                      <option key={opt.id} value={opt.id}>{opt.label}</option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Year</span>
                  <input
                    type="number"
                    value={statForm.year}
                    onChange={e => setStatForm(p => ({ ...p, year: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-semibold" style={{ color: FOREST }}>Verification Note</span>
                <textarea
                  rows={2}
                  value={statForm.description}
                  onChange={e => setStatForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="How and where this environmental outcome was measured..."
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                  style={{ borderColor: `${OLIVE}66` }}
                />
              </label>
            </>
          )}

          {kind === 'award' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Award Title *</span>
                  <input
                    type="text"
                    required
                    value={awardForm.title}
                    onChange={e => setAwardForm(p => ({ ...p, title: e.target.value }))}
                    placeholder="Green Campus Excellence Honor"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Awarding Body</span>
                  <input
                    type="text"
                    value={awardForm.organization}
                    onChange={e => setAwardForm(p => ({ ...p, organization: e.target.value }))}
                    placeholder="University Sustainability Council"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Recipient</span>
                  <input
                    type="text"
                    value={awardForm.recipient}
                    onChange={e => setAwardForm(p => ({ ...p, recipient: e.target.value }))}
                    placeholder="Eco Club Student Wing"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Category</span>
                  <select
                    value={awardForm.category}
                    onChange={e => setAwardForm(p => ({ ...p, category: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white capitalize"
                    style={{ borderColor: `${OLIVE}66` }}
                  >
                    {getAwardCategories().map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Year</span>
                  <input
                    type="number"
                    value={awardForm.year}
                    onChange={e => setAwardForm(p => ({ ...p, year: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Measured Outcome Pill</span>
                  <input
                    type="text"
                    value={awardForm.impactMetric}
                    onChange={e => setAwardForm(p => ({ ...p, impactMetric: e.target.value }))}
                    placeholder="42% single-use plastic reduction"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Linked Event</span>
                  <select
                    value={awardForm.eventId}
                    onChange={e => setAwardForm(p => ({ ...p, eventId: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  >
                    <option value="">None</option>
                    {events.map(ev => (
                      <option key={ev.id} value={ev.id}>{ev.title}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-semibold" style={{ color: FOREST }}>Citation Description</span>
                <textarea
                  rows={2}
                  value={awardForm.description}
                  onChange={e => setAwardForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Summary of impact recognized by the award..."
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                  style={{ borderColor: `${OLIVE}66` }}
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer" style={{ color: FOREST }}>
                <input
                  type="checkbox"
                  checked={awardForm.featured}
                  onChange={e => setAwardForm(p => ({ ...p, featured: e.target.checked }))}
                />
                Highlight as Featured Honor
              </label>
            </>
          )}

          {kind === 'certificate' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Certificate Title *</span>
                  <input
                    type="text"
                    required
                    value={certForm.title}
                    onChange={e => setCertForm(p => ({ ...p, title: e.target.value }))}
                    placeholder="ISO Green Audit Accreditation"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Issued By</span>
                  <input
                    type="text"
                    value={certForm.issuedBy}
                    onChange={e => setCertForm(p => ({ ...p, issuedBy: e.target.value }))}
                    placeholder="Department of Environment"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Recipient</span>
                  <input
                    type="text"
                    value={certForm.recipientName}
                    onChange={e => setCertForm(p => ({ ...p, recipientName: e.target.value }))}
                    placeholder="Eco Club / Team"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Year</span>
                  <input
                    type="number"
                    value={certForm.year}
                    onChange={e => setCertForm(p => ({ ...p, year: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Download Policy</span>
                  <select
                    value={certForm.downloadPolicy}
                    onChange={e => setCertForm(p => ({ ...p, downloadPolicy: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  >
                    <option value="public">Public download</option>
                    <option value="members">Members download</option>
                    <option value="restricted">Preview only</option>
                  </select>
                </label>
              </div>

              <DualMediaInput
                label="Certificate Preview Image"
                value={certForm.imageUrl}
                onChange={url => setCertForm(p => ({ ...p, imageUrl: url }))}
                kind="image"
                accept="image/*"
                placeholder="Paste certificate image URL or upload/drop JPG/PNG"
                canUploadBackend={canManageBackend}
              />

              <DualMediaInput
                label="Downloadable PDF or Document (Optional)"
                value={certForm.downloadUrl}
                onChange={url => setCertForm(p => ({ ...p, downloadUrl: url }))}
                kind="document"
                accept="application/pdf,.pdf,image/*"
                placeholder="Paste PDF/doc link or upload/drop PDF or certificate image"
                canUploadBackend={canManageBackend}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Linked Event</span>
                  <select
                    value={certForm.eventId}
                    onChange={e => setCertForm(p => ({ ...p, eventId: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  >
                    <option value="">None</option>
                    {events.map(ev => (
                      <option key={ev.id} value={ev.id}>{ev.title}</option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Summary</span>
                  <input
                    type="text"
                    value={certForm.description}
                    onChange={e => setCertForm(p => ({ ...p, description: e.target.value }))}
                    placeholder="Verification details..."
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
              </div>
            </>
          )}

          {kind === 'timeline' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Milestone Title *</span>
                  <input
                    type="text"
                    required
                    value={tlForm.title}
                    onChange={e => setTlForm(p => ({ ...p, title: e.target.value }))}
                    placeholder="Completed North Campus Micro-Forest"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Milestone Date</span>
                  <input
                    type="date"
                    value={tlForm.date}
                    onChange={e => setTlForm(p => ({ ...p, date: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Category</span>
                  <select
                    value={tlForm.category}
                    onChange={e => setTlForm(p => ({ ...p, category: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white capitalize"
                    style={{ borderColor: `${OLIVE}66` }}
                  >
                    {getAwardCategories().map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Year</span>
                  <input
                    type="number"
                    value={tlForm.year}
                    onChange={e => setTlForm(p => ({ ...p, year: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Linked Event</span>
                  <select
                    value={tlForm.eventId}
                    onChange={e => setTlForm(p => ({ ...p, eventId: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  >
                    <option value="">None</option>
                    {events.map(ev => (
                      <option key={ev.id} value={ev.id}>{ev.title}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-semibold" style={{ color: FOREST }}>Milestone Narrative</span>
                <textarea
                  rows={3}
                  value={tlForm.description}
                  onChange={e => setTlForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Key participants, ecosystem impact, and next steps..."
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                  style={{ borderColor: `${OLIVE}66` }}
                />
              </label>
            </>
          )}

          {kind === 'hall' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Member Name *</span>
                  <input
                    type="text"
                    required
                    value={hallForm.name}
                    onChange={e => setHallForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="Aarav Verma"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Role / Leadership</span>
                  <input
                    type="text"
                    value={hallForm.role}
                    onChange={e => setHallForm(p => ({ ...p, role: e.target.value }))}
                    placeholder="Field Restoration Lead"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Honor Badge</span>
                  <input
                    type="text"
                    value={hallForm.honorBadge}
                    onChange={e => setHallForm(p => ({ ...p, honorBadge: e.target.value }))}
                    placeholder="Green Steward 2026"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Year</span>
                  <input
                    type="number"
                    value={hallForm.year}
                    onChange={e => setHallForm(p => ({ ...p, year: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
              </div>
              <DualMediaInput
                label="Portrait Photo (Optional)"
                value={hallForm.photoUrl}
                onChange={url => setHallForm(p => ({ ...p, photoUrl: url }))}
                kind="image"
                accept="image/*"
                placeholder="Paste portrait photo URL or upload/drop file"
                canUploadBackend={canManageBackend}
              />
              <label className="block space-y-1">
                <span className="text-xs font-semibold" style={{ color: FOREST }}>Key Contribution</span>
                <textarea
                  rows={2}
                  value={hallForm.contribution}
                  onChange={e => setHallForm(p => ({ ...p, contribution: e.target.value }))}
                  placeholder="Highlights of leadership, drives coordinated, or mentoring impact..."
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                  style={{ borderColor: `${OLIVE}66` }}
                />
              </label>
            </>
          )}

          {kind === 'story' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Story Headline *</span>
                  <input
                    type="text"
                    required
                    value={storyForm.title}
                    onChange={e => setStoryForm(p => ({ ...p, title: e.target.value }))}
                    placeholder="How Students Converted Hostel Waste into Compost"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Author</span>
                  <input
                    type="text"
                    value={storyForm.authorName}
                    onChange={e => setStoryForm(p => ({ ...p, authorName: e.target.value }))}
                    placeholder="Priya Nair"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
              </div>
              <DualMediaInput
                label="Cover Image"
                value={storyForm.imageUrl}
                onChange={url => setStoryForm(p => ({ ...p, imageUrl: url }))}
                kind="image"
                accept="image/*"
                placeholder="Paste story cover link or upload/drop JPG/PNG/WebP"
                canUploadBackend={canManageBackend}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Category</span>
                  <select
                    value={storyForm.category}
                    onChange={e => setStoryForm(p => ({ ...p, category: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white capitalize"
                    style={{ borderColor: `${OLIVE}66` }}
                  >
                    {getAwardCategories().map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Year</span>
                  <input
                    type="number"
                    value={storyForm.year}
                    onChange={e => setStoryForm(p => ({ ...p, year: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: FOREST }}>Linked Event</span>
                  <select
                    value={storyForm.eventId}
                    onChange={e => setStoryForm(p => ({ ...p, eventId: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                    style={{ borderColor: `${OLIVE}66` }}
                  >
                    <option value="">None</option>
                    {events.map(ev => (
                      <option key={ev.id} value={ev.id}>{ev.title}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-semibold" style={{ color: FOREST }}>Story Narrative</span>
                <textarea
                  rows={3}
                  value={storyForm.content}
                  onChange={e => setStoryForm(p => ({ ...p, content: e.target.value }))}
                  placeholder="Share challenges, community involvement, and lasting environmental change..."
                  className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                  style={{ borderColor: `${OLIVE}66` }}
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer" style={{ color: FOREST }}>
                <input
                  type="checkbox"
                  checked={storyForm.featured}
                  onChange={e => setStoryForm(p => ({ ...p, featured: e.target.checked }))}
                />
                Feature as Flagship Magazine Story
              </label>
            </>
          )}

          {error && <p className="text-xs font-semibold text-red-700" role="alert">{error}</p>}

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-300">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer bg-white"
              style={{ borderColor: OLIVE, color: FOREST }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-full text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
              style={{ backgroundColor: FOREST, color: IVORY }}
            >
              {saving ? 'Saving...' : 'Save & Publish'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
