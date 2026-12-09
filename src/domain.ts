export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const
export type DayName = (typeof DAYS)[number]
export type LocalDayName = DayName | 'Saturday' | 'Sunday'
export const PLAN_DAYS = ['Saturday', 'Sunday', ...DAYS] as const
export function isSchoolDay(day: LocalDayName): day is DayName {
  return day !== 'Saturday' && day !== 'Sunday'
}
export const DEFAULT_DU_CHINESE_READING_URL = 'https://duchinese.net/lessons'
export const DEFAULT_DU_CHINESE_FLASHCARD_URL = 'https://duchinese.net/flashcards'
export const DEFAULT_CLEVER_URL = 'https://clever.com/'

export type WeekContext = {
  weekId: string
  fridayId: string
  timeZone: string
  localDay: LocalDayName
  headStart: boolean
  clockRollbackDetected: boolean
}

export type CompletionMethod = 'self' | 'timer' | 'verified' | 'coming-soon'

export type RequiredActivity = {
  id: string
  title: string
  description: string
  method: CompletionMethod
  minutes?: number
  icon: string
  days?: DayName[]
}

export type OptionalActivity = {
  id: string
  title: string
  instruction: string
  sessions: number
  minutes: number
  icon: string
  detail: string
  days?: LocalDayName[]
}

export type Finding = {
  id: string
  ruleId: string
  category: 'Grammar' | 'Capitalization' | 'Punctuation' | 'Spelling'
  message: string
  suggestion: string
  start: number
  end: number
  replacement: string
  additionalEdits?: WritingEdit[]
  correction: WritingTrial
  practice: WritingTrial[]
}

export type WritingEdit = {
  start: number
  end: number
  replacement: string
}

export type WritingTrial = {
  id: string
  prompt: string
  choices: string[]
  correctAnswer: string
  explanation: string
  focus?: {
    text: string
    start: number
    end: number
  }
}

export type SentenceMeaningEdit = {
  offset: number
  length: number
  replacement: string
  category: Finding['category']
  message: string
  explanation: string
}

export type SentenceMeaningOption = {
  id: string
  text: string
  edits: SentenceMeaningEdit[]
}

export type SentenceMeaningReview = {
  id: string
  start: number
  end: number
  original: string
  highlights: Array<{ start: number; end: number }>
  options: SentenceMeaningOption[]
  attempt: number
  rejectedOptions?: string[]
  selectedOptionId?: string
  selectedText?: string
}

export type FindingProgress = {
  correctionComplete: boolean
  practiceCompleted: number
  incorrectAttempts: number
  attemptResults?: boolean[]
}

export type SpellingWord = {
  id: string
  word: string
  correctWord: string
  occurrences: number
}

export type SpellingProgress = {
  copyCompleted: number
  hiddenCompleted: number
  mixedCompleted: number
  incorrectAttempts: number
}

export type WritingDictionary = {
  knownNames: string[]
  knownPlaces: string[]
}

export type ProofreadingMatch = {
  offset: number
  length: number
  message: string
  shortMessage: string
  replacements: string[]
  ruleId: string
  category: string
  issueType: string
  source?: 'languagetool' | 'local' | 'ai' | 'parent'
  verification?: 'candidate' | 'verified'
  confidence?: 'high' | 'medium' | 'low'
  issueCode?: string
  explanation?: string
  reviewId?: string
}

export type WritingReviewItem = {
  id: string
  draftId: string
  category: 'Grammar' | 'Punctuation' | 'Capitalization' | 'Spelling'
  message: string
  excerpt: string
  explanation?: string
  suggestion?: string
  source?: 'local' | 'languagetool' | 'ai'
  confidence?: 'high' | 'medium' | 'low'
  start?: number
  end?: number
  replacement?: string
  alternatives?: string[]
  ruleId?: string
  status: 'pending' | 'resolved'
  decision?: 'confirmed' | 'dismissed'
  createdAt: string
  resolvedAt?: string
}

export type WritingReviewSuggestion = Omit<WritingReviewItem, 'draftId' | 'status' | 'decision' | 'createdAt' | 'resolvedAt'>

export type Draft = {
  id: string
  weekId?: string
  activityKey?: string
  revisionGroupId?: string
  versionNumber?: number
  readingDate?: string
  title: string
  author?: string
  pagesRead?: string
  body: string
  correctedBody?: string
  updatedAt: string
  findings: Finding[]
  proofreadingMatches?: ProofreadingMatch[]
  proofreadingAuthoritative?: boolean
  proofreadingCheckId?: string
  reviewSuggestions?: WritingReviewSuggestion[]
  sentenceReviews?: SentenceMeaningReview[]
  exerciseProgress?: Record<string, FindingProgress>
  spellingWords?: SpellingWord[]
  spellingProgress?: Record<string, SpellingProgress>
  reviewStatus?: 'draft' | 'intent-review' | 'practice' | 'spelling-pending' | 'awaiting-review' | 'complete'
}

