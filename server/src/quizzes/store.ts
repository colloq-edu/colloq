/**
 * Quizzes: the queries over their tables (quizzes/schema.ts creates them).
 *
 * Rows in, shapes out, and nothing else: whether a question can be played is
 * @shared/quizzes' (questionProblems), how an answer scores is its
 * scoreAnswer, how places fall its rankStandings — this module stores what
 * those decided. The live engine (live.ts) is the only writer of a run's
 * phase; the doors (routes/admin-quizzes.ts, routes/quizzes.ts) write quizzes,
 * runs at their birth and death, and players.
 *
 * Every JSON column is read back through the shared readers (readQuestion,
 * readSettings): the rows were written by this server, but a row from an
 * older release, or one a person edited by hand, must come out in today's
 * shape rather than as a crash three screens later.
 */
import { createHash, randomBytes, randomInt } from 'node:crypto'
import { db } from '../db.js'
import './schema.js'
import {
  QUIZ_LIMITS,
  readQuestion,
  readSettings,
  type QuizAnswer,
  type QuizQuestion,
  type QuizSettings,
} from '@shared/quizzes'
import type { QuizPhase } from '@shared/quiz-protocol'
import type { QuizMeta } from '@shared/quizzes-api'

/* ------------------------------------------------------------------ names */

/** Letters meant to be read and typed; the ids go into paths on disk, so they are plain. */
const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'

export function newQuizId(length = 10): string {
  let out = ''
  for (let i = 0; i < length; i++) out += ID_ALPHABET[randomInt(0, ID_ALPHABET.length)]
  return out
}

/** A quiz's or a run's id, as it may arrive in an address: checked by its letters before it meets a path or a query. */
export const QUIZ_ID = /^[A-Za-z0-9_-]{1,64}$/

function isUniqueViolation(error: unknown): boolean {
  const code = (error as { code?: string })?.code
  return code === 'SQLITE_CONSTRAINT_UNIQUE' || code === 'SQLITE_CONSTRAINT_PRIMARYKEY'
}

/** A player's token: 32 random bytes, base64url. Only its hash is kept. */
export function newPlayerToken(): string {
  return randomBytes(32).toString('base64url')
}

export function tokenHash(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

function parseJson(text: unknown): unknown {
  try {
    return JSON.parse(String(text))
  } catch {
    return null
  }
}

function readQuestions(text: unknown): QuizQuestion[] {
  const raw = parseJson(text)
  return Array.isArray(raw) ? raw.slice(0, QUIZ_LIMITS.questions).map(readQuestion) : []
}

/* ---------------------------------------------------------------- quizzes */

export interface StoredQuiz extends QuizMeta {
  questions: QuizQuestion[]
  settings: QuizSettings
}

interface QuizRow {
  id: string
  title: string
  description: string
  course_id: string | null
  created_by: string | null
  questions: string
  settings: string
  revision: number
  created_at: number
  updated_at: number
}

function quizOfRow(row: QuizRow): StoredQuiz {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    courseId: row.course_id,
    createdBy: row.created_by,
    revision: row.revision,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    questions: readQuestions(row.questions),
    settings: readSettings(parseJson(row.settings)),
  }
}

const selectQuiz = db.prepare('SELECT * FROM quizzes WHERE id = ?')
const selectQuizzes = db.prepare('SELECT * FROM quizzes ORDER BY updated_at DESC, id')
const insertQuiz = db.prepare(`
  INSERT INTO quizzes (id, title, description, course_id, created_by, questions, settings, revision, created_at, updated_at)
  VALUES (@id, @title, @description, @courseId, @createdBy, @questions, @settings, 1, @now, @now)
`)
const updateQuiz = db.prepare(`
  UPDATE quizzes SET title = @title, description = @description, course_id = @courseId,
    questions = @questions, settings = @settings, revision = revision + 1, updated_at = @now
  WHERE id = @id AND revision = @revision
`)

