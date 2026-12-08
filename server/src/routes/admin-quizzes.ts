/**
 * The panel's doors to quizzes: the list (Q1), the editor (Q2, Q3), the
 * runs and their results (R1) — docs/architecture/quizzes.md §4.
 *
 * THE SCOPE RULE IS ASKED IN ONE PLACE. Every per-id door goes through
 * `quizOf` or `runOf`, which answer a quiz the caller does not run exactly as
 * a missing one (quizzes/scope.ts has the rule: an owner, the creator, a
 * teacher of its course); a run is seen through its quiz. Deleting a quiz is
 * its creator's or an owner's.
 *
 * A run is driven over its socket (quizzes/socket.ts, live.ts), not here:
 * these doors only make a run (with a frozen copy of the questions), read its
 * results and delete it.
 */
import { Router, type Request, type Response } from 'express'
import { currentStaff, requireStaff } from '../admin/auth.js'
import { canSeeCourse, type StaffLike } from '../admin/access.js'
import type { AdminAuditAction, AdminAuditValue, AdminErrorBody } from '@shared/admin'
import { recordAdminEvent } from '../admin/audit-log.js'
import { getCourse } from '../publish/store.js'
import { courseRefOf } from '../competitions/scope.js'
import {
  QUIZ_LIMITS,
  questionProblems,
  quizId as newQuestionId,
  readQuestion,
  readSettings,
  type QuizProblem,
  type QuizQuestion,
} from '@shared/quizzes'
import type {
  QuizAdminRefusal,
  QuizFull,
  QuizList,
  QuizListRow,
  QuizLiveRun,
  QuizMediaUploaded,
  QuizRunResults,
  QuizRunStarted,
  QuizRunsList,
} from '@shared/quizzes-api'
import { canDeleteQuiz, canSeeQuiz } from '../quizzes/scope.js'
import {
  createQuiz,
  createRun,
  deleteQuizRows,
  deleteRunRows,
  getQuiz,
  getRun,
  listQuizzes,
  liveRuns,
  runFigures,
  runScores,
  runsOfQuiz,
  saveQuiz,
  type QuizFields,
  type QuizRunFigures,
  type StoredQuiz,
  type StoredRun,
} from '../quizzes/store.js'
import { copyQuizMedia, hasQuizMedia, mediaOf, readQuizMedia, removeQuizMedia, saveQuizMedia } from '../quizzes/media.js'
import { forgetRun, liveFigures, quizNow } from '../quizzes/live.js'
import { runSummary, runTables } from '../quizzes/results.js'
import { resultSheets, resultsCsv } from '../quizzes/export.js'
import { workbook } from '../quizzes/xlsx.js'
import { quizWord } from '../quizzes/words.js'
import { MEDIA_FILE, MEDIA_TYPES } from '@shared/quizzes'

type Reason = QuizAdminRefusal | 'unauthenticated'

function fail(res: Response, status: number, reason: Reason, message: string, extra: Record<string, unknown> = {}): void {
  const body = { error: message, reason, ...extra } as AdminErrorBody & Record<string, unknown>
  res.status(status).json(body)
}

/** What the staff downloads say about caching: kept nowhere (the contests' rule for their staff files). */
const STAFF_FILE_CACHE = 'private, no-store'

/* --------------------------------------------------------------- helpers */

/** The quiz the address names — if the caller runs it; someone else's answers like a missing one. */
function quizOf(req: Request, res: Response): StoredQuiz | null {
  const quiz = getQuiz(String(req.params.id ?? ''))
  if (!quiz || !canSeeQuiz(currentStaff(req), quiz)) {
    fail(res, 404, 'not_found', quizWord('notFound'))
    return null
  }
  return quiz
}

/** The run the address names — if the caller runs its quiz. */
function runOf(req: Request, res: Response): StoredRun | null {
  const run = getRun(String(req.params.runId ?? ''))
  if (!run || !canSeeQuiz(currentStaff(req), getQuiz(run.quizId))) {
    fail(res, 404, 'not_found', quizWord('runNotFound'))
    return null
  }
  return run
}

