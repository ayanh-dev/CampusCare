'use client'

import { AnimatePresence, motion } from 'motion/react'
import { ArrowUp, Camera, Clock, MapPin, Tag } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatAgo, formatTicket, type Complaint, type Priority } from '@/lib/agmr-data'
import { ICON, SPRING_EASE, StatusPill } from './primitives'
import { REVEAL_HIDDEN, REVEAL_SHOWN, REVEAL_VIEWPORT, revealTransition } from './reveal'
import { useApp } from './store'

const PRIORITY_STYLES: Record<Priority, string> = {
  High: 'bg-open-tint text-open',
  Medium: 'bg-progress-tint text-progress',
  Low: 'bg-obsidian/[0.05] text-slate-ink',
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold ring-1 ring-inset ring-white/70',
        PRIORITY_STYLES[priority],
      )}
    >
      {priority}
    </span>
  )
}

export function UpvotePill({ complaint, size = 'sm' }: { complaint: Complaint; size?: 'sm' | 'lg' }) {
  const { upvoted, toggleUpvote } = useApp()
  const on = upvoted.has(complaint.id)
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={(e) => {
        e.stopPropagation()
        toggleUpvote(complaint.id)
      }}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-semibold ring-1 ring-inset transition-all duration-500 ease-spring active:scale-95',
        size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm',
        on
          ? 'bg-obsidian text-primary-foreground ring-obsidian'
          : 'bg-white/70 text-obsidian ring-white hover:bg-white',
      )}
    >
      <ArrowUp className={cn('size-3.5 transition-transform duration-500 ease-spring', on && '-translate-y-px')} {...ICON} />
      Me Too
      <span className="relative inline-flex h-4 min-w-5 justify-center overflow-hidden font-mono tabular-nums">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={complaint.upvotes}
            initial={{ y: on ? 12 : -12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: on ? -12 : 12, opacity: 0 }}
            transition={{ duration: 0.45, ease: SPRING_EASE }}
          >
            {complaint.upvotes}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="sr-only">{on ? '— you upvoted this' : ''}</span>
    </button>
  )
}

export function ComplaintCard({ complaint, index = 0 }: { complaint: Complaint; index?: number }) {
  const { openIssue } = useApp()
  return (
    <motion.article
      layout
      initial={REVEAL_HIDDEN}
      whileInView={REVEAL_SHOWN}
      viewport={REVEAL_VIEWPORT}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.4, ease: SPRING_EASE } }}
      transition={revealTransition(index)}
      className="glass group relative flex min-w-0 flex-col gap-3.5 rounded-3xl p-5 transition-[background-color,translate,box-shadow] duration-500 ease-spring hover:-translate-y-1 hover:bg-white/75"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-medium text-slate-ink">{formatTicket(complaint)}</span>
          <PriorityBadge priority={complaint.priority} />
        </div>
        <StatusPill status={complaint.status} />
      </div>

      <div className="flex flex-col gap-1.5">
        <h3 className="text-[17px] font-semibold leading-snug text-obsidian text-balance">
          <button
            type="button"
            onClick={() => openIssue(complaint.id)}
            className="text-left after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none focus-visible:after:ring-4 focus-visible:after:ring-obsidian/15"
          >
            {complaint.title}
            <span className="text-slate-ink/70"> – {complaint.room}</span>
          </button>
        </h3>
        <p className="line-clamp-2 text-sm leading-relaxed text-slate-ink">{complaint.description}</p>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-1.5 text-xs text-slate-ink">
        <span className="inline-flex items-center gap-1 rounded-full bg-obsidian/[0.045] px-2.5 py-1 font-medium text-obsidian">
          <MapPin className="size-3" {...ICON} />
          {complaint.block}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 font-medium text-slate-ink ring-1 ring-inset ring-white">
          <Tag className="size-3" {...ICON} />
          {complaint.category}
        </span>
        {complaint.photoUrl && (
          <span className="inline-flex items-center gap-1 rounded-full bg-orb-sky/80 px-2.5 py-1 font-medium text-[#075985] ring-1 ring-inset ring-white">
            <Camera className="size-3" {...ICON} />
            Photo attached
          </span>
        )}
        <span className="ml-auto inline-flex items-center gap-1">
          <Clock className="size-3" {...ICON} />
          {formatAgo(complaint.minutesAgo)}
        </span>
      </div>

      <div className="relative z-10 flex items-center justify-between gap-3 border-t border-white/90 pt-3.5">
        <span className="truncate text-[13px] text-slate-ink">
          by <span className="font-semibold text-obsidian">{complaint.reporter}</span>
          {complaint.branch && <span className="ml-1 font-mono text-[11px] text-slate-ink/80">({complaint.branch})</span>}
        </span>
        <UpvotePill complaint={complaint} />
      </div>
    </motion.article>
  )
}
