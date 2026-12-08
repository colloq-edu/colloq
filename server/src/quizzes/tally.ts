/**
 * What a run's answers add up to: places, streaks, how the hall answered a
 * question, the answer key, a question as a viewer may see it. Pure
 * functions over the rows, asked by the live engine (live.ts) for every
 * view it sends and by the results (results.ts) for the panel and the
 * downloads — one copy, so the projector's board and the teacher's table can
 * never disagree about who came second.
 *
 * The rules themselves are @shared/quizzes': the places are rankStandings'
 * (distinct, a tie goes to the faster total time — «места на доске разные»),
 * a player's option order is optionsFor's. Nothing here re-decides them.
 */
import {
  hasOptions,
  normalizeAnswerText,
  optionLetter,
  optionsFor,
  rankStandings,
  type QuizQuestion,
  type QuizSettings,
} from '@shared/quizzes'
import type {
  QuizBoardRow,
  QuizDistribution,
  QuizFacts,
  QuizKey,
  QuizMine,
  QuizQuestionPublic,
} from '@shared/quiz-protocol'
import type { StoredAnswer } from './store.js'

/** A run's answers by question number, then by player. */
export type AnswerBook = Map<number, Map<string, StoredAnswer>>

export function bookOf(answers: readonly StoredAnswer[]): AnswerBook {
  const book: AnswerBook = new Map()
  for (const answer of answers) noteAnswer(book, answer)
  return book
}

export function noteAnswer(book: AnswerBook, answer: StoredAnswer): void {
  let at = book.get(answer.question)
  if (!at) book.set(answer.question, (at = new Map()))
  at.set(answer.playerId, answer)
}

/* ------------------------------------------------------------ the viewer */

/** Who looks: the host (the projector) or one player. */
export type Viewer = { host: true; playerId: null } | { host: false; playerId: string }

/**
 * A question as `viewer` sees it while it is asked: no key, the options in
 * the viewer's order (optionsFor: a player's own shuffle, the room's for the
 * projector), and a chart kept to the projector when its author said so.
 *
 * `withOptions: false` is the reading pause: the question and its
 * visualization without the options (docs/architecture/quizzes.md §1), so
 * the pause gives nobody a head start on them.
 */
export function publicQuestion(
  question: QuizQuestion,
  viewer: Viewer,
  settings: QuizSettings,
  withOptions = true,
): QuizQuestionPublic {
  const media =
    !viewer.host && question.media?.kind === 'chart' && !question.media.chart.phones ? null : question.media
  return {
    id: question.id,
    kind: question.kind,
    prompt: question.prompt,
    media,
    options: withOptions ? optionsFor(question, viewer.playerId, settings.shuffle) : [],
    letters: lettersOf(question),
    tolerance: question.kind === 'number' ? question.number.tolerance : null,
    timeLimit: question.timeLimit,
    reading: question.reading,
    points: question.points,
    // «Выберите все верные» on the phone names no number; the projector may.
    rightCount: viewer.host && question.kind === 'multiple' ? question.correct.length : null,
  }
}

/**
 * Each option's letter by its place in the AUTHOR's order, whatever order a
 * viewer lists them in: «C» on the projector and «C» on a shuffled phone are
 * the same text. Filled in the reading pause too, though its options are not
 * sent yet. `order` has none: its items are the answer, not choices.
 */
export function lettersOf(question: QuizQuestion): Record<string, string> {
  if (!hasOptions(question.kind) || question.kind === 'order') return {}
  return Object.fromEntries(question.options.map((option, i) => [option.id, optionLetter(i)]))
}

/** The right answer, as the reveal shows it. */
export function keyOf(question: QuizQuestion): QuizKey {
  switch (question.kind) {
    case 'single':
    case 'multiple':
      return { kind: 'options', ids: [...question.correct] }
    case 'truefalse':
      return { kind: 'truefalse', value: question.truth }
    case 'number':
      return { kind: 'number', value: question.number.value, tolerance: question.number.tolerance }
    case 'text':
      return { kind: 'text', accepted: question.accepted.map((text) => text.trim()).filter(Boolean) }
    case 'order':
      return { kind: 'order', ids: question.options.map((option) => option.id) }
    case 'poll':
      return { kind: 'poll' }
  }
}

/* ---------------------------------------------------------- distribution */

const TOP_ANSWERS = 6