/** «Курс» from a form: absent, null, or a course the caller teaches (an owner — any existing one). */
function courseAllowed(staff: StaffLike | null, courseId: string | null | undefined, res: Response): boolean {
  if (courseId === undefined || courseId === null) return true
  if (typeof courseId !== 'string' || !getCourse(courseId) || !canSeeCourse(staff, courseId)) {
    fail(res, 404, 'not_found', quizWord('courseNotFound'))
    return false
  }
  return true
}

/** What stands between each question and «Запустить», by question id; only the questions with problems. */
function problemsOf(quiz: Pick<StoredQuiz, 'id' | 'questions'>, checkFiles = false): Record<string, QuizProblem[]> {
  const out: Record<string, QuizProblem[]> = {}
  for (const question of quiz.questions) {
    const problems = questionProblems(question)
    // A picture the question names but the disk does not have would be a broken image in front of the hall.
    if (checkFiles && question.media?.kind === 'image' && !problems.includes('media_bad') && !hasQuizMedia(quiz.id, question.media.id)) {
      problems.push('media_bad')
    }
    if (problems.length > 0) out[question.id] = problems
  }
  return out
}

function fullOf(quiz: StoredQuiz, staff: StaffLike | null): QuizFull {
  return {
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    courseId: quiz.courseId,
    createdBy: quiz.createdBy,
    revision: quiz.revision,
    createdAt: quiz.createdAt,
    updatedAt: quiz.updatedAt,
    questions: quiz.questions,
    settings: quiz.settings,
    problems: problemsOf(quiz),
    mayDelete: canDeleteQuiz(staff, quiz),
  }
}

function rowOf(quiz: StoredQuiz, figures: QuizRunFigures | undefined, staff: StaffLike | null): QuizListRow {
  return {
    quiz: {
      id: quiz.id,
      title: quiz.title,
      description: quiz.description,
      courseId: quiz.courseId,
      createdBy: quiz.createdBy,
      revision: quiz.revision,
      createdAt: quiz.createdAt,
      updatedAt: quiz.updatedAt,
    },
    questions: quiz.questions.length,
    invalid: Object.keys(problemsOf(quiz)).length,
    runs: figures?.runs ?? 0,
    lastRunAt: figures?.lastRunAt ?? null,
    accuracy: figures?.accuracy ?? null,
    course: courseRefOf(quiz.courseId, staff),
  }
}

function liveRunOf(run: StoredRun): QuizLiveRun | null {
  const figures = liveFigures(run.id)
  if (!figures || run.pin === null) return null
  return {
    runId: run.id,
    quizId: run.quizId,
    title: run.title,
    pin: run.pin,
    phase: figures.phase,
    index: figures.phase === 'lobby' || figures.phase === 'final' ? null : figures.current,
    total: run.questions.length,
    players: figures.players,
    startedAt: run.startedAt,
  }
}

const title = (value: unknown): string => {
  const text = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, QUIZ_LIMITS.title) : ''
  return text || quizWord('untitled')
}

/**
 * The editor's save, coerced into shape (@shared/quizzes · readQuestion):
 * a draft may be incomplete — whether it can be PLAYED is decided at the
 * run's start — but it is never malformed. A question id met twice gets a
 * new one: a run's views and the editor's problems are keyed by it.
 */
function readSave(body: unknown, quiz: StoredQuiz): { revision: number; fields: QuizFields } | 'bad' | 'too_many' {
  const raw = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>
  if (typeof raw.revision !== 'number' || !Number.isSafeInteger(raw.revision)) return 'bad'
  if (!Array.isArray(raw.questions)) return 'bad'
  if (raw.questions.length > QUIZ_LIMITS.questions) return 'too_many'
  if (raw.courseId !== undefined && raw.courseId !== null && typeof raw.courseId !== 'string') return 'bad'
  const seen = new Set<string>()
  const questions: QuizQuestion[] = raw.questions.map((input) => {
    const question = readQuestion(input)
    if (seen.has(question.id)) question.id = newQuestionId()
    seen.add(question.id)
    return question
  })
  return {
    revision: raw.revision,
    fields: {
      title: title(raw.title),
      description: typeof raw.description === 'string' ? raw.description.slice(0, QUIZ_LIMITS.description) : quiz.description,
      courseId: raw.courseId === undefined ? quiz.courseId : (raw.courseId as string | null),
      questions,
      settings: readSettings(raw.settings),
    },
  }
}

