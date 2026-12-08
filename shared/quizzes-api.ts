/**
 * The REST shapes of quizzes: the panel's `/api/admin/quizzes` and
 * `/api/admin/quiz-runs`, and the player's `/api/q` doors
 * (docs/architecture/quizzes.md §4). The live wire is `quiz-protocol.ts`.
 */
import type { QuizPhase } from './quiz-protocol.js'
import type { QuizProblem, QuizQuestion, QuizQuestionKind, QuizSettings } from './quizzes.js'

/* ------------------------------------------------------------------ panel */

export interface QuizMeta {
  id: string
  title: string
  description: string
  courseId: string | null
  createdBy: string | null
  revision: number
  createdAt: number
  updatedAt: number
}

export interface QuizFull extends QuizMeta {
  questions: QuizQuestion[]
  settings: QuizSettings
  /** Problems per question id: what stands between this draft and «Запустить». */
  problems: Record<string, QuizProblem[]>
  /** Whether this staff member may delete it (creator or owner). */
  mayDelete: boolean
}

/** A row of the list (Q1). */
export interface QuizListRow {
  quiz: QuizMeta
  questions: number
  /** Questions that cannot be played yet; 0 — ready. */
  invalid: number
  runs: number
  lastRunAt: number | null
  /** Mean of the finished runs' accuracies (QuizRunSummary.accuracy); null — none yet. */
  accuracy: number | null
  course: { id: string; name: string } | null
}

/** A run that lives right now (Q1's «Идёт сейчас»). */
export interface QuizLiveRun {
  runId: string
  quizId: string
  title: string
  pin: string
  phase: QuizPhase
  /** 0-based question number; null in the lobby and the final. */
  index: number | null
  total: number
  players: number
  startedAt: number
}

export interface QuizList {
  quizzes: QuizListRow[]
  live: QuizLiveRun[]
}

export interface QuizCreate {
  title: string
  courseId?: string | null
}

/** What the editor saves: the whole quiz, against the revision it started from. */
export interface QuizSave {
  revision: number
  title: string
  description: string
  courseId: string | null
  questions: QuizQuestion[]
  settings: QuizSettings
}

export interface QuizMediaUploaded {
  id: string
  mime: string
  bytes: number
}

export interface QuizRunStarted {
  runId: string
  pin: string
}

export type QuizAdminRefusal = 'stale' | 'invalid' | 'empty' | 'not_found' | 'forbidden' | 'too_big' | 'bad_image' | 'live'

/* ---------------------------------------------------------------- results */

export interface QuizRunSummary {
  runId: string
  quizId: string
  title: string
  pin: string | null
  phase: QuizPhase
  startedAt: number
  endedAt: number | null
  players: number
  /**
   * Mean of the asked questions' shares (QuizQuestionStats.share, polls
   * aside) — the same figure the projector's facts average; null — nothing
   * asked yet, or nobody to ask.
   */
  accuracy: number | null
}

/** `GET /api/admin/quizzes/:id/runs`: the runs of one quiz, the newest first. */
export interface QuizRunsList {
  runs: QuizRunSummary[]
}

export interface QuizQuestionStats {
  index: number
  id: string
  kind: QuizQuestionKind
  prompt: string
  /**
   * Whether the run got to this question. False — it ended before: `answered`
   * and `right` are 0 and mean nothing, `share` is null; show them blank.
   */
  asked: boolean
  /** Answers of the players still in the run (a removed player's show only in their own row). */
  answered: number
  right: number
  /**
   * Right answers of the players still in the run over those players, 0–1;
   * null for a poll and for a question not asked.
   */
  share: number | null
  averageMs: number | null
  /** Option rows for option kinds; top answers for number and text. */
  rows: { label: string; text: string; count: number; correct: boolean | null }[]
}

export interface QuizPlayerResult {
  place: number
  playerId: string
  name: string
  score: number
  right: number
  answered: number
  averageMs: number | null
  removed: boolean
  /** One cell per question: correct (true/false), null — a poll, 'none' — no answer. */
  cells: { correct: boolean | null | 'none'; points: number; timeMs: number | null }[]
}

export interface QuizRunResults {
  run: QuizRunSummary
  questions: QuizQuestionStats[]
  players: QuizPlayerResult[]
  /** Median answer time over every answer, ms. */
  medianMs: number | null
  /** Players who answered the last question. */
  finished: number
}

/* ----------------------------------------------------------------- player */

export interface QuizRunEntry {
  runId: string
  title: string
  phase: QuizPhase
  locked: boolean
  players: number
}

export interface QuizJoin {
  name: string
  /**
   * The token of an earlier seat in this run kept on this device, if any: a
   * player the host removed is not let back in from the same phone
   * (`removed`). Clearing the browser gets round it — «Закрыть вход» is the
   * host's real lock.
   */
  previous?: string
}

export interface QuizJoined {
  runId: string
  playerId: string
  token: string
  name: string
}

export type QuizJoinRefusal = 'no_run' | 'name_taken' | 'name_bad' | 'locked' | 'full' | 'ended' | 'too_often' | 'removed'