/** An answer to a number or text question, as the top list shows it, and the key it groups by. */
function shownValue(answer: StoredAnswer): { key: string; shown: string } | null {
  if (answer.answer.kind === 'number') return { key: String(answer.answer.value), shown: String(answer.answer.value) }
  if (answer.answer.kind === 'text') {
    const shown = answer.answer.value.trim()
    return { key: normalizeAnswerText(shown), shown }
  }
  return null
}

/**
 * How the hall answered one question.
 *
 * `options` counts picks per option id for single, multiple and poll, and
 * 'true' / 'false' for truefalse. For `order` it counts, per item, the
 * answers that put that item in its right place — the one per-item figure an
 * ordering has. Number and text get the most frequent answers instead.
 * `answers` are the ones that count (the caller drops removed players' for a
 * live view); `players` is the hall it is measured against.
 */
export function distributionOf(
  question: QuizQuestion,
  answers: Iterable<StoredAnswer>,
  players: number,
): QuizDistribution {
  const options: Record<string, number> = {}
  if (hasOptions(question.kind)) for (const option of question.options) options[option.id] = 0
  if (question.kind === 'truefalse') {
    options.true = 0
    options.false = 0
  }
  const top = new Map<string, { value: string; count: number; correct: boolean }>()
  let answered = 0
  let right = 0
  let totalMs = 0
  for (const stored of answers) {
    answered += 1
    totalMs += stored.timeMs
    if (stored.correct === true) right += 1
    const answer = stored.answer
    switch (answer.kind) {
      case 'single':
      case 'poll':
        if (answer.option in options) options[answer.option] += 1
        break
      case 'multiple':
        for (const id of answer.options) if (id in options) options[id] += 1
        break
      case 'truefalse':
        options[String(answer.value)] += 1
        break
      case 'order':
        question.options.forEach((option, i) => {
          if (answer.items[i] === option.id) options[option.id] += 1
        })
        break
      default: {
        const shown = shownValue(stored)
        if (!shown) break
        const known = top.get(shown.key)
        if (known) known.count += 1
        else top.set(shown.key, { value: shown.shown, count: 1, correct: stored.correct === true })
      }
    }
  }
  return {
    options,
    top: [...top.values()]
      .sort((a, b) => b.count - a.count || Number(b.correct) - Number(a.correct) || a.value.localeCompare(b.value, 'ru'))
      .slice(0, TOP_ANSWERS),
    answered,
    right,
    players,
    averageMs: answered > 0 ? Math.round(totalMs / answered) : null,
  }
}

/* -------------------------------------------------------------- standings */

export interface PlayerLike {
  id: string
  name: string
}

export interface Standing {
  playerId: string
  name: string
  score: number
  /**
   * The tie-breaker, ms: the answer times summed, a question asked and left
   * unanswered counted at its whole limit — so skipping never beats
   * answering, however slowly.
   */
  timeMs: number
  /** The answer times alone, summed: the mean answer time is this over `answered`. */
  answeredMs: number
  /** Fully right answers. */
  right: number
  answered: number
  /** Right answers in a row ending with the last counted question; polls neither break nor extend it. */
  streak: number
  /** Points of the last counted question. */
  gained: number
  place: number
}

export interface Standings {
  /** Best first; places distinct. */
  ranked: Standing[]
  byId: Map<string, Standing>
}

/**
 * Places after question `upTo` (0-based; -1 — before the first: everyone at
 * 0). Every question through `upTo` counts as asked: the caller passes the
 * last one that was (results.ts · askedThrough).
 */
export function standingsThrough(
  questions: readonly QuizQuestion[],
  players: readonly PlayerLike[],
  book: AnswerBook,
  upTo: number,
): Standings {
  const last = Math.min(upTo, questions.length - 1)
  const rows = players.map((player) => {
    let score = 0
    let timeMs = 0
    let answeredMs = 0
    let right = 0
    let answered = 0
    let streak = 0
    for (let i = 0; i <= last; i += 1) {
      const answer = book.get(i)?.get(player.id)
      if (answer) {
        score += answer.points
        timeMs += answer.timeMs
        answeredMs += answer.timeMs
        answered += 1
        if (answer.correct === true) right += 1
      } else {
        timeMs += questions[i].timeLimit * 1000
      }
      if (questions[i].kind === 'poll') continue
      streak = answer?.correct === true ? streak + 1 : 0
    }
    const gained = last >= 0 ? (book.get(last)?.get(player.id)?.points ?? 0) : 0
    return { playerId: player.id, name: player.name, score, timeMs, answeredMs, right, answered, streak, gained }
  })
  const ranked = rankStandings(rows)
  return { ranked, byId: new Map(ranked.map((row) => [row.playerId, row])) }
}

