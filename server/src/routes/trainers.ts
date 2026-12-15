/**
 * Participant HTTP routes for Trainers & Tests (`/api/k/trainers`, `/t/<slug>`).
 *
 * Mounted in `app.ts` after `competitionRoutes()`, sharing the `colloq_k`
 * entrant cookie and three-group sign-in key (`XXX-XXX-XXX`).
 *
 * Security invariants:
 * - Never imports `shared/trainers-api.ts` or exposes `TrainerItemSecret`.
 * - Draft or hidden trainers return 404 to participants (authorized staff may
 *   preview read-only).
 * - Public leaderboards mask email handles of other participants via `maskEntrantName`.
 */
import { Router, type Request, type Response } from 'express'
import { tr } from '@shared/i18n'
import { currentStaff } from '../admin/auth.js'
import { addressForLimits } from '../net/inbound.js'
import { tooOften } from '../net/too-often.js'
import { currentEntrant, issueEntrantCookie } from '../competitions/identity.js'
import { ENTRANT_SIGN_IN_PATH, nameForJoin, type Entrant } from '@shared/competitions'
import type { EntrantMe } from '@shared/competitions-entrant'
import {
  TRAINER_LIMITS,
  isExecutableItemKind,
  trainerAccepting,
  trainerShownToParticipants,
  type Trainer,
  type TrainerQuestionAnswer,
} from '@shared/trainers'
import type {
  EntrantTrainerBoard,
  EntrantTrainerItemDetail,
  EntrantTrainerList,
  EntrantTrainerView,
  TrainerErrorBody,
  TrainerRefusal,
} from '@shared/trainers-entrant'
import { canSeeTrainer } from '../trainers/scope.js'
import {
  buildEntrantBoard,
  buildEntrantItemDetail,
  buildEntrantTrainerView,
  enqueueCodeAttempt,
  finishTrainerSession,
  getTrainerBySlug,
  getTrainerItemWithSecret,
  isSessionTimerExpired,
  joinTrainer,
  listParticipantTrainers,
  revealTrainerItemHint,
  saveTrainerItemDraft,
  startTrainerSession,
  submitQuestionAnswer,
} from '../trainers/store.js'
import { kickTrainerJudge, trainerEnvironmentReady } from '../trainers/pump.js'
import { watchTrainer } from '../trainers/events.js'
import { db } from '../db.js'

const joinLimiter = new Map<string, number[]>()
const actionLimiter = new Map<string, number[]>()

function refuse(
  res: Response,
  status: number,
  reason: TrainerRefusal,
  error: string,
): void {
  res.status(status).json({ error, reason } satisfies TrainerErrorBody)
}

function resolveAccessibleTrainer(
  req: Request,
  res: Response,
): { trainer: Trainer; isStaffPreview: boolean } | null {
  const trainer = getTrainerBySlug(String(req.params.slug ?? ''))
  if (!trainer) {
    refuse(res, 404, 'not_found', tr('common.notFound'))
    return null
  }
  const staff = currentStaff(req)
  const isStaff = canSeeTrainer(staff, trainer)
  if (!trainerShownToParticipants(trainer)) {
    if (isStaff && req.method === 'GET') {
      return { trainer, isStaffPreview: true }
    }
    refuse(res, 404, 'not_found', tr('common.notFound'))
    return null
  }
  return { trainer, isStaffPreview: false }
}

