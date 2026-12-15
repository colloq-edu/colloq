/**
 * Staff / Admin API shapes for Trainers & Tests (`/admin/trainers`, `/api/admin/trainers/…`).
 *
 * Includes reference code, hidden unit assertions, answer keys, per-item
 * readiness/verification status, live seminar gradebook, and starter pack specs.
 */
import type { BoardVisibility } from './competitions.js'
import type { JudgeStatus } from './contests-api.js'
import type {
  Trainer,
  TrainerAttemptKind,
  TrainerChapter,
  TrainerDifficulty,
  TrainerItem,
  TrainerItemConfig,
  TrainerItemKind,
  TrainerItemMedia,
  TrainerItemSecret,
  TrainerJudgeState,
  TrainerPhase,
  TrainerPreset,
  TrainerQuestionAnswer,
  TrainerRevealPolicy,
  TrainerRunReport,
  TrainerScoringRules,
  TrainerStandingRow,
  TrainerVerdict,
} from './trainers.js'

export type TrainerReferenceState =
  | 'not_applicable'
  | 'missing'
  | 'unchecked'
  | 'queued'
  | 'running'
  | 'passes'
  | 'fails'

export interface TrainerReferenceStatus {
  state: TrainerReferenceState
  verdict: TrainerVerdict | null
  passed: number | null
  total: number | null
  timeMs: number | null
  memoryKb: number | null
  checkedAt: number | null
  attemptId: string | null
  error: string | null
}

export interface TrainerPackSummary {
  id: string
  title: string
  subtitle: string
  preset: TrainerPreset
  itemCount: number
  chapterCount: number
  codeCount: number
  questionCount: number
}

export interface AdminTrainerListRow {
  trainer: Trainer
  phase: TrainerPhase
  items: number
  codeItems: number
  questionItems: number
  maxPoints: number
  entrants: number
  finishedEntrants: number
  activeEntrants: number
  medianPoints: number | null
  averageSolved: number | null
  /** Ordinal labels (`"06"`) of items that fail validation or reference verification. */
  notReady: string[]
  course: { id: string; name: string } | null
}

export type TrainerJudgeStatus = Omit<JudgeStatus, 'backend'> & {
  backend: 'docker' | 'broker' | 'test' | 'none'
}

export interface AdminTrainerList {
  trainers: AdminTrainerListRow[]
  packs: TrainerPackSummary[]
  runner: TrainerJudgeStatus
}

export interface AdminTrainerItemView extends TrainerItem {
  ordinalLabel: string
  secret: TrainerItemSecret
  issues: string[]
  reference: TrainerReferenceStatus
}

export interface AdminTrainerView {
  trainer: Trainer
  phase: TrainerPhase
  maxPoints: number
  items: AdminTrainerItemView[]
  course: { id: string; name: string } | null
  timeZone: string
  readiness: string[]
  entrants: number
  attempts: number
  runner: TrainerJudgeStatus
}

export interface NewTrainerBody {
  title?: string
  slug?: string
  preset?: TrainerPreset
  packId?: string | null
  courseId?: string | null
  environment?: string
}

export interface ImportTrainerBody {
  format: 'ipynb' | 'json'
  filename?: string
  content: string
  slug?: string
  courseId?: string | null
  environment?: string
}

export interface TrainerPatch {
  title?: string
  slug?: string
  blurb?: string
  description?: string
  preset?: TrainerPreset
  environment?: string
  chapters?: TrainerChapter[]
  scoring?: Partial<TrainerScoringRules>
  startsAt?: number | null
  endsAt?: number | null
  upsolving?: boolean
  boardVisibility?: BoardVisibility
  revealPolicy?: TrainerRevealPolicy
  courseId?: string | null
}

export interface TrainerItemPatch {
  chapterId?: string | null
  kind?: TrainerItemKind
  title?: string
  difficulty?: TrainerDifficulty
  points?: number
  maxSubmits?: number | null
  prompt?: string
  media?: TrainerItemMedia | null
  config?: Partial<TrainerItemConfig>
  secret?: Partial<TrainerItemSecret>
  hint?: string
  explanation?: string
}

export interface AdminTrainerItemAccuracy {
  itemId: string
  chapterId: string | null
  ordinalLabel: string
  title: string
  kind: TrainerItemKind
  points: number
  solvedCount: number
  attemptedCount: number
  solvePct: number
  avgRuns: number
  avgWrongSubmits: number
  commonError: string | null
}

export interface AdminTrainerGradebookRow extends TrainerStandingRow {
  personalEndsAt: number | null
  remainingMs: number | null
  status: 'not_started' | 'writing' | 'finished' | 'expired'
  currentItemOrdinal: string | null
}

export interface AdminTrainerGradebook {
  trainer: Trainer
  phase: TrainerPhase
  now: number
  maxPoints: number
  totalEntrants: number
  finishedEntrants: number
  writingEntrants: number
  medianPoints: number | null
  maxEarnedPoints: number | null
  averageTimeMs: number | null
  hardestItem: AdminTrainerItemAccuracy | null
  itemStats: AdminTrainerItemAccuracy[]
  rows: AdminTrainerGradebookRow[]
}

export interface AdminTrainerAttemptRow {
  id: string
  itemId: string
  ordinalLabel: string
  itemTitle: string
  entrantId: string | null
  entrantName: string | null
  kind: TrainerAttemptKind
  number: number
  state: TrainerJudgeState
  verdict: TrainerVerdict | null
  passed: number | null
  total: number | null
  pointsDelta: number | null
  timeMs: number | null
  memoryKb: number | null
  code: string | null
  answer: TrainerQuestionAnswer | null
  report: TrainerRunReport | null
  systemDetail: string | null
  createdAt: number
  judgedAt: number | null
}

/** Portable `.json` archive format (`GET /api/admin/trainers/:id/export.json`). */
export interface TrainerExportArchive {
  format: 'colloq-trainer-v1'
  exportedAt: number
  trainer: {
    title: string
    slug: string
    blurb: string
    description: string
    preset: TrainerPreset
    environment: string
    chapters: TrainerChapter[]
    scoring: TrainerScoringRules
    upsolving: boolean
    boardVisibility: BoardVisibility
    revealPolicy: TrainerRevealPolicy
  }
  items: {
    chapterId: string | null
    kind: TrainerItemKind
    title: string
    difficulty: TrainerDifficulty
    points: number
    maxSubmits: number | null
    prompt: string
    media: TrainerItemMedia | null
    config: TrainerItemConfig
    secret: TrainerItemSecret
    hint: string
    explanation: string
  }[]
}
