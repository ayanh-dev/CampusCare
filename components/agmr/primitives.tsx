'use client'

import { cn } from '@/lib/utils'
import type { Status, Student } from '@/lib/agmr-data'

export const SPRING_EASE = [0.16, 1, 0.3, 1] as const
export const ICON = { strokeWidth: 1.5 } as const

const STATUS_STYLES: Record<Status, { pill: string; dot: string }> = {
  Open: { pill: 'bg-open-tint text-open', dot: 'bg-open' },
  'In Progress': { pill: 'bg-progress-tint text-progress', dot: 'bg-progress' },
  Resolved: { pill: 'bg-resolved-tint text-resolved', dot: 'bg-resolved' },
}

export function StatusDot({ status, className }: { status: Status; className?: string }) {
  return <span aria-hidden className={cn('inline-block size-1.5 rounded-full', STATUS_STYLES[status].dot, className)} />
}

export function StatusPill({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ring-white/70 backdrop-blur-md',
        STATUS_STYLES[status].pill,
        className,
      )}
    >
      <StatusDot status={status} />
      {status}
    </span>
  )
}

const AVATAR_GRADIENTS: Record<Student['hue'], string> = {
  sky: 'from-[#BAE6FD] to-[#E0F2FE] text-[#075985]',
  mint: 'from-[#A7F3D0] to-[#DCFCE7] text-[#065F46]',
  sand: 'from-[#FDE68A] to-[#FEF3C7] text-[#92400E]',
  rose: 'from-[#FECDD3] to-[#FFE4E6] text-[#9F1239]',
  slate: 'from-[#CBD5E1] to-[#F1F5F9] text-[#334155]',
}

export function InitialsAvatar({ name, hue, className }: { name: string; hue: Student['hue']; className?: string }) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-xs font-bold ring-1 ring-inset ring-white/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]',
        AVATAR_GRADIENTS[hue],
        className,
      )}
    >
      {initials}
    </span>
  )
}

export function ObsidianButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full bg-obsidian px-5 py-3 text-sm font-semibold text-primary-foreground',
        'shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_24px_-10px_rgba(15,23,42,0.6)]',
        'transition-all duration-500 ease-spring hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_16px_32px_-12px_rgba(15,23,42,0.6)] active:translate-y-0 active:scale-[0.98]',
        'disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-obsidian/20',
        className,
      )}
    />
  )
}

export function GlassButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        'glass inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-obsidian',
        'transition-all duration-500 ease-spring hover:-translate-y-0.5 hover:bg-white/80 active:translate-y-0 active:scale-[0.98]',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-obsidian/10',
        className,
      )}
    />
  )
}