function requireEntrantSession(
  req: Request,
  res: Response,
  trainer: Trainer,
  requireStarted = true,
): {
  entrant: Entrant
  session: {
    started_at: number | null
    finished_at: number | null
    extra_minutes: number
  }
} | null {
  const entrant = currentEntrant(req)
  if (!entrant) {
    refuse(res, 401, 'unauthenticated', tr('trainers.refusal.not_joined'))
    return null
  }
  const session = db
    .prepare(
      'SELECT started_at, finished_at, extra_minutes FROM trainer_sessions WHERE trainer_id = ? AND entrant_id = ?',
    )
    .get(trainer.id, entrant.id) as
    | { started_at: number | null; finished_at: number | null; extra_minutes: number }
    | undefined
  if (!session) {
    refuse(res, 403, 'not_joined', tr('trainers.refusal.not_joined'))
    return null
  }
  if (requireStarted && trainer.scoring.durationMinutes !== null && session.started_at === null) {
    refuse(res, 409, 'not_started', tr('trainers.refusal.not_started'))
    return null
  }
  return { entrant, session }
}

function checkAcceptingOpen(res: Response, trainer: Trainer, now = Date.now()): boolean {
  const acc = trainerAccepting(trainer, now)
  if (acc === 'soon' || acc === 'draft') {
    refuse(res, 409, 'not_open', tr('trainers.refusal.not_open'))
    return false
  }
  if (acc === 'closed') {
    refuse(res, 409, 'closed', tr('trainers.refusal.closed'))
    return false
  }
  return true
}

function parseQuestionAnswer(raw: unknown): TrainerQuestionAnswer | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  switch (obj.kind) {
    case 'single':
      return typeof obj.option === 'string' && obj.option.trim()
        ? { kind: 'single', option: obj.option.trim() }
        : null
    case 'multiple':
      return Array.isArray(obj.options)
        ? {
            kind: 'multiple',
            options: [...new Set(obj.options.map((x) => String(x ?? '').trim()).filter(Boolean))],
          }
        : null
    case 'number': {
      const n =
        typeof obj.value === 'number'
          ? obj.value
          : Number(String(obj.value ?? '').replace(',', '.'))
      return Number.isFinite(n) ? { kind: 'number', value: n } : null
    }
    case 'text':
      return typeof obj.value === 'string' && obj.value.length <= TRAINER_LIMITS.textAnswerMax
        ? { kind: 'text', value: obj.value }
        : null
    case 'order':
      return Array.isArray(obj.items) && obj.items.length > 0
        ? { kind: 'order', items: obj.items.map((x) => String(x ?? '').trim()).filter(Boolean) }
        : null
    default:
      return null
  }
}

