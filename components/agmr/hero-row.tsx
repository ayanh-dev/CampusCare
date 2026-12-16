'use client'

import { motion, useScroll, useTransform } from 'motion/react'
import { Plus, ScanLine, Star } from 'lucide-react'
import { useRef } from 'react'
import { BLOCK_META, type Status } from '@/lib/agmr-data'
import { GlassButton, ICON, ObsidianButton, SPRING_EASE, StatusDot } from './primitives'
import { REVEAL_HIDDEN, REVEAL_SHOWN, REVEAL_VIEWPORT, revealTransition } from './reveal'
import { useApp } from './store'

export function HeroRow() {
  const { complaints, openReport, openQr, jumpToBlock } = useApp()
  const sectionRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] })
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 0.96])
  const heroOpacity = useTransform(scrollYProgress, [0, 1], [1, 0.45])
  const resolvedList = complaints.filter((c) => c.status === 'Resolved')
  const open = complaints.filter((c) => c.status === 'Open').length
  const active = complaints.filter((c) => c.status === 'In Progress').length
  const pct = complaints.length ? Math.round((resolvedList.length / complaints.length) * 100) : 0
  const rated = resolvedList.filter((c) => typeof c.rating === 'number')
  const avg = rated.length ? (rated.reduce((s, c) => s + (c.rating ?? 0), 0) / rated.length).toFixed(1) : '5.0'

  const blockStatus = (block: string): Status => {
    const list = complaints.filter((c) => c.block === block)
    if (list.some((c) => c.status === 'Open')) return 'Open'
    if (list.some((c) => c.status === 'In Progress')) return 'In Progress'
    return 'Resolved'
  }

  const metrics = [
    { value: `${pct}%`, label: 'Resolved', sub: `${complaints.length} total logged`, tone: 'text-resolved', star: false },
    { value: open, label: 'Open', sub: 'Awaiting crew', tone: 'text-open', star: false },
    { value: active, label: 'Active', sub: `${avg}/5 avg rating`, tone: 'text-progress', star: true },
  ]

  return (
    <motion.section
      ref={sectionRef}
      style={{ scale: heroScale, opacity: heroOpacity }}
      className="grid min-w-0 origin-top items-end gap-6 lg:grid-cols-[1.05fr_1fr]"
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: SPRING_EASE }}
        className="flex min-w-0 flex-col gap-5"
      >
        <h1 className="font-display text-4xl font-semibold leading-[1.05] text-obsidian text-balance sm:text-5xl lg:text-6xl">
          Campus Operations, Live.
        </h1>
        <p className="max-w-md text-[15px] leading-relaxed text-slate-ink text-pretty">
          Every broken projector, leaking cooler and flickering light — reported, tracked and fixed in the open.
        </p>
        <div className="flex flex-wrap gap-3">
          <ObsidianButton onClick={() => openReport()}>
            <Plus className="size-4" {...ICON} />
            Report an Issue
          </ObsidianButton>
          <GlassButton onClick={openQr}>
            <ScanLine className="size-4" {...ICON} />
            Scan Room QR
          </GlassButton>
        </div>
      </motion.div>

      <motion.div
        id="blocks"
        initial={REVEAL_HIDDEN}
        whileInView={REVEAL_SHOWN}
        viewport={REVEAL_VIEWPORT}
        transition={revealTransition(1)}
        className="glass min-w-0 scroll-mt-32 rounded-3xl p-2"
      >
        <dl className="grid grid-cols-3 gap-2">
          {metrics.map((m, i) => (
            <motion.div
              key={m.label}
              initial={REVEAL_HIDDEN}
              whileInView={REVEAL_SHOWN}
              viewport={REVEAL_VIEWPORT}
              transition={revealTransition(i + 2)}
              className="flex min-w-0 flex-col gap-1 rounded-[1.25rem] bg-white/55 px-3 py-3.5 ring-1 ring-inset ring-white sm:px-4"
            >
              <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-ink">{m.label}</dt>
              <dd className={`font-mono text-2xl font-semibold tracking-tight sm:text-3xl ${m.tone}`}>{m.value}</dd>
              <span className="flex items-center gap-1 truncate text-[11px] text-slate-ink">
                {m.star && <Star className="size-2.5 shrink-0 fill-current text-progress" {...ICON} aria-hidden />}
                <span className="truncate">{m.sub}</span>
              </span>
            </motion.div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 pt-3 pb-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-ink">7 Blocks</span>
          <ul className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {BLOCK_META.map((b) => {
              const s = blockStatus(b.name)
              return (
                <li key={b.name}>
                  <button
                    type="button"
                    onClick={() => jumpToBlock(b.name)}
                    className="flex items-center gap-1.5 rounded-full px-1.5 py-0.5 text-[12.5px] font-medium text-obsidian transition-colors hover:bg-white/80"
                  >
                    <StatusDot status={s} className="size-2" />
                    {b.short}
                    <span className="sr-only">: {s === 'Resolved' ? 'all clear' : s}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </motion.div>
    </motion.section>
  )
}
