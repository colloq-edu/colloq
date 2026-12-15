/**
 * Docker container runner for Trainers & Tests (`colloq.kind=trainer-runner`).
 *
 * Uses a per-(image, memoryMb) warm Zygote container pool (`--warm-daemon`) so
 * repeated «► Запустить» and «Отправить» runs fork from an already-imported
 * `numpy`/`pandas` Zygote in ~30–50 ms instead of paying a 1.5–2 s cold start.
 * Automatically falls back to a disposable container on startup failure and
 * recycles containers on timeout, OOM, idle expiry (10 min), or after 64 jobs.
 */
import { spawn, type ChildProcessByStdio } from 'node:child_process'
import type { Readable, Writable } from 'node:stream'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { dataDir } from '../../data-dir.js'
import { hostPathOf } from '../../competitions/storage.js'
import { TRAINER_HARNESS_FILE, trainerHarnessDir } from './harness.js'
import {
  registerTrainerRunner,
  type TrainerRunOutcome,
  type TrainerRunner,
  type TrainerRunRequest,
} from './port.js'

export const TRAINER_RUNNER_LABEL = 'colloq.kind=trainer-runner'

const INSTANCE_SCOPE = createHash('sha256')
  .update(path.resolve(hostPathOf(dataDir)))
  .digest('hex')
  .slice(0, 16)
export const TRAINER_INSTANCE_LABEL = `ru.colloq.competition-instance=${INSTANCE_SCOPE}`

const RETRY_DELAYS_MS = [250, 750, 2000]
const WARM_IDLE_TTL_MS = 10 * 60_000
const WARM_MAX_JOBS = 64
const WARM_MAX_IDLE_PER_KEY = 2
const WARM_MAX_TOTAL_IDLE = 4

export function trainerContainerMemoryMb(memoryMb: number): number {
  return Math.max(384, Math.round(memoryMb) + 192)
}

/** Pure `docker run` argv builder — pinned directly in unit tests. */
export function trainerDockerArgs(
  request: Pick<TrainerRunRequest, 'attemptId' | 'container' | 'image' | 'memoryMb'>,
  harnessHostDir: string,
  extraHarnessArgs: readonly string[] = [],
): string[] {
  const mem = trainerContainerMemoryMb(request.memoryMb)
  return [
    'run',
    '-i',
    '--pull=never',
    '--name',
    request.container,
    '--network',
    'none',
    '--read-only',
    '--user',
    '0:0',
    '--cap-drop',
    'ALL',
    '--cap-add',
    'SETUID',
    '--cap-add',
    'SETGID',
    '--cap-add',
    'KILL',
    '--security-opt',
    'no-new-privileges',
    '--pids-limit',
    '128',
    '--memory',
    `${mem}m`,
    '--memory-swap',
    `${mem}m`,
    '--cpus',
    '1',
    '--tmpfs',
    '/tmp:rw,nosuid,nodev,noexec,size=64m,mode=1777',
    '--tmpfs',
    '/work:rw,nosuid,nodev,noexec,size=64m,mode=1777',
    '--tmpfs',
    '/secret:rw,nosuid,nodev,noexec,size=32m,mode=700',
    '-v',
    `${harnessHostDir}:/harness:ro`,
    '-e',
    'OPENBLAS_NUM_THREADS=1',
    '-e',
    'OMP_NUM_THREADS=1',
    '-e',
    'MKL_NUM_THREADS=1',
    '-e',
    'PYTHONDONTWRITEBYTECODE=1',
    '--label',
    TRAINER_RUNNER_LABEL,
    '--label',
    TRAINER_INSTANCE_LABEL,
    '--label',
    `colloq.attempt=${request.attemptId}`,
    '--entrypoint',
    'python3',
    request.image,
    '-I',
    '-u',
    `/harness/${TRAINER_HARNESS_FILE}`,
    ...extraHarnessArgs,
  ]
}

