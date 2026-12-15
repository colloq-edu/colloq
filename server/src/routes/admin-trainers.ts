/**
 * Staff / Admin HTTP routes for Trainers & Tests (`/api/admin/trainers`).
 *
 * Mounted in `app.ts` behind `requireStaff`. Every per-id endpoint resolves
 * through `trainerOf`, returning 404 when a trainer is missing or outside the
 * caller's course/creator scope (`trainers/scope.ts`).
 */
import { Router, type Request, type Response } from 'express'
import { tr } from '@shared/i18n'
import { currentStaff, requireStaff } from '../admin/auth.js'
import { canSeeCourse, type StaffLike } from '../admin/access.js'
import { getCourse } from '../publish/store.js'
import { courseRefOf } from '../competitions/scope.js'
import { instanceTimeZone } from '../time-zone.js'
import { isExecutableItemKind, trainerPhase, type Trainer } from '@shared/trainers'
import type {
  AdminTrainerGradebook,
  AdminTrainerList,
  AdminTrainerListRow,
  AdminTrainerView,
  ImportTrainerBody,
  NewTrainerBody,
  TrainerItemPatch,
  TrainerPatch,
} from '@shared/trainers-api'
import { canDeleteTrainer, canSeeTrainer } from '../trainers/scope.js'
import {
  addTrainerItem,
  adjustEntrantTimer,
  buildAdminGradebook,
  buildAdminItemViews,
  countItemStudentAttempts,
  countTrainerAttempts,
  createEmptyTrainer,
  createTrainerFromSpec,
  deleteTrainer,
  deleteTrainerItem,
  enqueueCodeAttempt,
  getTrainer,
  getTrainerItemWithSecret,
  listAdminTrainerAttempts,
  listAllTrainers,
  patchTrainer,
  patchTrainerItem,
  removeTrainerEntrant,
  reorderTrainerItems,
  setTrainerLifecycleState,
  summarizeTrainerSessions,
  trainerReadiness,
} from '../trainers/store.js'
import {
  getTrainerPack,
  listTrainerPacks,
  materializePackSeed,
} from '../trainers/packs.js'
import {
  importTrainerFromArchiveJson,
  importTrainerFromIpynb,
} from '../trainers/ipynb-import.js'
import {
  kickTrainerJudge,
  trainerEnvironmentReady,
  trainerJudgeStatus,
} from '../trainers/pump.js'
import { watchTrainer } from '../trainers/events.js'
import {
  buildTrainerExportArchive,
  trainerGradebookCsv,
  trainerGradebookXlsx,
} from '../trainers/export.js'

const STAFF_FILE_CACHE = 'private, no-store'

function fail(
  res: Response,
  status: number,
  reason: string,
  error: string,
  extra: Record<string, unknown> = {},
): void {
  res.status(status).json({ error, reason, ...extra })
}

function trainerOf(req: Request, res: Response): Trainer | null {
  const trainer = getTrainer(String(req.params.id ?? ''))
  if (!trainer || !canSeeTrainer(currentStaff(req), trainer)) {
    fail(res, 404, 'not_found', tr('common.notFound'))
    return null
  }
  return trainer
}

function courseAllowed(
  staff: StaffLike | null,
  courseId: string | null | undefined,
  createdBy: string | null,
): boolean {
  if (courseId === undefined || courseId === null) {
    return canSeeTrainer(staff, { createdBy, courseId: null })
  }
  const c = getCourse(courseId)
  if (!c || !staff || !canSeeCourse(staff, courseId)) return false
  return canSeeTrainer(staff, { createdBy, courseId })
}

function buildAdminTrainerView(trainer: Trainer, staff: StaffLike | null): AdminTrainerView {
  const items = buildAdminItemViews(trainer.id)
  const maxPoints = items.reduce((acc, i) => acc + i.points, 0)
  const readiness = trainerReadiness(trainer.id)
  const summary = summarizeTrainerSessions(trainer, items.length)
  return {
    trainer,
    phase: trainerPhase(trainer),
    maxPoints,
    items,
    course: courseRefOf(trainer.courseId, staff),
    timeZone: instanceTimeZone(),
    readiness: readiness.reasons,
    entrants: summary.entrants,
    attempts: countTrainerAttempts(trainer.id),
    runner: trainerJudgeStatus(),
  }
}