export function getQuiz(id: string): StoredQuiz | null {
  if (!QUIZ_ID.test(id)) return null
  const row = selectQuiz.get(id) as QuizRow | undefined
  return row ? quizOfRow(row) : null
}

const selectQuizScope = db.prepare('SELECT created_by, course_id FROM quizzes WHERE id = ?')

/** Whose a quiz is — what scope.ts · canSeeQuiz asks — without reading its questions (the host's socket). */
export function getQuizScope(id: string): { createdBy: string | null; courseId: string | null } | null {
  if (!QUIZ_ID.test(id)) return null
  const row = selectQuizScope.get(id) as { created_by: string | null; course_id: string | null } | undefined
  return row ? { createdBy: row.created_by, courseId: row.course_id } : null
}

export function listQuizzes(): StoredQuiz[] {
  return (selectQuizzes.all() as QuizRow[]).map(quizOfRow)
}

export interface QuizFields {
  title: string
  description: string
  courseId: string | null
  questions: QuizQuestion[]
  settings: QuizSettings
}

export function createQuiz(fields: QuizFields & { createdBy: string | null }, now = Date.now()): StoredQuiz {
  for (let attempt = 0; ; attempt++) {
    const id = newQuizId()
    try {
      insertQuiz.run({
        id,
        title: fields.title,
        description: fields.description,
        courseId: fields.courseId,
        createdBy: fields.createdBy,
        questions: JSON.stringify(fields.questions),
        settings: JSON.stringify(fields.settings),
        now,
      })
      return getQuiz(id)!
    } catch (error) {
      if (!isUniqueViolation(error) || attempt >= 5) throw error
    }
  }
}

/**
 * Save the whole quiz against the revision the editor started from: a
 * second tab's older copy is refused rather than written over the newer one.
 */
export function saveQuiz(id: string, revision: number, fields: QuizFields, now = Date.now()): StoredQuiz | 'stale' | null {
  const changed = updateQuiz.run({
    id,
    revision,
    title: fields.title,
    description: fields.description,
    courseId: fields.courseId,
    questions: JSON.stringify(fields.questions),
    settings: JSON.stringify(fields.settings),
    now,
  }).changes
  if (changed === 0) return getQuiz(id) ? 'stale' : null
  return getQuiz(id)
}

/* ------------------------------------------------------------------- runs */

export interface StoredRun {
  id: string
  quizId: string
  pin: string | null
  title: string
  questions: QuizQuestion[]
  settings: QuizSettings
  hostBy: string | null
  phase: QuizPhase
  /** 0-based question number; -1 before the first. */
  current: number
  phaseAt: number
  opensAt: number | null
  closesAt: number | null
  locked: boolean
  startedAt: number
  endedAt: number | null
}

interface RunRow {
  id: string
  quiz_id: string
  pin: string | null
  title: string
  questions: string
  settings: string
  host_by: string | null
  phase: string
  current: number
  phase_at: number
  opens_at: number | null
  closes_at: number | null
  locked: number
  started_at: number
  ended_at: number | null
}

const PHASES: readonly QuizPhase[] = ['lobby', 'reading', 'open', 'reveal', 'board', 'final']

function runOfRow(row: RunRow): StoredRun {
  return {
    id: row.id,
    quizId: row.quiz_id,
    pin: row.pin,
    title: row.title,
    questions: readQuestions(row.questions),
    settings: readSettings(parseJson(row.settings)),
    hostBy: row.host_by,
    phase: PHASES.includes(row.phase as QuizPhase) ? (row.phase as QuizPhase) : 'final',
    current: row.current,
    phaseAt: row.phase_at,
    opensAt: row.opens_at,
    closesAt: row.closes_at,
    locked: row.locked === 1,
    startedAt: row.started_at,
    endedAt: row.ended_at,
  }
}

