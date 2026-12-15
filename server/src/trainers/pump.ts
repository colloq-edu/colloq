/**
 * Async queue pump for Python executions (`run`, `submit`, `verify`) in
 * Trainers & Tests.
 *
 * Supports all three Colloq runtime backends (`competitionBackend()`, with
 * optional `TRAINER_BACKEND` override):
 * - `docker`: warm Zygote container pool (`DockerTrainerRunner`)
 * - `broker`: Kubernetes split-Pod runner (`BrokerTrainerRunner`)
 * - `test`: deterministic stand-in (`FakeTrainerRunner`)
 */
import { createHash } from 'node:crypto'
import { db } from '../db.js'
import './schema.js'
import { BOOT } from '../competitions/store.js'
import { competitionBackend } from '../competitions/runner-port.js'
import { trainerRunner, type TrainerRunner } from './runner/index.js'
import {
  finishCodeAttempt,
  getTrainer,
  getTrainerItemWithSecret,
  type TrainerAttemptRow,
} from './store.js'
import { noteTrainer, noteTrainerRunnerChanged } from './events.js'
import type { TrainerJudgeStatus } from '@shared/trainers-api'

const DEFAULT_SLOTS = 4
let maxSlots = DEFAULT_SLOTS
let paused = false
let stopping = false
let pumping = false

const inFlight = new Map<string, AbortController>()
const recentDurationsMs: number[] = []
const imageCache = new Map<string, { id: string | null; expiresAt: number }>()

function activeRunner(): TrainerRunner | null {
  const explicit = process.env.TRAINER_BACKEND?.trim()
  if (explicit === 'docker' || explicit === 'broker' || explicit === 'test') {
    return trainerRunner(explicit)
  }
  try {
    return trainerRunner(competitionBackend())
  } catch {
    return null
  }
}

function entrantSeedFor(entrantId: string | null, itemId: string): number {
  if (!entrantId) return 0
  const digest = createHash('sha256').update(`${entrantId}:${itemId}`).digest()
  return digest.readUInt32LE(0) % 1_000_000
}

async function resolveEnvironmentImage(environment: string): Promise<string | null> {
  const runner = activeRunner()
  if (!runner) return null
  if (runner.backend === 'test') return `colloq-kernel:${environment || 'base'}`
  const key = `${runner.backend}:${environment || 'base'}`
  const now = Date.now()
  const hit = imageCache.get(key)
  if (hit && hit.expiresAt > now) return hit.id
  try {
    const id = await runner.resolveImage(`colloq-kernel:${environment || 'base'}`)
    imageCache.set(key, { id, expiresAt: now + 30_000 })
    return id
  } catch {
    imageCache.set(key, { id: null, expiresAt: now + 10_000 })
    return null
  }
}

export async function trainerEnvironmentReady(environment: string): Promise<boolean> {
  const img = await resolveEnvironmentImage(environment)
  return img !== null
}

export function trainerJudgeStatus(now = Date.now()): TrainerJudgeStatus {
  const runner = activeRunner()
  const queuedRow = db
    .prepare("SELECT COUNT(*) AS c FROM trainer_attempts WHERE state = 'queued'")
    .get() as { c: number }
  const startOfDay = now - (now % 86_400_000)
  const todayRow = db
    .prepare(
      "SELECT COUNT(*) AS c FROM trainer_attempts WHERE state = 'done' AND judged_at >= ?",
    )
    .get(startOfDay) as { c: number }

  let medianMs: number | null = null
  if (recentDurationsMs.length > 0) {
    const sorted = [...recentDurationsMs].sort((a, b) => a - b)
    medianMs = sorted[Math.floor(sorted.length / 2)]
  }

  return {
    backend: runner ? runner.backend : 'none',
    running: inFlight.size,
    queued: queuedRow?.c ?? 0,
    slots: maxSlots,
    judgedToday: todayRow?.c ?? 0,
    medianMs,
    paused,
  }
}

function claimNextQueuedAttempt(): TrainerAttemptRow | null {
  const row = db
    .prepare(
      `SELECT * FROM trainer_attempts
       WHERE state = 'queued'
       ORDER BY CASE WHEN kind = 'verify' THEN 0 ELSE 1 END ASC, created_at ASC
       LIMIT 1`,
    )
    .get() as TrainerAttemptRow | undefined
  if (!row) return null
  const updated = db
    .prepare(
      "UPDATE trainer_attempts SET state = 'running', boot = ? WHERE id = ? AND state = 'queued'",
    )
    .run(BOOT, row.id)
  if (updated.changes === 0) return null
  return { ...row, state: 'running', boot: BOOT }
}

