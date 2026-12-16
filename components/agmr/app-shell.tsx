'use client'

import { AnimatePresence, motion } from 'motion/react'
import { CircleCheck } from 'lucide-react'
import { AnalyticsView } from './analytics-view'
import { AuthGate } from './auth-gate'
import { BlocksView } from './blocks-view'
import { ComplaintsPanel } from './complaints-panel'
import { HeroRow } from './hero-row'
import { IssueDrawer } from './issue-drawer'
import { Leaderboard } from './leaderboard'
import { LoginModal } from './login-modal'
import { MaintenanceBanner } from './maintenance-banner'
import { ICON, SPRING_EASE } from './primitives'
import { QrModal } from './qr-modal'
import { ReportDrawer } from './report-drawer'
import { AdminBar, AppFooter, EditBannerModal, QrPosterModal, StaffLoginModal } from './staff-portal'
import { AppProvider, useApp } from './store'
import { TopNav } from './top-nav'

export function AppShell() {
  return (
    <AppProvider>
      <ShellContent />
      <StaffLoginModal />
      <Toast />
    </AppProvider>
  )
}

function ShellContent() {
  const { user, isAdmin, authReady } = useApp()

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="glass rounded-full px-5 py-2.5 text-xs font-semibold text-slate-ink">Loading agmrcare…</div>
      </div>
    )
  }

  if (!user && !isAdmin) {
    return <AuthGate />
  }

  return (
    <>
      <div className="flex min-h-screen flex-col">
        <TopNav />
        <MaintenanceBanner />
        <AdminBar />
        <MainView />
        <AppFooter />
      </div>
      <ReportDrawer />
      <IssueDrawer />
      <QrModal />
      <LoginModal />
      <EditBannerModal />
      <QrPosterModal />
    </>
  )
}

function MainView() {
  const { view } = useApp()
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.main
        key={view}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.4, ease: SPRING_EASE }}
        className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-12 overflow-x-clip px-4 pt-12 pb-20 sm:px-6 lg:pt-14"
      >
        {view === 'analytics' ? (
          <AnalyticsView />
        ) : view === 'blocks' ? (
          <BlocksView />
        ) : (
          <>
            <HeroRow />
            <div className="relative z-10 grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
              <ComplaintsPanel />
              <Leaderboard />
            </div>
          </>
        )}
      </motion.main>
    </AnimatePresence>
  )
}

function Toast() {
  const { toast } = useApp()
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.5, ease: SPRING_EASE }}
            className="glass-strong flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold text-obsidian"
          >
            <CircleCheck className="size-4 text-resolved" {...ICON} />
            <span className="font-mono text-xs">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
