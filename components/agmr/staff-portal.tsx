'use client'

import { AnimatePresence, motion } from 'motion/react'
import { Download, Lock, LogOut, Megaphone, Printer, QrCode, ShieldCheck } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { BLOCKS, type Block } from '@/lib/agmr-data'
import { GlassModal } from './overlays'
import { GlassButton, ICON, ObsidianButton, SPRING_EASE } from './primitives'
import { useApp } from './store'

export function AdminBar() {
  const { isAdmin, staffEmail, openEditBanner, openQrPoster, exportCsv, adminSignOut } = useApp()
  return (
    <AnimatePresence initial={false}>
      {isAdmin && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.45, ease: SPRING_EASE }}
          className="mx-auto mt-3 max-w-5xl overflow-hidden px-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/90 bg-white/75 py-2.5 pr-2.5 pl-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_10px_28px_-10px_rgba(15,23,42,0.12)] backdrop-blur-2xl">
            <div className="flex items-center gap-2 text-xs font-medium text-obsidian">
              <ShieldCheck className="size-4 text-resolved" {...ICON} />
              <span className="font-semibold">Staff Mode Active</span>
              <span className="hidden text-slate-ink sm:inline">
                — Click any ticket to update status, assign crew, or attach proof photo ({staffEmail})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={openEditBanner}
                className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <Megaphone className="size-3.5" {...ICON} />
                Maintenance Banner
              </button>
              <button
                type="button"
                onClick={openQrPoster}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-obsidian ring-1 ring-obsidian/10 transition-colors hover:bg-white"
              >
                <QrCode className="size-3.5" {...ICON} />
                Room QR Poster
              </button>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-obsidian ring-1 ring-obsidian/10 transition-colors hover:bg-white"
              >
                <Download className="size-3.5" {...ICON} />
                Export CSV
              </button>
              <button
                type="button"
                onClick={adminSignOut}
                className="inline-flex items-center gap-1.5 rounded-full bg-open-tint px-3 py-1.5 text-xs font-semibold text-open transition-opacity hover:opacity-90"
              >
                <LogOut className="size-3.5" {...ICON} />
                Sign Out
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function AppFooter() {
  const { isAdmin, openStaffLogin, adminSignOut } = useApp()

  useEffect(() => {
    if (window.location.hash === '#admin' || window.location.pathname === '/admin') {
      openStaffLogin()
    }
  }, [openStaffLogin])

  return (
    <footer className="mx-auto mt-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-obsidian/[0.06] px-4 py-8 text-xs text-slate-ink sm:px-6">
      <div className="flex items-center gap-2">
        <span className="font-semibold text-obsidian">agmrcare</span>
        <span>·</span>
        <span>A. G. M. Rural College of Engineering &amp; Technology</span>
      </div>
      {isAdmin ? (
        <button
          type="button"
          onClick={adminSignOut}
          className="inline-flex items-center gap-1.5 rounded-full bg-resolved-tint px-3 py-1 font-semibold text-resolved transition-opacity hover:opacity-85"
        >
          <ShieldCheck className="size-3.5" {...ICON} />
          Staff Session Active · Sign Out
        </button>
      ) : (
        <button
          type="button"
          onClick={openStaffLogin}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium text-slate-ink/80 transition-colors hover:bg-white/70 hover:text-obsidian"
        >
          <Lock className="size-3" {...ICON} />
          Staff Portal
        </button>
      )}
    </footer>
  )
}

export function StaffLoginModal() {
  const { overlay, close, adminSignIn, showToast } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [attempts, setAttempts] = useState(0)
  const [lockedUntil, setLockedUntil] = useState<number>(0)
  const [now, setNow] = useState(() => Date.now())
  const ids = { email: useId(), pw: useId() }

  useEffect(() => {
    if (lockedUntil <= Date.now()) return
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [lockedUntil])

  const remaining = Math.max(0, Math.ceil((lockedUntil - now) / 1000))
  const locked = remaining > 0

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (locked) return
    const ok = adminSignIn(email, password)
    if (ok) {
      setAttempts(0)
      setError(null)
      setPassword('')
      close()
      showToast('Authenticated as Campus Staff')
      return
    }
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (nextAttempts >= 3) {
      const until = Date.now() + 30_000
      setLockedUntil(until)
      setNow(Date.now())
      setAttempts(0)
      setError('Too many failed attempts. Portal locked for 30 seconds.')
    } else {
      setError(`Invalid staff credentials (${3 - nextAttempts} attempts left).`)
    }
  }

  return (
    <GlassModal open={overlay.kind === 'staff-login'} onClose={close} title="Staff Portal">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="flex items-center gap-3 rounded-2xl bg-orb-sky/60 p-3 ring-1 ring-inset ring-white">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-obsidian text-primary-foreground">
            <ShieldCheck className="size-4" {...ICON} />
          </span>
          <p className="text-xs leading-relaxed text-slate-ink">
            Restricted to verified facilities &amp; administration staff. Public registration is disabled.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={ids.email} className="text-[13px] font-semibold text-obsidian">
            Staff Email
          </label>
          <input
            id={ids.email}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="agmr@gmail.com"
            autoComplete="username"
            disabled={locked}
            className="field"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={ids.pw} className="text-[13px] font-semibold text-obsidian">
            Password
          </label>
          <input
            id={ids.pw}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
            disabled={locked}
            className="field"
          />
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-open-tint px-3 py-2 text-xs font-medium text-open">
            {locked ? `Portal locked. Try again in ${remaining}s.` : error}
          </p>
        )}

        <ObsidianButton type="submit" disabled={locked} className="w-full">
          <Lock className="size-4" {...ICON} />
          {locked ? `Locked (${remaining}s)` : 'Authenticate Staff'}
        </ObsidianButton>

      </form>
    </GlassModal>
  )
}