export function adminTrainerRoutes(): Router {
  const router = Router()

  router.get('/api/admin/trainers', requireStaff, (req, res) => {
    const staff = currentStaff(req)
    const visible = listAllTrainers().filter((t) => canSeeTrainer(staff, t))
    const rows: AdminTrainerListRow[] = visible.map((t) => {
      const items = buildAdminItemViews(t.id)
      const codeItems = items.filter((i) => isExecutableItemKind(i.kind)).length
      const maxPoints = items.reduce((acc, i) => acc + i.points, 0)
      const readiness = trainerReadiness(t.id)
      const summary = summarizeTrainerSessions(t, items.length)
      return {
        trainer: t,
        phase: trainerPhase(t),
        items: items.length,
        codeItems,
        questionItems: items.length - codeItems,
        maxPoints,
        entrants: summary.entrants,
        finishedEntrants: summary.finishedEntrants,
        activeEntrants: summary.activeEntrants,
        medianPoints: summary.medianPoints,
        averageSolved: summary.averageSolved,
        notReady: readiness.notReadyOrdinals,
        course: courseRefOf(t.courseId, staff),
      }
    })
    res.json({
      trainers: rows,
      packs: listTrainerPacks(),
      runner: trainerJudgeStatus(),
    } satisfies AdminTrainerList)
  })

  router.post('/api/admin/trainers', requireStaff, (req, res) => {
    const staff = currentStaff(req)
    const body = (req.body ?? {}) as NewTrainerBody
    const createdBy = staff?.id ?? null

    if (body.courseId && !courseAllowed(staff, body.courseId, createdBy)) {
      fail(res, 404, 'not_found', tr('common.notFound'))
      return
    }

    if (body.packId) {
      const pack = getTrainerPack(String(body.packId))
      if (!pack) {
        fail(res, 400, 'invalid', tr('admin.trainers.err.unknownPack'))
        return
      }
      const seeded = materializePackSeed(pack)
      const created = createTrainerFromSpec({
        spec: {
          title: body.title?.trim() || pack.title.replace(/^Шаблон\s*·\s*/i, ''),
          blurb: pack.blurb,
          description: pack.description,
          preset: pack.preset,
          scoring: pack.scoring,
          chapters: seeded.chapters,
          items: seeded.items,
        },
        slug: body.slug || pack.defaultSlug,
        environment: body.environment || 'base',
        courseId: body.courseId ?? null,
        createdBy,
      })

      // Queue automatic reference verification for pack executable items when runner is ready
      for (const it of buildAdminItemViews(created.id)) {
        if (isExecutableItemKind(it.kind) && it.secret.referenceCode.trim()) {
          enqueueCodeAttempt({
            trainerId: created.id,
            itemId: it.id,
            entrantId: null,
            kind: 'verify',
            code: it.secret.referenceCode,
          })
        }
      }
      kickTrainerJudge()

      res.status(201).json(buildAdminTrainerView(created, staff) satisfies AdminTrainerView)
      return
    }

    const created = createEmptyTrainer({
      title: String(body.title ?? '').trim() || tr('admin.trainers.default.trainerTitle'),
      slug: body.slug,
      preset: body.preset,
      environment: body.environment || 'base',
      courseId: body.courseId ?? null,
      createdBy,
    })
    res.status(201).json(buildAdminTrainerView(created, staff) satisfies AdminTrainerView)
  })

  router.post('/api/admin/trainers/import', requireStaff, (req, res) => {
    const staff = currentStaff(req)
    const body = (req.body ?? {}) as ImportTrainerBody
    const createdBy = staff?.id ?? null

    if (body.courseId && !courseAllowed(staff, body.courseId, createdBy)) {
      fail(res, 404, 'not_found', tr('common.notFound'))
      return
    }
    if (typeof body.content !== 'string' || !body.content.trim()) {
      fail(res, 400, 'invalid', tr('admin.trainers.err.emptyFile'))
      return
    }

    try {
      const fallback = (body.filename ?? '')
        .replace(/\.(ipynb|json)$/i, '')
        .replace(/[_-]+/g, ' ')
        .trim()
      const spec =
        body.format === 'json' || body.filename?.toLowerCase().endsWith('.json')
          ? importTrainerFromArchiveJson(body.content)
          : importTrainerFromIpynb(
              body.content,
              fallback || tr('admin.trainers.default.importFallback'),
            )

      const created = createTrainerFromSpec({
        spec,
        slug: body.slug || fallback || spec.title,
        environment: body.environment || 'base',
        courseId: body.courseId ?? null,
        createdBy,
      })

      for (const it of buildAdminItemViews(created.id)) {
        if (isExecutableItemKind(it.kind) && it.secret.referenceCode.trim()) {
          enqueueCodeAttempt({
            trainerId: created.id,
            itemId: it.id,
            entrantId: null,
            kind: 'verify',
            code: it.secret.referenceCode,
          })
        }
      }
      kickTrainerJudge()

      res.status(201).json(buildAdminTrainerView(created, staff) satisfies AdminTrainerView)
    } catch (err) {
      fail(
        res,
        400,
        'invalid',
        err instanceof Error ? err.message : tr('admin.trainers.err.importFailed'),
      )
    }
  })

  router.get('/api/admin/trainers/:id', requireStaff, (req, res) => {
    const trainer = trainerOf(req, res)
    if (!trainer) return
    res.json(buildAdminTrainerView(trainer, currentStaff(req)) satisfies AdminTrainerView)
  })

  router.get('/api/admin/trainers/:id/stream', requireStaff, (req, res) => {
    const trainer = trainerOf(req, res)
    if (!trainer) return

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
      sendEvent('change', { change: ev.change, entrantId: ev.entrantId, now: Date.now() })
    })

    const heartbeat = setInterval(() => {
      res.write(`: ping ${Date.now()}\n\n`)
    }, 20_000)

    req.on('close', () => {
      clearInterval(heartbeat)
      stopWatch()
    })
  })

  router.patch('/api/admin/trainers/:id', requireStaff, (req, res) => {
    const trainer = trainerOf(req, res)
    if (!trainer) return
    const staff = currentStaff(req)
    const patch = (req.body ?? {}) as TrainerPatch

    if (
      patch.courseId !== undefined &&
      !courseAllowed(staff, patch.courseId, trainer.createdBy)
    ) {
      fail(res, 404, 'not_found', tr('common.notFound'))
      return
    }

    const updated = patchTrainer(trainer.id, patch)
    if (updated === 'invalid_slug') {
      fail(res, 400, 'invalid', tr('admin.trainers.err.invalidSlug'))
      return
    }
    if (updated === 'slug_taken') {
      fail(res, 409, 'slug_taken', tr('admin.trainers.err.slugTaken'))
      return
    }
    if (!updated) {
      fail(res, 404, 'not_found', tr('common.notFound'))
      return
    }
    res.json(buildAdminTrainerView(updated, staff) satisfies AdminTrainerView)
  })

  router.delete('/api/admin/trainers/:id', requireStaff, (req, res) => {
    const trainer = trainerOf(req, res)
    if (!trainer) return
    if (!canDeleteTrainer(currentStaff(req), trainer)) {
      fail(res, 403, 'forbidden', tr('admin.trainers.err.deleteForbidden'))
      return
    }
    const deleted = deleteTrainer(trainer.id)
    if (deleted === 'running') {
      fail(res, 409, 'running', tr('admin.trainers.err.runningCheck'))
      return
    }
    res.json({ ok: true })
  })

  router.get('/api/admin/trainers/:id/export.json', requireStaff, (req, res) => {
    const trainer = trainerOf(req, res)
    if (!trainer) return
    const archive = buildTrainerExportArchive(trainer.id)
    if (!archive) {
      fail(res, 404, 'not_found', tr('common.notFound'))
      return
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', STAFF_FILE_CACHE)
    res.attachment(`${trainer.slug}.trainer.json`)
    res.send(JSON.stringify(archive, null, 2))
  })

  for (const action of ['open', 'finish', 'reopen', 'hide', 'show'] as const) {
    router.post(`/api/admin/trainers/:id/${action}`, requireStaff, (req, res) => {
      const trainer = trainerOf(req, res)
      if (!trainer) return
      const out = setTrainerLifecycleState(trainer.id, action)
      if (!out) {
        fail(res, 404, 'not_found', tr('common.notFound'))
        return
      }
      if (!out.ok) {
        fail(res, 409, 'not_ready', out.reasons[0] ?? tr('admin.trainers.err.notReady'), {
          readiness: out.reasons,
        })
        return
      }
      res.json(buildAdminTrainerView(out.trainer, currentStaff(req)) satisfies AdminTrainerView)
    })
  }

  router.post('/api/admin/trainers/:id/items', requireStaff, (req, res) => {
    const trainer = trainerOf(req, res)
    if (!trainer) return
    const added = addTrainerItem(trainer.id, (req.body ?? {}) as TrainerItemPatch)
    if (added === 'limit') {
      fail(res, 409, 'limit', tr('admin.trainers.err.itemLimit'))
      return
    }
    if (!added) {
      fail(res, 404, 'not_found', tr('common.notFound'))
      return
    }
    res
      .status(201)
      .json(buildAdminTrainerView(getTrainer(trainer.id)!, currentStaff(req)) satisfies AdminTrainerView)
  })

  router.patch('/api/admin/trainers/:id/items/:itemId', requireStaff, async (req, res, next) => {
    try {
      const trainer = trainerOf(req, res)
      if (!trainer) return
      const updated = patchTrainerItem(
        trainer.id,
        String(req.params.itemId ?? ''),
        (req.body ?? {}) as TrainerItemPatch,
      )
      if (!updated) {
        fail(res, 404, 'not_found', tr('common.notFound'))
        return
      }
      // Automatically queue reference verification when an executable item's code/tests changed
      if (
        isExecutableItemKind(updated.item.kind) &&
        updated.item.verifiedRevision !== updated.item.itemRevision &&
        updated.secret.referenceCode.trim() &&
        (await trainerEnvironmentReady(trainer.environment))
      ) {
        enqueueCodeAttempt({
          trainerId: trainer.id,
          itemId: updated.item.id,
          entrantId: null,
          kind: 'verify',
          code: updated.secret.referenceCode,
        })
        kickTrainerJudge()
      }
      res.json(
        buildAdminTrainerView(getTrainer(trainer.id)!, currentStaff(req)) satisfies AdminTrainerView,
      )
    } catch (err) {
      next(err)
    }
  })

  router.delete('/api/admin/trainers/:id/items/:itemId', requireStaff, (req, res) => {
    const trainer = trainerOf(req, res)
    if (!trainer) return
    const itemId = String(req.params.itemId ?? '')
    const studentAttempts = countItemStudentAttempts(trainer.id, itemId)
    if (trainer.state === 'live' && studentAttempts > 0 && req.query.force !== '1') {
      fail(
        res,
        409,
        'has_attempts',
        tr('admin.trainers.err.hasAttempts', { count: studentAttempts }),
        { attempts: studentAttempts },
      )
      return
    }
    const ok = deleteTrainerItem(trainer.id, itemId)
    if (!ok) {
      fail(res, 404, 'not_found', tr('common.notFound'))
      return
    }
    res.json(
      buildAdminTrainerView(getTrainer(trainer.id)!, currentStaff(req)) satisfies AdminTrainerView,
    )
  })

  router.put('/api/admin/trainers/:id/items/order', requireStaff, (req, res) => {
    const trainer = trainerOf(req, res)
    if (!trainer) return
    const ids = Array.isArray(req.body?.ids)
      ? req.body.ids.map((x: unknown) => String(x ?? ''))
      : []
    const ok = reorderTrainerItems(trainer.id, ids)
    if (!ok) {
      fail(res, 400, 'invalid', tr('admin.trainers.err.badOrderIds'))
      return
    }
    res.json(
      buildAdminTrainerView(getTrainer(trainer.id)!, currentStaff(req)) satisfies AdminTrainerView,
    )
  })

  router.post(
    '/api/admin/trainers/:id/items/:itemId/verify',
    requireStaff,
    async (req, res, next) => {
      try {
        const trainer = trainerOf(req, res)
        if (!trainer) return
        const entry = getTrainerItemWithSecret(trainer.id, String(req.params.itemId ?? ''))
        if (!entry || !isExecutableItemKind(entry.item.kind)) {
          fail(res, 404, 'not_found', tr('common.notFound'))
          return
        }
        if (!entry.secret.referenceCode.trim()) {
          fail(res, 400, 'invalid', tr('admin.trainers.err.emptyReference'))
          return
        }
        if (!(await trainerEnvironmentReady(trainer.environment))) {
          fail(res, 503, 'unavailable', tr('trainers.refusal.unavailable'))
          return
        }
        const queued = enqueueCodeAttempt({
          trainerId: trainer.id,
          itemId: entry.item.id,
          entrantId: null,
          kind: 'verify',
          code: entry.secret.referenceCode,
        })
        if (typeof queued === 'string') {
          fail(res, 409, queued, tr('admin.trainers.err.verifyQueueFailed'))
          return
        }
        kickTrainerJudge()
        res
          .status(202)
          .json(buildAdminTrainerView(trainer, currentStaff(req)) satisfies AdminTrainerView)
      } catch (err) {
        next(err)
      }
    },
  )

  router.post('/api/admin/trainers/:id/verify-all', requireStaff, async (req, res, next) => {
    try {
      const trainer = trainerOf(req, res)
      if (!trainer) return
      if (!(await trainerEnvironmentReady(trainer.environment))) {
        fail(res, 503, 'unavailable', tr('trainers.refusal.unavailable'))
        return
      }
      for (const it of buildAdminItemViews(trainer.id)) {
        if (isExecutableItemKind(it.kind) && it.secret.referenceCode.trim()) {
          enqueueCodeAttempt({
            trainerId: trainer.id,
            itemId: it.id,
            entrantId: null,
            kind: 'verify',
            code: it.secret.referenceCode,
          })
        }
      }
      kickTrainerJudge()
      res
        .status(202)
        .json(buildAdminTrainerView(trainer, currentStaff(req)) satisfies AdminTrainerView)
    } catch (err) {
      next(err)
    }
  })

  router.get('/api/admin/trainers/:id/results', requireStaff, (req, res) => {
    const trainer = trainerOf(req, res)
    if (!trainer) return
    res.setHeader('Cache-Control', STAFF_FILE_CACHE)
    res.json(buildAdminGradebook(trainer) satisfies AdminTrainerGradebook)
  })

  router.get('/api/admin/trainers/:id/results.csv', requireStaff, (req, res) => {
    const trainer = trainerOf(req, res)
    if (!trainer) return
    const gb = buildAdminGradebook(trainer)
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Cache-Control', STAFF_FILE_CACHE)
    res.attachment(`${trainer.slug}-results.csv`)
    res.send(trainerGradebookCsv(gb))
  })

  router.get('/api/admin/trainers/:id/results.xlsx', requireStaff, async (req, res, next) => {
    const trainer = trainerOf(req, res)
    if (!trainer) return
    try {
      const gb = buildAdminGradebook(trainer)
      const bytes = await trainerGradebookXlsx(gb)
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      )
      res.setHeader('Cache-Control', STAFF_FILE_CACHE)
      res.attachment(`${trainer.slug}-results.xlsx`)
      res.send(bytes)
    } catch (err) {
      next(err)
    }
  })

  router.get('/api/admin/trainers/:id/attempts', requireStaff, (req, res) => {
    const trainer = trainerOf(req, res)
    if (!trainer) return
    const limit = Number(req.query.limit ?? 100)
    res.json({
      attempts: listAdminTrainerAttempts(trainer.id, Number.isFinite(limit) ? limit : 100),
    })
  })

  router.post('/api/admin/trainers/:id/entrants/:entrantId/timer', requireStaff, (req, res) => {
    const trainer = trainerOf(req, res)
    if (!trainer) return
    const action = req.body?.action === 'reset' ? 'reset' : 'add'
    const minutes = Number(req.body?.minutes ?? 5)
    const ok = adjustEntrantTimer(
      trainer.id,
      String(req.params.entrantId ?? ''),
      action === 'reset'
        ? { kind: 'reset_timer' }
        : { kind: 'add_minutes', minutes: Number.isFinite(minutes) ? minutes : 5 },
    )
    if (!ok) {
      fail(res, 404, 'not_found', tr('common.notFound'))
      return
    }
    res.json(buildAdminGradebook(trainer) satisfies AdminTrainerGradebook)
  })

  router.delete('/api/admin/trainers/:id/entrants/:entrantId', requireStaff, (req, res) => {
    const trainer = trainerOf(req, res)
    if (!trainer) return
    const removed = removeTrainerEntrant(trainer.id, String(req.params.entrantId ?? ''))
    if (removed === 'running') {
      fail(res, 409, 'running', tr('admin.trainers.err.entrantRunning'))
      return
    }
    if (removed === 'missing') {
      fail(res, 404, 'not_found', tr('common.notFound'))
      return
    }
    res.json(buildAdminGradebook(trainer) satisfies AdminTrainerGradebook)
  })

  return router
}