export type RewardCredit = {
  id: string
  source: string
  remainingSeconds: number
  earnedAt: string
}

export type SessionStatus = 'active' | 'paused' | 'completed'

export type ActiveTimer = {
  id?: string
  kind: 'required' | 'optional' | 'reward'
  activityId: string
  sessionKey?: string
  weekId?: string
  label: string
  totalSeconds: number
  remainingSeconds: number
  running: boolean
  status?: SessionStatus
  creditedSeconds?: number
  startedAt?: string
  lastHeartbeatAt?: string | null
  serverControlled?: boolean
  phaseId?: string
  phaseLabel?: string
  phaseIndex?: number
  phaseCount?: number
  phaseTotalSeconds?: number
  phaseRemainingSeconds?: number
  launchUrl?: string
  allowedOrigins?: string[]
  managedChromeRequired?: boolean
  selfTimed?: boolean
  inAppBrowserRequired?: boolean
  waitingForVerification?: boolean
  navigateOnPhaseStart?: boolean
  rewardSelectionDeadlineAt?: string
  rewardPlaybackStarted?: boolean
  rewardPlaybackActive?: boolean
}

export type ActivityConfiguration = {
  duChinese: {
    readingUrl: string
    flashcardUrl: string
    redirectOrigins: string[]
    allowedOrigins: string[]
    ready: boolean
  }
  levelChinese: {
    cleverUrl: string
    learningUrl: string
    redirectOrigins: string[]
    allowedOrigins: string[]
    ready: boolean
  }
}

export type CompletionRecord = {
  id: string
  activityId: string
  sessionKey?: string
  method: 'self-reported' | 'time-in-session' | 'game-verified' | 'parent-override' | 'reward-playback' | 'reward-honor' | 'imported'
  source: string
  completedAt: string
}

export type GameSession = {
  id: string
  activityId: string
  day: DayName
  weekId: string
  status: 'pending' | 'completed' | 'cancelled' | 'expired'
  createdAt: string
  expiresAt: string
  completedAt: string | null
}

export type GoogleDelivery = {
  id: string
  weekId: string
  mode: 'mock'
  status: 'creating' | 'simulated' | 'skipped' | 'failed'
  accountEmail: string
  recipient: string
  documentId: string
  documentName: string
  documentUrl: string | null
  pdfUrl: string | null
  draftCount: number
  attemptCount: number
  lastError: string | null
  createdAt: string
  updatedAt: string
  deliveredAt: string | null
}

export type GoogleProofState = {
  mode: 'mock'
  connected: boolean
  accountEmail: string | null
  connectedAt: string | null
  deliveries: GoogleDelivery[]
}

export type GoogleLiveDelivery = {
  id: string
  weekId: string
  mode: 'live'
  status: 'queued' | 'creating' | 'sent' | 'skipped' | 'failed'
  accountEmail: string
  recipient: string
  documentId: string | null
  documentName: string
  documentUrl: string | null
  pdfUrl: string | null
  shareStatus: 'pending' | 'shared' | 'failed'
  emailMessageId: string | null
  draftCount: number
  attemptCount: number
  nextAttemptAt: string | null
  lastError: string | null
  createdAt: string
  updatedAt: string
  deliveredAt: string | null
}

export type GoogleLiveState = {
  mode: 'safe-test' | 'live'
  enabled: boolean
  clientConfigured: boolean
  keychainAvailable: boolean
  connected: boolean
  accountEmail: string | null
  connectedAt: string | null
  recipient: string | null
  lastError: string | null
  deliveries: GoogleLiveDelivery[]
}

export type AppState = {
  entered: boolean
  requiredByDay: Record<DayName, string[]>
  optionalCompleted: string[]
  weeklyBonusCents?: number
  freeModeByDay: Partial<Record<DayName, string>>
  rewardCredits: RewardCredit[]
  drafts: Draft[]
  writingDictionary: WritingDictionary
  writingReviewQueue: WritingReviewItem[]
  activeTimer: ActiveTimer | null
  activeGameSession: GameSession | null
  completionRecords: CompletionRecord[]
  guardianConnected: boolean
  chromeConnected: boolean
  activityConfiguration: ActivityConfiguration
  googleProof: GoogleProofState
  googleLive: GoogleLiveState
  weekContext: WeekContext
}