/** The board's rows: the first `limit`, each with the places it climbed since the question before. */
export function boardRows(now: Standings, before: Standings | null, limit: number): QuizBoardRow[] {
  return now.ranked.slice(0, limit).map((row) => {
    const was = before?.byId.get(row.playerId)?.place
    return {
      place: row.place,
      playerId: row.playerId,
      name: row.name,
      score: row.score,
      gained: row.gained,
      move: was === undefined ? 0 : was - row.place,
      streak: row.streak,
    }
  })
}

/** One player's own outcome of question `index` (their row in `standings`, which run through it). */
export function mineOf(
  questions: readonly QuizQuestion[],
  book: AnswerBook,
  standings: Standings,
  playerId: string,
  index: number,
): QuizMine | null {
  const row = standings.byId.get(playerId)
  if (!row) return null
  const question = questions[index]
  const answer = index >= 0 ? (book.get(index)?.get(playerId) ?? null) : null
  return {
    answer: answer?.answer ?? null,
    correct: !question || question.kind === 'poll' ? null : answer ? answer.correct === true : false,
    points: answer?.points ?? 0,
    score: row.score,
    place: row.place,
    of: standings.ranked.length,
    streak: row.streak,
    timeMs: answer?.timeMs ?? null,
    leader: standings.ranked[0]?.score ?? 0,
  }
}

/**
 * The fastest fully right answer to question `index` among the players that
 * count («Быстрее всех ответила Анна Ким — 2,1 с»); null — nobody got it
 * fully right, or it is a poll (no answer is right). A tie in time goes to
 * whoever was received first.
 */
export function fastestOf(
  book: AnswerBook,
  index: number,
  counted: (playerId: string) => PlayerLike | null,
): { name: string; timeMs: number } | null {
  let best: StoredAnswer | null = null
  let name = ''
  for (const answer of book.get(index)?.values() ?? []) {
    if (answer.correct !== true) continue
    const player = counted(answer.playerId)
    if (!player) continue
    if (!best || answer.timeMs < best.timeMs || (answer.timeMs === best.timeMs && answer.answeredAt < best.answeredAt)) {
      best = answer
      name = player.name
    }
  }
  return best ? { name, timeMs: best.timeMs } : null
}

/** A player's per-question outcomes through `upTo`, for the final screen. */
export function historyOf(
  questions: readonly QuizQuestion[],
  book: AnswerBook,
  playerId: string,
  upTo: number,
): { index: number; answered: boolean; correct: boolean | null; points: number }[] {
  const out: { index: number; answered: boolean; correct: boolean | null; points: number }[] = []
  for (let i = 0; i <= Math.min(upTo, questions.length - 1); i += 1) {
    const answer = book.get(i)?.get(playerId)
    out.push({
      index: i,
      answered: answer !== undefined,
      correct: questions[i].kind === 'poll' ? null : answer ? answer.correct === true : false,
      points: answer?.points ?? 0,
    })
  }
  return out
}

/**
 * The final screen's facts: the easiest and the hardest question by the
 * share of the hall that got it right, the mean of those shares, the hall's
 * size and how long the run took. Polls have no right answer and take no
 * part in the shares.
 */
export function factsOf(
  questions: readonly QuizQuestion[],
  book: AnswerBook,
  counted: (playerId: string) => boolean,
  players: number,
  upTo: number,
  durationMs: number | null,
): QuizFacts {
  const shares: { index: number; share: number }[] = []
  for (let i = 0; i <= Math.min(upTo, questions.length - 1); i += 1) {
    if (questions[i].kind === 'poll' || players === 0) continue
    let right = 0
    for (const answer of book.get(i)?.values() ?? []) if (counted(answer.playerId) && answer.correct === true) right += 1
    shares.push({ index: i + 1, share: right / players })
  }
  if (shares.length === 0) return { easiest: null, hardest: null, averageShare: null, players, durationMs }
  let easiest = shares[0]
  let hardest = shares[0]
  for (const entry of shares) {
    if (entry.share > easiest.share) easiest = entry
    if (entry.share < hardest.share) hardest = entry
  }
  // Every question as hard as the others (one question, or a tie all round):
  // «easiest №1 — 50 %, hardest №1 — 50 %» says nothing; the screen then
  // shows the average instead.
  const flat = easiest.share === hardest.share
  return {
    easiest: flat ? null : easiest,
    hardest: flat ? null : hardest,
    averageShare: shares.reduce((sum, entry) => sum + entry.share, 0) / shares.length,
    players,
    durationMs,
  }
}
