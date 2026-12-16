'use client'

import { motion } from 'motion/react'
import { ArrowUp } from 'lucide-react'
import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BLOCK_META, CATEGORIES, formatTicket } from '@/lib/agmr-data'
import { ICON } from './primitives'
import { REVEAL_HIDDEN, REVEAL_SHOWN, REVEAL_VIEWPORT, revealTransition } from './reveal'
import { useApp } from './store'

const CATEGORY_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
]

type TooltipEntry = { name?: string | number; value?: number | string; payload?: { fill?: string; name?: string } }
type GlassTooltipProps = { active?: boolean; payload?: TooltipEntry[]; label?: string | number; unit?: string }

function GlassTooltip({ active, payload, label, unit = 'issues' }: GlassTooltipProps) {
  if (!active || !payload?.length) return null
  const entry = payload[0]
  const name = entry.payload?.name ?? label ?? entry.name
  return (
    <div className="glass-strong flex items-center gap-2.5 rounded-2xl px-3 py-2">
      <span className="size-2.5 rounded-full" style={{ background: entry.payload?.fill ?? 'var(--chart-1)' }} aria-hidden />
      <span className="text-[13px] font-semibold text-obsidian">{name}</span>
      <span className="font-mono text-xs text-slate-ink">
        {entry.value} {unit}
      </span>
    </div>
  )
}

function ChartCard({
  index,
  eyebrow,
  title,
  children,
}: {
  index: number
  eyebrow: string
  title: string
  children: React.ReactNode
}) {
  const id = `chart-${title.toLowerCase().replace(/\W+/g, '-')}`
  return (
    <motion.section
      aria-labelledby={id}
      initial={REVEAL_HIDDEN}
      whileInView={REVEAL_SHOWN}
      viewport={REVEAL_VIEWPORT}
      transition={revealTransition(index)}
      className="glass flex min-w-0 flex-col gap-5 rounded-3xl p-5 sm:p-6"
    >
      <div className="flex flex-col gap-0.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-ink">{eyebrow}</span>
        <h2 id={id} className="text-xl font-semibold text-obsidian">
          {title}
        </h2>
      </div>
      {children}
    </motion.section>
  )
}

export function CategoryDonut() {
  const { complaints } = useApp()
  const data = useMemo(
    () =>
      CATEGORIES.map((name, i) => ({
        name,
        value: complaints.filter((c) => c.category === name).length,
        fill: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
      })),
    [complaints],
  )
  const total = complaints.length

  return (
    <ChartCard index={0} eyebrow="Breakdown" title="Issues by Category">
      <div className="relative h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="92%"
              paddingAngle={3}
              cornerRadius={8}
              stroke="none"
              animationDuration={900}
            >
              {data.map((d) => (
                <Cell key={d.name} fill={d.fill} />
              ))}
            </Pie>
            <Tooltip content={<GlassTooltip />} wrapperStyle={{ outline: 'none', zIndex: 10 }} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-3xl font-semibold tracking-tight text-obsidian">{total}</span>
          <span className="text-xs font-medium text-slate-ink">total issues</span>
        </div>
      </div>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2">
        {data.map((d) => (
          <li key={d.name} className="flex items-center gap-1.5 text-[12.5px] text-slate-ink">
            <span className="size-2.5 rounded-full" style={{ background: d.fill }} aria-hidden />
            <span className="font-medium text-obsidian">{d.name}</span>
            <span className="font-mono text-xs">{d.value}</span>
          </li>
        ))}
      </ul>
    </ChartCard>
  )
}

export function PipelineBars() {
  const { complaints } = useApp()
  const data = useMemo(
    () => [
      { name: 'Pending', value: complaints.filter((c) => c.status === 'Open').length, fill: 'var(--chart-5)' },
      {
        name: 'In Progress',
        value: complaints.filter((c) => c.status === 'In Progress').length,
        fill: 'var(--chart-4)',
      },
      { name: 'Resolved', value: complaints.filter((c) => c.status === 'Resolved').length, fill: 'var(--chart-2)' },
    ],
    [complaints],
  )

  return (
    <ChartCard index={1} eyebrow="Status" title="Resolution Pipeline">
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} strokeDasharray="4 6" stroke="var(--border)" />
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--slate-ink)', fontSize: 12, fontWeight: 600 }}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--slate-ink)', fontSize: 11, fontFamily: 'var(--font-jetbrains)' }}
            />
            <Tooltip
              cursor={{ fill: 'rgb(15 23 42 / 0.04)', radius: 12 }}
              content={<GlassTooltip />}
              wrapperStyle={{ outline: 'none' }}
            />
            <Bar dataKey="value" radius={[12, 12, 12, 12]} animationDuration={900}>
              {data.map((d) => (
                <Cell key={d.name} fill={d.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2">
        {data.map((d) => (
          <li key={d.name} className="flex items-center gap-1.5 text-[13px] text-slate-ink">
            <span className="size-2.5 rounded-full" style={{ background: d.fill }} aria-hidden />
            <span className="font-medium text-obsidian">{d.name}</span>
            <span className="font-mono text-xs">{d.value}</span>
          </li>
        ))}
      </ul>
    </ChartCard>
  )
}

export function BlockVolumeChart() {
  const { complaints } = useApp()
  const data = useMemo(
    () =>
      BLOCK_META.map((b) => ({
        name: b.name,
        short: b.short,
        value: complaints.filter((c) => c.block === b.name).length,
        fill: 'var(--chart-1)',
      })),
    [complaints],
  )

  return (
    <ChartCard index={0} eyebrow="Zone load" title="Issue Volume by Campus Block">
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }} barSize={18}>
            <CartesianGrid horizontal={false} strokeDasharray="4 6" stroke="var(--border)" />
            <XAxis
              type="number"
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--slate-ink)', fontSize: 11, fontFamily: 'var(--font-jetbrains)' }}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={116}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--slate-ink)', fontSize: 12, fontWeight: 500 }}
            />
            <Tooltip
              cursor={{ fill: 'rgb(15 23 42 / 0.04)', radius: 8 }}
              content={<GlassTooltip />}
              wrapperStyle={{ outline: 'none' }}
            />
            <Bar dataKey="value" fill="var(--chart-1)" radius={[0, 10, 10, 0]} animationDuration={900} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}

export function MostUpvotedCard() {
  const { complaints, openIssue } = useApp()
  const topActive = useMemo(
    () =>
      [...complaints]
        .filter((c) => c.status !== 'Resolved')
        .sort((a, b) => b.upvotes - a.upvotes)
        .slice(0, 5),
    [complaints],
  )

  return (
    <ChartCard index={1} eyebrow="Community priority" title="Most Upvoted Active Issues">
      <ol className="flex flex-col gap-2.5">
        {topActive.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => openIssue(c.id)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl bg-white/55 px-4 py-3 text-left ring-1 ring-inset ring-white transition-all duration-300 ease-spring hover:-translate-y-0.5 hover:bg-white/85"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-semibold text-obsidian">{formatTicket(c)}</span>
                  <span className="truncate font-semibold text-obsidian">
                    {c.block} – {c.room}
                  </span>
                </div>
                <p className="truncate text-xs text-slate-ink">
                  {c.title}: {c.description}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-progress-tint px-2.5 py-1 font-mono text-xs font-semibold text-progress ring-1 ring-inset ring-white/70">
                <ArrowUp className="size-3" {...ICON} />
                {c.upvotes}
              </span>
            </button>
          </li>
        ))}
        {topActive.length === 0 && (
          <p className="py-6 text-center text-sm text-slate-ink">All active issues have been resolved.</p>
        )}
      </ol>
    </ChartCard>
  )
}
