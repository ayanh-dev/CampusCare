'use client'

import { AnimatePresence, motion } from 'motion/react'
import { ArrowUpDown, Search, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { cn } from '@/lib/utils'
import { CATEGORIES, type Category, type Status } from '@/lib/agmr-data'
import { ComplaintCard } from './complaint-card'
import { ICON } from './primitives'
import { Reveal } from './reveal'
import { useApp } from './store'

const FILTERS = ['All', 'Open', 'In Progress', 'Resolved', 'My Tickets'] as const
type Filter = (typeof FILTERS)[number]
type SortMode = 'newest' | 'upvoted'

export function ComplaintsPanel() {
  const { complaints, user, blockFilter, setBlockFilter } = useApp()
  const [filter, setFilter] = useState<Filter>('All')
  const [category, setCategory] = useState<Category | 'All'>('All')
  const [sort, setSort] = useState<SortMode>('newest')
  const [query, setQuery] = useState('')

  const isMine = (c: (typeof complaints)[number]) => {
    if (!user) return c.reporter === 'Guest Student'
    return (
      c.reporterUsn === user.usn ||
      c.reporter.toLowerCase() === (user.name ?? '').toLowerCase() ||
      c.reporter === user.usn
    )
  }

  const counts = useMemo(() => {
    const c: Record<Filter, number> = {
      All: complaints.length,
      Open: 0,
      'In Progress': 0,
      Resolved: 0,
      'My Tickets': 0,
    }
    complaints.forEach((x) => {
      c[x.status as Status] += 1
      if (isMine(x)) c['My Tickets'] += 1
    })
    return c
  }, [complaints, user])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = complaints.filter((c) => {
      if (filter === 'My Tickets') {
        if (!isMine(c)) return false
      } else if (filter !== 'All' && c.status !== filter) {
        return false
      }
      if (blockFilter !== 'All' && c.block !== blockFilter) return false
      if (category !== 'All' && c.category !== category) return false
      if (!q) return true
      return [c.title, c.room, c.block, c.reporter, c.category, c.priority, c.ticketCode].some((v) =>
        v.toLowerCase().includes(q),
      )
    })
    return [...list].sort((a, b) => (sort === 'upvoted' ? b.upvotes - a.upvotes : a.minutesAgo - b.minutesAgo))
  }, [complaints, filter, blockFilter, category, sort, query, user])

  return (
    <section aria-labelledby="complaints-heading" className="flex min-w-0 flex-col gap-5">
      <Reveal className="flex min-w-0 flex-col gap-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 id="complaints-heading" className="scroll-mt-28 text-2xl font-semibold text-obsidian">
              Live Campus Complaints
            </h2>
            {blockFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setBlockFilter('All')}
                className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-3 py-1 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                {blockFilter}
                <X className="size-3" {...ICON} />
              </button>
            )}
          </div>
          <span className="font-mono text-xs text-slate-ink">
            {visible.length} / {complaints.length}
          </span>
        </div>

        <div role="tablist" aria-label="Filter by status" className="glass flex gap-0.5 overflow-x-auto rounded-full p-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                'relative shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors duration-300',
                filter === f ? 'text-primary-foreground' : 'text-slate-ink hover:text-obsidian',
              )}
            >
              {filter === f && (
                <motion.span
                  layoutId="filter-indicator"
                  className="absolute inset-0 rounded-full bg-obsidian shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative flex items-center gap-1.5">
                {f}
                <span className={cn('font-mono text-[10px]', filter === f ? 'text-primary-foreground/65' : 'text-slate-ink/60')}>
                  {counts[f]}
                </span>
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <label className="glass flex flex-1 items-center gap-2.5 rounded-full px-4 py-2.5 focus-within:bg-white/85">
            <Search className="size-4 text-slate-ink" {...ICON} />
            <span className="sr-only">Search complaints</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search room, block, ticket…"
              className="w-full bg-transparent text-sm text-obsidian outline-none placeholder:text-slate-ink/60"
            />
          </label>

          <div className="flex items-center gap-2">
            <label className="glass flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-semibold text-obsidian">
              <SlidersHorizontal className="size-3.5 text-slate-ink" {...ICON} />
              <span className="sr-only">Filter by category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Category | 'All')}
                className="bg-transparent pr-1 text-xs font-semibold text-obsidian outline-none"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="glass flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-semibold text-obsidian">
              <ArrowUpDown className="size-3.5 text-slate-ink" {...ICON} />
              <span className="sr-only">Sort tickets</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortMode)}
                className="bg-transparent pr-1 text-xs font-semibold text-obsidian outline-none"
              >
                <option value="newest">Newest</option>
                <option value="upvoted">Most Upvoted</option>
              </select>
            </label>
          </div>
        </div>
      </Reveal>

      <motion.div layout className="grid gap-4 md:grid-cols-2">
        <AnimatePresence mode="popLayout">
          {visible.map((c, i) => (
            <ComplaintCard key={c.id} complaint={c} index={i} />
          ))}
        </AnimatePresence>
      </motion.div>
      {visible.length === 0 && (
        <p className="glass rounded-3xl p-8 text-center text-sm text-slate-ink">
          {filter === 'My Tickets' && !user
            ? 'Sign in with your USN or submit a report to see your tickets here.'
            : 'No complaints match those filters. Campus is looking good.'}
        </p>
      )}
    </section>
  )
}