const selectRun = db.prepare('SELECT * FROM quiz_runs WHERE id = ?')
// The doors a hall hits — the PIN, the socket — read a few columns, never the frozen questions.
const selectRunByPin = db.prepare('SELECT id, title, phase, locked FROM quiz_runs WHERE pin = ? AND ended_at IS NULL')
const selectRunHead = db.prepare('SELECT quiz_id, ended_at FROM quiz_runs WHERE id = ?')
const selectRunsOf = db.prepare('SELECT * FROM quiz_runs WHERE quiz_id = ? ORDER BY started_at DESC, id')
const selectLiveRuns = db.prepare('SELECT * FROM quiz_runs WHERE ended_at IS NULL ORDER BY started_at DESC, id')
const insertRun = db.prepare(`
  INSERT INTO quiz_runs (id, quiz_id, pin, title, questions, settings, host_by, phase, current, phase_at, locked, started_at)
  VALUES (@id, @quizId, @pin, @title, @questions, @settings, @hostBy, 'lobby', -1, @now, 0, @now)
`)
const updatePhase = db.prepare(`
  UPDATE quiz_runs SET phase = @phase, current = @current, phase_at = @phaseAt, opens_at = @opensAt, closes_at = @closesAt
  WHERE id = @id AND ended_at IS NULL
`)
const updateEnded = db.prepare(`
  UPDATE quiz_runs SET phase = 'final', pin = NULL, current = COALESCE(@current, current), phase_at = @now, ended_at = @now,
    opens_at = NULL, closes_at = NULL
  WHERE id = @id AND ended_at IS NULL
`)
const updateLocked = db.prepare('UPDATE quiz_runs SET locked = ? WHERE id = ? AND ended_at IS NULL')

export function getRun(id: string): StoredRun | null {
  if (!QUIZ_ID.test(id)) return null
  const row = selectRun.get(id) as RunRow | undefined
  return row ? runOfRow(row) : null
}

/** The live run a PIN names, as the name form shows it; an ended run has no PIN any more. */
export function runByPin(pin: string): { id: string; title: string; phase: QuizPhase; locked: boolean } | null {
  const row = selectRunByPin.get(pin) as Pick<RunRow, 'id' | 'title' | 'phase' | 'locked'> | undefined
  if (!row) return null
  return {
    id: row.id,
    title: row.title,
    phase: PHASES.includes(row.phase as QuizPhase) ? (row.phase as QuizPhase) : 'final',
    locked: row.locked === 1,
  }
}

/** Whose a run is and whether it ended, without reading its questions (the socket's door). */
export function runHead(id: string): { quizId: string; endedAt: number | null } | null {
  if (!QUIZ_ID.test(id)) return null
  const row = selectRunHead.get(id) as Pick<RunRow, 'quiz_id' | 'ended_at'> | undefined
  return row ? { quizId: row.quiz_id, endedAt: row.ended_at } : null
}

export function runsOfQuiz(quizId: string): StoredRun[] {
  return (selectRunsOf.all(quizId) as RunRow[]).map(runOfRow)
}

export function liveRuns(): StoredRun[] {
  return (selectLiveRuns.all() as RunRow[]).map(runOfRow)
}

/** A six-digit PIN, never starting with 0 (@shared/quizzes · PIN_PATTERN). */
function newPin(): string {
  return String(randomInt(100_000, 1_000_000))
}

/**
 * A run in the lobby, with a copy of the quiz's questions and settings as
 * they are now. The PIN is drawn until the partial unique index takes it;
 * null — twenty draws all collided, which with 900 000 PINs means the
 * instance has hundreds of thousands of live runs.
 */
export function createRun(quiz: StoredQuiz, hostBy: string | null, now = Date.now()): { runId: string; pin: string } | null {
  for (let attempt = 0; attempt < 20; attempt++) {
    const id = newQuizId(12)
    const pin = newPin()
    try {
      insertRun.run({
        id,
        quizId: quiz.id,
        pin,
        title: quiz.title,
        questions: JSON.stringify(quiz.questions),
        settings: JSON.stringify(quiz.settings),
        hostBy,
        now,
      })
      return { runId: id, pin }
    } catch (error) {
      if (!isUniqueViolation(error)) throw error
    }
  }
  return null
}

