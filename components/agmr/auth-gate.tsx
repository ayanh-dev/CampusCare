'use client'

import { motion } from 'motion/react'
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react'
import { useId, useState } from 'react'
import { cn } from '@/lib/utils'
import { BRANCHES, SEMESTERS, USN_PATTERN } from '@/lib/agmr-data'
import { ICON, ObsidianButton, SPRING_EASE } from './primitives'
import { useApp } from './store'

export function AuthGate() {
  const { studentLogin, studentRegister, openStaffLogin, showToast } = useApp()
  const [mode, setMode] = useState<'Login' | 'Register'>('Login')
  const [name, setName] = useState('')
  const [usn, setUsn] = useState('')
  const [branch, setBranch] = useState<string>('CSE')
  const [semester, setSemester] = useState<string>('1st Sem')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ids = { name: useId(), usn: useId(), pw: useId(), branch: useId(), sem: useId() }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const normalized = usn.trim().toUpperCase().replace(/\s+/g, '')
    if (mode === 'Register' && name.trim().length < 2) return setError('Enter your full name.')
    if (!USN_PATTERN.test(normalized)) return setError('Enter a valid alphanumeric USN (8–16 characters).')
    if (password.length < 6) return setError('Password must be at least 6 characters.')

    setBusy(true)
    const res =
      mode === 'Login'
        ? await studentLogin(normalized, password)
        : await studentRegister({ name, usn: normalized, branch, semester, password })
    setBusy(false)

    if (!res.ok) return setError(res.error || 'Authentication failed.')
    showToast(
      mode === 'Register'
        ? `Welcome to agmrcare, ${res.user?.name.split(' ')[0]}`
        : `Welcome back, ${res.user?.name || normalized}`,
    )
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <motion.section
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: SPRING_EASE }}
        className="glass-strong w-full max-w-md rounded-[2rem] p-7 sm:p-8"
      >
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-obsidian text-base font-bold text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
              a
            </span>
            <div className="flex flex-col">
              <span className="text-lg font-bold tracking-[-0.03em] text-obsidian">agmrcare</span>
              <span className="text-xs font-medium text-slate-ink">Campus Operations · Student Portal</span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-resolved-tint px-2.5 py-1 text-[11px] font-semibold text-resolved">
            <span className="live-dot size-1.5 rounded-full bg-resolved" aria-hidden />
            Live
          </span>
        </div>

        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <div role="tablist" aria-label="Login or register" className="grid grid-cols-2 rounded-full bg-obsidian/[0.05] p-1">
            {(['Login', 'Register'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => {
                  setMode(m)
                  setError(null)
                }}
                className={cn(
                  'relative rounded-full py-2 text-[13px] font-semibold transition-colors duration-300',
                  mode === m ? 'text-obsidian' : 'text-slate-ink hover:text-obsidian',
                )}
              >
                {mode === m && (
                  <motion.span
                    layoutId="gate-auth-indicator"
                    className="absolute inset-0 rounded-full bg-white shadow-[inset_0_1px_1px_rgba(255,255,255,1),0_4px_12px_-4px_rgba(15,23,42,0.15)]"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{m === 'Login' ? 'Student Login' : 'New Registration'}</span>
              </button>
            ))}
          </div>

          <motion.div
            initial={false}
            animate={{ height: mode === 'Register' ? 'auto' : 0, opacity: mode === 'Register' ? 1 : 0 }}
            transition={{ duration: 0.45, ease: SPRING_EASE }}
            className="overflow-hidden"
            aria-hidden={mode !== 'Register'}
          >
            <div className="flex flex-col gap-3 pb-0.5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={ids.name} className="text-[13px] font-semibold text-obsidian">
                  Full name
                </label>
                <input
                  id={ids.name}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ayan Hungund"
                  autoComplete="name"
                  tabIndex={mode === 'Register' ? 0 : -1}
                  className="field"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={ids.branch} className="text-[13px] font-semibold text-obsidian">
                    Branch
                  </label>
                  <select
                    id={ids.branch}
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    tabIndex={mode === 'Register' ? 0 : -1}
                    className="field py-2.5 text-xs"
                  >
                    {BRANCHES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={ids.sem} className="text-[13px] font-semibold text-obsidian">
                    Semester
                  </label>
                  <select
                    id={ids.sem}
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    tabIndex={mode === 'Register' ? 0 : -1}
                    className="field py-2.5 text-xs"
                  >
                    {SEMESTERS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </motion.div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.usn} className="text-[13px] font-semibold text-obsidian">
              Student USN
            </label>
            <input
              id={ids.usn}
              value={usn}
              onChange={(e) => setUsn(e.target.value.toUpperCase())}
              placeholder="2AG24CS001"
              autoComplete="username"
              maxLength={16}
              spellCheck={false}
              className="field font-mono tracking-wide"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.pw} className="text-[13px] font-semibold text-obsidian">
              Password
            </label>
            <div className="relative">
              <input
                id={ids.pw}
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === 'Login' ? 'current-password' : 'new-password'}
                className="field pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-slate-ink hover:text-obsidian"
              >
                {showPw ? <EyeOff className="size-4" {...ICON} /> : <Eye className="size-4" {...ICON} />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-open-tint px-3 py-2 text-[13px] font-medium text-open">
              {error}
            </p>
          )}

          <ObsidianButton type="submit" disabled={busy} className="mt-1 w-full py-3.5">
            {busy ? 'Verifying…' : mode === 'Login' ? 'Sign In to agmrcare' : 'Create Student Account'}
          </ObsidianButton>
        </form>

        <div className="mt-6 flex items-center justify-between gap-2 border-t border-obsidian/[0.07] pt-4 text-xs text-slate-ink">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-resolved" {...ICON} />
            SHA-256 · Firestore Sync
          </span>
          <button
            type="button"
            onClick={openStaffLogin}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold text-obsidian transition-colors hover:bg-white/80"
          >
            <Lock className="size-3" {...ICON} />
            Staff Portal
          </button>
        </div>
      </motion.section>
    </main>
  )
}
