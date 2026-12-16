'use client'

import { ImagePlus, QrCode, Trash2 } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { BLOCKS, CATEGORIES, PRIORITIES, type Block, type Category, type Priority } from '@/lib/agmr-data'
import { compressImage } from '@/lib/firebase'
import { GlassDrawer } from './overlays'
import { ICON, ObsidianButton } from './primitives'
import { useApp, type ReportPrefill } from './store'

export function ReportDrawer() {
  const { overlay, close } = useApp()
  const open = overlay.kind === 'report'
  const prefill = overlay.kind === 'report' ? overlay.prefill : undefined

  return (
    <GlassDrawer
      open={open}
      onClose={close}
      title="Report an Issue"
      eyebrow={<span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-ink">New ticket</span>}
    >
      <ReportForm prefill={prefill} />
    </GlassDrawer>
  )
}

function ReportForm({ prefill }: { prefill?: ReportPrefill }) {
  const { addComplaint, openQr, close, showToast, user } = useApp()
  const [category, setCategory] = useState<Category | null>(prefill?.category ?? null)
  const [priority, setPriority] = useState<Priority>('Medium')
  const [block, setBlock] = useState<Block | ''>(prefill?.block ?? '')
  const [room, setRoom] = useState(prefill?.room ?? '')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [photo, setPhoto] = useState<{ url: string; name: string } | null>(null)
  const [dragging, setDragging] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const ids = { block: useId(), room: useId(), title: useId(), desc: useId(), cat: useId(), prio: useId() }

  const takeFile = async (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return setError('Please attach an image file.')
    if (file.size > 8 * 1024 * 1024) return setError('Photo must be under 8 MB.')
    setError(null)
    try {
      const b64 = await compressImage(file)
      setPhoto({ url: b64, name: file.name })
    } catch {
      setError('Could not process that image.')
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!category) return setError('Pick a category.')
    if (!block) return setError('Choose a block.')
    if (!room.trim()) return setError('Enter the room or area.')
    if (title.trim().length < 4) return setError('Give the issue a short title.')
    if (description.trim().length < 10) return setError('Describe the issue in a little more detail.')
    setSubmitting(true)
    setError(null)
    try {
      const ticketCode = await addComplaint({
        title: title.trim().slice(0, 80),
        description: description.trim().slice(0, 600),
        category,
        priority,
        block,
        room: room.trim().slice(0, 40),
        photoUrl: photo?.url,
        isAnonymous,
      })
      close()
      showToast(`${ticketCode} synced to Firestore${user && !isAnonymous ? ' · +10 pts' : ''}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit complaint.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <button
        type="button"
        onClick={openQr}
        className={cn(
          'flex items-center gap-3 rounded-2xl px-4 py-3 text-left ring-1 ring-inset transition-all duration-500 ease-spring active:scale-[0.99]',
          prefill?.room ? 'bg-resolved-tint ring-white' : 'bg-orb-sky/70 ring-white hover:bg-orb-sky',
        )}
      >
        <span className="grid size-9 place-items-center rounded-xl bg-white/80 text-obsidian">
          <QrCode className="size-4" {...ICON} />
        </span>
        <span className="flex flex-col">
          <span className="text-sm font-semibold text-obsidian">
            {prefill?.room ? `Filled from QR · ${prefill.room}` : 'Quick Fill via Room QR'}
          </span>
          <span className="text-xs text-slate-ink">
            {prefill?.room ? 'Scan again to change location' : 'Scan the sticker by the door to auto-fill location'}
          </span>
        </span>
      </button>

      <fieldset className="flex flex-col gap-2">
        <legend id={ids.cat} className="mb-2 text-[13px] font-semibold text-obsidian">
          Category
        </legend>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby={ids.cat}>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={category === c}
              onClick={() => setCategory(c)}
              className={cn(
                'rounded-full px-3.5 py-2 text-[12.5px] font-semibold ring-1 ring-inset transition-all duration-500 ease-spring active:scale-95',
                category === c
                  ? 'bg-obsidian text-primary-foreground ring-obsidian'
                  : 'bg-white/65 text-slate-ink ring-white hover:bg-white hover:text-obsidian',
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend id={ids.prio} className="mb-2 text-[13px] font-semibold text-obsidian">
          Priority
        </legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-labelledby={ids.prio}>
          {PRIORITIES.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={priority === p}
              onClick={() => setPriority(p)}
              className={cn(
                'rounded-full py-2 text-xs font-semibold ring-1 ring-inset transition-all duration-300',
                priority === p
                  ? 'bg-obsidian text-primary-foreground ring-obsidian'
                  : 'bg-white/65 text-slate-ink ring-white hover:bg-white hover:text-obsidian',
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <label htmlFor={ids.block} className="text-[13px] font-semibold text-obsidian">
            Block
          </label>
          <select id={ids.block} value={block} onChange={(e) => setBlock(e.target.value as Block)} className="field appearance-none">
            <option value="">Select…</option>
            {BLOCKS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={ids.room} className="text-[13px] font-semibold text-obsidian">
            Room
          </label>
          <input
            id={ids.room}
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="e.g. Room 204"
            maxLength={40}
            className="field"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={ids.title} className="text-[13px] font-semibold text-obsidian">
          {"What's wrong?"}
        </label>
        <input
          id={ids.title}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Projector not working"
          maxLength={80}
          className="field"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={ids.desc} className="text-[13px] font-semibold text-obsidian">
          Description
        </label>
        <textarea
          id={ids.desc}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          maxLength={600}
          placeholder="What happened, since when, and how it affects classes…"
          className="field resize-none leading-relaxed"
        />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-semibold text-obsidian">Photo</span>
        {photo ? (
          <div className="relative overflow-hidden rounded-2xl ring-1 ring-white">
            <img src={photo.url} alt={`Attached photo: ${photo.name}`} className="h-40 w-full object-cover" />
            <button
              type="button"
              onClick={() => setPhoto(null)}
              className="absolute top-2 right-2 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-xs font-semibold text-obsidian backdrop-blur-md"
            >
              <Trash2 className="size-3.5" {...ICON} />
              Remove
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              takeFile(e.dataTransfer.files?.[0])
            }}
            className={cn(
              'flex flex-col items-center gap-2 rounded-2xl border-[1.5px] border-dashed px-4 py-6 text-center transition-all duration-500 ease-spring',
              dragging ? 'scale-[1.01] border-obsidian/40 bg-white/90' : 'border-obsidian/15 bg-white/45 hover:bg-white/70',
            )}
          >
            <span className="grid size-10 place-items-center rounded-2xl bg-white/90 text-obsidian ring-1 ring-white">
              <ImagePlus className="size-[18px]" {...ICON} />
            </span>
            <span className="text-sm font-semibold text-obsidian">Drop a photo or click to upload</span>
            <span className="text-xs text-slate-ink">Compressed automatically for Firestore</span>
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => takeFile(e.target.files?.[0])}
        />
      </div>

      <label className="flex items-center gap-2.5 text-xs font-medium text-slate-ink">
        <input
          type="checkbox"
          checked={isAnonymous}
          onChange={(e) => setIsAnonymous(e.target.checked)}
          className="size-4 accent-obsidian"
        />
        Submit anonymously (hides your name on the public feed)
      </label>

      {error && (
        <p role="alert" className="rounded-xl bg-open-tint px-3 py-2 text-[13px] font-medium text-open">
          {error}
        </p>
      )}

      <ObsidianButton type="submit" disabled={submitting} className="w-full py-3.5">
        {submitting ? 'Submitting to Firestore…' : 'Submit Report'}
      </ObsidianButton>
    </form>
  )
}