export interface PhaseWrite {
  phase: QuizPhase
  current: number
  phaseAt: number
  opensAt: number | null
  closesAt: number | null
}

/** The live engine's one write of a move (live.ts): false — the run ended or vanished meanwhile. */
export function writePhase(id: string, move: PhaseWrite): boolean {
  return updatePhase.run({ id, ...move }).changes > 0
}

/**
 * End a run: the final phase, the PIN released, the results kept. `current`,
 * when given, is the last question actually asked (live.ts · end). False —
 * it had ended already.
 */
export function writeEnded(id: string, now = Date.now(), current: number | null = null): boolean {
  return updateEnded.run({ id, now, current }).changes > 0
}

export function writeLocked(id: string, on: boolean): boolean {
  return updateLocked.run(on ? 1 : 0, id).changes > 0
}

const deleteRunAnswers = db.prepare('DELETE FROM quiz_answers WHERE run_id = ?')
const deleteRunPlayers = db.prepare('DELETE FROM quiz_players WHERE run_id = ?')
const deleteRun = db.prepare('DELETE FROM quiz_runs WHERE id = ?')

export const deleteRunRows = db.transaction((runId: string): void => {
  deleteRunAnswers.run(runId)
  deleteRunPlayers.run(runId)
  deleteRun.run(runId)
})

const selectRunIdsOf = db.prepare('SELECT id, ended_at FROM quiz_runs WHERE quiz_id = ?')
const deleteQuiz = db.prepare('DELETE FROM quizzes WHERE id = ?')

/** A quiz with every run of it. Refused — 'live' — while one of its runs is being played. */
export const deleteQuizRows = db.transaction((quizId: string): 'live' | boolean => {
  const runs = selectRunIdsOf.all(quizId) as { id: string; ended_at: number | null }[]
  if (runs.some((run) => run.ended_at === null)) return 'live'
  for (const run of runs) deleteRunRows(run.id)
  return deleteQuiz.run(quizId).changes > 0
})

/* ---------------------------------------------------------------- players */

export interface StoredPlayer {
  id: string
  name: string
  joinedAt: number
  kickedAt: number | null
}

interface PlayerRow {
  id: string
  name: string
  joined_at: number
  kicked_at: number | null
}

const playerOfRow = (row: PlayerRow): StoredPlayer => ({
  id: row.id,
  name: row.name,
  joinedAt: row.joined_at,
  kickedAt: row.kicked_at,
})

const selectPlayers = db.prepare('SELECT id, name, joined_at, kicked_at FROM quiz_players WHERE run_id = ? ORDER BY joined_at, id')
const selectPlayerByToken = db.prepare(
  'SELECT id, name, joined_at, kicked_at FROM quiz_players WHERE run_id = ? AND token_hash = ?',
)
const countActive = db.prepare('SELECT COUNT(*) AS n FROM quiz_players WHERE run_id = ? AND kicked_at IS NULL')
const insertPlayer = db.prepare(`
  INSERT INTO quiz_players (run_id, id, name, name_key, token_hash, joined_at, address)
  VALUES (@runId, @id, @name, @nameKey, @tokenHash, @now, @address)
`)
/*
 * A removed player's name key gets a prefix no name can carry (readPlayerName
 * strips control characters), so the name is free for someone else while the
 * row, the answers and the place in the results stay.
 */
const updateKicked = db.prepare(`
  UPDATE quiz_players SET kicked_at = @now, name_key = char(1) || id || ':' || name_key
  WHERE run_id = @runId AND id = @id AND kicked_at IS NULL
`)

export function playersOf(runId: string): StoredPlayer[] {
  return (selectPlayers.all(runId) as PlayerRow[]).map(playerOfRow)
}