function runDockerCmd(args: string[], timeoutMs = 15_000): Promise<{ code: number; out: string }> {
  return new Promise((resolve) => {
    const proc = spawn('docker', args, { stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    const timer = setTimeout(() => {
      try {
        proc.kill('SIGKILL')
      } catch {}
    }, timeoutMs)
    proc.stdout.on('data', (d: Buffer) => {
      if (out.length < 32_768) out += d.toString('utf8')
    })
    proc.stderr.on('data', (d: Buffer) => {
      if (out.length < 32_768) out += d.toString('utf8')
    })
    proc.on('error', (err) => {
      clearTimeout(timer)
      resolve({ code: 1, out: err.message })
    })
    proc.on('close', (code) => {
      clearTimeout(timer)
      resolve({ code: code ?? 1, out: out.trim() })
    })
  })
}

async function removeContainerWithRetry(name: string): Promise<void> {
  for (let i = 0; i <= RETRY_DELAYS_MS.length; i++) {
    const res = await runDockerCmd(['rm', '-f', name], 10_000)
    if (res.code === 0 || /No such container/i.test(res.out)) return
    if (i < RETRY_DELAYS_MS.length) {
      await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[i]))
    }
  }
}

function serializeJobPayload(request: TrainerRunRequest): string {
  return JSON.stringify({
    mode: request.mode,
    kind: request.kind ?? 'code',
    code: request.code,
    entryName: request.entryName,
    setupCode: request.setupCode ?? '',
    referenceCode: request.referenceCode ?? '',
    starterCode: request.starterCode ?? '',
    entrantSeed: request.entrantSeed ?? 0,
    ast: request.ast,
    timeLimitMs: request.timeLimitMs,
    openExamples: request.openExamples,
    hiddenChecks: request.hiddenChecks,
  })
}

function parseResultLine(
  parsed: Record<string, unknown>,
  totalCases: number,
  wallMs: number,
  fallbackStderr: string,
): TrainerRunOutcome {
  if (parsed.verdict === 'SE') {
    return {
      verdict: 'SE',
      passed: 0,
      total: totalCases,
      timeMs: null,
      memoryKb: null,
      report: { astViolation: null, cases: [] },
      systemDetail: String(parsed.systemDetail ?? (fallbackStderr || 'harness error')),
      wallMs,
    }
  }
  return {
    verdict: parsed.verdict as TrainerRunOutcome['verdict'],
    passed: Number(parsed.passed ?? 0),
    total: Number(parsed.total ?? totalCases),
    timeMs: typeof parsed.timeMs === 'number' ? parsed.timeMs : null,
    memoryKb: typeof parsed.memoryKb === 'number' ? parsed.memoryKb : null,
    report: (parsed.report as TrainerRunOutcome['report']) ?? {
      astViolation: null,
      cases: [],
    },
    systemDetail: null,
    wallMs,
  }
}

interface WarmWorker {
  key: string
  container: string
  proc: ChildProcessByStdio<Writable, Readable, Readable>
  buffer: string
  stderr: string
  closed: boolean
  jobsHandled: number
  idleTimer: NodeJS.Timeout | null
  lineWaiter: ((line: string | null) => void) | null
}

let warmSeq = 0

export class DockerTrainerRunner implements TrainerRunner {
  readonly backend = 'docker' as const
  private readonly idlePool = new Map<string, WarmWorker[]>()
  private readonly allWarm = new Set<WarmWorker>()

  async resolveImage(image: string): Promise<string> {
    const tag = image.includes(':') || image.startsWith('sha256:') ? image : `colloq-kernel:${image}`
    const res = await runDockerCmd(['image', 'inspect', '--format', '{{.Id}}', tag], 10_000)
    if (res.code !== 0 || !res.out) {
      throw new Error(`Image ${tag} is not built on this server (${res.out || 'not found'})`)
    }
    return res.out.split(/\r?\n/)[0].trim()
  }

  private poolKey(image: string, memoryMb: number, harnessHostDir: string): string {
    return `${image}|${trainerContainerMemoryMb(memoryMb)}|${harnessHostDir}`
  }

  private totalIdleCount(): number {
    let n = 0
    for (const arr of this.idlePool.values()) n += arr.length
    return n
  }

  private async destroyWarmWorker(worker: WarmWorker): Promise<void> {
    if (worker.idleTimer) {
      clearTimeout(worker.idleTimer)
      worker.idleTimer = null
    }
    this.allWarm.delete(worker)
    const bucket = this.idlePool.get(worker.key)
    if (bucket) {
      const idx = bucket.indexOf(worker)
      if (idx >= 0) bucket.splice(idx, 1)
      if (bucket.length === 0) this.idlePool.delete(worker.key)
    }
    worker.closed = true
    try {
      worker.proc.stdin.end()
    } catch {}
    try {
      worker.proc.kill('SIGKILL')
    } catch {}
    await removeContainerWithRetry(worker.container)
  }

