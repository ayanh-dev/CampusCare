'use client'

import { motion } from 'motion/react'
import { LogOut } from 'lucide-react'
import { useId, useState } from 'react'
import { cn } from '@/lib/utils'
import { BRANCHES, SEMESTERS, USN_PATTERN } from '@/lib/agmr-data'
import { GlassModal } from './overlays'
import { GlassButton, ICON, InitialsAvatar, ObsidianButton } from './primitives'
import { useApp } from './store'

export function LoginModal() {
  const { overlay, close, user } = useApp()
  return (
    <GlassModal open={overlay.kind === 'login'} onClose={close} title={user ? 'Your account' : 'Student Access'}>
      {user ? <SignedIn /> : <AuthForm />}
    </GlassModal>
  )
}

function SignedIn() {
  const { user, signOut, close } = useApp()
  if (!user) return null
  const display = user.name || 'Student'
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3 rounded-2xl bg-white/60 p-3 ring-1 ring-inset ring-white">
        <InitialsAvatar name={display} hue="sky" />
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-obsidian">{display}</span>
          <span className="font-mono text-xs text-slate-ink">
            {user.usn}
            {user.branch ? ` · ${user.branch}` : ''}
            {user.semester ? ` · ${user.semester}` : ''}
          </span>
        </div>
      </div>
      <GlassButton
        onClick={() => {
          signOut()
          close()
        }}
        className="w-full"
      >
        <LogOut className="size-4" {...ICON} />
        Sign out
      </GlassButton>
    </div>
  )
}

function AuthForm() {
  const { studentLogin, studentRegister, close, showToast } = useApp()
  const [mode, setMode] = useState<'Login' | 'Register'>('Login')
  const [name, setName] = useState('')
  const [usn, setUsn] = useState('')
  const [branch, setBranch] = useState<string>('CSE')
  const [semester, setSemester] = useState<string>('1st Sem')
  const [password, setPassword] = useState('')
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
    close()
    showToast(
      mode === 'Register'
        ? `Welcome to agmrcare, ${res.user?.name.split(' ')[0]}`
        : `Welcome back, ${res.user?.name || normalized}`,
    )
  }

  return (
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
                layoutId="auth-indicator"
                className="absolute inset-0 rounded-full bg-white shadow-[inset_0_1px_1px_rgba(255,255,255,1),0_4px_12px_-4px_rgba(15,23,42,0.15)]"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative">{m}</span>
          </button>
        ))}
      </div>

      <motion.div
        initial={false}
        animate={{ height: mode === 'Register' ? 'auto' : 0, opacity: mode === 'Register' ? 1 : 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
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
                className="field py-2 text-xs"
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
                className="field py-2 text-xs"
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
        <input
          id={ids.pw}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          autoComplete={mode === 'Login' ? 'current-password' : 'new-password'}
          className="field"
        />
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-open-tint px-3 py-2 text-[13px] font-medium text-open">
          {error}
        </p>
      )}

      <ObsidianButton type="submit" disabled={busy} className="mt-1 w-full">
        {busy ? 'Verifying…' : mode === 'Login' ? 'Sign in' : 'Create account'}
      </ObsidianButton>
    </form>
  )
}
