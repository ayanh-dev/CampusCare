'use client'

import { AnimatePresence, motion } from 'motion/react'
import { Wrench, X } from 'lucide-react'
import { ICON, SPRING_EASE } from './primitives'
import { useApp } from './store'

export function MaintenanceBanner() {
  const { maintenance, dismissMaintenance } = useApp()
  return (
    <AnimatePresence initial={false}>
      {maintenance.active && (
        <motion.div
          role="status"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0, marginTop: 0 }}
          transition={{ duration: 0.5, ease: SPRING_EASE }}
          className="mx-auto mt-4 max-w-5xl overflow-hidden px-3"
        >
          <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-[#FEF3C7]/65 py-2 pr-2 pl-4 text-[13px] text-[#78350F] shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-xl">
            <Wrench className="size-4 shrink-0 text-progress" {...ICON} />
            <p className="flex-1 text-pretty leading-relaxed">
              <span className="font-semibold">{maintenance.title}:</span> {maintenance.detail}
              {maintenance.window && (
                <>
                  {' '}
                  <span className="ml-1 inline-block rounded-full bg-white/70 px-2 py-0.5 font-mono text-[11px] font-semibold">
                    {maintenance.window}
                  </span>
                </>
              )}
            </p>
            <button
              type="button"
              onClick={dismissMaintenance}
              className="grid size-7 shrink-0 place-items-center rounded-full transition-colors hover:bg-white/70"
            >
              <X className="size-3.5" {...ICON} />
              <span className="sr-only">Dismiss maintenance notice</span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
