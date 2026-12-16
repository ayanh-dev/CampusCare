'use client'

import { motion } from 'motion/react'
import { Plus, QrCode, UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ICON } from './primitives'
import { useApp, type View } from './store'

const TABS: { label: string; view: View }[] = [
  { label: 'Dashboard', view: 'dashboard' },
  { label: 'Blocks', view: 'blocks' },
  { label: 'Analytics & Heroes', view: 'analytics' },
]

export function TopNav() {
  const { openQr, openLogin, openReport, user, view, setView, synced, complaints } = useApp()

  const go = (next: View) => {
    setView(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const tabs = (id: string, className: string) => (
    <div className={className}>
      {TABS.map((tab) => {
        const isActive = view === tab.view
        return (
          <button
            key={tab.view}
            type="button"
            onClick={() => go(tab.view)}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'relative shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors duration-300',
              isActive ? 'text-obsidian' : 'text-slate-ink hover:text-obsidian',
            )}
          >
            {isActive && (
              <motion.span
                layoutId={id}
                className="absolute inset-0 rounded-full bg-white shadow-[inset_0_1px_1px_rgba(255,255,255,1),0_4px_12px_-4px_rgba(15,23,42,0.15)]"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative">{tab.label}</span>
          </button>
        )
      })}
    </div>
  )

  return (
    <header className="sticky top-3 z-30 flex flex-col gap-2 px-3 sm:top-4">
      <nav
        aria-label="Primary"
        className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 rounded-full border border-white/90 bg-white/80 py-2 pr-2 pl-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_14px_38px_-12px_rgba(15,23,42,0.12)] backdrop-blur-2xl"
      >
        <button
          type="button"
          onClick={() => go('dashboard')}
          className="flex items-center gap-2.5 text-left"
          aria-label="agmrcare home"
        >
          <span className="grid size-8 place-items-center rounded-xl bg-obsidian text-[13px] font-bold text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
            a
          </span>
          <span className="text-[15px] font-bold tracking-[-0.03em] text-obsidian">agmrcare</span>
          <span className="hidden items-center gap-1.5 rounded-full bg-resolved-tint px-2 py-0.5 text-[11px] font-semibold text-resolved sm:inline-flex">
            <span className="live-dot size-1.5 rounded-full bg-resolved" aria-hidden />
            {synced ? `Synced (${complaints.length})` : 'Syncing…'}
          </span>
        </button>

        {tabs(
          'nav-indicator',
          'hidden items-center rounded-full bg-obsidian/[0.045] p-1 ring-1 ring-inset ring-obsidian/[0.04] md:flex',
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openReport()}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-2 text-[13px] font-semibold text-obsidian ring-1 ring-inset ring-obsidian/10 transition-all duration-300 ease-spring hover:bg-white active:scale-95"
          >
            <Plus className="size-3.5" {...ICON} />
            <span className="hidden sm:inline">Report</span>
          </button>
          <button
            type="button"
            onClick={openQr}
            className="grid size-9 place-items-center rounded-full text-obsidian transition-all duration-300 ease-spring hover:bg-white/90 active:scale-95"
          >
            <QrCode className="size-[18px]" {...ICON} />
            <span className="sr-only">Scan room QR</span>
          </button>
          <button
            type="button"
            onClick={openLogin}
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold transition-all duration-500 ease-spring active:scale-[0.97] sm:px-4',
              user
                ? 'bg-white/90 text-obsidian ring-1 ring-obsidian/10 hover:bg-white'
                : 'bg-obsidian text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-obsidian/90',
            )}
          >
            <UserRound className="size-4" {...ICON} />
            {user ? <span className="font-mono text-xs tracking-tight">{user.usn}</span> : 'USN Login'}
          </button>
        </div>
      </nav>

      <nav aria-label="Sections" className="mx-auto flex w-full max-w-5xl justify-center md:hidden">
        {tabs('nav-indicator-mobile', 'flex max-w-full items-center overflow-x-auto rounded-full border border-white/90 bg-white/80 p-1 backdrop-blur-2xl')}
      </nav>
    </header>
  )
}