function dateId(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function shiftLocalDate(date: Date, days: number) {
  const shifted = new Date(date)
  shifted.setDate(shifted.getDate() + days)
  return dateId(shifted)
}

export function getBrowserWeekContext(date = new Date()): WeekContext {
  const dayIndex = date.getDay()
  const headStart = dayIndex === 0 && date.getHours() >= 4
  const mondayOffset = dayIndex === 0 ? (headStart ? 1 : -6) : 1 - dayIndex
  const weekId = shiftLocalDate(date, mondayOffset)
  return {
    weekId,
    fridayId: shiftLocalDate(new Date(`${weekId}T12:00:00`), 4),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    localDay: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayIndex] as LocalDayName,
    headStart,
    clockRollbackDetected: false,
  }
}

export function calendarDayForPlan(context: WeekContext, day: LocalDayName) {
  // Sunday normally starts the upcoming homework week. Before the 4 a.m.
  // rollover, today's Sunday still belongs to the ending homework week.
  const offset = day === 'Sunday'
    ? context.localDay === 'Sunday' && !context.headStart ? 6 : -1
    : day === 'Saturday' ? 5 : DAYS.indexOf(day)
  const date = new Date(`${context.weekId}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + offset)
  const dateId = date.toISOString().slice(0, 10)
  const monday = new Date(date)
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7)
  return { dateId, calendarWeekId: monday.toISOString().slice(0, 10) }
}

export const REQUIRED_ACTIVITIES: RequiredActivity[] = [
  {
    id: 'independent-reading',
    title: 'Read Scientific American for 15 minutes',
    description: 'Read Scientific American. Keep this timer open while you read.',
    method: 'timer',
    minutes: 15,
    icon: '📖',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
  },
  {
    id: 'english-homework-turned-in',
    title: 'Turned in English Homework',
    description: 'Check this after handing in your English homework.',
    method: 'self',
    icon: '✓',
    days: ['Friday'],
  },
  {
    id: 'mandarin',
    title: 'Mandarin Daily Work',
    description: 'Finish today’s Mandarin assignment.',
    method: 'self',
    icon: '你',
  },
  {
    id: 'du-chinese',
    title: 'Du Chinese',
    description: 'Read for 13 active minutes, then review flashcards for 7.',
    method: 'timer',
    minutes: 20,
    icon: '读',
  },
  {
    id: 'math',
    title: 'Advanced Math',
    description: 'Complete today’s advanced math work.',
    method: 'self',
    icon: '×',
  },
  {
    id: 'science',
    title: 'Science',
    description: 'Complete today’s science work.',
    method: 'self',
    icon: '🔬',
  },
  {
    id: 'english-packet',
    title: 'Advanced ELA',
    description: 'Complete today’s advanced ELA work.',
    method: 'self',
    icon: 'Aa',
  },
]

export const OPTIONAL_ACTIVITIES: OptionalActivity[] = [
  {
    id: 'voena',
    title: 'Voena',
    instruction: 'Practice Voena',
    sessions: 3,
    minutes: 20,
    icon: '♪',
    detail: 'Warm up, rehearse, and sing with intention.',
  },
  {
    id: 'drums',
    title: 'Bass Drills',
    instruction: 'Practice Bass',
    sessions: 3,
    minutes: 20,
    icon: '🎸',
    detail: 'Choose a bass drill and lock in a steady groove.',
  },
  {
    id: 'band',
    title: 'Band Practice',
    instruction: 'Practice Band Vocals',
    sessions: 3,
    minutes: 20,
    icon: '⚡',
    detail: 'Rehearse this week’s vocals and tricky sections.',
  },
  {
    id: 'volleyball',
    title: 'Volleyball Drills',
    instruction: 'Practice Volleyball',
    sessions: 3,
    minutes: 20,
    icon: '🏐',
    detail: 'Practice passing, setting, serving, and footwork.',
  },
  {
    id: 'jazz-band',
    title: 'Practice Jazz Band',
    instruction: 'Practice Jazz Band',
    sessions: 5,
    minutes: 20,
    icon: '🎷',
    detail: 'Practice this week’s jazz band music with steady rhythm and careful listening.',
    days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
  },
  {
    id: 'gym',
    title: 'Gym',
    instruction: 'Gym Practice',
    sessions: 3,
    minutes: 20,
    icon: '💪',
    detail: 'Get moving and work on strength and fitness.',
  },
]

export function optionalActivitiesForDay(day: LocalDayName) {
  return OPTIONAL_ACTIVITIES.filter((activity) => !activity.days || activity.days.includes(day))
}

const TIMED_ACTIVITY_COMPLETION_MESSAGES: Record<string, string> = {
  'independent-reading': 'Time! Scientific American = devoured. Big-brain mode unlocked. Next quest!',
  'du-chinese': 'Time! Du Chinese: crushed. Language XP secured. Next quest!',
  'level-chinese': 'Time! Level Chinese: cleared. Mandarin glow-up secured. Next quest!',
  voena: 'Time! Voena vocals ate. No crumbs. Next quest!',
  drums: 'Time! Bass drills locked in. That groove is certified. Next quest!',
  band: 'Time! Band practice served. Main-character energy unlocked. Next quest!',
  volleyball: 'Time! Volleyball drills: cooked. Court skills leveled up. Next quest!',
  'jazz-band': 'Time! Jazz Band was smooth. Absolute vibe. Next quest!',
  gym: 'Time! Gym session crushed. Strength era unlocked. Next quest!',
}

export function completedActivityMessage(activityId: string, label: string) {
  const customMessage = TIMED_ACTIVITY_COMPLETION_MESSAGES[activityId]
  if (customMessage) return customMessage
  const activity = label.replace(/\s*·\s*Session \d+$/, '')
  return `Time! ${activity} is done. You cooked. Next quest!`
}

export const OPTIONAL_TARGETS: Record<DayName, number> = {
  Monday: 2,
  Tuesday: 4,
  Wednesday: 6,
  Thursday: 8,
  Friday: 9,
}

export const OPTIONAL_SESSION_TOTAL = OPTIONAL_ACTIVITIES.reduce(
  (total, activity) => total + activity.sessions,
  0,
)

export const defaultState: AppState = {
  entered: false,
  requiredByDay: {
    Monday: [],
    Tuesday: [],
    Wednesday: [],
    Thursday: [],
    Friday: [],
  },
  optionalCompleted: [],
  freeModeByDay: {},
  rewardCredits: [],
  drafts: [],
  writingDictionary: { knownNames: ['Saoirse'], knownPlaces: [] },
  writingReviewQueue: [],
  activeTimer: null,
  activeGameSession: null,
  completionRecords: [],
  guardianConnected: false,
  chromeConnected: false,
  activityConfiguration: {
    duChinese: {
      readingUrl: DEFAULT_DU_CHINESE_READING_URL,
      flashcardUrl: DEFAULT_DU_CHINESE_FLASHCARD_URL,
      redirectOrigins: [],
      allowedOrigins: ['https://duchinese.net'],
      ready: true,
    },
    levelChinese: { cleverUrl: DEFAULT_CLEVER_URL, learningUrl: '', redirectOrigins: [], allowedOrigins: ['https://clever.com'], ready: false },
  },
  googleProof: {
    mode: 'mock',
    connected: false,
    accountEmail: null,
    connectedAt: null,
    deliveries: [],
  },
  googleLive: {
    mode: 'safe-test',
    enabled: false,
    clientConfigured: false,
    keychainAvailable: false,
    connected: false,
    accountEmail: null,
    connectedAt: null,
    recipient: null,
    lastError: null,
    deliveries: [],
  },
  weekContext: getBrowserWeekContext(),
}

export function requiredActivitiesForDay(day: LocalDayName) {
  if (!isSchoolDay(day)) return []
  return REQUIRED_ACTIVITIES.filter((activity) => !activity.days || activity.days.includes(day))
}

export function activeRequiredActivities(day?: LocalDayName) {
  return (day ? requiredActivitiesForDay(day) : REQUIRED_ACTIVITIES).filter((activity) => activity.method !== 'coming-soon')
}

export const WEEKLY_REQUIRED_REWARD_CENTS = 2_000
export const WEEKLY_REQUIRED_ACTIVITY_TOTAL = DAYS.reduce(
  (total, day) => total + activeRequiredActivities(day).length,
  0,
)

export function completedWeeklyRequiredCount(state: AppState) {
  return DAYS.reduce((total, day) => total + completedRequiredCount(state, day), 0)
}

export function weeklyMoneyCentsForCompletionCount(completed: number) {
  const bounded = Math.max(0, Math.min(WEEKLY_REQUIRED_ACTIVITY_TOTAL, completed))
  return Math.round((bounded / WEEKLY_REQUIRED_ACTIVITY_TOTAL) * WEEKLY_REQUIRED_REWARD_CENTS)
}

export function earnedWeeklyMoneyCents(state: AppState) {
  return weeklyMoneyCentsForCompletionCount(completedWeeklyRequiredCount(state))
}

export const SCHOOL_BONUSES = [
  { id: 'assignment-a', label: 'Got an A on an assignment', cents: 61 },
  { id: 'quiz-a', label: 'Got an A on a quiz', cents: 100 },
  { id: 'final-a', label: 'Got an A on a final exam or project', cents: 500 },
  { id: 'on-time', label: 'Turned in an assignment on time', cents: 61 },
] as const

export const DRILL_BONUS_CENTS = 61
export function parseDrill(key: string) {
  const [prefix, day, slot, activityId, extraId, ...rest] = key.split(':')
  if (prefix !== 'drill' || !PLAN_DAYS.includes(day as LocalDayName) ||
      !OPTIONAL_ACTIVITIES.some(activity => activity.id === activityId) || rest.length) return null
  if (slot === 'extra' ? !/^[a-f0-9-]{36}$/.test(extraId ?? '') : !['1', '2'].includes(slot) || extraId !== undefined) return null
  return { day: day as LocalDayName, slot, activityId }
}

export function optionalSessionKey(activityId: string, index: number) {
  return `${activityId}:${index}`
}

export function completedRequiredCount(state: AppState, day: DayName) {
  return state.requiredByDay[day].filter((id) =>
    activeRequiredActivities(day).some((activity) => activity.id === id),
  ).length
}

export function dayIsComplete(state: AppState, day: DayName) {
  return (
    completedRequiredCount(state, day) === activeRequiredActivities(day).length &&
    state.optionalCompleted.length >= OPTIONAL_TARGETS[day]
  )
}

export function progressForDay(state: AppState, day: DayName) {
  const required = completedRequiredCount(state, day)
  const requiredTotal = activeRequiredActivities(day).length
  const optional = Math.min(state.optionalCompleted.length, OPTIONAL_TARGETS[day])
  return {
    required,
    requiredTotal,
    optional,
    optionalTarget: OPTIONAL_TARGETS[day],
    homeworkComplete: requiredTotal > 0 && required === requiredTotal,
    percent: requiredTotal > 0 ? Math.round((required / requiredTotal) * 100) : 0,
  }
}

export function getFridayFunSummary(state: AppState) {
  const days = DAYS.map((day) => {
    const completed = completedRequiredCount(state, day)
    return {
      day,
      completed,
      total: activeRequiredActivities(day).length,
      homeworkComplete: progressForDay(state, day).homeworkComplete,
      questComplete: dayIsComplete(state, day),
    }
  })
  const writingDrafts = state.drafts.filter((draft) => draft.body.trim().length > 0)
  const writingWords = writingDrafts.reduce((total, draft) => {
    const words = draft.body.trim().match(/\S+/g)?.length ?? 0
    return total + words
  }, 0)

  return {
    unlocked: dayIsComplete(state, 'Friday'),
    unlockedAt: state.freeModeByDay.Friday ?? null,
    days,
    requiredCompleted: days.reduce((total, day) => total + day.completed, 0),
    requiredTotal: days.reduce((total, day) => total + day.total, 0),
    optionalCompleted: Math.min(state.optionalCompleted.length, OPTIONAL_TARGETS.Friday),
    optionalTotal: OPTIONAL_TARGETS.Friday,
    writingDrafts: writingDrafts.length,
    writingWords,
    rewardsEarned: Math.min(state.optionalCompleted.length, OPTIONAL_TARGETS.Friday),
    rewardsAvailable: state.rewardCredits.length,
  }
}

export function getToday(): LocalDayName {
  const current = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date())
  return PLAN_DAYS.includes(current as LocalDayName) ? (current as LocalDayName) : 'Monday'
}

export function getWeekLabel(weekId?: string) {
  const now = new Date()
  const monday = weekId
    ? new Date(`${weekId}T12:00:00.000Z`)
    : new Date(now.getFullYear(), now.getMonth(), now.getDate() + (now.getDay() === 0 ? -6 : 1 - now.getDay()))
  const friday = new Date(monday)
  if (weekId) friday.setUTCDate(monday.getUTCDate() + 4)
  else friday.setDate(monday.getDate() + 4)
  const format = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    ...(weekId ? { timeZone: 'UTC' } : {}),
  })
  return `${format.format(monday)} – ${format.format(friday)}`
}

export function formatTimer(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return `${minutes}:${remainder.toString().padStart(2, '0')}`
}
