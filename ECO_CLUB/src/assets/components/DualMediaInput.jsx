import { useState } from 'react'
import { api } from '../data/api'
import { imageAddress } from '../data/events'
import { showToast } from '../data/toast'

const FOREST = '#214E34'
const IVORY = '#F8F7F2'
const OLIVE = '#8A9A5B'

/**
 * Compress an image File to a bounded JPEG data URL for offline/guest persistence.
 */
function readImageAsCompressedDataUrl(file, maxDim = 1400, quality = 0.84) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read selected image file.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'))
      img.onload = () => {
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(String(reader.result))
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

/**
 * Dual input supporting pasted public URLs (including Google Images links)
 * as well as direct file browsing and drag-and-drop uploads.
 */
export default function DualMediaInput({
  label,
  value,
  onChange,
  kind = 'image',
  accept = 'image/*',
  placeholder = 'Paste URL link (https://...) or upload a file',
  canUploadBackend = false,
  required = false,
}) {
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [errMsg, setErrMsg] = useState('')
  const [previewOk, setPreviewOk] = useState(true)

  async function processFile(file) {
    if (!file) return
    setBusy(true)
    setErrMsg('')
    try {
      if (canUploadBackend) {
        const uploadKind = kind === 'document' ? 'certificate' : kind
        const res = await api.uploadFile(file, uploadKind)
        onChange(res.url)
        setPreviewOk(true)
        showToast(`Uploaded ${file.name} to server`)
      } else if (kind === 'video') {
        if (!file.type.startsWith('video/')) {
          throw new Error('Please choose a valid MP4, WebM, or MOV video file.')
        }
        const blobUrl = URL.createObjectURL(file)
        onChange(blobUrl)
        showToast(`Loaded "${file.name}" for this session`)
      } else if (kind === 'document') {
        if (file.type.startsWith('image/')) {
          const dataUrl = await readImageAsCompressedDataUrl(file)
          onChange(dataUrl)
          setPreviewOk(true)
          showToast(`Attached "${file.name}" cleanly`)
        } else if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
          const blobUrl = URL.createObjectURL(file)
          onChange(blobUrl)
          showToast(`Attached PDF "${file.name}" for this session`)
        } else {
          throw new Error('Please select a PDF or image certificate file.')
        }
      } else {
        if (!file.type.startsWith('image/')) {
          throw new Error('Please choose an image file (JPG, PNG, WebP, GIF).')
        }
        const dataUrl = await readImageAsCompressedDataUrl(file)
        onChange(dataUrl)
        setPreviewOk(true)
        showToast(`Loaded "${file.name}" cleanly`)
      }
    } catch (err) {
      const msg = err.message || 'Could not process selected file.'
      setErrMsg(msg)
      showToast(msg, 'error')
    } finally {
      setBusy(false)
    }
  }

  function handleUrlChange(raw) {
    setErrMsg('')
    setPreviewOk(true)
    let cleaned = raw
    if (
      (kind === 'image' || kind === 'document') &&
      raw.trim() &&
      !raw.startsWith('data:') &&
      !raw.startsWith('/uploads/') &&
      !raw.startsWith('blob:')
    ) {
      try {
        cleaned = imageAddress(raw)
      } catch {
        // Keep partial input while user types
      }
    }
    onChange(cleaned)
  }

  const displayValue = value?.startsWith('data:')
    ? '[Attached local image]'
    : value?.startsWith('blob:')
    ? '[Attached session file]'
    : value || ''

  return (
    <div
      className={`upload-dropzone space-y-2${dragging ? ' dragging' : ''}`}
      onDragOver={e => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => {
        e.preventDefault()
        setDragging(false)
        const file = e.dataTransfer?.files?.[0]
        processFile(file)
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold" style={{ color: FOREST }}>
          {label}{required ? ' *' : ''}
        </span>
        <span className="text-[11px]" style={{ color: '#6b6558' }}>
          Link URL or File Upload / Drag &amp; Drop
        </span>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <input
          type="text"
          required={required}
          value={displayValue}
          onChange={e => handleUrlChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border text-sm bg-white"
          style={{ borderColor: `${OLIVE}66` }}
        />
        <label
          className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90 flex-none"
          style={{ backgroundColor: FOREST, color: IVORY }}
        >
          {busy ? 'Loading...' : 'Choose File'}
          <input
            type="file"
            accept={accept}
            disabled={busy}
            className="hidden"
            onChange={e => {
              const file = e.target.files?.[0]
              e.target.value = ''
              processFile(file)
            }}
          />
        </label>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="px-2.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer bg-white"
            style={{ borderColor: '#cfc6b4', color: '#5f5a4f' }}
          >
            Clear
          </button>
        )}
      </div>

      {errMsg && <p className="text-xs text-red-700" role="alert">{errMsg}</p>}

      {kind === 'image' && value && (
        <div className="pt-1 flex items-center gap-3">
          {previewOk ? (
            <img
              src={value}
              alt="Preview"
              className="h-20 w-32 object-cover rounded-lg border border-stone-300 bg-white"
              onError={() => setPreviewOk(false)}
            />
          ) : (
            <span className="text-xs text-amber-800">
              Preview unavailable — verify that the link points directly to the image.
            </span>
          )}
        </div>
      )}
    </div>
  )
}
