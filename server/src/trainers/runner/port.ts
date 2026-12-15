/**
 * Python unit-check runner contract for Trainers & Tests.
 *
 * Three backends behind one port:
 * - `docker` (`docker-runner.ts`): warm Zygote container pool + disposable fallback
 *   in `--network none --read-only` `colloq-kernel:<environment>` containers.
 * - `broker` (`broker-runner.ts`): Kubernetes runtime broker execution splitting
 *   untrusted student pods (`trainer_student`, zero `/secret` mount) from trusted
 *   grading pods (`trainer_grade`, zero student code execution).
 * - `test` (`fake-runner.ts`): deterministic stand-in for `KERNEL_BACKEND=test`
 *   that enforces static AST rules and parses `# trainer: …` directives without
 *   executing untrusted code on the host.
 */
import type {
  TrainerAstRules,
  TrainerOpenExample,
  TrainerRunReport,
  TrainerVerdict,
} from '@shared/trainers'

export type TrainerRunnerBackend = 'docker' | 'broker' | 'test'

export interface TrainerRunRequest {
  attemptId: string
  container: string
  environment?: string
  image: string
  mode: 'run' | 'submit' | 'verify'
  kind?: 'code' | 'expr'
  code: string
  entryName: string
  setupCode?: string
  referenceCode?: string
  starterCode?: string
  entrantSeed?: number
  ast: TrainerAstRules
  openExamples: TrainerOpenExample[]
  /** Empty on `'run'`; populated on `'submit'` and `'verify'`. */
  hiddenChecks: string
  timeLimitMs: number
  memoryMb: number
  signal?: AbortSignal
}

export interface TrainerRunOutcome {
  verdict: TrainerVerdict
  passed: number
  total: number
  timeMs: number | null
  memoryKb: number | null
  report: TrainerRunReport
  systemDetail: string | null
  wallMs: number
}

export interface TrainerRunner {
  readonly backend: TrainerRunnerBackend
  resolveImage(image: string): Promise<string>
  run(request: TrainerRunRequest): Promise<TrainerRunOutcome>
  sweep(): Promise<number>
  shutdown?(): Promise<void>
}

const factories = new Map<TrainerRunnerBackend, () => TrainerRunner>()
let chosen: TrainerRunner | null = null
let standIn: TrainerRunner | null = null

export function registerTrainerRunner(
  kind: TrainerRunnerBackend,
  factory: () => TrainerRunner,
): void {
  factories.set(kind, factory)
}

export function useTrainerRunner(runner: TrainerRunner | null): void {
  standIn = runner
}

export function trainerRunner(kind: TrainerRunnerBackend): TrainerRunner | null {
  if (standIn) return standIn
  if (chosen && chosen.backend === kind) return chosen
  const factory = factories.get(kind)
  if (!factory) return null
  chosen = factory()
  return chosen
}

export function forgetTrainerRunner(): void {
  chosen = null
}
