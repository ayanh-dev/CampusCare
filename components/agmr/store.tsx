'use client'

import {
  addDoc,
  arrayRemove,
  arrayUnion,
  deleteDoc,
  doc,
  getDoc,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
} from 'firebase/firestore'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  INITIAL_MAINTENANCE,
  LEADERBOARD,
  inferBlock,
  normalizeCategory,
  normalizePriority,
  normalizeStatus,
  toFirestoreStatus,
  type Block,
  type Category,
  type Complaint,
  type MaintenanceNotice,
  type Priority,
  type Status,
  type Student,
} from '@/lib/agmr-data'
import { bannerDocRef, complaintsRef, db, hashPassword, usersRef } from '@/lib/firebase'

export type ReportPrefill = { block?: Block; room?: string; category?: Category }
export type User = { usn: string; name: string; branch?: string; semester?: string }
export type View = 'dashboard' | 'blocks' | 'analytics'

type Overlay =
  | { kind: 'none' }
  | { kind: 'report'; prefill?: ReportPrefill }
  | { kind: 'issue'; id: string }
  | { kind: 'qr' }
  | { kind: 'login' }
  | { kind: 'staff-login' }
  | { kind: 'edit-banner' }
  | { kind: 'qr-poster' }

type NewComplaintInput = {
  title: string
  description: string
  category: Category
  priority: Priority
  block: Block
  room: string
  photoUrl?: string
  isAnonymous?: boolean
}

type ComplaintPatch = Partial<Pick<Complaint, 'status' | 'assignee' | 'proofPhotoUrl' | 'priority' | 'adminNote'>>

type StudentDoc = {
  usn: string
  name: string
  branch?: string
  semester?: string
  passwordHash?: string
}

type Ctx = {
  complaints: Complaint[]
  synced: boolean
  leaderboard: Student[]
  upvoted: Set<string>
  toggleUpvote: (id: string) => Promise<void>
  addComplaint: (c: NewComplaintInput) => Promise<string>
  updateComplaint: (id: string, patch: ComplaintPatch) => Promise<void>
  deleteComplaint: (id: string) => Promise<void>
  exportCsv: () => void
  overlay: Overlay
  openReport: (prefill?: ReportPrefill) => void
  openIssue: (id: string) => void
  openQr: () => void
  openLogin: () => void
  openStaffLogin: () => void
  openEditBanner: () => void
  openQrPoster: () => void
  close: () => void
  user: User | null
  authReady: boolean
  studentLogin: (usn: string, password: string) => Promise<{ ok: boolean; error?: string; user?: User }>
  studentRegister: (data: {
    name: string
    usn: string
    branch: string
    semester: string
    password: string
  }) => Promise<{ ok: boolean; error?: string; user?: User }>
  signOut: () => void
  isAdmin: boolean
  staffEmail: string | null
  adminSignIn: (email: string, password: string) => boolean
  adminSignOut: () => void
  maintenance: MaintenanceNotice
  updateMaintenance: (next: MaintenanceNotice) => Promise<void>
  dismissMaintenance: () => void
  blockFilter: Block | 'All'
  setBlockFilter: (b: Block | 'All') => void
  jumpToBlock: (b: Block) => void
  toast: string | null
  showToast: (msg: string) => void
  view: View
  setView: (v: View) => void
}

const AppContext = createContext<Ctx | null>(null)

const STAFF_EMAIL = 'agmr@gmail.com'
const STAFF_PASS = 'admin1234'
const HUES: Student['hue'][] = ['sky', 'mint', 'sand', 'rose', 'slate']