export function trainerRoutes(): Router {
  const router = Router()

  router.get('/api/k/trainers', (req, res) => {
    const entrant = currentEntrant(req)
    const trainers = listParticipantTrainers(entrant)
    res.json({ entrant, trainers } satisfies EntrantTrainerList)
  })

  router.get('/api/k/trainers/:slug', (req, res) => {
    const found = resolveAccessibleTrainer(req, res)
    if (!found) return
    const entrant = currentEntrant(req)
    const view = buildEntrantTrainerView(found.trainer, entrant, found.isStaffPreview)
    res.json(view satisfies EntrantTrainerView)
  })

  router.post('/api/k/trainers/:slug/join', (req, res) => {
    const found = resolveAccessibleTrainer(req, res)
    if (!found) return
    const { trainer } = found
    if (!checkAcceptingOpen(res, trainer)) return

    const known = currentEntrant(req)
    if (!known && tooOften(joinLimiter, addressForLimits(req), 10 * 60_000, 60)) {
      refuse(res, 429, 'too_often', tr('trainers.refusal.too_often_join'))
      return
    }

    const rawName = typeof req.body?.name === 'string' ? req.body.name : ''
    const chosenName = nameForJoin(rawName, known?.name ?? null)
    if (!chosenName) {
      refuse(res, 400, 'invalid', tr('trainers.refusal.invalid_name'))
      return
    }

    const joined = joinTrainer(trainer.id, known, chosenName)
    if (joined === 'name_taken') {
      refuse(res, 409, 'name_taken', tr('trainers.refusal.name_taken'))
      return
    }

    issueEntrantCookie(res, joined.entrant)
    const body: EntrantMe = {
      entrant: joined.entrant,
      key: joined.issuedKey,
      link: joined.issuedKey ? `${ENTRANT_SIGN_IN_PATH}${joined.issuedKey}` : null,
    }
    res.json(body)
  })

  router.post('/api/k/trainers/:slug/start', (req, res) => {
    const found = resolveAccessibleTrainer(req, res)
    if (!found) return
    if (!checkAcceptingOpen(res, found.trainer)) return
    const auth = requireEntrantSession(req, res, found.trainer, false)
    if (!auth) return
    startTrainerSession(found.trainer.id, auth.entrant.id)
    res.json(buildEntrantTrainerView(found.trainer, auth.entrant, false) satisfies EntrantTrainerView)
  })

  router.post('/api/k/trainers/:slug/finish', (req, res) => {
    const found = resolveAccessibleTrainer(req, res)
    if (!found) return
    const auth = requireEntrantSession(req, res, found.trainer, false)
    if (!auth) return
    finishTrainerSession(found.trainer.id, auth.entrant.id)
    res.json(buildEntrantTrainerView(found.trainer, auth.entrant, false) satisfies EntrantTrainerView)
  })

  router.get('/api/k/trainers/:slug/items/:itemId', (req, res) => {
    const found = resolveAccessibleTrainer(req, res)
    if (!found) return
    const entrant = currentEntrant(req)
    const detail = buildEntrantItemDetail(
      found.trainer,
      String(req.params.itemId ?? ''),
      entrant,
      found.isStaffPreview,
    )
    if (detail === 'locked') {
      refuse(res, 409, 'not_started', tr('trainers.refusal.not_started'))
      return
    }
    if (!detail) {
      refuse(res, 404, 'not_found', tr('common.notFound'))
      return
    }
    res.json(detail satisfies EntrantTrainerItemDetail)
  })

  router.put('/api/k/trainers/:slug/items/:itemId/draft', (req, res) => {
    const found = resolveAccessibleTrainer(req, res)
    if (!found) return
    const auth = requireEntrantSession(req, res, found.trainer, false)
    if (!auth) return
    const code = typeof req.body?.code === 'string' ? req.body.code : ''
    if (Buffer.byteLength(code, 'utf8') > TRAINER_LIMITS.codeBytes) {
      refuse(res, 413, 'too_big', tr('trainers.refusal.too_big'))
      return
    }
    saveTrainerItemDraft(found.trainer.id, String(req.params.itemId ?? ''), auth.entrant.id, code)
    res.json({ ok: true })
  })

  router.post('/api/k/trainers/:slug/items/:itemId/hint', (req, res) => {
    const found = resolveAccessibleTrainer(req, res)
    if (!found) return
    if (!checkAcceptingOpen(res, found.trainer)) return
    const auth = requireEntrantSession(req, res, found.trainer, true)
    if (!auth) return
    const hint = revealTrainerItemHint(
      found.trainer.id,
      String(req.params.itemId ?? ''),
      auth.entrant.id,
    )
    if (hint === null) {
      refuse(res, 404, 'not_found', tr('common.notFound'))
      return
    }
    const detail = buildEntrantItemDetail(
      found.trainer,
      String(req.params.itemId ?? ''),
      auth.entrant,
      false,
    )
    res.json({ hint, item: detail !== 'locked' ? detail : null })
  })

  router.post('/api/k/trainers/:slug/items/:itemId/run', async (req, res, next) => {
    try {
      const found = resolveAccessibleTrainer(req, res)
      if (!found) return
      const { trainer } = found
      if (!checkAcceptingOpen(res, trainer)) return
      const auth = requireEntrantSession(req, res, trainer, true)
      if (!auth) return
      if (isSessionTimerExpired(trainer, auth.session)) {
        refuse(res, 409, 'timer_expired', tr('trainers.refusal.timer_expired'))
        return
      }
      if (tooOften(actionLimiter, `run:${auth.entrant.id}`, 60_000, 30)) {
        refuse(res, 429, 'too_often', tr('trainers.refusal.too_often_run'))
        return
      }

      const itemEntry = getTrainerItemWithSecret(trainer.id, String(req.params.itemId ?? ''))
      if (!itemEntry || !isExecutableItemKind(itemEntry.item.kind)) {
        refuse(res, 404, 'not_found', tr('common.notFound'))
        return
      }

      const code = typeof req.body?.code === 'string' ? req.body.code : ''
      if (!code.trim()) {
        refuse(res, 400, 'invalid', tr('trainers.refusal.empty_code'))
        return
      }
      if (Buffer.byteLength(code, 'utf8') > TRAINER_LIMITS.codeBytes) {
        refuse(res, 413, 'too_big', tr('trainers.refusal.too_big'))
        return
      }

      if (!(await trainerEnvironmentReady(trainer.environment))) {
        refuse(res, 503, 'unavailable', tr('trainers.refusal.unavailable'))
        return
      }

      const queued = enqueueCodeAttempt({
        trainerId: trainer.id,
        itemId: itemEntry.item.id,
        entrantId: auth.entrant.id,
        kind: 'run',
        code,
      })
      if (queued === 'in_flight') {
        refuse(res, 409, 'in_flight', tr('trainers.refusal.in_flight'))
        return
      }
      if (queued === 'attempts' || queued === 'missing') {
        refuse(res, 409, 'attempts', tr('trainers.refusal.attempts'))
        return
      }

      kickTrainerJudge()
      const detail = buildEntrantItemDetail(trainer, itemEntry.item.id, auth.entrant, false)
      res.status(202).json({ attemptId: queued.id, item: detail !== 'locked' ? detail : null })
    } catch (err) {
      next(err)
    }
  })

  router.post('/api/k/trainers/:slug/items/:itemId/submit', async (req, res, next) => {
    try {
      const found = resolveAccessibleTrainer(req, res)
      if (!found) return
      const { trainer } = found
      if (!checkAcceptingOpen(res, trainer)) return
      const auth = requireEntrantSession(req, res, trainer, true)
      if (!auth) return
      if (isSessionTimerExpired(trainer, auth.session)) {
        refuse(res, 409, 'timer_expired', tr('trainers.refusal.timer_expired'))
        return
      }
      if (tooOften(actionLimiter, `sub:${auth.entrant.id}`, 60_000, 30)) {
        refuse(res, 429, 'too_often', tr('trainers.refusal.too_often_submit'))
        return
      }

      const itemEntry = getTrainerItemWithSecret(trainer.id, String(req.params.itemId ?? ''))
      if (!itemEntry) {
        refuse(res, 404, 'not_found', tr('common.notFound'))
        return
      }

      if (isExecutableItemKind(itemEntry.item.kind)) {
        const code = typeof req.body?.code === 'string' ? req.body.code : ''
        if (!code.trim()) {
          refuse(res, 400, 'invalid', tr('trainers.refusal.empty_code'))
          return
        }
        if (Buffer.byteLength(code, 'utf8') > TRAINER_LIMITS.codeBytes) {
          refuse(res, 413, 'too_big', tr('trainers.refusal.too_big'))
          return
        }
        if (!(await trainerEnvironmentReady(trainer.environment))) {
          refuse(res, 503, 'unavailable', tr('trainers.refusal.unavailable'))
          return
        }
        const queued = enqueueCodeAttempt({
          trainerId: trainer.id,
          itemId: itemEntry.item.id,
          entrantId: auth.entrant.id,
          kind: 'submit',
          code,
        })
        if (queued === 'in_flight') {
          refuse(res, 409, 'in_flight', tr('trainers.refusal.in_flight'))
          return
        }
        if (queued === 'attempts') {
          refuse(res, 409, 'attempts', tr('trainers.refusal.attempts'))
          return
        }
        if (queued === 'missing') {
          refuse(res, 404, 'not_found', tr('common.notFound'))
          return
        }
        kickTrainerJudge()
        const detail = buildEntrantItemDetail(trainer, itemEntry.item.id, auth.entrant, false)
        res.status(202).json({ attemptId: queued.id, item: detail !== 'locked' ? detail : null })
        return
      }

      // Question item: grade instantaneously
      const parsedAnswer = parseQuestionAnswer(req.body?.answer)
      if (!parsedAnswer || parsedAnswer.kind !== itemEntry.item.kind) {
        refuse(res, 400, 'invalid', tr('trainers.question.emptyError'))
        return
      }
      const attempt = submitQuestionAnswer(
        trainer.id,
        itemEntry.item.id,
        auth.entrant.id,
        parsedAnswer,
      )
      if (attempt === 'attempts') {
        refuse(res, 409, 'attempts', tr('trainers.refusal.attempts'))
        return
      }
      if (attempt === 'missing') {
        refuse(res, 404, 'not_found', tr('common.notFound'))
        return
      }

      const detail = buildEntrantItemDetail(trainer, itemEntry.item.id, auth.entrant, false)
      const view = buildEntrantTrainerView(trainer, auth.entrant, false)
      res.json({
        attempt,
        item: detail !== 'locked' ? detail : null,
        trainerView: view,
      })
    } catch (err) {
      next(err)
    }
  })

  router.get('/api/k/trainers/:slug/leaderboard', (req, res) => {
    const found = resolveAccessibleTrainer(req, res)
    if (!found) return
    const { trainer } = found
    const staff = currentStaff(req)
    const isStaff = canSeeTrainer(staff, trainer)
    const entrant = currentEntrant(req)

    if (!isStaff && trainer.boardVisibility === 'entrants') {
      const joined =
        entrant &&
        db
          .prepare('SELECT 1 FROM trainer_sessions WHERE trainer_id = ? AND entrant_id = ?')
          .get(trainer.id, entrant.id)
      if (!joined) {
        refuse(res, 403, 'board_closed', tr('trainers.refusal.board_closed'))
        return
      }
    }

    const board = buildEntrantBoard(trainer, entrant?.id ?? null, isStaff)
    res.json(board satisfies EntrantTrainerBoard)
  })

  router.get('/api/k/trainers/:slug/stream', (req, res) => {
    const found = resolveAccessibleTrainer(req, res)
    if (!found) return
    const { trainer } = found
    const entrant = currentEntrant(req)

    res.status(200)
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
    res.setHeader('Cache-Control', 'no-cache, no-transform')
    res.setHeader('Connection', 'keep-alive')
    res.setHeader('X-Accel-Buffering', 'no')
    res.flushHeaders?.()

    const sendEvent = (event: string, data: unknown) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
    }

    sendEvent('ready', { revision: trainer.revision, now: Date.now() })

    const stopWatch = watchTrainer(trainer.id, (ev) => {
      // Preliminary `run` / `progress` events only concern the caller who triggered them,
      // preventing broadcast storms across all classmates on every example run!
      if (ev.change === 'run' || ev.change === 'progress') {
        if (entrant && ev.entrantId === entrant.id) {
          sendEvent('change', { change: ev.change, entrantId: ev.entrantId, now: Date.now() })
        }
        return
      }
      if (
        ev.change === 'revision' ||
        ev.change === 'attempt' ||
        ev.entrantId === null ||
        (entrant && ev.entrantId === entrant.id)
      ) {
        sendEvent('change', { change: ev.change, entrantId: ev.entrantId, now: Date.now() })
      }
    })

    const heartbeat = setInterval(() => {
      res.write(`: ping ${Date.now()}\n\n`)
    }, 20_000)

    req.on('close', () => {
      clearInterval(heartbeat)
      stopWatch()
    })
  })

  return router
}
