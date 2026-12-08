/**
 * A run's results (docs/architecture/quizzes.md §6): the summary, every
 * question's figures, every player's row — R1 in the panel, and the table
 * the CSV and the workbook are written from (export.ts, xlsx.ts).
 *
 * Read from the tables, for a live run as for an ended one: the teacher may
 * open the results while the hall is still answering. The places are the
 * live board's (tally.ts · standingsThrough, rankStandings underneath), so
 * the download says what the projector said. A removed player stays in the
 * results — their answers were given — marked, and placed after everyone
 * still in the run; their answers show in their own row and nowhere else.
 *
 * ONE DENOMINATOR, the projector's (store.ts · RUN_SCORES): a question's
 * share is the right answers of the players still in the run over those
 * players; the run's accuracy is the mean share over the questions asked.
 * A question the run never got to (it ended early) has no figures at all —
 * `asked: false`, its share null — rather than a zero nobody earned.
 */
import { optionLetter, type QuizQuestion } from '@shared/quizzes'
import type { QuizPlayerResult, QuizQuestionStats, QuizRunResults, QuizRunSummary } from '@shared/quizzes-api'
import { accuracyOf, answersOf, playersOf, type RunScore, type StoredAnswer, type StoredPlayer, type StoredRun } from './store.js'
import { bookOf, distributionOf, standingsThrough, type AnswerBook } from './tally.js'
import { quizWord } from './words.js'

/** The run's line in the lists: the figures without the tables (`score` from store.ts · runScores). */
export function runSummary(run: StoredRun, score: Pick<RunScore, 'players' | 'accuracy'> | undefined): QuizRunSummary {
  return {
    runId: run.id,
    quizId: run.quizId,
    title: run.title,
    pin: run.pin,
    phase: run.phase,
    startedAt: run.startedAt,
    endedAt: run.endedAt,
    players: score?.players ?? 0,
    accuracy: score?.accuracy ?? null,
  }
}

/**
 * The last question the run asked (0-based; -1 — none yet): the current one,
 * unless it is still in its reading pause. An ended run's `current` is
 * already the last asked (live.ts · end).
 */
export function askedThrough(run: StoredRun): number {
  const last = run.phase === 'reading' ? run.current - 1 : run.current
  return Math.min(last, run.questions.length - 1)
}

function median(values: number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2)
}

function questionRows(question: QuizQuestion, distribution: ReturnType<typeof distributionOf>): QuizQuestionStats['rows'] {
  switch (question.kind) {
    case 'single':
    case 'multiple':
    case 'poll':
      return question.options.map((option, i) => ({
        label: optionLetter(i),
        text: option.text,
        count: distribution.options[option.id] ?? 0,
        correct: question.kind === 'poll' ? null : question.correct.includes(option.id),
      }))
    case 'order':
      // The items in their right order; the count is the answers that put the item in its place.
      return question.options.map((option, i) => ({
        label: optionLetter(i),
        text: option.text,
        count: distribution.options[option.id] ?? 0,
        correct: true,
      }))
    case 'truefalse':
      return [true, false].map((value) => ({
        label: '',
        text: quizWord(value ? 'true' : 'false'),
        count: distribution.options[String(value)] ?? 0,
        correct: question.truth === value,
      }))
    case 'number':
    case 'text':
      return distribution.top.map((entry) => ({ label: '', text: entry.value, count: entry.count, correct: entry.correct }))
  }
}

export interface RunTables {
  results: QuizRunResults
  /** Every answer with its player's name, for the workbook's «Ответы». */
  answers: (StoredAnswer & { name: string })[]
}

/** Everything the panel and the downloads show of a run. */
export function runTables(run: StoredRun): RunTables {
  const players = playersOf(run.id)
  const answers = answersOf(run.id)
  const book = bookOf(answers)
  const upTo = askedThrough(run)
  const staying = new Set(players.filter((player) => player.kickedAt === null).map((player) => player.id))
  const counted = answers.filter((answer) => staying.has(answer.playerId) && answer.question <= upTo)
  const countedBook = bookOf(counted)

  const questions: QuizQuestionStats[] = run.questions.map((question, index) => {
    const asked = index <= upTo
    const distribution = distributionOf(question, countedBook.get(index)?.values() ?? [], staying.size)
    return {
      index,
      id: question.id,
      kind: question.kind,
      prompt: question.prompt,
      asked,
      answered: distribution.answered,
      right: distribution.right,
      share: !asked || question.kind === 'poll' || staying.size === 0 ? null : distribution.right / staying.size,
      averageMs: distribution.averageMs,
      rows: questionRows(question, distribution),
    }
  })
  const scored = questions.filter((stats) => stats.share !== null)

  const ranked = rankedPlayers(run, players, book, upTo)
  const last = run.questions.length - 1
  const result: QuizRunResults = {
    run: runSummary(run, {
      players: staying.size,
      accuracy: accuracyOf(scored.reduce((sum, stats) => sum + stats.right, 0), scored.length, staying.size),
    }),
    questions,
    players: ranked,
    medianMs: median(counted.map((answer) => answer.timeMs)),
    finished: upTo >= last ? (countedBook.get(last)?.size ?? 0) : 0,
  }
  const names = new Map(players.map((player) => [player.id, player.name]))
  return {
    results: result,
    answers: answers.map((answer) => ({ ...answer, name: names.get(answer.playerId) ?? '' })),
  }
}

/** Those in the run ranked first, the removed ones after them, each with one cell per question. */
function rankedPlayers(run: StoredRun, players: readonly StoredPlayer[], book: AnswerBook, upTo: number): QuizPlayerResult[] {
  const staying = players.filter((player) => player.kickedAt === null)
  const removed = players.filter((player) => player.kickedAt !== null)
  const rows = [
    ...standingsThrough(run.questions, staying, book, upTo).ranked.map((row) => ({ row, removed: false })),
    ...standingsThrough(run.questions, removed, book, upTo).ranked.map((row) => ({ row, removed: true })),
  ]
  return rows.map(({ row, removed: gone }, i) => ({
    place: i + 1,
    playerId: row.playerId,
    name: row.name,
    score: row.score,
    right: row.right,
    answered: row.answered,
    averageMs: row.answered > 0 ? Math.round(row.answeredMs / row.answered) : null,
    removed: gone,
    cells: run.questions.map((question, index) => {
      const answer = book.get(index)?.get(row.playerId)
      if (!answer) return { correct: 'none' as const, points: 0, timeMs: null }
      return { correct: question.kind === 'poll' ? null : answer.correct === true, points: answer.points, timeMs: answer.timeMs }
    }),
  }))
}

export function runResults(run: StoredRun): QuizRunResults {
  return runTables(run).results
}