function mapFirestoreComplaint(id: string, d: DocumentData): Complaint {
  const block = inferBlock(d.block, d.location, d.description)
  const room =
    (typeof d.room === 'string' && d.room.trim()) ||
    (typeof d.location === 'string' && d.location.includes('—') ? d.location.split('—').slice(1).join('—').trim() : '') ||
    (typeof d.location === 'string' && d.location.trim()) ||
    'Campus Zone'
  const rawDesc = String(d.description ?? '').trim()
  const title =
    (typeof d.title === 'string' && d.title.trim()) ||
    (rawDesc.length > 52 ? `${rawDesc.slice(0, 52).trim()}…` : rawDesc || 'Campus Issue')

  let minutesAgo = 0
  if (d.createdAt?.toDate) {
    minutesAgo = Math.max(0, Math.floor((Date.now() - d.createdAt.toDate().getTime()) / 60000))
  }

  const upvotedBy: string[] = Array.isArray(d.upvotedBy) ? d.upvotedBy.map(String) : []
  const upvotes = Math.max(upvotedBy.length, typeof d.upvotes === 'number' ? d.upvotes : 1)

  const reporterRaw = String(d.reporter ?? 'Campus Student')
  const branchMatch = reporterRaw.match(/\(([^)]+)\)\s*$/)
  const branch = branchMatch ? branchMatch[1] : undefined
  const reporterClean = branchMatch ? reporterRaw.replace(/\s*\([^)]+\)\s*$/, '').trim() : reporterRaw

  const assignedTeam = typeof d.assignedTeam === 'string' && d.assignedTeam !== 'Unassigned' ? d.assignedTeam : undefined

  return {
    id,
    ticketCode: typeof d.ticketId === 'string' && d.ticketId.trim() ? d.ticketId.trim() : `#CMP-${id.slice(0, 4).toUpperCase()}`,
    title,
    description: rawDesc,
    category: normalizeCategory(d.category),
    priority: normalizePriority(d.urgency ?? d.priority),
    block,
    room,
    reporter: reporterClean,
    reporterUsn: typeof d.reporterUsn === 'string' ? d.reporterUsn : undefined,
    branch,
    isAnonymous: Boolean(d.isAnonymous),
    minutesAgo,
    status: normalizeStatus(d.status),
    upvotes,
    upvotedBy,
    assignee: assignedTeam,
    adminNote: typeof d.adminNote === 'string' ? d.adminNote : undefined,
    photoUrl: typeof d.photo === 'string' && d.photo.trim() ? d.photo : undefined,
    proofPhotoUrl: typeof d.afterPhoto === 'string' && d.afterPhoto.trim() ? d.afterPhoto : undefined,
    rating: typeof d.rating === 'number' && d.rating > 0 ? d.rating : undefined,
    ratedBy: typeof d.ratedBy === 'string' ? d.ratedBy : undefined,
    comments: Array.isArray(d.comments) ? d.comments : [],
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [complaints, setComplaints] = useState<Complaint[]>([])
  const [synced, setSynced] = useState(false)
  const [usersMap, setUsersMap] = useState<Record<string, StudentDoc>>({})
  const [overlay, setOverlay] = useState<Overlay>({ kind: 'none' })
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [guestId, setGuestId] = useState<string>('GUEST')
  const [staffEmail, setStaffEmail] = useState<string | null>(null)
  const [maintenance, setMaintenance] = useState<MaintenanceNotice>(INITIAL_MAINTENANCE)
  const [bannerDismissedKey, setBannerDismissedKey] = useState<string | null>(null)
  const [blockFilter, setBlockFilter] = useState<Block | 'All'>('All')
  const [toast, setToast] = useState<string | null>(null)
  const [view, setView] = useState<View>('dashboard')

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 3200)
  }, [])

  // Restore saved student session & guest upvote ID + check QR URL params (?block=...&room=...)
  useEffect(() => {
    try {
      const saved = localStorage.getItem('cc_user')
      if (saved) setUser(JSON.parse(saved))
      let gid = localStorage.getItem('cc_guest_id')
      if (!gid) {
        gid = 'GUEST-' + Math.random().toString(36).slice(2, 8).toUpperCase()
        localStorage.setItem('cc_guest_id', gid)
      }
      setGuestId(gid)
    } catch {
      // ignore storage errors
    } finally {
      setAuthReady(true)
    }

    const params = new URLSearchParams(window.location.search)
    const rawBlock = params.get('block')
    const rawRoom = params.get('room') || params.get('loc')
    if (rawBlock || rawRoom) {
      setOverlay({
        kind: 'report',
        prefill: {
          block: rawBlock ? inferBlock(rawBlock) : undefined,
          room: rawRoom ?? undefined,
        },
      })
    }
  }, [])

  // Real-time Firestore listener: complaints
  useEffect(() => {
    const q = query(complaintsRef, orderBy('createdAt', 'desc'))
    const unsub = onSnapshot(
      q,
      (snap) => {
        setComplaints(snap.docs.map((d) => mapFirestoreComplaint(d.id, d.data())))
        setSynced(true)
      },
      (err) => {
        console.error('Firestore complaints error:', err)
      },
    )
    return () => unsub()
  }, [])

  // Real-time Firestore listener: users
  useEffect(() => {
    const unsub = onSnapshot(
      usersRef,
      (snap) => {
        const map: Record<string, StudentDoc> = {}
        snap.docs.forEach((d) => {
          map[d.id] = d.data() as StudentDoc
        })
        setUsersMap(map)
      },
      (err) => console.error('Firestore users error:', err),
    )
    return () => unsub()
  }, [])

  // Real-time Firestore listener: maintenanceBanner
  useEffect(() => {
    const unsub = onSnapshot(
      bannerDocRef,
      (snap) => {
        if (!snap.exists()) {
          setMaintenance(INITIAL_MAINTENANCE)
          return
        }
        const d = snap.data()
        setMaintenance({
          title: String(d.title || 'Scheduled Maintenance'),
          window: String(d.schedule || ''),
          detail: String(d.message || ''),
          active: Boolean(d.active),
        })
      },
      (err) => console.error('Firestore banner error:', err),
    )
    return () => unsub()
  }, [])

  const actorKey = user?.usn || guestId

  const upvoted = useMemo(() => {
    const set = new Set<string>()
    complaints.forEach((c) => {
      if (c.upvotedBy.includes(actorKey)) set.add(c.id)
    })
    return set
  }, [complaints, actorKey])

  // Compute live Campus Hero Leaderboard from real Firestore tickets + users
  const leaderboard = useMemo<Student[]>(() => {
    const board: Record<string, { name: string; usn: string; role: string; points: number; reported: number; resolved: number }> = {}
    const ensure = (key: string | undefined, fallbackName: string, isUsn = false) => {
      if (!key || key === 'STAFF-ADMIN' || key === 'Anonymous Student' || key.startsWith('GUEST-')) return null
      if (!board[key]) {
        const u = usersMap[key]
        board[key] = {
          name: u ? u.name : fallbackName,
          usn: u ? u.usn : isUsn ? key : 'STUDENT',
          role: u ? [u.branch, u.semester].filter(Boolean).join(' · ') || 'Campus Student' : 'Campus Student',
          points: 0,
          reported: 0,
          resolved: 0,
        }
      }
      return board[key]
    }

    complaints.forEach((t) => {
      const isAnon = t.isAnonymous || t.reporter === 'Anonymous Student'
      if (!isAnon) {
        const key = t.reporterUsn || t.reporter
        const entry = ensure(key, t.reporter, Boolean(t.reporterUsn))
        if (entry) {
          entry.reported += 1
          entry.points += 10
          if (t.status === 'Resolved') {
            entry.resolved += 1
            entry.points += 15
          }
        }
      }
      if (t.rating && t.rating > 0) {
        const rKey = t.ratedBy || (!isAnon ? t.reporterUsn || t.reporter : undefined)
        const entry = ensure(rKey, t.reporter, Boolean(t.ratedBy || t.reporterUsn))
        if (entry) entry.points += 5
      }
      t.upvotedBy.forEach((usn) => {
        if (usn === t.reporterUsn) return
        const entry = ensure(usn, usn, true)
        if (entry) entry.points += 2
      })
      ;(t.comments ?? []).forEach((cm) => {
        if (!cm.authorUsn) return
        const entry = ensure(cm.authorUsn, cm.author, true)
        if (entry) entry.points += 2
      })
    })

    const ranked = Object.values(board)
      .sort((a, b) => b.points - a.points || b.resolved - a.resolved)
      .map((item, idx) => ({ ...item, hue: HUES[idx % HUES.length] }))

    return ranked.length ? ranked : LEADERBOARD
  }, [complaints, usersMap])

  const toggleUpvote = useCallback(
    async (id: string) => {
      const target = complaints.find((c) => c.id === id)
      if (!target) return
      const has = target.upvotedBy.includes(actorKey)
      try {
        await updateDoc(doc(db, 'complaints', id), {
          upvotedBy: has ? arrayRemove(actorKey) : arrayUnion(actorKey),
          upvotes: increment(has ? -1 : 1),
        })
      } catch (err) {
        console.error(err)
        showToast('Could not update upvote')
      }
    },
    [complaints, actorKey, showToast],
  )

  const addComplaint = useCallback(
    async (c: NewComplaintInput) => {
      const ticketId = '#CMP-' + Math.floor(1000 + Math.random() * 9000)
      const reporter = c.isAnonymous
        ? 'Anonymous Student'
        : user
          ? user.branch
            ? `${user.name} (${user.branch})`
            : user.name
          : 'Guest Student'
      await addDoc(complaintsRef, {
        ticketId,
        title: c.title,
        block: c.block,
        room: c.room,
        location: `${c.block} — ${c.room}`,
        category: c.category,
        urgency: c.priority,
        description: c.description,
        photo: c.photoUrl || '',
        afterPhoto: '',
        reporter,
        reporterUsn: user?.usn || '',
        isAnonymous: Boolean(c.isAnonymous),
        status: 'Pending',
        assignedTeam: 'Unassigned',
        upvotes: 1,
        upvotedBy: [actorKey],
        adminNote: '',
        rating: 0,
        ratedBy: '',
        comments: [],
        createdAt: serverTimestamp(),
      })
      return ticketId
    },
    [user, actorKey],
  )

  const updateComplaint = useCallback(async (id: string, patch: ComplaintPatch) => {
    const payload: Record<string, unknown> = {}
    if (patch.status) payload.status = toFirestoreStatus(patch.status)
    if (patch.assignee !== undefined) payload.assignedTeam = patch.assignee || 'Unassigned'
    if (patch.proofPhotoUrl !== undefined) payload.afterPhoto = patch.proofPhotoUrl
    if (patch.priority) payload.urgency = patch.priority
    if (patch.adminNote !== undefined) payload.adminNote = patch.adminNote
    await updateDoc(doc(db, 'complaints', id), payload)
  }, [])

  const deleteComplaint = useCallback(
    async (id: string) => {
      await deleteDoc(doc(db, 'complaints', id))
      setOverlay({ kind: 'none' })
      showToast('Ticket deleted from Firestore')
    },
    [showToast],
  )

  const exportCsv = useCallback(() => {
    const header = ['Ticket ID', 'Block', 'Room', 'Category', 'Priority', 'Status', 'Assignee', 'Upvotes', 'Reporter', 'USN', 'Admin Note']
    const esc = (v: string | number | undefined) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const rows = complaints.map((c) =>
      [c.ticketCode, c.block, c.room, c.category, c.priority, c.status, c.assignee ?? 'Unassigned', c.upvotes, c.reporter, c.reporterUsn ?? '', c.adminNote ?? '']
        .map(esc)
        .join(','),
    )
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `agmrcare-tickets-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    showToast(`Exported ${complaints.length} live tickets to CSV`)
  }, [complaints, showToast])

  const studentLogin = useCallback(async (usnRaw: string, password: string) => {
    const usn = usnRaw.trim().toUpperCase().replace(/\s+/g, '')
    try {
      const snap = await getDoc(doc(db, 'users', usn))
      if (!snap.exists()) return { ok: false, error: 'USN not registered yet. Switch to Register.' }
      const data = snap.data() as StudentDoc
      const hashed = await hashPassword(password)
      if (data.passwordHash !== hashed) return { ok: false, error: 'Incorrect password. Please try again.' }
      const nextUser: User = { usn: data.usn, name: data.name, branch: data.branch, semester: data.semester }
      setUser(nextUser)
      localStorage.setItem('cc_user', JSON.stringify(nextUser))
      return { ok: true, user: nextUser }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Login failed.' }
    }
  }, [])

  const studentRegister = useCallback(
    async (input: { name: string; usn: string; branch: string; semester: string; password: string }) => {
      const usn = input.usn.trim().toUpperCase().replace(/\s+/g, '')
      try {
        const ref = doc(db, 'users', usn)
        if ((await getDoc(ref)).exists()) return { ok: false, error: 'This USN is already registered. Please sign in.' }
        const passwordHash = await hashPassword(input.password)
        await setDoc(ref, {
          usn,
          name: input.name.trim(),
          branch: input.branch,
          semester: input.semester,
          passwordHash,
          createdAt: serverTimestamp(),
        })
        const nextUser: User = { usn, name: input.name.trim(), branch: input.branch, semester: input.semester }
        setUser(nextUser)
        localStorage.setItem('cc_user', JSON.stringify(nextUser))
        return { ok: true, user: nextUser }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Registration failed.' }
      }
    },
    [],
  )

  const signOut = useCallback(() => {
    setUser(null)
    try {
      localStorage.removeItem('cc_user')
    } catch {
      // ignore
    }
    showToast('Signed out')
  }, [showToast])

  const adminSignIn = useCallback((email: string, password: string) => {
    const ok = email.trim().toLowerCase() === STAFF_EMAIL && password === STAFF_PASS
    if (ok) setStaffEmail(email.trim().toLowerCase())
    return ok
  }, [])

  const adminSignOut = useCallback(() => {
    setStaffEmail(null)
    showToast('Signed out of Staff Mode')
  }, [showToast])

  const updateMaintenance = useCallback(async (next: MaintenanceNotice) => {
    await setDoc(
      bannerDocRef,
      {
        active: next.active,
        title: next.title,
        schedule: next.window,
        message: next.detail,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    )
    setBannerDismissedKey(null)
  }, [])

  const effectiveMaintenance = useMemo<MaintenanceNotice>(() => {
    const key = `${maintenance.title}|${maintenance.detail}|${maintenance.window}`
    if (bannerDismissedKey === key && !staffEmail) return { ...maintenance, active: false }
    return maintenance
  }, [maintenance, bannerDismissedKey, staffEmail])

  const dismissMaintenance = useCallback(() => {
    setBannerDismissedKey(`${maintenance.title}|${maintenance.detail}|${maintenance.window}`)
  }, [maintenance])

  const jumpToBlock = useCallback((b: Block) => {
    setBlockFilter(b)
    setView('dashboard')
    window.setTimeout(() => {
      document.getElementById('complaints-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 350)
  }, [])

  const value = useMemo<Ctx>(
    () => ({
      complaints,
      synced,
      leaderboard,
      upvoted,
      toggleUpvote,
      addComplaint,
      updateComplaint,
      deleteComplaint,
      exportCsv,
      overlay,
      openReport: (prefill) => setOverlay({ kind: 'report', prefill }),
      openIssue: (id) => setOverlay({ kind: 'issue', id }),
      openQr: () => setOverlay({ kind: 'qr' }),
      openLogin: () => setOverlay({ kind: 'login' }),
      openStaffLogin: () => setOverlay({ kind: 'staff-login' }),
      openEditBanner: () => setOverlay({ kind: 'edit-banner' }),
      openQrPoster: () => setOverlay({ kind: 'qr-poster' }),
      close: () => setOverlay({ kind: 'none' }),
      user,
      authReady,
      studentLogin,
      studentRegister,
      signOut,
      isAdmin: staffEmail !== null,
      staffEmail,
      adminSignIn,
      adminSignOut,
      maintenance: effectiveMaintenance,
      updateMaintenance,
      dismissMaintenance,
      blockFilter,
      setBlockFilter,
      jumpToBlock,
      toast,
      showToast,
      view,
      setView,
    }),
    [
      complaints,
      synced,
      leaderboard,
      upvoted,
      toggleUpvote,
      addComplaint,
      updateComplaint,
      deleteComplaint,
      exportCsv,
      overlay,
      user,
      authReady,
      studentLogin,
      studentRegister,
      signOut,
      staffEmail,
      adminSignIn,
      adminSignOut,
      effectiveMaintenance,
      updateMaintenance,
      dismissMaintenance,
      blockFilter,
      jumpToBlock,
      toast,
      showToast,
      view,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