/**
 * A picture's bytes from the request, at most `max`. The body is an image,
 * not JSON, so the app's JSON parser left it in the stream; a body it did
 * take (sent as JSON) is no picture.
 */
function readRaw(req: Request, max: number): Promise<Buffer | 'too_big' | 'hang_up'> {
  return new Promise((resolve, reject) => {
    if (req.readableEnded) return resolve(Buffer.alloc(0))
    /*
     * A picture a little over the limit is read to its end and thrown away,
     * so the editor hears 413 rather than a connection cut mid-upload (which
     * a browser reports as a network error, not as «too big»). One far over
     * it is not worth reading: the answer goes at once and the connection
     * with it.
     */
    const declared = Number(req.headers['content-length'])
    if (Number.isFinite(declared) && declared > DRAIN_BYTES) return resolve('hang_up')
    const chunks: Buffer[] = []
    let size = 0
    let settled = false
    req.on('data', (chunk: Buffer) => {
      if (settled) return
      size += chunk.length
      if (size <= max) chunks.push(chunk)
      else chunks.length = 0
      if (size > DRAIN_BYTES) {
        settled = true
        resolve('hang_up')
      }
    })
    req.on('end', () => {
      if (!settled) resolve(size > max ? 'too_big' : Buffer.concat(chunks))
    })
    req.on('error', reject)
  })
}

/** How much of an oversized upload is read and dropped before the door hangs up instead. */
const DRAIN_BYTES = 16 * 1024 * 1024

/** A download's name from the run's title: letters, digits and dashes, and the day it was played. */
function fileName(run: StoredRun, ext: string): string {
  const stem = run.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'quiz'
  const day = new Date(run.startedAt).toISOString().slice(0, 10)
  return `${stem}-${day}.${ext}`
}

function sendMedia(res: Response, bytes: Buffer, file: string, cache: string): void {
  res.setHeader('Content-Type', MEDIA_TYPES[file.slice(file.lastIndexOf('.') + 1)])
  res.setHeader('X-Content-Type-Options', 'nosniff')
  // The name is the bytes' hash: what it names never changes.
  res.setHeader('Cache-Control', cache)
  res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox")
  res.send(bytes)
}

/* ------------------------------------------------------------------ doors */