export function EditBannerModal() {
  const { overlay, close, maintenance, updateMaintenance, showToast } = useApp()
  const [title, setTitle] = useState(maintenance.title)
  const [windowText, setWindowText] = useState(maintenance.window)
  const [detail, setDetail] = useState(maintenance.detail)
  const [active, setActive] = useState(maintenance.active)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    await updateMaintenance({
      title: title.trim() || 'Scheduled Maintenance',
      window: windowText.trim(),
      detail: detail.trim(),
      active,
    })
    close()
    showToast('Maintenance banner updated')
  }

  return (
    <GlassModal open={overlay.kind === 'edit-banner'} onClose={close} title="Edit Maintenance Banner">
      <form onSubmit={save} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-obsidian">Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="field" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-obsidian">Time Window</label>
          <input value={windowText} onChange={(e) => setWindowText(e.target.value)} placeholder="4:00 PM – 6:00 PM" className="field font-mono" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-obsidian">Notice Detail</label>
          <textarea value={detail} onChange={(e) => setDetail(e.target.value)} rows={3} className="field resize-none" />
        </div>
        <label className="flex items-center gap-2.5 text-xs font-semibold text-obsidian">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-4 accent-obsidian" />
          Show banner to all students
        </label>
        <ObsidianButton type="submit" className="w-full">
          Save Banner
        </ObsidianButton>
      </form>
    </GlassModal>
  )
}

export function QrPosterModal() {
  const { overlay, close, showToast } = useApp()
  const [block, setBlock] = useState<Block>('CSE Block')
  const [room, setRoom] = useState('CSE Lab 3')

  return (
    <GlassModal open={overlay.kind === 'qr-poster'} onClose={close} title="Room QR Poster">
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2.5">
          <select value={block} onChange={(e) => setBlock(e.target.value as Block)} className="field text-xs">
            {BLOCKS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Room name" className="field text-xs" />
        </div>

        <div className="flex flex-col items-center gap-3 rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-obsidian/10">
          <span className="rounded-full bg-obsidian px-3 py-1 text-[11px] font-bold tracking-tight text-primary-foreground">
            agmrcare · Scan to Report
          </span>
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=12&data=${encodeURIComponent(
              `https://agmrcare.vercel.app?block=${encodeURIComponent(block)}&room=${encodeURIComponent(room || 'Room 101')}`,
            )}`}
            alt={`QR code for ${block} ${room}`}
            className="size-40 rounded-2xl border border-obsidian/10 bg-white p-1"
          />
          <div className="flex flex-col">
            <span className="text-sm font-bold text-obsidian">{room || 'Room'}</span>
            <span className="font-mono text-xs text-slate-ink">{block}</span>
          </div>
        </div>

        <GlassButton
          type="button"
          onClick={() => {
            window.print()
            showToast(`Prepared QR poster for ${room}`)
          }}
          className="w-full"
        >
          <Printer className="size-4" {...ICON} />
          Print Room Poster
        </GlassButton>
      </div>
    </GlassModal>
  )
}
