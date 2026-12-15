/**
 * Participant API shapes for Trainers & Tests (`/t/<slug>`, `/api/k/trainers/…`).
 *
 * Kept strictly separate from `shared/trainers-api.ts`: nothing here ever carries
 * `TrainerItemSecret`, reference code, hidden checks, or unmasked entrant emails.
 */
import type { Entrant } from './competitions.js'
import type {
  ItemPointsBreakdown,
  TrainerAccepting,
  TrainerAttemptKind,
  TrainerChapter,
  TrainerDifficulty,
  TrainerItemConfig,
  TrainerItemKind,
  TrainerItemMedia,
  TrainerJudgeState,
  TrainerPublic,
  TrainerQuestionAnswer,
  TrainerRunReport,
  TrainerStandingRow,
  TrainerVerdict,
} from './trainers.js'

export type TrainerRefusal =
  | 'unauthenticated'
  | 'forbidden'
  | 'not_found'
  | 'invalid'
  | 'name_taken'
  | 'not_open'
  | 'closed'
  | 'not_joined'
  | 'not_started'
  | 'timer_expired'
  | 'attempts'
  | 'in_flight'
  | 'too_often'
  | 'too_big'
  | 'board_closed'
  | 'unavailable'

export interface TrainerErrorBody {
  error: string
  reason: TrainerRefusal
}

export interface EntrantTrainerRow {
  trainer: TrainerPublic
  items: number
  codeItems: number
  questionItems: number
  maxPoints: number
  entrants: number
  mine: {
    joined: boolean
    startedAt: number | null
    finishedAt: number | null
    solved: number
    totalPoints: number
    place: number | null
  } | null
}

export interface EntrantTrainerList {
  entrant: Entrant | null
  trainers: EntrantTrainerRow[]
}

export interface EntrantTrainerItemMine {
  solved: boolean
  earnedPoints: number
  wrongSubmits: number
  runsUsed: number
  hintOpened: boolean
  pending: boolean
  submitsLeft: number | null
  points: ItemPointsBreakdown
  firstOpenedAt?: number | null
  solvedAt?: number | null
  lastSolveMs?: number | null
  bestSolveMs?: number | null
  previousSolveMs?: number | null
  practiceCount?: number
  solvedFirstTry?: boolean
}

/** Item summary in the left rail / pill strip (`T1`, `T2`, `T4`). */
export interface EntrantTrainerItemSummary {
  id: string
  chapterId: string | null
  position: number
  ordinalLabel: string
  kind: TrainerItemKind
  title: string
  difficulty: TrainerDifficulty
  points: number
  maxSubmits: number | null
  hasHint: boolean
  forbidLoops: boolean
  mine: EntrantTrainerItemMine | null
}

export interface EntrantTrainerAttempt {
  id: string
  itemId: string
  kind: Exclude<TrainerAttemptKind, 'verify'>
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
  createdAt: number
  judgedAt: number | null
}

/** Full item view when selected by the student (`GET /api/k/trainers/:slug/items/:itemId`). */
export interface EntrantTrainerItemDetail extends EntrantTrainerItemSummary {
  prompt: string
  media: TrainerItemMedia | null
  config: TrainerItemConfig
  /** Populated only after `mine.hintOpened === true`. */
  hintText: string | null
  /** Populated according to `trainer.revealPolicy` (e.g. after solve or after close). */
  explanationText: string | null
  draftCode: string | null
  lastAnswer: TrainerQuestionAnswer | null
  attempts: EntrantTrainerAttempt[]
}

export interface EntrantTrainerSessionMine {
  joined: boolean
  startedAt: number | null
  finishedAt: number | null
  /** Personal deadline timestamp (`startedAt + durationMinutes * 60_000`, clamped by `endsAt`), or null. */
  personalEndsAt: number | null
  timerExpired: boolean
  totalPoints: number
  solvedCount: number
  effectiveTimeMs: number
  place: number | null
}

export interface EntrantTrainerView {
  trainer: TrainerPublic
  accepting: TrainerAccepting
  now: number
  maxPoints: number
  chapters: TrainerChapter[]
  /**
   * When `scoring.durationMinutes !== null` and the student has not pressed
   * «Начать тест» yet, `lockedBeforeStart` is true and `items` contains counts
   * only (empty prompts) so the timer cannot be previewed before starting.
   */
  lockedBeforeStart: boolean
  items: EntrantTrainerItemSummary[]
  entrants: number
  mine: EntrantTrainerSessionMine | null
}

export interface TrainerItemStatsPublic {
  itemId: string
  chapterId: string | null
  ordinalLabel: string
  kind: TrainerItemKind
  points: number
  solvedCount: number
  attemptedCount: number
}

export interface EntrantTrainerBoard {
  trainer: TrainerPublic
  now: number
  maxPoints: number
  items: TrainerItemStatsPublic[]
  rows: (TrainerStandingRow & { isMe: boolean })[]
  myPlace: number | null
}