export function playerByToken(runId: string, token: string): StoredPlayer | null {
  const row = selectPlayerByToken.get(runId, tokenHash(token)) as PlayerRow | undefined
  return row ? playerOfRow(row) : null
}

export function activePlayerCount(runId: string): number {
  return (countActive.get(runId) as { n: number }).n
}

/**
 * A player joins: their name, unique in the run by its key, and the hash of
 * the token handed back. 'taken' — the name's key is someone's already;
 * 'full' — the run holds its limit of players.
 */
export const addPlayer = db.transaction(
  (
    runId: string,
    input: { name: string; nameKey: string; token: string; address: string | null },
    now: number,
  ): StoredPlayer | 'taken' | 'full' => {
    if (activePlayerCount(runId) >= QUIZ_LIMITS.players) return 'full'
    for (let attempt = 0; ; attempt++) {
      const id = newQuizId(8)
      try {
        insertPlayer.run({
          runId,
          id,
          name: input.name,
          nameKey: input.nameKey,
          tokenHash: tokenHash(input.token),
          now,
          address: input.address,
        })
        return { id, name: input.name, joinedAt: now, kickedAt: null }
      } catch (error) {
        if (!isUniqueViolation(error)) throw error
        // The name's key is the only other unique thing the row carries.
        if (String((error as Error).message).includes('name_key')) return 'taken'
        if (attempt >= 5) throw error
      }
    }
  },
)

export function kickPlayer(runId: string, playerId: string, now = Date.now()): boolean {
  return updateKicked.run({ runId, id: playerId, now }).changes > 0
}

/* ---------------------------------------------------------------- answers */

export interface StoredAnswer {
  question: number
  playerId: string
  answer: QuizAnswer
  /** null — a poll. */
  correct: boolean | null
  share: number
  points: number
  timeMs: number
  answeredAt: number
}

interface AnswerRow {
  question: number
  player_id: string
  answer: string
  correct: number | null
  share: number
  points: number
  time_ms: number
  answered_at: number
}

const selectAnswers = db.prepare(
  'SELECT question, player_id, answer, correct, share, points, time_ms, answered_at FROM quiz_answers WHERE run_id = ? ORDER BY question, answered_at',
)
const insertAnswerRow = db.prepare(`
  INSERT OR IGNORE INTO quiz_answers (run_id, question, player_id, answer, correct, share, points, time_ms, answered_at)
  VALUES (@runId, @question, @playerId, @answer, @correct, @share, @points, @timeMs, @answeredAt)
`)

export function answersOf(runId: string): StoredAnswer[] {
  return (selectAnswers.all(runId) as AnswerRow[]).flatMap((row) => {
    const answer = parseJson(row.answer)
    if (typeof answer !== 'object' || answer === null) return []
    return [
      {
        question: row.question,
        playerId: row.player_id,
        answer: answer as QuizAnswer,
        correct: row.correct === null ? null : row.correct === 1,
        share: row.share,
        points: row.points,
        timeMs: row.time_ms,
        answeredAt: row.answered_at,
      },
    ]
  })
}

/** Write an answer; false — this player answered this question already (the primary key decides). */
export function insertAnswer(runId: string, answer: StoredAnswer): boolean {
  return (
    insertAnswerRow.run({
      runId,
      question: answer.question,
      playerId: answer.playerId,
      answer: JSON.stringify(answer.answer),
      correct: answer.correct === null ? null : answer.correct ? 1 : 0,
      share: answer.share,
      points: answer.points,
      timeMs: answer.timeMs,
      answeredAt: answer.answeredAt,
    }).changes > 0
  )
}

/* ------------------------------------------------------------ run figures */

/*
 * ONE DENOMINATOR (docs/architecture/quizzes.md §6). A question's share is
 * the fully right answers of the players still in the run over the number of
 * those players — the projector's facts, the panel's bars, the workbook's
 * «Вопросы» say the same. A run's accuracy is the mean of those shares over
 * the questions it asked that have a right answer (no polls); every share has
 * the same denominator, so the mean is the right answers over
 * (questions × players), which SQL sums without reading a question but its
 * kind. results.ts computes the same from the rows; a test holds the two to
 * each other.
 */
