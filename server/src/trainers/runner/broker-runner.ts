/**
 * Kubernetes Runtime Broker runner for Trainers & Tests (`KERNEL_BACKEND=broker`).
 *
 * Isolates untrusted student code from secret checks across separate non-root
 * Kubernetes Pods (`runAsUser: 1000`, `capabilities: { drop: ['ALL'] }`):
 * - `mode === 'run'` (or `'submit'` without hidden checks): 1 `trainer_student` Pod
 *   with ZERO `/secret` mount.
 * - `mode === 'verify'`: 1 `trainer_grade` Pod running teacher reference + starter
 *   template rejection check, and pre-caching serialized call inputs (`callsB64`).
 * - `mode === 'submit'` with hidden checks: `trainer_student` Pod (receives only
 *   input call fixtures `callsB64`, zero `/secret` mount) -> `trainer_grade` Pod
 *   (mounts `/secret` + student outputs, executes ZERO student code, unpacks via
 *   zero-pickle `safe_unpack` and grades assertions).
 */
import { createHash, randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  imageRevision,
  kernelRuntimeClient,
  loadRuntimeCatalog,
  type RuntimeClient,
} from '../../kernel/runtime-client.js'
import { resolveRuntimeEnvironment } from '@shared/runtime'
import {
  COMPETITION_GPU_PULL_SECONDS_MAX,
  parseCompetitionJobIntent,
  type CompetitionJobIntent,
  type CompetitionJobKind,
  type CompetitionJobStatus,
} from '@shared/competition-runtime'
import { trainerBrokerHarnessDir, trainersDir, trainersFs } from './harness.js'
import {
  registerTrainerRunner,
  type TrainerRunOutcome,
  type TrainerRunner,
  type TrainerRunRequest,
} from './port.js'

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const terminal = (phase: CompetitionJobStatus['phase']) =>
  phase === 'complete' || phase === 'failed' || phase === 'cancelled'

export interface BrokerTrainerRunnerOptions {
  catalog?: typeof loadRuntimeCatalog
  pollMs?: number
  now?: () => number
}

function envNameFromTag(imageOrEnv: string): string {
  const clean = imageOrEnv.trim()
  if (clean.startsWith('colloq-kernel:')) return clean.slice('colloq-kernel:'.length) || 'base'
  return clean || 'base'
}

