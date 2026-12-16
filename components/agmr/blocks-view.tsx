'use client'

import { motion } from 'motion/react'
import {
  ArrowRight,
  BookOpen,
  Building2,
  Cog,
  Cpu,
  FlaskConical,
  Presentation,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { BLOCK_META, type BlockMeta } from '@/lib/agmr-data'
import { ICON } from './primitives'
import { REVEAL_HIDDEN, REVEAL_SHOWN, REVEAL_VIEWPORT, revealTransition } from './reveal'
import { useApp } from './store'

const BLOCK_ICONS: Record<BlockMeta['icon'], LucideIcon> = {
  building: Building2,
  cpu: Cpu,
  cog: Cog,
  book: BookOpen,
  utensils: UtensilsCrossed,
  presentation: Presentation,
  flask: FlaskConical,
}

export function BlocksView() {
  const { complaints, jumpToBlock } = useApp()

  return (
    <>
      <motion.header
        initial={REVEAL_HIDDEN}
        animate={REVEAL_SHOWN}
        transition={revealTransition(0)}
        className="flex flex-col gap-3"
      >
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-ink">Campus Zone Overview</span>
        <h1 className="font-display text-4xl font-semibold leading-[1.05] text-obsidian text-balance sm:text-5xl">
          Campus Blocks
        </h1>
        <p className="max-w-xl leading-relaxed text-slate-ink text-pretty">
          Live maintenance health across all 7 campus zones. Click any block to filter active tickets in the Live Feed.
        </p>
      </motion.header>

      <section aria-label="Campus zones" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {BLOCK_META.map((b, i) => {
          const Icon = BLOCK_ICONS[b.icon]
          const all = complaints.filter((c) => c.block === b.name)
          const active = all.filter((c) => c.status !== 'Resolved')
          const resolved = all.length - active.length
          const highOpen = active.filter((c) => c.priority === 'High' || c.status === 'Open').length

          const health =
            active.length === 0
              ? { label: 'Optimal', pill: 'bg-resolved-tint text-resolved', dot: 'bg-resolved' }
              : highOpen >= 2 || active.length >= 3
                ? { label: `Critical (${active.length})`, pill: 'bg-open-tint text-open', dot: 'bg-open' }
                : { label: `Attention (${active.length})`, pill: 'bg-progress-tint text-progress', dot: 'bg-progress' }

          return (
            <motion.button
              key={b.name}
              type="button"
              onClick={() => jumpToBlock(b.name)}
              initial={REVEAL_HIDDEN}
              whileInView={REVEAL_SHOWN}
              viewport={REVEAL_VIEWPORT}
              transition={revealTransition(i)}
              className="glass group flex min-w-0 flex-col gap-5 rounded-3xl p-5 text-left transition-all duration-500 ease-spring hover:-translate-y-1 hover:bg-white/80"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="grid size-11 place-items-center rounded-2xl bg-white/80 text-obsidian ring-1 ring-inset ring-white">
                  <Icon className="size-5" {...ICON} />
                </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ring-white/70',
                    health.pill,
                  )}
                >
                  <span className={cn('size-1.5 rounded-full', health.dot)} aria-hidden />
                  {health.label}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold text-obsidian">{b.name}</h2>
                <p className="text-sm text-slate-ink">{b.subtitle}</p>
              </div>

              <div className="mt-auto flex items-center justify-between border-t border-white/85 pt-3.5 text-xs text-slate-ink">
                <span className="font-mono">
                  <strong className="font-semibold text-obsidian">{active.length}</strong> active ·{' '}
                  <strong className="font-semibold text-obsidian">{resolved}</strong> fixed
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-obsidian transition-transform duration-300 group-hover:translate-x-0.5">
                  View feed
                  <ArrowRight className="size-3.5" {...ICON} />
                </span>
              </div>
            </motion.button>
          )
        })}
      </section>
    </>
  )
}