  private checkoutIdle(key: string): WarmWorker | null {
    const bucket = this.idlePool.get(key)
    if (!bucket || bucket.length === 0) return null
    while (bucket.length > 0) {
      const worker = bucket.pop()!
      if (bucket.length === 0) this.idlePool.delete(key)
      if (worker.idleTimer) {
        clearTimeout(worker.idleTimer)
        worker.idleTimer = null
      }
      if (!worker.closed) return worker
      this.allWarm.delete(worker)
    }
    return null
  }

  private returnToIdle(worker: WarmWorker): void {
    if (worker.closed || worker.jobsHandled >= WARM_MAX_JOBS) {
      void this.destroyWarmWorker(worker)
      return
    }
    // Evict oldest idle worker if total cap reached
    while (this.totalIdleCount() >= WARM_MAX_TOTAL_IDLE) {
      const firstEntry = this.idlePool.entries().next().value as [string, WarmWorker[]] | undefined
      if (!firstEntry || firstEntry[1].length === 0) break
      const victim = firstEntry[1].shift()!
      if (firstEntry[1].length === 0) this.idlePool.delete(firstEntry[0])
      void this.destroyWarmWorker(victim)
    }
    const bucket = this.idlePool.get(worker.key) ?? []
    if (bucket.length >= WARM_MAX_IDLE_PER_KEY) {
      void this.destroyWarmWorker(worker)
      return
    }
    worker.idleTimer = setTimeout(() => {
      void this.destroyWarmWorker(worker)
    }, WARM_IDLE_TTL_MS)
    worker.idleTimer.unref?.()
    bucket.push(worker)
    this.idlePool.set(worker.key, bucket)
  }