function readBoundedJson(filePath: string, maxBytes = 16 * 1024 * 1024): Record<string, unknown> | null {
  try {
    const st = trainersFs.statSync(filePath)
    if (!st.isFile() || st.size > maxBytes) return null
    const raw = (trainersFs.readFileSync(filePath) as Buffer).toString('utf8')
    const parsed: unknown = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

export class BrokerTrainerRunner implements TrainerRunner {
  readonly backend = 'broker' as const

  constructor(
    private readonly client: Pick<
      RuntimeClient,
      | 'startCompetitionJob'
      | 'competitionJob'
      | 'collectCompetitionJob'
      | 'cancelCompetitionJob'
      | 'competitionJobs'
    > = kernelRuntimeClient(),
    private readonly options: BrokerTrainerRunnerOptions = {},
  ) {}

  async resolveImage(image: string): Promise<string> {
    const catalog = (this.options.catalog ?? loadRuntimeCatalog)()
    if (image.includes('@sha256:')) {
      const hit = catalog.environments.find((row) => row.image === image)
      if (!hit) throw new Error(`Pinned image ${image} is not in runtime catalog`)
      return hit.image
    }
    const envName = envNameFromTag(image)
    const hit = catalog.environments.find((row) => row.name === envName)
    if (!hit || !hit.image.includes('@sha256:')) {
      throw new Error(`Environment ${envName} has no pinned digest image in runtime catalog`)
    }
    return hit.image
  }

  private resolveEnvMeta(
    environmentHint: string | undefined,
    resolvedImage: string,
  ): { envName: string; revision: string; gpuImage: boolean } {
    const catalog = (this.options.catalog ?? loadRuntimeCatalog)()
    const rev = imageRevision(resolvedImage)
    const envName =
      environmentHint ||
      catalog.environments.find((e) => e.image === resolvedImage)?.name ||
      catalog.defaultEnvironment
    const selected = resolveRuntimeEnvironment(catalog, envName, rev)
    return { envName, revision: rev, gpuImage: selected.gpu }
  }

  private callCacheFile(request: TrainerRunRequest): string {
    const key = createHash('sha256')
      .update(
        JSON.stringify([
          request.kind ?? 'code',
          request.entryName,
          request.setupCode ?? '',
          request.referenceCode ?? '',
          request.hiddenChecks,
          request.entrantSeed ?? 0,
        ]),
      )
      .digest('hex')
    const dir = path.join(trainersDir, '.call-cache')
    trainersFs.mkdirSync(dir, { recursive: true })
    trainersFs.chmodSync(dir, 0o700)
    return path.join(dir, `${key}.txt`)
  }

  private readCachedCalls(request: TrainerRunRequest): string | null {
    try {
      const file = this.callCacheFile(request)
      if (!trainersFs.existsSync(file)) return null
      return (trainersFs.readFileSync(file) as Buffer).toString('utf8').trim() || null
    } catch {
      return null
    }
  }

  private writeCachedCalls(request: TrainerRunRequest, callsB64: string): void {
    try {
      const file = this.callCacheFile(request)
      const tmp = `${file}.${randomUUID()}.tmp`
      trainersFs.writeFileSync(tmp, Buffer.from(callsB64, 'utf8'), { mode: 0o600 })
      trainersFs.renameSync(tmp, file)
    } catch {}
  }

  private async executeJob(
    kind: Extract<CompetitionJobKind, 'trainer_student' | 'trainer_grade'>,
    envName: string,
    revision: string,
    gpuImage: boolean,
    runId: string,
    wallSeconds: number,
    memoryMb: number,
    signal?: AbortSignal,
  ): Promise<CompetitionJobStatus> {
    const jobId = randomUUID().replaceAll('-', '')
    const intent = parseCompetitionJobIntent({
      schemaVersion: 1,
      jobId,
      kind,
      environment: envName,
      revision,
      attemptId: runId,
      limits: {
        wallSeconds: Math.max(5, Math.min(300, wallSeconds)),
        memoryMb: Math.max(256, Math.min(4096, Math.round(memoryMb) + 192)),
        cpus: 1,
        pids: 128,
        tmpfsMb: 128,
        targetBytes: 16 * 1024 * 1024,
      },
    }) as CompetitionJobIntent

    const now = this.options.now ?? Date.now
    if (signal?.aborted) throw new Error('aborted')

    const onAbort = () => {
      void this.client.cancelCompetitionJob(jobId).catch(() => undefined)
    }
    signal?.addEventListener('abort', onAbort, { once: true })

    try {
      let status = await this.client.startCompetitionJob(intent)
      const limitMs = intent.limits.wallSeconds * 1000 + 60_000
      let deadline =
        now() + limitMs + (gpuImage ? (30 + COMPETITION_GPU_PULL_SECONDS_MAX) * 1000 : 0)
      let started = !gpuImage
      let collected = false

      while (!terminal(status.phase)) {
        if (signal?.aborted) throw new Error('aborted')
        if (!started && status.phase !== 'queued') {
          started = true
          deadline = now() + limitMs
        }
        if (now() > deadline) {
          await this.client.cancelCompetitionJob(jobId)
          throw new Error('Trainer broker job exceeded deadline')
        }
        if (status.phase === 'exporting') {
          await this.client.collectCompetitionJob(jobId)
          collected = true
          status = await this.client.competitionJob(jobId)
          continue
        }
        await sleep(this.options.pollMs ?? 300)
        status = await this.client.competitionJob(jobId)
      }
      if (signal?.aborted) throw new Error('aborted')
      if (status.phase === 'complete' && !collected) {
        await this.client.collectCompetitionJob(jobId)
      }
      return status
    } finally {
      signal?.removeEventListener('abort', onAbort)
      await this.client.cancelCompetitionJob(jobId).catch(() => undefined)
    }
  }

  private makeRunDirs(runId: string): {
    baseDir: string
    studentIn: string
    studentOut: string
    secretDir: string
    gradeIn: string
    gradeOut: string
  } {
    const baseDir = path.join(trainersDir, 'runs', runId)
    const studentIn = path.join(baseDir, 'student-in')
    const studentOut = path.join(baseDir, 'student-out')
    const secretDir = path.join(baseDir, 'secret')
    const gradeIn = path.join(baseDir, 'grade-in')
    const gradeOut = path.join(baseDir, 'grade-out')
    for (const d of [baseDir, studentIn, studentOut, secretDir, gradeIn, gradeOut]) {
      trainersFs.mkdirSync(d, { recursive: true })
      trainersFs.chmodSync(d, 0o700)
    }
    return { baseDir, studentIn, studentOut, secretDir, gradeIn, gradeOut }
  }

  private removeRunDir(baseDir: string): void {
    try {
      trainersFs.rmSync(baseDir, { recursive: true, force: true })
    } catch {}
  }

  private outcomeFromStatusFailure(
    status: CompetitionJobStatus,
    totalCases: number,
    timeLimitMs: number,
    memoryMb: number,
    wallMs: number,
  ): TrainerRunOutcome {
    if (status.oomKilled) {
      return {
        verdict: 'ML',
        passed: 0,
        total: totalCases,
        timeMs: null,
        memoryKb: memoryMb * 1024,
        report: { astViolation: null, cases: [] },
        systemDetail: null,
        wallMs,
      }
    }
    if (status.error === 'Wall time limit exceeded') {
      return {
        verdict: 'TL',
        passed: 0,
        total: totalCases,
        timeMs: timeLimitMs,
        memoryKb: null,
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
      systemDetail: status.error || 'Broker Pod failed without trainer output',
      wallMs,
    }
  }

  private parseParsedResult(
    parsed: Record<string, unknown>,
    totalCases: number,
    wallMs: number,
  ): TrainerRunOutcome {
    if (parsed.verdict === 'SE') {
      return {
        verdict: 'SE',
        passed: 0,
        total: totalCases,
        timeMs: null,
        memoryKb: null,
        report: { astViolation: null, cases: [] },
        systemDetail: String(parsed.systemDetail ?? 'trainer harness error'),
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

  async run(request: TrainerRunRequest): Promise<TrainerRunOutcome> {
    const started = Date.now()
    trainerBrokerHarnessDir()
    const { envName, revision, gpuImage } = this.resolveEnvMeta(request.environment, request.image)

    const hasHidden = request.mode !== 'run' && request.hiddenChecks.trim().length > 0
    const totalCases = Math.max(
      1,
      (request.setupCode?.trim() ? 1 : 0) + request.openExamples.length + (hasHidden ? 1 : 0),
    )
    const wallSeconds = Math.ceil((totalCases * request.timeLimitMs + 15_000) / 1000)

    // 1. Teacher `verify` runs in a single `trainer_grade` Pod and caches `callsB64`
    if (request.mode === 'verify') {
      const runId = randomUUID().replaceAll('-', '')
      const dirs = this.makeRunDirs(runId)
      try {
        trainersFs.writeFileSync(
          path.join(dirs.secretDir, 'job.json'),
          Buffer.from(
            JSON.stringify({
              brokerPhase: 'verify',
              mode: 'verify',
              kind: request.kind ?? 'code',
              code: request.code,
              entryName: request.entryName,
              setupCode: request.setupCode ?? '',
              referenceCode: request.referenceCode || request.code,
              starterCode: request.starterCode ?? '',
              entrantSeed: request.entrantSeed ?? 0,
              ast: request.ast,
              timeLimitMs: request.timeLimitMs,
              openExamples: request.openExamples,
              hiddenChecks: request.hiddenChecks,
            }),
            'utf8',
          ),
          { mode: 0o600 },
        )
        const status = await this.executeJob(
          'trainer_grade',
          envName,
          revision,
          gpuImage,
          runId,
          wallSeconds * 2,
          request.memoryMb,
          request.signal,
        )
        const wallMs = Date.now() - started
        const out = readBoundedJson(path.join(dirs.gradeOut, 'trainer-grade.json'))
        if (!out || status.oomKilled || status.error === 'Wall time limit exceeded') {
          return this.outcomeFromStatusFailure(
            status,
            totalCases,
            request.timeLimitMs,
            request.memoryMb,
            wallMs,
          )
        }
        if (hasHidden && typeof out.callsB64 === 'string' && out.verdict === 'OK') {
          this.writeCachedCalls(
            { ...request, referenceCode: request.referenceCode || request.code },
            out.callsB64,
          )
        }
        return this.parseParsedResult(out, totalCases, wallMs)
      } finally {
        this.removeRunDir(dirs.baseDir)
      }
    }

    // 2. Open-only run (`mode === 'run'` or `'submit'` without hidden checks): 1 `trainer_student` Pod
    if (!hasHidden) {
      const runId = randomUUID().replaceAll('-', '')
      const dirs = this.makeRunDirs(runId)
      try {
        trainersFs.writeFileSync(
          path.join(dirs.studentIn, 'job.json'),
          Buffer.from(
            JSON.stringify({
              mode: 'run',
              kind: request.kind ?? 'code',
              code: request.code,
              entryName: request.entryName,
              setupCode: request.setupCode ?? '',
              referenceCode: request.kind === 'expr' ? (request.referenceCode ?? '') : '',
              entrantSeed: request.entrantSeed ?? 0,
              ast: request.ast,
              timeLimitMs: request.timeLimitMs,
              openExamples: request.openExamples,
              callsB64: null,
            }),
            'utf8',
          ),
          { mode: 0o600 },
        )
        const status = await this.executeJob(
          'trainer_student',
          envName,
          revision,
          gpuImage,
          runId,
          wallSeconds,
          request.memoryMb,
          request.signal,
        )
        const wallMs = Date.now() - started
        const out = readBoundedJson(path.join(dirs.studentOut, 'trainer-student.json'))
        if (!out || typeof out.result !== 'object' || !out.result || status.oomKilled || status.error === 'Wall time limit exceeded') {
          return this.outcomeFromStatusFailure(
            status,
            totalCases,
            request.timeLimitMs,
            request.memoryMb,
            wallMs,
          )
        }
        return this.parseParsedResult(out.result as Record<string, unknown>, totalCases, wallMs)
      } finally {
        this.removeRunDir(dirs.baseDir)
      }
    }

    // 3. Student `submit` with hidden checks: ensure `callsB64` is prepared, run student Pod (no secrets), then grade Pod (no student code)
    let callsB64 = this.readCachedCalls(request)
    if (!callsB64) {
      const prepId = randomUUID().replaceAll('-', '')
      const prepDirs = this.makeRunDirs(prepId)
      try {
        trainersFs.writeFileSync(
          path.join(prepDirs.secretDir, 'job.json'),
          Buffer.from(
            JSON.stringify({
              brokerPhase: 'prepare',
              mode: 'verify',
              kind: request.kind ?? 'code',
              code: request.referenceCode ?? '',
              entryName: request.entryName,
              setupCode: request.setupCode ?? '',
              referenceCode: request.referenceCode ?? '',
              starterCode: '',
              entrantSeed: request.entrantSeed ?? 0,
              ast: request.ast,
              timeLimitMs: request.timeLimitMs,
              openExamples: [],
              hiddenChecks: request.hiddenChecks,
            }),
            'utf8',
          ),
          { mode: 0o600 },
        )
        await this.executeJob(
          'trainer_grade',
          envName,
          revision,
          gpuImage,
          prepId,
          wallSeconds,
          request.memoryMb,
          request.signal,
        )
        const prepOut = readBoundedJson(path.join(prepDirs.gradeOut, 'trainer-grade.json'))
        if (!prepOut || typeof prepOut.callsB64 !== 'string') {
          return {
            verdict: 'SE',
            passed: 0,
            total: totalCases,
            timeMs: null,
            memoryKb: null,
            report: { astViolation: null, cases: [] },
            systemDetail: 'Broker prepare step produced no call fixtures',
            wallMs: Date.now() - started,
          }
        }
        callsB64 = prepOut.callsB64
        this.writeCachedCalls(request, callsB64)
      } finally {
        this.removeRunDir(prepDirs.baseDir)
      }
    }

    const runId = randomUUID().replaceAll('-', '')
    const dirs = this.makeRunDirs(runId)
    try {
      trainersFs.writeFileSync(
        path.join(dirs.studentIn, 'job.json'),
        Buffer.from(
          JSON.stringify({
            mode: 'run',
            kind: request.kind ?? 'code',
            code: request.code,
            entryName: request.entryName,
            setupCode: request.setupCode ?? '',
            referenceCode: request.kind === 'expr' ? (request.referenceCode ?? '') : '',
            entrantSeed: request.entrantSeed ?? 0,
            ast: request.ast,
            timeLimitMs: request.timeLimitMs,
            openExamples: request.openExamples,
            callsB64,
          }),
          'utf8',
        ),
        { mode: 0o600 },
      )

      const studentStatus = await this.executeJob(
        'trainer_student',
        envName,
        revision,
        gpuImage,
        runId,
        wallSeconds,
        request.memoryMb,
        request.signal,
      )
      const studentJsonPath = path.join(dirs.studentOut, 'trainer-student.json')
      const studentOut = readBoundedJson(studentJsonPath)
      if (!studentOut || studentStatus.oomKilled || studentStatus.error === 'Wall time limit exceeded') {
        return this.outcomeFromStatusFailure(
          studentStatus,
          totalCases,
          request.timeLimitMs,
          request.memoryMb,
          Date.now() - started,
        )
      }
      if (studentOut.kind === 'aborted_ast' && studentOut.result && typeof studentOut.result === 'object') {
        const res = studentOut.result as Record<string, unknown>
        res.total = totalCases
        return this.parseParsedResult(res, totalCases, Date.now() - started)
      }

      // Copy student output into grade-in and run trusted grade Pod (zero student code executed)
      trainersFs.writeFileSync(
        path.join(dirs.gradeIn, 'trainer-student.json'),
        trainersFs.readFileSync(studentJsonPath) as Buffer,
        { mode: 0o600 },
      )
      trainersFs.writeFileSync(
        path.join(dirs.secretDir, 'job.json'),
        Buffer.from(
          JSON.stringify({
            brokerPhase: 'grade',
            mode: 'submit',
            kind: request.kind ?? 'code',
            entryName: request.entryName,
            setupCode: request.setupCode ?? '',
            referenceCode: request.referenceCode ?? '',
            entrantSeed: request.entrantSeed ?? 0,
            timeLimitMs: request.timeLimitMs,
            hiddenChecks: request.hiddenChecks,
          }),
          'utf8',
        ),
        { mode: 0o600 },
      )

      const gradeStatus = await this.executeJob(
        'trainer_grade',
        envName,
        revision,
        gpuImage,
        runId,
        wallSeconds,
        request.memoryMb,
        request.signal,
      )
      const wallMs = Date.now() - started
      const gradeOut = readBoundedJson(path.join(dirs.gradeOut, 'trainer-grade.json'))
      if (!gradeOut || gradeStatus.oomKilled || gradeStatus.error === 'Wall time limit exceeded') {
        return this.outcomeFromStatusFailure(
          gradeStatus,
          totalCases,
          request.timeLimitMs,
          request.memoryMb,
          wallMs,
        )
      }
      return this.parseParsedResult(gradeOut, totalCases, wallMs)
    } finally {
      this.removeRunDir(dirs.baseDir)
    }
  }

  async sweep(): Promise<number> {
    let cancelled = 0
    for (const job of await this.client.competitionJobs()) {
      if (job.kind === 'trainer_student' || job.kind === 'trainer_grade') {
        await this.client.cancelCompetitionJob(job.jobId).catch(() => undefined)
        cancelled++
      }
    }
    return cancelled
  }
}

registerTrainerRunner('broker', () => new BrokerTrainerRunner())
