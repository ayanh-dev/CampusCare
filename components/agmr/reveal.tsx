'use client'

import { motion, type HTMLMotionProps, type Transition } from 'motion/react'
import { SPRING_EASE } from './primitives'

export const REVEAL_VIEWPORT = { once: true, amount: 0.12 } as const
export const REVEAL_HIDDEN = { opacity: 0, y: 40, scale: 0.98 }
export const REVEAL_SHOWN = { opacity: 1, y: 0, scale: 1 }
export const STAGGER_STEP = 0.06

export function revealTransition(index = 0): Transition {
  return { duration: 0.65, ease: SPRING_EASE, delay: (index % 6) * STAGGER_STEP }
}

type RevealProps = HTMLMotionProps<'div'> & { index?: number }

export function Reveal({ index = 0, children, ...props }: RevealProps) {
  return (
    <motion.div
      initial={REVEAL_HIDDEN}
      whileInView={REVEAL_SHOWN}
      viewport={REVEAL_VIEWPORT}
      transition={revealTransition(index)}
      {...props}
    >
      {children}
    </motion.div>
  )
}
