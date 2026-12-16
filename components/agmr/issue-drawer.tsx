'use client'

import { Camera, Check, MapPin, ShieldCheck, Tag, Trash2, UserRound } from 'lucide-react'
import { useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { formatAgo, formatTicket, type Complaint, type Status } from '@/lib/agmr-data'
import { compressImage } from '@/lib/firebase'
import { PriorityBadge, UpvotePill } from './complaint-card'
import { GlassDrawer } from './overlays'
import { ICON, StatusPill } from './primitives'
import { useApp } from './store'

const STATUSES: Status[] = ['Open', 'In Progress', 'Resolved']
const CREWS = [
  'Suresh K. · Plumbing',
  'Manjunath B. · Electrical',
  'Manjunath B. · HVAC',
  'IT Support Desk',
  'Housekeeping Team A',
  'Housekeeping Team B',
  'Lab Technician Desk',
]

export function IssueDrawer() {
  const { overlay, close, complaints } = useApp()
  const open = overlay.kind === 'issue'
  const [shownId, setShownId] = useState<string | null>(null)
  if (overlay.kind === 'issue' && overlay.id !== shownId) setShownId(overlay.id)
  const complaint = complaints.find((c) => c.id === shownId)

  return (
    <GlassDrawer
      open={open && !!complaint}
      onClose={close}
      title={complaint ? `${complaint.title} – ${complaint.room}` : 'Issue'}
      eyebrow={
        complaint && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-medium text-slate-ink">{formatTicket(complaint)}</span>
            <PriorityBadge priority={complaint.priority} />
            <StatusPill status={complaint.status} />
          </div>
        )
      }
      footer={
        complaint && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] text-slate-ink">Affects you too?</span>
            <UpvotePill complaint={complaint} size="lg" />
          </div>
        )
      }
    >
      {complaint && <IssueBody complaint={complaint} />}
    </GlassDrawer>
  )
}