async function executeClaimed(attempt: TrainerAttemptRow): Promise<void> {
  const controller = new AbortController()
  inFlight.set(attempt.id, controller)
  noteTrainer(
    attempt.trainer_id,
    attempt.kind === 'verify' ? 'revision' : 'progress',
    attempt.entrant_id,
  )
  noteTrainerRunnerChanged()

  try {
    const runner = activeRunner()
    const trainer = getTrainer(attempt.trainer_id)
    const found = trainer ? getTrainerItemWithSecret(trainer.id, attempt.item_id) : null

    if (!runner || !trainer || !found) {
      finishCodeAttempt(
        attempt.id,
        {
          verdict: 'SE',
          passed: 0,
          total: 1,
          timeMs: null,
          memoryKb: null,
          report: { astViolation: null, cases: [] },
          systemDetail: !runner ? 'runner unavailable' : 'trainer or item missing',
          wallMs: 0,
        },
        found?.item.itemRevision ?? 0,
      )
      return
    }

    const image = await resolveEnvironmentImage(trainer.environment)
    if (!image) {
      finishCodeAttempt(
        attempt.id,
        {
          verdict: 'SE',
          passed: 0,
          total: 1,
          timeMs: null,
          memoryKb: null,
          report: { astViolation: null, cases: [] },
          systemDetail: `Environment image colloq-kernel:${trainer.environment} is not available`,
          wallMs: 0,
        },
        found.item.itemRevision,
      )
      return
    }

    const revAtStart = found.item.itemRevision
    const mode =
      attempt.kind === 'verify' ? 'verify' : attempt.kind === 'run' ? 'run' : 'submit'
    const execKind = found.item.kind === 'expr' ? 'expr' : 'code'

    const outcome = await runner.run({
      attemptId: attempt.id,
      container: `colloq-trainer-${attempt.id}`,
      environment: trainer.environment,
      image,
      mode,
      kind: execKind,
      code: attempt.code ?? '',
      entryName: found.item.config.entryName,
      setupCode: found.item.config.setupCode,
      referenceCode: found.secret.referenceCode,
      starterCode: mode === 'verify' ? found.item.config.starterCode : '',
      entrantSeed: entrantSeedFor(attempt.entrant_id, found.item.id),
      ast: found.item.config.ast,
      openExamples: found.item.config.openExamples,
      hiddenChecks: mode === 'run' ? '' : found.secret.hiddenChecks,
      timeLimitMs: found.item.config.timeLimitMs,
      memoryMb: found.item.config.memoryMb,
      signal: controller.signal,
    })

    if (stopping && controller.signal.aborted) {
      db.prepare("UPDATE trainer_attempts SET state = 'queued' WHERE id = ?").run(attempt.id)
      return
    }

    recentDurationsMs.push(outcome.wallMs)
    if (recentDurationsMs.length > 50) recentDurationsMs.shift()

    finishCodeAttempt(attempt.id, outcome, revAtStart)
  } catch (err) {
    if (stopping) {
      db.prepare("UPDATE trainer_attempts SET state = 'queued' WHERE id = ?").run(attempt.id)
      return
    }
    finishCodeAttempt(
      attempt.id,
      {
        verdict: 'SE',
        passed: 0,
        total: 1,
        timeMs: null,
        memoryKb: null,
        report: { astViolation: null, cases: [] },
        systemDetail: err instanceof Error ? err.message : String(err),
        wallMs: 0,
      },
      0,
    )
  } finally {
    inFlight.delete(attempt.id)
    noteTrainerRunnerChanged()
    kickTrainerJudge()
  }
}

export function kickTrainerJudge(): void {
  if (pumping || paused || stopping) return
  const runner = activeRunner()
  if (!runner) return
  pumping = true
  try {
    while (!paused && !stopping && inFlight.size < maxSlots) {
      const next = claimNextQueuedAttempt()
      if (!next) break
      void executeClaimed(next)
    }
  } finally {
    pumping = false
  }
}

export async function startTrainerJudge(): Promise<void> {
  stopping = false
  db.prepare(
    "UPDATE trainer_attempts SET state = 'queued' WHERE state = 'running' AND COALESCE(boot, '') != ?",
  ).run(BOOT)
  const runner = activeRunner()
  if (runner) {
    try {
      await runner.sweep()
    } catch {}
  }
  kickTrainerJudge()
}

export async function stopTrainerJudge(): Promise<void> {
  stopping = true
  for (const ctrl of inFlight.values()) {
    try {
      ctrl.abort()
    } catch {}
  }
  while (inFlight.size > 0) {
    await new Promise((r) => setTimeout(r, 25))
  }
  const runner = activeRunner()
  if (runner?.shutdown) {
    try {
      await runner.shutdown()
    } catch {}
  }
}

/** Test helper: waits until all queued and running trainer attempts finish. */
export async function drainTrainerJudge(timeoutMs = 15_000): Promise<void> {
  kickTrainerJudge()
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const row = db
      .prepare(
        "SELECT COUNT(*) AS c FROM trainer_attempts WHERE state IN ('queued', 'running')",
      )
      .get() as { c: number }
    if ((row?.c ?? 0) === 0 && inFlight.size === 0) return
    kickTrainerJudge()
    await new Promise((r) => setTimeout(r, 15))
  }
}
