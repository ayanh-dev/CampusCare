'use client'

import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { ICON, SPRING_EASE } from './primitives'

function useOverlayBehavior(open: boolean, onClose: () => void, panelRef: React.RefObject<HTMLDivElement | null>) {
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current()
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = window.setTimeout(() => panelRef.current?.focus(), 60)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      window.clearTimeout(t)
      previous?.focus?.()
    }
  }, [open, panelRef])
}

function Backdrop({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      aria-hidden
      onClick={onClose}
      className="fixed inset-0 z-40 bg-obsidian/10 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: SPRING_EASE }}
    />
  )
}

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      className="grid size-9 place-items-center rounded-full bg-white/70 text-slate-ink ring-1 ring-white transition-all duration-300 ease-spring hover:bg-white hover:text-obsidian active:scale-95"
    >
      <X className="size-4" {...ICON} />
      <span className="sr-only">Close</span>
    </button>
  )
}

export function GlassDrawer({
  open,
  onClose,
  title,
  eyebrow,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  eyebrow?: ReactNode
  children: ReactNode
  footer?: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useOverlayBehavior(open, onClose, ref)

  return (
    <AnimatePresence>
      {open && (
        <>
          <Backdrop onClose={onClose} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className="glass-strong fixed inset-y-3 right-3 z-50 flex w-[calc(100%-1.5rem)] max-w-md flex-col overflow-hidden rounded-[2rem] outline-none"
            initial={{ x: '110%' }}
            animate={{ x: 0 }}
            exit={{ x: '110%' }}
            transition={{ duration: 0.7, ease: SPRING_EASE }}
          >
            <header className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
              <div className="flex flex-col gap-1">
                {eyebrow}
                <h2 id={titleId} className="text-xl font-semibold text-obsidian text-balance">
                  {title}
                </h2>
              </div>
              <CloseButton onClose={onClose} />
            </header>
            <div className="flex-1 overflow-y-auto px-6 pb-6">{children}</div>
            {footer && <div className="border-t border-white/80 bg-white/40 px-6 py-4">{footer}</div>}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

export function GlassModal({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useOverlayBehavior(open, onClose, ref)

  return (
    <AnimatePresence>
      {open && (
        <>
          <Backdrop onClose={onClose} />
          <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-4">
            <motion.div
              ref={ref}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              className={cn(
                'glass-strong pointer-events-auto w-full max-w-sm rounded-[2rem] p-6 outline-none',
                className,
              )}
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.55, ease: SPRING_EASE }}
            >
              <div className="mb-5 flex items-center justify-between">
                <h2 id={titleId} className="text-lg font-semibold text-obsidian">
                  {title}
                </h2>
                <CloseButton onClose={onClose} />
              </div>
              {children}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}