function IssueBody({ complaint }: { complaint: Complaint }) {
  const { isAdmin, updateComplaint, deleteComplaint, showToast } = useApp()
  const [note, setNote] = useState(complaint.adminNote ?? '')
  const proofRef = useRef<HTMLInputElement>(null)

  const steps = [
    { label: 'Reported', detail: `${complaint.reporter} · ${formatAgo(complaint.minutesAgo)}`, done: true },
    {
      label: 'Assigned',
      detail: complaint.assignee ?? 'Awaiting facilities desk',
      done: complaint.status !== 'Open' || Boolean(complaint.assignee),
    },
    {
      label: 'In Progress',
      detail: complaint.status === 'Open' ? 'Not started' : 'Technician on site',
      done: complaint.status !== 'Open',
    },
    ...(complaint.status === 'Resolved' ? [{ label: 'Resolved', detail: 'Verified by staff & reporter', done: true }] : []),
  ]
  const current = steps.findLastIndex((s) => s.done)

  const onProofFile = async (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return
    try {
      const b64 = await compressImage(file)
      await updateComplaint(complaint.id, { proofPhotoUrl: b64 })
      showToast(`Proof photo saved to ${formatTicket(complaint)}`)
    } catch {
      showToast('Failed to upload proof photo')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {isAdmin && (
        <section
          aria-label="Staff controls"
          className="flex flex-col gap-3.5 rounded-2xl border border-white/90 bg-orb-sky/45 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-obsidian">
              <ShieldCheck className="size-4 text-resolved" {...ICON} />
              Staff Actions
            </div>
            <button
              type="button"
              onClick={() => deleteComplaint(complaint.id)}
              className="inline-flex items-center gap-1 rounded-full bg-open-tint px-2.5 py-1 text-[11px] font-semibold text-open hover:opacity-85"
            >
              <Trash2 className="size-3" {...ICON} />
              Delete
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-ink">Update Status</span>
            <div className="grid grid-cols-3 gap-1.5">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={async () => {
                    await updateComplaint(complaint.id, { status: s })
                    showToast(`${formatTicket(complaint)} marked ${s}`)
                  }}
                  className={cn(
                    'rounded-full py-1.5 text-xs font-semibold ring-1 ring-inset transition-all duration-300',
                    complaint.status === s
                      ? 'bg-obsidian text-primary-foreground ring-obsidian'
                      : 'bg-white/80 text-slate-ink ring-white hover:bg-white hover:text-obsidian',
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="staff-crew-select" className="text-xs font-medium text-slate-ink">
              Assign Crew
            </label>
            <select
              id="staff-crew-select"
              value={complaint.assignee ?? ''}
              onChange={async (e) => {
                const val = e.target.value || undefined
                await updateComplaint(complaint.id, { assignee: val })
                if (val) showToast(`Assigned ${val}`)
              }}
              className="field py-2 text-xs"
            >
              <option value="">Unassigned</option>
              {CREWS.map((crew) => (
                <option key={crew} value={crew}>
                  {crew}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="staff-admin-note" className="text-xs font-medium text-slate-ink">
              Staff Note
            </label>
            <div className="flex gap-1.5">
              <input
                id="staff-admin-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Parts ordered / ETA…"
                className="field py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  await updateComplaint(complaint.id, { adminNote: note.trim() })
                  showToast('Staff note saved')
                }}
                className="shrink-0 rounded-xl bg-obsidian px-3 text-xs font-semibold text-primary-foreground"
              >
                Save
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-xs font-medium text-slate-ink">Resolution Proof</span>
            <button
              type="button"
              onClick={() => proofRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-obsidian ring-1 ring-white transition-colors hover:bg-white"
            >
              <Camera className="size-3.5" {...ICON} />
              {complaint.proofPhotoUrl ? 'Replace Proof' : 'Attach Proof Photo'}
            </button>
            <input
              ref={proofRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => onProofFile(e.target.files?.[0])}
            />
          </div>
        </section>
      )}

      {complaint.adminNote && (
        <div className="rounded-2xl bg-orb-sand/60 px-4 py-3 text-xs text-[#78350F] ring-1 ring-inset ring-white">
          <span className="font-semibold">Staff update:</span> {complaint.adminNote}
        </div>
      )}

      {complaint.photoUrl && (
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-ink">Reported Photo</span>
          <img
            src={complaint.photoUrl}
            alt={`Photo attached to ${complaint.title}`}
            className="h-44 w-full rounded-2xl object-cover ring-1 ring-white"
          />
        </div>
      )}

      {complaint.proofPhotoUrl && (
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-resolved">Staff Resolution Proof</span>
          <img
            src={complaint.proofPhotoUrl}
            alt={`Resolution proof for ${complaint.title}`}
            className="h-44 w-full rounded-2xl object-cover ring-1 ring-white"
          />
        </div>
      )}

      <p className="text-[15px] leading-relaxed text-slate-ink text-pretty">{complaint.description}</p>

      <dl className="grid grid-cols-2 gap-2">
        {[
          { icon: MapPin, label: 'Location', value: `${complaint.block} · ${complaint.room}` },
          { icon: Tag, label: 'Category', value: complaint.category },
          { icon: UserRound, label: 'Reporter', value: complaint.reporter },
          { icon: Check, label: 'Me Too', value: `${complaint.upvotes} students`, mono: true },
        ].map((m) => (
          <div key={m.label} className="flex flex-col gap-1 rounded-2xl bg-white/55 px-3.5 py-3 ring-1 ring-inset ring-white">
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-ink">
              <m.icon className="size-3" {...ICON} />
              {m.label}
            </dt>
            <dd className={cn('truncate text-sm font-semibold text-obsidian', m.mono && 'font-mono')}>{m.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="timeline-heading" className="flex flex-col gap-3">
        <h3 id="timeline-heading" className="text-[13px] font-semibold text-obsidian">
          Status timeline
        </h3>
        <ol className="flex flex-col">
          {steps.map((s, i) => (
            <li key={s.label} className="relative flex gap-3.5 pb-5 last:pb-0">
              {i < steps.length - 1 && (
                <span
                  aria-hidden
                  className={cn(
                    'absolute top-7 left-[13px] h-[calc(100%-1.75rem)] w-px',
                    steps[i + 1].done ? 'bg-obsidian/70' : 'bg-obsidian/10',
                  )}
                />
              )}
              <span
                className={cn(
                  'relative grid size-7 shrink-0 place-items-center rounded-full ring-1 ring-inset',
                  s.done ? 'bg-obsidian text-primary-foreground ring-obsidian' : 'bg-white/70 text-slate-ink ring-white',
                  i === current && complaint.status !== 'Resolved' && 'shadow-[0_0_0_5px_rgba(15,23,42,0.07)]',
                )}
              >
                {s.done ? <Check className="size-3.5" {...ICON} /> : <span className="size-1.5 rounded-full bg-slate-ink/40" />}
              </span>
              <div className="flex flex-col gap-0.5 pt-0.5">
                <span className={cn('text-sm font-semibold', s.done ? 'text-obsidian' : 'text-slate-ink')}>{s.label}</span>
                <span className="text-xs text-slate-ink">{s.detail}</span>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
