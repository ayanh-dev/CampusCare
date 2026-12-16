'use client'

import { motion } from 'motion/react'
import { Trophy } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ICON, InitialsAvatar, SPRING_EASE } from './primitives'
import { REVEAL_HIDDEN, REVEAL_SHOWN, REVEAL_VIEWPORT, revealTransition } from './reveal'
import { useApp } from './store'

export function Leaderboard() {
  const { user, leaderboard } = useApp()
  const top = leaderboard[0]

  return (
    <motion.aside
      id="leaderboard"
      aria-labelledby="leaderboard-heading"
      initial={REVEAL_HIDDEN}
      whileInView={REVEAL_SHOWN}
      viewport={REVEAL_VIEWPORT}
      transition={revealTransition(1)}
      className="glass flex min-w-0 scroll-mt-32 flex-col gap-5 rounded-3xl p-5 lg:sticky lg:top-28"
    >
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-ink">This semester</span>
          <h2 id="leaderboard-heading" className="text-xl font-semibold text-obsidian">
            Campus Heroes
          </h2>
        </div>
        <span className="grid size-10 place-items-center rounded-2xl bg-orb-sand text-progress ring-1 ring-inset ring-white">
          <Trophy className="size-[18px]" {...ICON} />
        </span>
      </div>

      <div className="flex flex-col items-center gap-2 rounded-[1.5rem] bg-white/55 px-4 pt-6 pb-5 text-center ring-1 ring-inset ring-white">
        <InitialsAvatar name={top.name} hue={top.hue} className="size-14 rounded-[1.25rem] text-base" />
        <div className="flex flex-col gap-0.5">
          <span className="font-semibold text-obsidian">{top.name}</span>
          <span className="font-mono text-xs text-slate-ink">{top.usn}</span>
        </div>
        <span className="font-mono text-2xl font-semibold tracking-tight text-obsidian">
          {top.points.toLocaleString('en-IN')}
          <span className="ml-1 text-xs font-medium text-slate-ink">pts</span>
        </span>
      </div>

      <ol className="flex flex-col gap-1">
        {leaderboard.slice(0, 6).map((s, i) => (
          <motion.li
            key={s.usn}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.15 + i * 0.06, ease: SPRING_EASE }}
            className={cn(
              'flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors duration-300 hover:bg-white/60',
              user?.usn === s.usn && 'bg-white/70 ring-1 ring-white',
            )}
          >
            <span className="w-4 text-center font-mono text-xs font-semibold text-slate-ink">{i + 1}</span>
            <InitialsAvatar name={s.name} hue={s.hue} />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-semibold text-obsidian">{s.name}</span>
              <span className="font-mono text-[11px] text-slate-ink">{s.usn}</span>
            </div>
            <span className="rounded-full bg-obsidian/[0.05] px-2.5 py-1 font-mono text-xs font-semibold text-obsidian">
              {s.points}
            </span>
          </motion.li>
        ))}
      </ol>

      <p className="text-xs leading-relaxed text-slate-ink text-pretty">
        Earn <span className="font-mono font-semibold text-obsidian">+40</span> per verified report and{' '}
        <span className="font-mono font-semibold text-obsidian">+5</span> for every Me Too that helps prioritise a fix.
      </p>
    </motion.aside>
  )
}