const RUN_SCORES = `
  SELECT r.id AS id, r.quiz_id AS quiz_id, r.started_at AS started_at, r.ended_at AS ended_at,
    (SELECT COUNT(*) FROM quiz_players p WHERE p.run_id = r.id AND p.kicked_at IS NULL) AS players,
    (SELECT COUNT(*) FROM json_each(CASE WHEN json_valid(r.questions) AND json_type(r.questions) = 'array' THEN r.questions ELSE '[]' END) q
      WHERE q.key < ${QUIZ_LIMITS.questions}
        AND q.key <= (CASE WHEN r.phase = 'reading' THEN r.current - 1 ELSE r.current END)
        AND json_extract(q.value, '$.kind') IS NOT 'poll') AS scored,
    (SELECT COUNT(*) FROM quiz_answers a JOIN quiz_players p ON p.run_id = a.run_id AND p.id = a.player_id
      WHERE a.run_id = r.id AND a.correct = 1 AND p.kicked_at IS NULL) AS right
  FROM quiz_runs r
`
const selectRunScores = db.prepare(RUN_SCORES)
const selectRunScoresOf = db.prepare(`${RUN_SCORES} WHERE r.quiz_id = ?`)

interface RunScoreRow {
  id: string
  quiz_id: string
  started_at: number
  ended_at: number | null
  players: number
  scored: number
  right: number
}

export interface RunScore {
  quizId: string
  startedAt: number
  ended: boolean
  /** Players still in the run. */
  players: number
  /** The mean share of right answers over the questions asked (polls aside); null — none asked, or nobody to ask. */
  accuracy: number | null
}

/** A run's accuracy from its counts: the right answers over (questions asked × players). */
export function accuracyOf(right: number, scored: number, players: number): number | null {
  return scored > 0 && players > 0 ? right / (scored * players) : null
}

function scoreOfRow(row: RunScoreRow): RunScore {
  return {
    quizId: row.quiz_id,
    startedAt: row.started_at,
    ended: row.ended_at !== null,
    players: row.players,
    accuracy: accuracyOf(row.right, row.scored, row.players),
  }
}

/** Every run's figures, or one quiz's, by run id. */
export function runScores(quizId?: string): Map<string, RunScore> {
  const rows = (quizId === undefined ? selectRunScores.all() : selectRunScoresOf.all(quizId)) as RunScoreRow[]
  return new Map(rows.map((row) => [row.id, scoreOfRow(row)]))
}

export interface QuizRunFigures {
  runs: number
  lastRunAt: number | null
  /** The mean of the quiz's ended runs' accuracies; null — no ended run asked anything. */
  accuracy: number | null
}

/** The list's figures for every quiz that has a run, by quiz id. */
export function runFigures(): Map<string, QuizRunFigures> {
  const sums = new Map<string, { runs: number; lastRunAt: number; accuracies: number[] }>()
  for (const score of runScores().values()) {
    let sum = sums.get(score.quizId)
    if (!sum) sums.set(score.quizId, (sum = { runs: 0, lastRunAt: score.startedAt, accuracies: [] }))
    sum.runs += 1
    sum.lastRunAt = Math.max(sum.lastRunAt, score.startedAt)
    if (score.ended && score.accuracy !== null) sum.accuracies.push(score.accuracy)
  }
  const out = new Map<string, QuizRunFigures>()
  for (const [quizId, sum] of sums) {
    out.set(quizId, {
      runs: sum.runs,
      lastRunAt: sum.lastRunAt,
      accuracy: sum.accuracies.length > 0 ? sum.accuracies.reduce((a, b) => a + b, 0) / sum.accuracies.length : null,
    })
  }
  return out
}
