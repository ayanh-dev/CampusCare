export type Status = 'Open' | 'In Progress' | 'Resolved'
export type Priority = 'High' | 'Medium' | 'Low'
export type Category =
  | 'Electrical'
  | 'Wi-Fi / Network'
  | 'Plumbing / Water'
  | 'Classroom Equipment'
  | 'Cleanliness'
  | 'Other'
export type Block =
  | 'Main Block'
  | 'CSE Block'
  | 'Mechanical Block'
  | 'Central Library'
  | 'Canteen'
  | 'Seminar Hall'
  | 'Labs & Workshops'

export const CATEGORIES: Category[] = [
  'Electrical',
  'Wi-Fi / Network',
  'Plumbing / Water',
  'Classroom Equipment',
  'Cleanliness',
  'Other',
]

export const BLOCKS: Block[] = [
  'Main Block',
  'CSE Block',
  'Mechanical Block',
  'Central Library',
  'Canteen',
  'Seminar Hall',
  'Labs & Workshops',
]

export const PRIORITIES: Priority[] = ['High', 'Medium', 'Low']
export const BRANCHES = ['CSE', 'ECE', 'ME', 'Civil', 'EEE', 'AI & DS', 'ISE', 'Other'] as const
export const SEMESTERS = [
  '1st Sem',
  '2nd Sem',
  '3rd Sem',
  '4th Sem',
  '5th Sem',
  '6th Sem',
  '7th Sem',
  '8th Sem',
] as const

export type BlockMeta = {
  name: Block
  short: string
  subtitle: string
  icon: 'building' | 'cpu' | 'cog' | 'book' | 'utensils' | 'presentation' | 'flask'
}

export const BLOCK_META: BlockMeta[] = [
  { name: 'Main Block', short: 'Main', subtitle: 'Admin & Classrooms', icon: 'building' },
  { name: 'CSE Block', short: 'CSE', subtitle: 'Computer Sci & Labs', icon: 'cpu' },
  { name: 'Mechanical Block', short: 'Mech', subtitle: 'Workshops & Design', icon: 'cog' },
  { name: 'Central Library', short: 'Library', subtitle: 'Reading Halls & Wi-Fi', icon: 'book' },
  { name: 'Canteen', short: 'Canteen', subtitle: 'Food Court & Water', icon: 'utensils' },
  { name: 'Seminar Hall', short: 'Seminar', subtitle: 'Auditorium & AV', icon: 'presentation' },
  { name: 'Labs & Workshops', short: 'Labs', subtitle: 'Physics, Chem & Labs', icon: 'flask' },
]

export type MaintenanceNotice = {
  title: string
  window: string
  detail: string
  active: boolean
}

export const INITIAL_MAINTENANCE: MaintenanceNotice = {
  title: 'Scheduled Maintenance',
  window: '',
  detail: '',
  active: false,
}

export type TicketComment = {
  author: string
  authorUsn?: string
  text: string
  time: string
}

export type Complaint = {
  id: string
  ticketCode: string
  title: string
  description: string
  category: Category
  priority: Priority
  block: Block
  room: string
  reporter: string
  reporterUsn?: string
  branch?: string
  isAnonymous?: boolean
  minutesAgo: number
  status: Status
  upvotes: number
  upvotedBy: string[]
  assignee?: string
  adminNote?: string
  photoUrl?: string
  proofPhotoUrl?: string
  rating?: number
  ratedBy?: string
  comments?: TicketComment[]
}

export type Student = {
  name: string
  usn: string
  role: string
  points: number
  reported: number
  resolved: number
  hue: 'sky' | 'mint' | 'sand' | 'rose' | 'slate'
}

export const SCORING_RULES = [
  { label: 'Report', points: 10 },
  { label: 'Resolved', points: 15 },
  { label: 'Rating', points: 5 },
  { label: 'Upvote/Note', points: 2 },
] as const

export const LEADERBOARD: Student[] = [
  { name: 'Kavya Shetty', usn: '2AG24CS014', role: 'CSE · 3rd Year', points: 1240, reported: 42, resolved: 31, hue: 'sky' },
  { name: 'Rahul Menon', usn: '2AG24ME031', role: 'Mech · 3rd Year', points: 1085, reported: 37, resolved: 28, hue: 'mint' },
  { name: 'Ananya Rao', usn: '2AG24CS002', role: 'CSE · 3rd Year', points: 960, reported: 33, resolved: 24, hue: 'sand' },
]

export function inferBlock(rawBlock?: string, location?: string, description?: string): Block {
  if (rawBlock && (BLOCKS as string[]).includes(rawBlock)) return rawBlock as Block
  const txt = `${location ?? ''} ${rawBlock ?? ''} ${description ?? ''}`.toLowerCase()
  if (txt.includes('cse') || txt.includes('cs block')) return 'CSE Block'
  if (txt.includes('mech')) return 'Mechanical Block'
  if (txt.includes('library')) return 'Central Library'
  if (txt.includes('canteen')) return 'Canteen'
  if (txt.includes('seminar')) return 'Seminar Hall'
  if (txt.includes('lab') || txt.includes('workshop')) return 'Labs & Workshops'
  return 'Main Block'
}

export function normalizeCategory(raw?: string): Category {
  if (raw && (CATEGORIES as string[]).includes(raw)) return raw as Category
  const txt = (raw ?? '').toLowerCase()
  if (txt.includes('elec')) return 'Electrical'
  if (txt.includes('wi-fi') || txt.includes('wifi') || txt.includes('it') || txt.includes('net')) return 'Wi-Fi / Network'
  if (txt.includes('plumb') || txt.includes('water')) return 'Plumbing / Water'
  if (txt.includes('class') || txt.includes('equip') || txt.includes('proj')) return 'Classroom Equipment'
  if (txt.includes('clean')) return 'Cleanliness'
  return 'Other'
}

export function normalizeStatus(raw?: string): Status {
  if (raw === 'In Progress') return 'In Progress'
  if (raw === 'Resolved') return 'Resolved'
  return 'Open'
}

export function toFirestoreStatus(status: Status): string {
  return status === 'Open' ? 'Pending' : status
}

export function normalizePriority(raw?: string): Priority {
  if (raw === 'High' || raw === 'Medium' || raw === 'Low') return raw
  return 'Medium'
}

export function formatTicket(c: Pick<Complaint, 'ticketCode'> | string) {
  return typeof c === 'string' ? c : c.ticketCode
}

export function formatAgo(minutes: number) {
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const h = Math.floor(minutes / 60)
  if (h < 24) return `${h} hr ago`
  return `${Math.floor(h / 24)} d ago`
}

export const USN_PATTERN = /^[A-Z0-9]{8,16}$/