export function adminQuizRoutes(): Router {
  const router = Router()

  /* ------------------------------------------------------------ quizzes */

  router.get('/api/admin/quizzes', requireStaff, (req, res) => {
    const staff = currentStaff(req)
    const figures = runFigures()
    const visible = listQuizzes().filter((quiz) => canSeeQuiz(staff, quiz))
    const seen = new Map(visible.map((quiz) => [quiz.id, quiz]))
    const live: QuizLiveRun[] = []
    for (const run of liveRuns()) {
      // A run is seen through its quiz; the list of quizzes already asked the rule for each.
      if (!seen.has(run.quizId)) continue
      const row = liveRunOf(run)
      if (row) live.push(row)
    }
    res.json({ quizzes: visible.map((quiz) => rowOf(quiz, figures.get(quiz.id), staff)), live } satisfies QuizList)
  })

  /** One line in the owners' audit log, against the quiz. */
  function audit(req: Request, action: AdminAuditAction, quiz: { id: string; title: string }, detail?: Record<string, AdminAuditValue>): void {
    recordAdminEvent({
      actor: currentStaff(req),
      action,
      target: { type: 'quiz', id: quiz.id, label: quiz.title },
      ...(detail ? { detail } : {}),
      req,
    })
  }

  router.post('/api/admin/quizzes', requireStaff, (req, res) => {
    const body = (req.body ?? {}) as { title?: unknown; courseId?: unknown }
    const staff = currentStaff(req)
    if (body.courseId !== undefined && body.courseId !== null && typeof body.courseId !== 'string') {
      return fail(res, 400, 'invalid', quizWord('badBody'))
    }
    const courseId = (body.courseId as string | null | undefined) ?? null
    if (!courseAllowed(staff, courseId, res)) return
    const quiz = createQuiz({
      title: title(body.title),
      description: '',
      courseId,
      questions: [],
      settings: readSettings(null),
      createdBy: staff?.id ?? null,
    })
    audit(req, 'quiz.created', quiz)
    res.status(201).json(fullOf(quiz, staff) satisfies QuizFull)
  })

  router.get('/api/admin/quizzes/:id', requireStaff, (req, res) => {
    const quiz = quizOf(req, res)
    if (!quiz) return
    res.json(fullOf(quiz, currentStaff(req)) satisfies QuizFull)
  })

  /** The editor saves the whole quiz against its revision; a stale one hears 409 with the current revision. */
  router.put('/api/admin/quizzes/:id', requireStaff, (req, res) => {
    const quiz = quizOf(req, res)
    if (!quiz) return
    const staff = currentStaff(req)
    const parsed = readSave(req.body, quiz)
    if (parsed === 'bad') return fail(res, 400, 'invalid', quizWord('badBody'))
    if (parsed === 'too_many') return fail(res, 400, 'invalid', quizWord('tooMany', { max: QUIZ_LIMITS.questions }))
    const { revision, fields } = parsed
    if (revision !== quiz.revision) return fail(res, 409, 'stale', quizWord('stale'), { revision: quiz.revision })
    if (fields.courseId !== quiz.courseId) {
      if (!courseAllowed(staff, fields.courseId, res)) return
      // A move that would take the quiz out of the mover's own sight is refused (the contests' rule).
      if (!canSeeQuiz(staff, { createdBy: quiz.createdBy, courseId: fields.courseId })) {
        return fail(res, 409, 'forbidden', quizWord('courseWouldHide'))
      }
    }
    const saved = saveQuiz(quiz.id, revision, fields)
    if (saved === 'stale') return fail(res, 409, 'stale', quizWord('stale'), { revision: getQuiz(quiz.id)?.revision ?? quiz.revision })
    if (!saved) return fail(res, 404, 'not_found', quizWord('notFound'))
    res.json(fullOf(saved, staff) satisfies QuizFull)
  })

  /** A copy with its own pictures, in the same course, the caller its author. */
  router.post('/api/admin/quizzes/:id/duplicate', requireStaff, (req, res) => {
    const quiz = quizOf(req, res)
    if (!quiz) return
    const staff = currentStaff(req)
    const copy = createQuiz({
      title: quizWord('copy', { title: quiz.title }).slice(0, QUIZ_LIMITS.title),
      description: quiz.description,
      courseId: quiz.courseId,
      questions: quiz.questions,
      settings: quiz.settings,
      createdBy: staff?.id ?? null,
    })
    copyQuizMedia(quiz.id, copy.id, mediaOf(quiz.questions))
    audit(req, 'quiz.created', copy, { from: quiz.id })
    res.status(201).json(fullOf(copy, staff) satisfies QuizFull)
  })

  /** The quiz with its runs, their results and its pictures — its creator's or an owner's, and never while it is being played. */
  router.delete('/api/admin/quizzes/:id', requireStaff, (req, res) => {
    const quiz = quizOf(req, res)
    if (!quiz) return
    if (!canDeleteQuiz(currentStaff(req), quiz)) return fail(res, 403, 'forbidden', quizWord('deleteForbidden'))
    const runs = runsOfQuiz(quiz.id)
    const outcome = deleteQuizRows(quiz.id)
    if (outcome === 'live') return fail(res, 409, 'live', quizWord('live'))
    // The final screens still open on ended runs hear that the run is gone.
    for (const run of runs) forgetRun(run.id)
    removeQuizMedia(quiz.id)
    audit(req, 'quiz.deleted', quiz, { runs: runs.length })
    res.status(204).end()
  })

  /* -------------------------------------------------------------- media */

  /** A picture as the raw body; its type is read from its bytes, its name is their hash. */
  router.post('/api/admin/quizzes/:id/media', requireStaff, async (req, res, next) => {
    // Express 4 does not catch a rejected handler: a failed read or a full disk goes to the error handler here.
    try {
      const quiz = quizOf(req, res)
      if (!quiz) return
      const body = await readRaw(req, QUIZ_LIMITS.imageBytes)
      if (body === 'too_big' || body === 'hang_up') {
        if (body === 'hang_up') res.setHeader('Connection', 'close')
        return fail(res, 413, 'too_big', quizWord('tooBig'))
      }
      const saved = saveQuizMedia(quiz.id, body)
      if (saved === 'too_big') return fail(res, 413, 'too_big', quizWord('tooBig'))
      if (saved === 'bad_image') return fail(res, 415, 'bad_image', quizWord('badImage'))
      res.status(201).json(saved satisfies QuizMediaUploaded)
    } catch (error) {
      next(error)
    }
  })

  router.get('/api/admin/quizzes/:id/media/:file', requireStaff, (req, res) => {
    const quiz = quizOf(req, res)
    if (!quiz) return
    const file = String(req.params.file ?? '')
    const bytes = MEDIA_FILE.test(file) ? readQuizMedia(quiz.id, file) : null
    if (!bytes) return fail(res, 404, 'not_found', quizWord('noFile'))
    sendMedia(res, bytes, file, 'private, max-age=31536000, immutable')
  })

  /* --------------------------------------------------------------- runs */

  /**
   * A run in the lobby, with a frozen copy of the questions and settings.
   * Refused for an empty quiz, or one with a question that cannot be played
   * (the problems by question id, for the editor to point at).
   */
  router.post('/api/admin/quizzes/:id/runs', requireStaff, (req, res) => {
    const quiz = quizOf(req, res)
    if (!quiz) return
    if (quiz.questions.length === 0) return fail(res, 409, 'empty', quizWord('empty'))
    const problems = problemsOf(quiz, true)
    if (Object.keys(problems).length > 0) return fail(res, 409, 'invalid', quizWord('invalid'), { problems })
    // The engine's clock, not the wall's: the run's moments are all measured by one (live.ts · useQuizClock).
    const made = createRun(quiz, currentStaff(req)?.id ?? null, quizNow())
    if (!made) return fail(res, 503, 'live', quizWord('busy'))
    audit(req, 'quiz.run.started', quiz, { runId: made.runId, pin: made.pin, questions: quiz.questions.length })
    res.status(201).json(made satisfies QuizRunStarted)
  })

  router.get('/api/admin/quizzes/:id/runs', requireStaff, (req, res) => {
    const quiz = quizOf(req, res)
    if (!quiz) return
    const scores = runScores(quiz.id)
    res.json({ runs: runsOfQuiz(quiz.id).map((run) => runSummary(run, scores.get(run.id))) } satisfies QuizRunsList)
  })

  router.get('/api/admin/quiz-runs/:runId', requireStaff, (req, res) => {
    const run = runOf(req, res)
    if (!run) return
    res.setHeader('Cache-Control', STAFF_FILE_CACHE)
    res.json(runTables(run).results satisfies QuizRunResults)
  })

  router.get('/api/admin/quiz-runs/:runId/results.csv', requireStaff, (req, res) => {
    const run = runOf(req, res)
    if (!run) return
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Cache-Control', STAFF_FILE_CACHE)
    res.attachment(fileName(run, 'csv'))
    res.send(resultsCsv(runTables(run).results))
  })

  router.get('/api/admin/quiz-runs/:runId/results.xlsx', requireStaff, async (req, res, next) => {
    const run = runOf(req, res)
    if (!run) return
    try {
      const bytes = await workbook(resultSheets(run, runTables(run)))
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      res.setHeader('Cache-Control', STAFF_FILE_CACHE)
      res.attachment(fileName(run, 'xlsx'))
      res.send(bytes)
    } catch (error) {
      next(error)
    }
  })

  /** A run and its results, gone; a live one's sockets hear that it is (4404). */
  router.delete('/api/admin/quiz-runs/:runId', requireStaff, (req, res) => {
    const run = runOf(req, res)
    if (!run) return
    forgetRun(run.id)
    deleteRunRows(run.id)
    audit(req, 'quiz.run.deleted', { id: run.quizId, title: run.title }, { runId: run.id })
    res.status(204).end()
  })

  return router
}
