'use client'

import { motion } from 'motion/react'
import { CircleCheck, Clock, Gauge, Star, Trophy, Wrench, type LucideIcon } from 'lucide-react'
import { useMemo } from 'react'
import { cn } from '@/lib/utils'
import { SCORING_RULES } from '@/lib/agmr-data'
import { BlockVolumeChart, CategoryDonut, MostUpvotedCard, PipelineBars } from './analytics-charts'
import { ICON, InitialsAvatar } from './primitives'
import { REVEAL_HIDDEN, REVEAL_SHOWN, REVEAL_VIEWPORT, revealTransition } from './reveal'
import { useApp } from './store'

export function AnalyticsView() {
  return (
    <>
      <motion.header
        initial={REVEAL_HIDDEN}
        animate={REVEAL_SHOWN}
        transition={revealTransition(0)}
        className="flex flex-col gap-3"
      >
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-ink">Semester overview</span>
        <h1 className="font-display text-4xl font-semibold leading-[1.05] text-obsidian text-balance sm:text-5xl">
          Analytics &amp; Heroes
        </h1>
        <p className="max-w-xl leading-relaxed text-slate-ink text-pretty">
          How fast campus issues move from report to fix, and the students who keep the pipeline honest.
        </p>
      </motion.header>
      <KpiStrip />
      <HeroesBoard />
      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <CategoryDonut />
        <PipelineBars />
      </div>
      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <BlockVolumeChart />
        <MostUpvotedCard />
      </div>
    </>
  )
}

type Kpi = {
  label: string
  value: string
  note: string
  icon: LucideIcon
  tone: string
  tint: string
  star?: boolean
}

function KpiStrip() {
  const { complaints } = useApp()
  const kpis = useMemo<Kpi[]>(() => {
    const total = complaints.length
    const resolved = complaints.filter((c) => c.status === 'Resolved')
    const pending = complaints.filter((c) => c.status === 'Open').length
    const progress = complaints.filter((c) => c.status === 'In Progress').length
    const rated = resolved.filter((c) => typeof c.rating === 'number')
    const avg = rated.length ? rated.reduce((s, c) => s + (c.rating ?? 0), 0) / rated.length : 0
    return [
      {
        label: 'Resolution Rate',
        value: `${total ? Math.round((resolved.length / total) * 100) : 0}%`,
        note: `${total} total logged`,
        icon: Gauge,
        tone: 'text-obsidian',
        tint: 'bg-orb-sky',
      },
      { label: 'Pending', value: String(pending), note: 'Awaiting crew', icon: Clock, tone: 'text-open', tint: 'bg-open-tint' },
      {
        label: 'In Progress',
        value: String(progress),
        note: 'Crew dispatched',
        icon: Wrench,
        tone: 'text-progress',
        tint: 'bg-progress-tint',
      },
      {
        label: 'Resolved',
        value: String(resolved.length),
        note: `${avg.toFixed(1)}/5 avg rating`,
        star: true,
        icon: CircleCheck,
        tone: 'text-resolved',
        tint: 'bg-resolved-tint',
      },
    ]
  }, [complaints])

  return (
    <section aria-label="Key metrics" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {kpis.map((k, i) => (
        <motion.div
          key={k.label}
          initial={REVEAL_HIDDEN}
          whileInView={REVEAL_SHOWN}
          viewport={REVEAL_VIEWPORT}
          transition={revealTransition(i)}
          className="glass flex min-w-0 flex-col gap-3 rounded-3xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-ink">{k.label}</span>
            <span className={cn('grid size-8 shrink-0 place-items-center rounded-xl ring-1 ring-inset ring-white', k.tint, k.tone)}>
              <k.icon className="size-4" {...ICON} />
            </span>
          </div>
          <span className={cn('font-mono text-3xl font-semibold tracking-tight sm:text-4xl', k.tone)}>{k.value}</span>
          <span className="flex min-w-0 items-center gap-1 text-xs font-medium text-slate-ink">
            {k.star && <Star className="size-3 shrink-0 fill-current text-progress" {...ICON} aria-hidden />}
            <span className="truncate">{k.note}</span>
          </span>
        </motion.div>
      ))}
    </section>
  )
}

function HeroesBoard() {
  const { user, leaderboard } = useApp()
  return (
    <motion.section
      aria-labelledby="heroes-heading"
      initial={REVEAL_HIDDEN}
      whileInView={REVEAL_SHOWN}
      viewport={REVEAL_VIEWPORT}
      transition={revealTransition(0)}
      className="glass flex min-w-0 flex-col gap-6 rounded-3xl p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-orb-sand text-progress ring-1 ring-inset ring-white">
            <Trophy className="size-[18px]" {...ICON} />
          </span>
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-ink">This semester</span>
            <h2 id="heroes-heading" className="text-xl font-semibold text-obsidian">
              Campus Hero Leaderboard
            </h2>
          </div>
        </div>
        <ul aria-label="Scoring rules" className="flex flex-wrap gap-2">
          {SCORING_RULES.map((r) => (
            <li
              key={r.label}
              className="rounded-full bg-white/60 px-3 py-1 text-xs font-medium text-slate-ink ring-1 ring-inset ring-white"
            >
              <span className="font-mono font-semibold text-obsidian">+{r.points}</span> {r.label}
            </li>
          ))}
        </ul>
      </div>

      <ol className="grid gap-3 md:grid-cols-2">
        {leaderboard.slice(0, 6).map((s, i) => (
          <motion.li
            key={s.usn}
            initial={REVEAL_HIDDEN}
            whileInView={REVEAL_SHOWN}
            viewport={REVEAL_VIEWPORT}
            transition={revealTransition(i)}
            className={cn(
              'flex min-w-0 items-center gap-3 rounded-2xl bg-white/50 p-3 ring-1 ring-inset ring-white transition-all duration-300 ease-spring hover:-translate-y-0.5 hover:bg-white/75',
              user?.usn === s.usn && 'bg-white/80',
            )}
          >
            <span
              className={cn(
                'grid size-9 shrink-0 place-items-center rounded-xl font-mono text-xs font-semibold',
                i === 0
                  ? 'bg-obsidian text-primary-foreground'
                  : i < 3
                    ? 'bg-orb-sand text-progress ring-1 ring-inset ring-white'
                    : 'bg-obsidian/[0.05] text-slate-ink',
              )}
            >
              #{i + 1}
            </span>
            <InitialsAvatar name={s.name} hue={s.hue} />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-semibold text-obsidian">{s.name}</span>
              <span className="truncate font-mono text-[11px] text-slate-ink">
                {s.usn} · {s.role}
              </span>
              <span className="text-[11px] text-slate-ink">
                <span className="font-mono font-semibold text-obsidian">{s.reported}</span> reported •{' '}
                <span className="font-mono font-semibold text-obsidian">{s.resolved}</span> resolved
              </span>
            </div>
            <span className="shrink-0 font-mono text-sm font-semibold text-obsidian">
              {s.points.toLocaleString('en-IN')}
              <span className="ml-1 text-[11px] font-medium text-slate-ink">pts</span>
            </span>
          </motion.li>
        ))}
      </ol>
    </motion.section>
  )
}
