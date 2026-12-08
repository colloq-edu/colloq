/**
 * The live wire of a quiz run: `/quiz/<runId>` (docs/architecture/quizzes.md §5).
 *
 * Every change of phase sends each socket ITS OWN view: the host sees names
 * and the answer key in the reveal, a player sees their own answer and place,
 * and no view of an open question carries its key.
 */
import type {
  QuizAnswer,
  QuizCodeLanguage,
  QuizMedia,
  QuizOption,
  QuizPointsMode,
  QuizQuestionKind,
} from './quizzes.js'

export type QuizPhase = 'lobby' | 'reading' | 'open' | 'reveal' | 'board' | 'final'

/** A question as shown while it is asked: no key. Options in this viewer's order. */
export interface QuizQuestionPublic {
  id: string
  kind: QuizQuestionKind
  prompt: string
  /** `null` also when the chart is projector-only and this is a phone. */
  media: QuizMedia | null
  options: QuizOption[]
  /**
   * Each option's letter as the author wrote the options (A–F), by option id.
   * With shuffling on, a phone lists the options in its own order but keeps
   * these letters, so «C» on the projector and «C» on every phone is the
   * same text. Empty for kinds without options (and for `order`, whose items
   * carry no letters).
   */
  letters: Record<string, string>
  /** number: the tolerance either side — told to the players («допуск ±0,02»), it is not the answer. */
  tolerance: number | null
  timeLimit: number
  reading: number
  points: QuizPointsMode
  /** multiple: how many options are right («выберите все верные» says no number; this is for the host). */
  rightCount: number | null
}

/** The right answer, shown in the reveal. */
export type QuizKey =
  | { kind: 'options'; ids: string[] }           // single, multiple
  | { kind: 'truefalse'; value: boolean }
  | { kind: 'number'; value: number; tolerance: number }
  | { kind: 'text'; accepted: string[] }
  | { kind: 'order'; ids: string[] }             // the right order
  | { kind: 'poll' }

/** How the hall answered one question. */
export interface QuizDistribution {
  /**
   * single, multiple, poll, truefalse: count per option id (truefalse: 'true' / 'false').
   * order: per item id, the answers that put that item in its right place.
   */
  options: Record<string, number>
  /** number, text: the most frequent answers, as shown. */
  top: { value: string; count: number; correct: boolean }[]
  answered: number
  /** Fully right answers. */
  right: number
  players: number
  /** Mean time of the answers, ms; null — nobody answered. */
  averageMs: number | null
}

/** One player's own outcome of a question. */
export interface QuizMine {
  answer: QuizAnswer | null
  correct: boolean | null
  points: number
  score: number
  place: number
  of: number
  /** Right answers in a row, ending with this question. */
  streak: number
  /** The answer's time from the opening, ms («ответ за 3,1 с»); null — no answer. */
  timeMs: number | null
  /** The first place's score now («до первого 180 очков»). */
  leader: number
}

export interface QuizBoardRow {
  place: number
  playerId: string
  name: string
  score: number
  /** Points of the last question. */
  gained: number
  /** Places climbed since the previous board (negative: fell). */
  move: number
  streak: number
}

export interface QuizFacts {
  /** Question numbers (1-based) and their share of right answers, 0–1. */
  easiest: { index: number; share: number } | null
  hardest: { index: number; share: number } | null
  averageShare: number | null
  /** Players in the run, removed ones not counted. */
  players: number
  /** From the start to the end of the run, ms; null while it has not ended. */
  durationMs: number | null
}

export interface QuizRunHeader {
  runId: string
  /** The quiz the run was started from: the host's link to its results. */
  quizId: string
  title: string
  pin: string | null
  /** The address the QR code and the projector show, e.g. `https://colloq.ru/q`. */
  joinUrl: string
  total: number
  locked: boolean
  /** The quiz's setting: a board after every question, or only at the end — the host's «дальше — таблица». */
  board: 'every' | 'end'
}

export type QuizView =
  | { phase: 'lobby'; players: number; names: { id: string; name: string }[] | null }
  /** The reading pause: `question.options` is empty — the options appear with `open`. */
  | { phase: 'reading'; index: number; question: QuizQuestionPublic; opensAt: number }
  | {
      phase: 'open'
      index: number
      question: QuizQuestionPublic
      opensAt: number
      closesAt: number
      answered: number
      players: number
      /** The player's own answer, once taken; null — not yet (always null for the host). */
      mine: QuizAnswer | null
    }
  | {
      phase: 'reveal'
      index: number
      question: QuizQuestionPublic
      key: QuizKey
      distribution: QuizDistribution
      explanation: string
      mine: QuizMine | null
    }
  | {
      phase: 'board'
      index: number
      rows: QuizBoardRow[]
      mine: QuizMine | null
      /** The fastest fully right answer to the last question («Быстрее всех ответила Анна Ким — 2,1 с»). */
      fastest: { name: string; timeMs: number } | null
    }
  | {
      phase: 'final'
      rows: QuizBoardRow[]
      facts: QuizFacts
      /**
       * `scored` — how many of the questions asked had a right answer (polls
       * have none): the phone's «верно 6/6» is out of these, not of every
       * question.
       */
      mine: (QuizMine & { right: number; answered: number; averageMs: number | null; scored: number }) | null
      /** The player's per-question outcomes, for S6. */
      history: { index: number; answered: boolean; correct: boolean | null; points: number }[] | null
    }

export type QuizRole = 'host' | 'player'

export type QuizRefusal = 'late' | 'twice' | 'not_open' | 'bad_answer' | 'not_player' | 'kicked' | 'not_host' | 'too_fast'

export type QuizClientFrame =
  | { t: 'answer'; question: number; answer: QuizAnswer }
  | { t: 'start' }
  /**
   * «Дальше», with the phase and question the host was looking at: a press
   * that crosses an automatic step (the timer, the last answer) on the wire
   * is dropped instead of skipping the reveal it was not meant for.
   */
  | { t: 'next'; from: { phase: QuizPhase; index: number | null } }
  | { t: 'close' }
  | { t: 'end' }
  | { t: 'lock'; on: boolean }
  | { t: 'kick'; player: string }
  | { t: 'ping' }

export type QuizServerFrame =
  | {
      t: 'hello'
      now: number
      role: QuizRole
      run: QuizRunHeader
      me: { playerId: string; name: string } | null
    }
  | { t: 'view'; now: number; view: QuizView }
  | { t: 'count'; answered: number; players: number }
  | { t: 'lobby'; players: number; names: { id: string; name: string }[] | null; locked: boolean }
  | { t: 'accepted'; question: number }
  | { t: 'refused'; reason: QuizRefusal }
  | { t: 'kicked' }
  | { t: 'pong'; now: number }

/** The WebSocket close code of a socket whose run ended or vanished. */
export const QUIZ_CLOSE_GONE = 4404
/** … whose player was removed by the host. */
export const QUIZ_CLOSE_KICKED = 4403

export type { QuizCodeLanguage }