  private waitNextLine(worker: WarmWorker, timeoutMs: number, signal?: AbortSignal): Promise<{ line: string | null; timedOut: boolean; aborted: boolean }> {
    const nl = worker.buffer.indexOf('\n')
    if (nl >= 0) {
      const line = worker.buffer.slice(0, nl).trim()
      worker.buffer = worker.buffer.slice(nl + 1)
      return Promise.resolve({ line, timedOut: false, aborted: false })
    }
    if (worker.closed) {
      return Promise.resolve({ line: null, timedOut: false, aborted: false })
    }
    return new Promise((resolve) => {
      let settled = false
      const finish = (line: string | null, timedOut: boolean, aborted: boolean) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        signal?.removeEventListener('abort', onAbort)
        if (worker.lineWaiter === onLine) worker.lineWaiter = null
        resolve({ line, timedOut, aborted })
      }
      const onLine = (line: string | null) => finish(line, false, false)
      const onAbort = () => finish(null, false, true)
      const timer = setTimeout(() => finish(null, true, false), timeoutMs)
      worker.lineWaiter = onLine
      if (signal?.aborted) {
        finish(null, false, true)
        return
      }
      signal?.addEventListener('abort', onAbort, { once: true })
    })
  }

  private async spawnWarmWorker(
    key: string,
    image: string,
    memoryMb: number,
    harnessHostDir: string,
    signal?: AbortSignal,
  ): Promise<WarmWorker | null> {
    const seq = ++warmSeq
    const container = `colloq-trainer-warm-${INSTANCE_SCOPE.slice(0, 8)}-${process.pid}-${seq}`
    const args = trainerDockerArgs(
      { attemptId: `warm_${seq}`, container, image, memoryMb },
      harnessHostDir,
      ['--warm-daemon'],
    )
    const proc = spawn('docker', args, { stdio: ['pipe', 'pipe', 'pipe'] })
    const worker: WarmWorker = {
      key,
      container,
      proc,
      buffer: '',
      stderr: '',
      closed: false,
      jobsHandled: 0,
      idleTimer: null,
      lineWaiter: null,
    }
    this.allWarm.add(worker)

    proc.stdout.on('data', (chunk: Buffer) => {
      if (worker.buffer.length < 4 * 1024 * 1024) {
        worker.buffer += chunk.toString('utf8')
      }
      if (worker.lineWaiter) {
        const nl = worker.buffer.indexOf('\n')
        if (nl >= 0) {
          const line = worker.buffer.slice(0, nl).trim()
          worker.buffer = worker.buffer.slice(nl + 1)
          const cb = worker.lineWaiter
          worker.lineWaiter = null
          cb(line)
        }
      }
    })
    proc.stderr.on('data', (chunk: Buffer) => {
      if (worker.stderr.length < 16_384) worker.stderr += chunk.toString('utf8')
    })
    const markClosed = () => {
      worker.closed = true
      if (worker.lineWaiter) {
        const cb = worker.lineWaiter
        worker.lineWaiter = null
        cb(null)
      }
    }
    proc.on('error', (err) => {
      worker.stderr += err.message
      markClosed()
    })
    proc.on('close', markClosed)

    const ready = await this.waitNextLine(worker, 20_000, signal)
    if (!ready.line) {
      await this.destroyWarmWorker(worker)
      return null
    }
    try {
      const parsed = JSON.parse(ready.line) as Record<string, unknown>
      if (parsed.t !== 'ready') {
        await this.destroyWarmWorker(worker)
        return null
      }
    } catch {
      await this.destroyWarmWorker(worker)
      return null
    }
    return worker
  }

  async run(request: TrainerRunRequest): Promise<TrainerRunOutcome> {
    if (process.env.TRAINER_WARM_POOL === '0') {
      return this.runDisposable(request)
    }

    const started = Date.now()
    const harnessHostDir = hostPathOf(trainerHarnessDir())
    const key = this.poolKey(request.image, request.memoryMb, harnessHostDir)
    const totalCases = Math.max(
      1,
      (request.setupCode?.trim() ? 1 : 0) +
        request.openExamples.length +
        (request.hiddenChecks.trim() ? 1 : 0),
    )
    const wallTimeoutMs = Math.min(120_000, totalCases * request.timeLimitMs + 12_000)

    let worker = this.checkoutIdle(key)
    if (!worker) {
      worker = await this.spawnWarmWorker(
        key,
        request.image,
        request.memoryMb,
        harnessHostDir,
        request.signal,
      )
      if (!worker) {
        if (request.signal?.aborted) {
          return {
            verdict: 'SE',
            passed: 0,
            total: totalCases,
            timeMs: null,
            memoryKb: null,
            report: { astViolation: null, cases: [] },
            systemDetail: 'aborted',
            wallMs: Date.now() - started,
          }
        }
        return this.runDisposable(request)
      }
    }

    const jobLine = serializeJobPayload(request) + '\n'
    try {
      worker.proc.stdin.write(jobLine)
    } catch {
      await this.destroyWarmWorker(worker)
      return this.runDisposable(request)
    }

    const waited = await this.waitNextLine(worker, wallTimeoutMs, request.signal)
    const wallMs = Date.now() - started

    if (waited.aborted) {
      await this.destroyWarmWorker(worker)
      return {
        verdict: 'SE',
        passed: 0,
        total: totalCases,
        timeMs: null,
        memoryKb: null,
        report: { astViolation: null, cases: [] },
        systemDetail: 'aborted',
        wallMs,
      }
    }

    if (waited.timedOut) {
      await this.destroyWarmWorker(worker)
      return {
        verdict: 'TL',
        passed: 0,
        total: totalCases,
        timeMs: request.timeLimitMs,
        memoryKb: null,
        report: { astViolation: null, cases: [] },
        systemDetail: null,
        wallMs,
      }
    }

    if (waited.line) {
      try {
        const parsed = JSON.parse(waited.line) as Record<string, unknown>
        if (parsed.t === 'result') {
          worker.jobsHandled++
          // Pre-warm a replacement in background if this container hit max jobs
          this.returnToIdle(worker)
          return parseResultLine(parsed, totalCases, wallMs, worker.stderr)
        }
      } catch {}
    }

    const oom = await runDockerCmd(
      ['inspect', '--format', '{{.State.OOMKilled}}', worker.container],
      5000,
    )
    const stderrSnap = worker.stderr
    await this.destroyWarmWorker(worker)
    if (oom.code === 0 && oom.out.trim() === 'true') {
      return {
        verdict: 'ML',
        passed: 0,
        total: totalCases,
        timeMs: null,
        memoryKb: request.memoryMb * 1024,
        report: { astViolation: null, cases: [] },
        systemDetail: null,
        wallMs,
      }
    }

    return {
      verdict: 'SE',
      passed: 0,
      total: totalCases,
      timeMs: null,
      memoryKb: null,
      report: { astViolation: null, cases: [] },
      systemDetail: stderrSnap.slice(0, 500) || 'warm container exited without result',
      wallMs,
    }
  }

  private async runDisposable(request: TrainerRunRequest): Promise<TrainerRunOutcome> {
    const started = Date.now()
    const harnessHostDir = hostPathOf(trainerHarnessDir())
    const args = trainerDockerArgs(request, harnessHostDir)

    const totalCases = Math.max(
      1,
      (request.setupCode?.trim() ? 1 : 0) +
        request.openExamples.length +
        (request.hiddenChecks.trim() ? 1 : 0),
    )
    const wallTimeoutMs = Math.min(120_000, totalCases * request.timeLimitMs + 15_000)
    const jobJson = serializeJobPayload(request)

    let stdout = ''
    let stderr = ''
    let timedOut = false
    let aborted = false

    try {
      await new Promise<void>((resolve) => {
        const proc = spawn('docker', args, { stdio: ['pipe', 'pipe', 'pipe'] })
        const timer = setTimeout(() => {
          timedOut = true
          void runDockerCmd(['kill', request.container], 5000)
          try {
            proc.kill('SIGKILL')
          } catch {}
        }, wallTimeoutMs)

        const onAbort = () => {
          aborted = true
          void runDockerCmd(['kill', request.container], 5000)
          try {
            proc.kill('SIGKILL')
          } catch {}
        }
        request.signal?.addEventListener('abort', onAbort, { once: true })

        proc.stdout.on('data', (chunk: Buffer) => {
          if (stdout.length < 2 * 1024 * 1024) stdout += chunk.toString('utf8')
        })
        proc.stderr.on('data', (chunk: Buffer) => {
          if (stderr.length < 16_384) stderr += chunk.toString('utf8')
        })
        proc.on('error', (err) => {
          stderr += err.message
        })
        proc.on('close', () => {
          clearTimeout(timer)
          request.signal?.removeEventListener('abort', onAbort)
          resolve()
        })

        try {
          proc.stdin.write(jobJson)
          proc.stdin.end()
        } catch {}
      })

      const wallMs = Date.now() - started

      if (aborted) {
        return {
          verdict: 'SE',
          passed: 0,
          total: totalCases,
          timeMs: null,
          memoryKb: null,
          report: { astViolation: null, cases: [] },
          systemDetail: 'aborted',
          wallMs,
        }
      }

      const lines = stdout
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
      for (let i = lines.length - 1; i >= 0; i--) {
        try {
          const parsed = JSON.parse(lines[i]) as Record<string, unknown>
          if (parsed.t === 'result') {
            return parseResultLine(parsed, totalCases, wallMs, stderr)
          }
        } catch {}
      }

      if (timedOut) {
        return {
          verdict: 'TL',
          passed: 0,
          total: totalCases,
          timeMs: request.timeLimitMs,
          memoryKb: null,
          report: { astViolation: null, cases: [] },
          systemDetail: null,
          wallMs,
        }
      }

      const oom = await runDockerCmd(
        ['inspect', '--format', '{{.State.OOMKilled}}', request.container],
        5000,
      )
      if (oom.code === 0 && oom.out.trim() === 'true') {
        return {
          verdict: 'ML',
          passed: 0,
          total: totalCases,
          timeMs: null,
          memoryKb: request.memoryMb * 1024,
          report: { astViolation: null, cases: [] },
          systemDetail: null,
          wallMs,
        }
      }

      return {
        verdict: 'SE',
        passed: 0,
        total: totalCases,
        timeMs: null,
        memoryKb: null,
        report: { astViolation: null, cases: [] },
        systemDetail: stderr.slice(0, 500) || 'no result line from trainer harness',
        wallMs,
      }
    } finally {
      await removeContainerWithRetry(request.container)
    }
  }

  async shutdown(): Promise<void> {
    const workers = [...this.allWarm]
    await Promise.allSettled(workers.map((w) => this.destroyWarmWorker(w)))
  }

  async sweep(): Promise<number> {
    await this.shutdown()
    const res = await runDockerCmd(
      [
        'ps',
        '-aq',
        '--filter',
        `label=${TRAINER_RUNNER_LABEL}`,
        '--filter',
        `label=${TRAINER_INSTANCE_LABEL}`,
      ],
      10_000,
    )
    if (res.code !== 0 || !res.out) return 0
    const ids = res.out
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
    if (ids.length === 0) return 0
    await runDockerCmd(['rm', '-f', ...ids], 15_000)
    return ids.length
  }
}

registerTrainerRunner('docker', () => new DockerTrainerRunner())
