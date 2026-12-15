/**
 * Trainers & Tests («Тесты и тренажёры», `/t/<slug>`):
 * shared types, pure scoring rules, instant question evaluation, static AST
 * checks, and leaderboard standings shared by server and browser.
 *
 * Design: docs/architecture/trainers.md; Paper «23 · Тесты и тренажёры».
 * Pure functions and data only — no filesystem, SQLite or Docker imports.
 */
import { slugOk } from './publish.js'
import type { BoardVisibility } from './competitions.js'

/* ---------------------------------------------------------------- lifecycle */

export type TrainerState = 'draft' | 'live' | 'finished'
export type TrainerPhase = 'draft' | 'soon' | 'open' | 'over'
export type TrainerPreset = 'check' | 'trainer'
export type TrainerRevealPolicy = 'after_solve' | 'after_close' | 'never'

export const TRAINER_PRESETS: readonly TrainerPreset[] = ['check', 'trainer']
export const TRAINER_REVEAL_POLICIES: readonly TrainerRevealPolicy[] = [
  'after_solve',
  'after_close',
  'never',
]

export type TrainerAccepting = 'open' | 'upsolving' | 'soon' | 'closed' | 'draft'

/* ------------------------------------------------------------------ limits */

export const TRAINER_LIMITS = {
  chapters: 24,
  items: 150,
  title: 140,
  blurb: 240,
  description: 4000,
  chapterTitle: 80,
  prompt: 4000,
  hint: 1200,
  explanation: 2000,
  option: 300,
  optionsMin: 2,
  optionsMax: 6,
  orderMin: 3,
  orderMax: 8,
  acceptedMax: 12,
  textAnswerMax: 140,
  codeBytes: 64 * 1024,
  openExamplesMax: 8,
  pointsMin: 1,
  pointsMax: 500,
  durationMaxMinutes: 360,
  timeLimitMinMs: 500,
  timeLimitMaxMs: 15_000,
  memoryMinMb: 128,
  memoryMaxMb: 2048,
} as const

const ID_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'

export function trainerId(prefix = '', length = 10): string {
  const bytes = new Uint8Array(length)
  globalThis.crypto.getRandomValues(bytes)
  let out = ''
  for (let i = 0; i < length; i++) out += ID_ALPHABET[bytes[i] % ID_ALPHABET.length]
  return prefix ? `${prefix}_${out}` : out
}

export const RESERVED_TRAINER_SLUGS: readonly string[] = ['t', 'new', 'api', 'admin']

export function parseTrainerSlug(raw: string): string | null {
  const value = String(raw ?? '').trim().toLowerCase()
  if (!slugOk(value) || RESERVED_TRAINER_SLUGS.includes(value)) return null
  return value
}

export function trainerPath(slug: string): string {
  return `/t/${slug}`
}

export function itemOrdinalLabel(index: number): string {
  const n = index + 1
  return n < 10 ? `0${n}` : String(n)
}

/* ----------------------------------------------------------- scoring rules */

export interface TrainerScoringRules {
  /** % of item base points deducted per wrong «Отправить» before solve (0..100). */
  wrongSubmitPenaltyPct: number
  /** Max scored «Отправить» attempts per item; null = unlimited. */
  maxSubmits: number | null
  /** Free preliminary «Запустить» runs per code item; null = unlimited free runs. */
  freeRuns: number | null
  /** % of item base points deducted per preliminary «Запустить» above `freeRuns` (0..50). */
  extraRunPenaltyPct: number
  /** % of item base points deducted when opening the item's hint before solve (0..100). */
  hintPenaltyPct: number
  /** Minimum % of base points awarded on a full solve (0..100). */
  floorPct: number
  /** Personal countdown duration in minutes from pressing «Начать»; null = untimed. */
  durationMinutes: number | null
  /** Optional linear speed bonus % (+speedBonusPct% at t=0 down to 0% at durationMinutes). */
  speedBonusPct: number
}

export const DEFAULT_SCORING_BY_PRESET: Record<TrainerPreset, TrainerScoringRules> = {
  check: {
    wrongSubmitPenaltyPct: 10,
    maxSubmits: 5,
    freeRuns: 2,
    extraRunPenaltyPct: 5,
    hintPenaltyPct: 15,
    floorPct: 40,
    durationMinutes: 20,
    speedBonusPct: 0,
  },
  trainer: {
    wrongSubmitPenaltyPct: 0,
    maxSubmits: null,
    freeRuns: null,
    extraRunPenaltyPct: 0,
    hintPenaltyPct: 0,
    floorPct: 100,
    durationMinutes: null,
    speedBonusPct: 0,
  },
}

export function sanitizeScoringRules(
  raw: Partial<TrainerScoringRules> | null | undefined,
  preset: TrainerPreset = 'trainer',
): TrainerScoringRules {
  const base = DEFAULT_SCORING_BY_PRESET[preset] ?? DEFAULT_SCORING_BY_PRESET.trainer
  const clamp = (v: unknown, lo: number, hi: number, fallback: number): number => {
    const n = typeof v === 'number' ? v : Number(v)
    if (!Number.isFinite(n)) return fallback
    return Math.min(hi, Math.max(lo, Math.round(n)))
  }
  const nullableInt = (
    v: unknown,
    lo: number,
    hi: number,
    fallback: number | null,
  ): number | null => {
    if (v === null) return null
    if (v === undefined) return fallback
    const n = typeof v === 'number' ? v : Number(v)
    if (!Number.isFinite(n) || n <= 0) return null
    return Math.min(hi, Math.max(lo, Math.round(n)))
  }
  const freeRunsVal =
    raw?.freeRuns === null
      ? null
      : raw?.freeRuns === undefined
        ? base.freeRuns
        : (() => {
            const n = Number(raw.freeRuns)
            return Number.isFinite(n) && n >= 0 ? Math.min(50, Math.round(n)) : base.freeRuns
          })()
  return {
    wrongSubmitPenaltyPct: clamp(raw?.wrongSubmitPenaltyPct, 0, 100, base.wrongSubmitPenaltyPct),
    maxSubmits: nullableInt(raw?.maxSubmits, 1, 100, base.maxSubmits),
    freeRuns: freeRunsVal,
    extraRunPenaltyPct: clamp(raw?.extraRunPenaltyPct, 0, 50, base.extraRunPenaltyPct),
    hintPenaltyPct: clamp(raw?.hintPenaltyPct, 0, 100, base.hintPenaltyPct),
    floorPct: clamp(raw?.floorPct, 0, 100, base.floorPct),
    durationMinutes: nullableInt(
      raw?.durationMinutes,
      1,
      TRAINER_LIMITS.durationMaxMinutes,
      base.durationMinutes,
    ),
    speedBonusPct: clamp(raw?.speedBonusPct, 0, 50, base.speedBonusPct),
  }
}

/* --------------------------------------------------------- trainer & items */

export interface TrainerChapter {
  id: string
  title: string
}

export interface Trainer {
  id: string
  slug: string
  title: string
  blurb: string
  description: string
  preset: TrainerPreset
  state: TrainerState
  environment: string
  chapters: TrainerChapter[]
  scoring: TrainerScoringRules
  startsAt: number | null
  endsAt: number | null
  upsolving: boolean
  boardVisibility: BoardVisibility
  revealPolicy: TrainerRevealPolicy
  courseId: string | null
  createdBy: string | null
  hiddenAt: number | null
  revision: number
  createdAt: number
  updatedAt: number
}

export type TrainerPublic = Omit<Trainer, 'createdBy' | 'courseId' | 'hiddenAt'>

export function publicTrainer(t: Trainer): TrainerPublic {
  const { createdBy: _c, courseId: _k, hiddenAt: _h, ...rest } = t
  return rest
}

export function trainerShownToParticipants(t: Pick<Trainer, 'state' | 'hiddenAt'>): boolean {
  return t.state !== 'draft' && (t.hiddenAt ?? null) === null
}

export function trainerPhase(
  t: Pick<Trainer, 'state' | 'startsAt' | 'endsAt'>,
  now = Date.now(),
): TrainerPhase {
  if (t.state === 'draft') return 'draft'
  if (t.state === 'finished') return 'over'
  if (t.startsAt !== null && now < t.startsAt) return 'soon'
  if (t.endsAt !== null && now >= t.endsAt) return 'over'
  return 'open'
}

export function trainerAccepting(
  t: Pick<Trainer, 'state' | 'startsAt' | 'endsAt' | 'upsolving'>,
  now = Date.now(),
): TrainerAccepting {
  const phase = trainerPhase(t, now)
  if (phase === 'draft') return 'draft'
  if (phase === 'soon') return 'soon'
  if (phase === 'open') return 'open'
  return t.upsolving ? 'upsolving' : 'closed'
}

/* -------------------------------------------------------------- item kinds */

export type TrainerItemKind =
  | 'code'
  | 'expr'
  | 'single'
  | 'multiple'
  | 'number'
  | 'text'
  | 'order'

export const TRAINER_ITEM_KINDS: readonly TrainerItemKind[] = [
  'code',
  'expr',
  'single',
  'multiple',
  'number',
  'text',
  'order',
]

export function isExecutableItemKind(kind: TrainerItemKind): kind is 'code' | 'expr' {
  return kind === 'code' || kind === 'expr'
}

export function defaultMaxSubmitsForKind(
  kind: TrainerItemKind,
  preset: TrainerPreset,
): number | null {
  if (preset !== 'check') return null
  switch (kind) {
    case 'single':
      return 1
    case 'multiple':
      return 2
    case 'number':
    case 'text':
    case 'order':
      return 3
    case 'code':
    case 'expr':
      return null
  }
}

export type TrainerDifficulty = 1 | 2 | 3

export interface TrainerMediaTable {
  caption: string
  headers: string[]
  rows: string[][]
}

export type TrainerItemMedia =
  | { kind: 'code'; language: 'python' | 'sql' | 'text'; text: string }
  | { kind: 'table'; table: TrainerMediaTable }
  | { kind: 'tables'; left: TrainerMediaTable; right: TrainerMediaTable }
  | { kind: 'formula'; tex: string }

export interface TrainerAstRules {
  forbidLoops: boolean
  forbidComprehensions: boolean
  forbidImports: string[]
  maxStatements: number | null
}

export const DEFAULT_AST_RULES: TrainerAstRules = {
  forbidLoops: false,
  forbidComprehensions: false,
  forbidImports: [],
  maxStatements: null,
}

export interface TrainerOpenExample {
  id: string
  label: string
  /** Open Python snippet run against participant code on «Запустить» and «Отправить». */
  code: string
}

export interface TrainerOption {
  id: string
  text: string
}

export interface TrainerItemConfig {
  /* ---- Python `code` & `expr` fields ---- */
  entryName: string
  /** For `expr`: visible Python fixture preparing input variables (e.g. `df = pd.DataFrame(...)`). */
  setupCode: string
  starterCode: string
  timeLimitMs: number
  memoryMb: number
  ast: TrainerAstRules
  openExamples: TrainerOpenExample[]
  /* ---- Question fields (`single`, `multiple`, `order`) ---- */
  options: TrainerOption[]
  partialCredit: boolean
  /* ---- `number` hint ---- */
  unit: string
}

export const DEFAULT_ITEM_CONFIG: TrainerItemConfig = {
  entryName: 'solve',
  setupCode: '',
  starterCode: 'import numpy as np\n\ndef solve(x):\n    return x\n',
  timeLimitMs: 3000,
  memoryMb: 512,
  ast: { ...DEFAULT_AST_RULES },
  openExamples: [],
  options: [],
  partialCredit: false,
  unit: '',
}

/**
 * Secret grading data — stored in `trainer_items.secret_json` and NEVER exposed
 * in `trainers-entrant.ts` or any participant route.
 */
export interface TrainerItemSecret {
  /** `code`: verified teacher solution. */
  referenceCode: string
  /** `code`: hidden Python unit checks executed as root in `/secret`. */
  hiddenChecks: string
  /** `single` / `multiple`: right option ids; `order`: option ids in exact right order. */
  correct: string[]
  /** `number`: expected numeric value & symmetric tolerance. */
  number: { value: number; tolerance: number }
  /** `text`: normalized accepted string variants. */
  accepted: string[]
}

export const DEFAULT_ITEM_SECRET: TrainerItemSecret = {
  referenceCode: '',
  hiddenChecks: '',
  correct: [],
  number: { value: 0, tolerance: 0 },
  accepted: [],
}

export interface TrainerItem {
  id: string
  trainerId: string
  chapterId: string | null
  position: number
  kind: TrainerItemKind
  title: string
  difficulty: TrainerDifficulty
  points: number
  /** Per-item override; null inherits `trainer.scoring.maxSubmits`. */
  maxSubmits: number | null
  prompt: string
  media: TrainerItemMedia | null
  config: TrainerItemConfig
  hint: string
  explanation: string
  verifiedRevision: number | null
  itemRevision: number
  createdAt: number
  updatedAt: number
}

/* ---------------------------------------------------- previews & verdicts */

export type TrainerAttemptKind = 'run' | 'submit' | 'verify'
export type TrainerJudgeState = 'queued' | 'running' | 'done'

/**
 * Verdicts:
 * - `OK`: solved (100% of potential points)
 * - `PARTIAL`: partial credit on `multiple`/`order`
 * - `WA`: wrong answer / assertion failed (counts as wrong submit)
 * - `RE` / `TL` / `ML`: runtime error / timeout / OOM (counts as wrong submit on `submit`)
 * - `STYLE`: AST rule violation (e.g. `for`/`while` when `forbidLoops: true`) — FREE, 0 penalty!
 * - `CE`: Python syntax error — FREE, 0 penalty!
 * - `SE`: sandbox/system error — FREE, 0 penalty!
 */
export type TrainerVerdict = 'OK' | 'PARTIAL' | 'WA' | 'STYLE' | 'CE' | 'RE' | 'TL' | 'ML' | 'SE'

export function verdictCostsSubmit(verdict: TrainerVerdict | null): boolean {
  if (!verdict) return false
  return verdict === 'WA' || verdict === 'PARTIAL' || verdict === 'RE' || verdict === 'TL' || verdict === 'ML'
}

export type TrainerDataPreview =
  | {
      kind: 'ndarray'
      shape: number[]
      dtype: string
      rows: string[][]
      summary: string
      truncated: boolean
    }
  | {
      kind: 'dataframe'
      shape: [number, number]
      columns: { name: string; dtype: string }[]
      index: string[]
      rows: string[][]
      truncated: boolean
    }
  | {
      kind: 'series'
      length: number
      name: string
      dtype: string
      index: string[]
      values: string[]
      truncated: boolean
    }
  | {
      kind: 'value'
      typeName: string
      repr: string
    }

export interface TrainerAstViolation {
  rule: 'loop' | 'comprehension' | 'import' | 'statements' | 'syntax' | 'starter_passes'
  line: number | null
  construct: string
  message: string
}

export interface TrainerCaseReport {
  ordinal: number
  label: string
  open: boolean
  passed: boolean
  timeMs: number | null
  stdout: string
  inputPreview?: TrainerDataPreview | null
  preview: TrainerDataPreview | null
  expectedPreview?: TrainerDataPreview | null
  error: string | null
}

export interface TrainerRunReport {
  astViolation: TrainerAstViolation | null
  cases: TrainerCaseReport[]
}

/* ------------------------------------------- pure scoring & potential calc */

export interface ItemPointsInput {
  basePoints: number
  rules: TrainerScoringRules
  wrongSubmits: number
  runsUsed: number
  hintOpened: boolean
  /** 0..1 share for partial credit questions (default 1). */
  share?: number
  /** Remaining fraction of personal timer in [0, 1] for speed bonus (default 0). */
  timerRemainingRatio?: number
}

export interface ItemPointsBreakdown {
  basePoints: number
  potentialPoints: number
  wrongDeductPoints: number
  runDeductPoints: number
  hintDeductPoints: number
  extraRunsUsed: number
  freeRunsLeft: number | null
  floorPoints: number
  speedBonusPoints: number
}

/**
 * Computes both the live pre-submit badge («Сейчас решение даст 18 из 20 б.»)
 * and the exact score awarded when a submission succeeds.
 */
export function computeItemPoints(input: ItemPointsInput): ItemPointsBreakdown {
  const B = Math.max(1, Math.round(input.basePoints))
  const rules = input.rules
  const W = Math.max(0, Math.floor(input.wrongSubmits))
  const R = Math.max(0, Math.floor(input.runsUsed))
  const H = input.hintOpened ? 1 : 0

  const extraRunsUsed =
    rules.freeRuns === null ? 0 : Math.max(0, R - Math.max(0, Math.floor(rules.freeRuns)))
  const freeRunsLeft =
    rules.freeRuns === null ? null : Math.max(0, Math.floor(rules.freeRuns) - R)

  const wrongShare = (rules.wrongSubmitPenaltyPct / 100) * W
  const runShare = (rules.extraRunPenaltyPct / 100) * extraRunsUsed
  const hintShare = (rules.hintPenaltyPct / 100) * H

  const floorPoints = Math.max(0, Math.round((B * rules.floorPct) / 100))
  const rawAfterWrong = Math.round(B * (1 - wrongShare))
  const wrongDeductPoints = Math.max(0, B - rawAfterWrong)
  const rawAfterRuns = Math.round(B * (1 - wrongShare - runShare))
  const runDeductPoints = Math.max(0, rawAfterWrong - rawAfterRuns)
  const rawAfterHint = Math.round(B * (1 - wrongShare - runShare - hintShare))
  const hintDeductPoints = Math.max(0, rawAfterRuns - rawAfterHint)

  const clampedFull = Math.max(floorPoints, Math.min(B, rawAfterHint))
  const share = input.share === undefined ? 1 : Math.max(0, Math.min(1, input.share))

  const ratio =
    input.timerRemainingRatio === undefined
      ? 0
      : Math.max(0, Math.min(1, input.timerRemainingRatio))
  const speedBonusPoints =
    share >= 1 && rules.speedBonusPct > 0
      ? Math.round(B * (rules.speedBonusPct / 100) * ratio)
      : 0

  const potentialPoints =
    share <= 0
      ? 0
      : share >= 1
        ? clampedFull + speedBonusPoints
        : Math.max(1, Math.round(clampedFull * share))

  return {
    basePoints: B,
    potentialPoints,
    wrongDeductPoints,
    runDeductPoints,
    hintDeductPoints,
    extraRunsUsed,
    freeRunsLeft,
    floorPoints,
    speedBonusPoints,
  }
}

export function effectiveMaxSubmits(
  item: Pick<TrainerItem, 'maxSubmits'> & { kind?: TrainerItemKind },
  rules: Pick<TrainerScoringRules, 'maxSubmits'>,
  preset?: TrainerPreset,
): number | null {
  if (item.maxSubmits !== null && item.maxSubmits > 0) return item.maxSubmits
  if (preset === 'check' && item.kind) {
    const kindCap = defaultMaxSubmitsForKind(item.kind, 'check')
    if (kindCap !== null) {
      return rules.maxSubmits !== null && rules.maxSubmits > 0
        ? Math.min(kindCap, rules.maxSubmits)
        : kindCap
    }
  }
  if (rules.maxSubmits !== null && rules.maxSubmits > 0) return rules.maxSubmits
  return null
}

/* ------------------------------------------ instant question answer grader */

export type TrainerQuestionAnswer =
  | { kind: 'single'; option: string }
  | { kind: 'multiple'; options: string[] }
  | { kind: 'number'; value: number }
  | { kind: 'text'; value: string }
  | { kind: 'order'; items: string[] }

export function normalizeTrainerText(raw: string): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ')
}

export function gradeQuestionAnswer(
  item: Pick<TrainerItem, 'kind' | 'config'>,
  secret: TrainerItemSecret,
  answer: TrainerQuestionAnswer,
): { verdict: 'OK' | 'PARTIAL' | 'WA'; share: number } {
  if (item.kind !== answer.kind) return { verdict: 'WA', share: 0 }

  switch (answer.kind) {
    case 'single': {
      const ok = secret.correct.length > 0 && secret.correct[0] === answer.option
      return { verdict: ok ? 'OK' : 'WA', share: ok ? 1 : 0 }
    }
    case 'multiple': {
      const right = new Set(secret.correct)
      if (right.size === 0) return { verdict: 'WA', share: 0 }
      const picked = new Set(answer.options)
      let hits = 0
      let wrong = 0
      for (const id of picked) {
        if (right.has(id)) hits++
        else wrong++
      }
      if (hits === right.size && wrong === 0) return { verdict: 'OK', share: 1 }
      if (!item.config.partialCredit) return { verdict: 'WA', share: 0 }
      const share = Math.max(0, (hits - wrong) / right.size)
      return share > 0 ? { verdict: 'PARTIAL', share } : { verdict: 'WA', share: 0 }
    }
    case 'number': {
      if (!Number.isFinite(answer.value)) return { verdict: 'WA', share: 0 }
      const tol = Math.max(0, secret.number.tolerance || 0)
      const ok = Math.abs(answer.value - secret.number.value) <= tol + 1e-12
      return { verdict: ok ? 'OK' : 'WA', share: ok ? 1 : 0 }
    }
    case 'text': {
      const got = normalizeTrainerText(answer.value)
      if (!got) return { verdict: 'WA', share: 0 }
      const ok = secret.accepted.some((variant) => normalizeTrainerText(variant) === got)
      return { verdict: ok ? 'OK' : 'WA', share: ok ? 1 : 0 }
    }
    case 'order': {
      const expected = secret.correct
      if (expected.length === 0 || answer.items.length !== expected.length) {
        return { verdict: 'WA', share: 0 }
      }
      let inPlace = 0
      for (let i = 0; i < expected.length; i++) {
        if (answer.items[i] === expected[i]) inPlace++
      }
      if (inPlace === expected.length) return { verdict: 'OK', share: 1 }
      if (!item.config.partialCredit) return { verdict: 'WA', share: 0 }
      const share = inPlace / expected.length
      return share >= 0.5 ? { verdict: 'PARTIAL', share } : { verdict: 'WA', share: 0 }
    }
  }
}

/* -------------------------- static Python AST guard (zero code execution!) */

/**
 * Pure static lexer/scanner over Python source for instant UI feedback & test
 * stand verification without executing a single byte of Python. Real Docker
 * runs also enforce `ast.parse()` inside `trainer_harness.py`.
 */
export function checkPythonStaticAst(
  code: string,
  rules: TrainerAstRules,
  kind: 'code' | 'expr' = 'code',
): TrainerAstViolation | null {
  const rawCode = String(code ?? '')
  if (kind === 'expr') {
    const trimmedExpr = rawCode.trim()
    if (!trimmedExpr) {
      return {
        rule: 'syntax',
        line: 1,
        construct: 'empty',
        message: 'Введите однострочное Python-выражение.',
      }
    }
    if (/^(?:def|class|import|from|return|raise|while|for|try|with|del|pass|assert)\b/.test(trimmedExpr)) {
      return {
        rule: 'syntax',
        line: 1,
        construct: 'statement',
        message: 'В задании-выражении ожидается одно выражение (без def, import, return и присваиваний).',
      }
    }
  }
  const lines = rawCode.split(/\r?\n/)
  let tripleQuote: '"""' | "'''" | null = null

  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx]
    const lineNo = idx + 1
    let stripped = ''
    let i = 0

    while (i < rawLine.length) {
      if (tripleQuote) {
        const closeAt = rawLine.indexOf(tripleQuote, i)
        if (closeAt === -1) {
          i = rawLine.length
          break
        }
        tripleQuote = null
        i = closeAt + 3
        stripped += ' "" '
        continue
      }
      const ch = rawLine[i]
      if (ch === '#') break
      if (rawLine.startsWith('"""', i) || rawLine.startsWith("'''", i)) {
        const q = rawLine.slice(i, i + 3) as '"""' | "'''"
        const closeAt = rawLine.indexOf(q, i + 3)
        if (closeAt === -1) {
          tripleQuote = q
          break
        }
        i = closeAt + 3
        stripped += ' "" '
        continue
      }
      if (ch === '"' || ch === "'") {
        let j = i + 1
        while (j < rawLine.length) {
          if (rawLine[j] === '\\') {
            j += 2
            continue
          }
          if (rawLine[j] === ch) {
            j++
            break
          }
          j++
        }
        i = j
        stripped += ' "" '
        continue
      }
      stripped += ch
      i++
    }

    const trimmed = stripped.trim()
    if (!trimmed) continue

    if (rules.forbidLoops) {
      if (/^(?:async\s+)?for\b/.test(trimmed)) {
        return {
          rule: 'loop',
          line: lineNo,
          construct: 'for',
          message: `Цикл for в строке ${lineNo} запрещён правилами задачи — используйте векторизацию.`,
        }
      }
      if (/^while\b/.test(trimmed)) {
        return {
          rule: 'loop',
          line: lineNo,
          construct: 'while',
          message: `Цикл while в строке ${lineNo} запрещён правилами задачи — используйте векторизацию.`,
        }
      }
    }

    if (rules.forbidComprehensions) {
      if (/[\[\{][^\]\}]*\bfor\s+[A-Za-z_][A-Za-z0-9_,\s]*\bin\b/.test(trimmed)) {
        return {
          rule: 'comprehension',
          line: lineNo,
          construct: 'comprehension',
          message: `Генератор коллекции (comprehension) в строке ${lineNo} запрещён — используйте операции над массивами.`,
        }
      }
    }

    if (rules.forbidImports.length > 0) {
      const impMatch =
        trimmed.match(/^import\s+([A-Za-z0-9_.,\s]+)/) ??
        trimmed.match(/^from\s+([A-Za-z0-9_.]+)\s+import\b/)
      if (impMatch) {
        const imported = impMatch[1]
          .split(',')
          .map((part) => part.trim().split(/\s+as\s+/)[0]?.trim() ?? '')
          .filter(Boolean)
        for (const mod of imported) {
          for (const banned of rules.forbidImports) {
            const clean = banned.trim()
            if (clean && (mod === clean || mod.startsWith(`${clean}.`))) {
              return {
                rule: 'import',
                line: lineNo,
                construct: clean,
                message: `Импорт ${clean} в строке ${lineNo} запрещён правилами задачи.`,
              }
            }
          }
        }
      }
    }
  }

  return null
}

/* ------------------------------------------- validation & readiness gates */

export function validateTrainerItem(
  item: Pick<TrainerItem, 'kind' | 'title' | 'prompt' | 'points' | 'config'>,
  secret: TrainerItemSecret,
): string[] {
  const issues: string[] = []
  if (!item.title.trim()) issues.push('Укажите название задания')
  if (!item.prompt.trim()) issues.push('Заполните условие задания')
  if (
    !Number.isInteger(item.points) ||
    item.points < TRAINER_LIMITS.pointsMin ||
    item.points > TRAINER_LIMITS.pointsMax
  ) {
    issues.push(`Баллы должны быть от ${TRAINER_LIMITS.pointsMin} до ${TRAINER_LIMITS.pointsMax}`)
  }

  switch (item.kind) {
    case 'code': {
      if (!item.config.starterCode.trim()) issues.push('Добавьте стартовый код для участника')
      if (!secret.referenceCode.trim()) issues.push('Добавьте эталонное решение преподавателя')
      if (item.config.openExamples.length === 0 && !secret.hiddenChecks.trim()) {
        issues.push('Добавьте хотя бы один открытый пример или скрытую assert-проверку')
      }
      const astErr = checkPythonStaticAst(secret.referenceCode, item.config.ast, 'code')
      if (astErr) issues.push(`Эталон нарушает правила AST: ${astErr.message}`)
      break
    }
    case 'expr': {
      if (!item.config.setupCode.trim() && item.config.openExamples.length === 0) {
        issues.push('Добавьте входную фикстуру данных (setupCode)')
      }
      if (!item.config.starterCode.trim()) issues.push('Добавьте стартовое выражение для участника')
      if (!secret.referenceCode.trim()) issues.push('Добавьте эталонное выражение преподавателя')
      const astErr = checkPythonStaticAst(secret.referenceCode, item.config.ast, 'expr')
      if (astErr) issues.push(`Эталонное выражение нарушает правила AST: ${astErr.message}`)
      break
    }
    case 'single': {
      if (
        item.config.options.length < TRAINER_LIMITS.optionsMin ||
        item.config.options.length > TRAINER_LIMITS.optionsMax
      ) {
        issues.push('В вопросе с одним ответом нужно от 2 до 6 вариантов')
      }
      if (item.config.options.some((o) => !o.text.trim())) {
        issues.push('Заполните текст всех вариантов ответа')
      }
      const ids = new Set(item.config.options.map((o) => o.id))
      if (secret.correct.length !== 1 || !ids.has(secret.correct[0])) {
        issues.push('Отметьте один верный вариант ответа')
      }
      break
    }
    case 'multiple': {
      if (
        item.config.options.length < TRAINER_LIMITS.optionsMin ||
        item.config.options.length > TRAINER_LIMITS.optionsMax
      ) {
        issues.push('В вопросе с несколькими ответами нужно от 2 до 6 вариантов')
      }
      if (item.config.options.some((o) => !o.text.trim())) {
        issues.push('Заполните текст всех вариантов ответа')
      }
      const ids = new Set(item.config.options.map((o) => o.id))
      if (secret.correct.length < 1 || secret.correct.some((id) => !ids.has(id))) {
        issues.push('Отметьте хотя бы один верный вариант ответа')
      }
      break
    }
    case 'number': {
      if (!Number.isFinite(secret.number.value)) issues.push('Укажите верный числовой ответ')
      if (!Number.isFinite(secret.number.tolerance) || secret.number.tolerance < 0) {
        issues.push('Допуск числа не может быть отрицательным')
      }
      break
    }
    case 'text': {
      const valid = secret.accepted.filter((s) => normalizeTrainerText(s).length > 0)
      if (valid.length === 0) issues.push('Укажите хотя бы один принимаемый вариант ответа')
      break
    }
    case 'order': {
      if (
        item.config.options.length < TRAINER_LIMITS.orderMin ||
        item.config.options.length > TRAINER_LIMITS.orderMax
      ) {
        issues.push('В задании на порядок нужно от 3 до 8 шагов')
      }
      if (item.config.options.some((o) => !o.text.trim())) {
        issues.push('Заполните текст всех шагов')
      }
      break
    }
  }
  return issues
}

/* ------------------------------------------- standings & distinct places */

export interface TrainerStandingCell {
  itemId: string
  solved: boolean
  earnedPoints: number
  wrongSubmits: number
  runsUsed: number
  extraRunsUsed: number
  hintOpened: boolean
  pending: boolean
}

export interface TrainerStandingInput {
  entrantId: string
  name: string
  joinedAt: number
  startedAt: number | null
  finishedAt: number | null
  totalPoints: number
  solvedCount: number
  effectiveTimeMs: number
  wrongSubmits: number
  runsUsed: number
  penaltyCount: number
  lastSolvedAt: number | null
  cells: TrainerStandingCell[]
}

export interface TrainerStandingRow extends TrainerStandingInput {
  place: number
}

/**
 * Distinct places (`1, 2, 3...`):
 * 1. `totalPoints` descending
 * 2. `solvedCount` descending
 * 3. `effectiveTimeMs` ascending
 * 4. `penaltyCount` (wrong submits + extra runs) ascending
 * 5. `lastSolvedAt` ascending (nulls last), then `joinedAt`, then `entrantId`
 */
export function computeTrainerStandings(rows: readonly TrainerStandingInput[]): TrainerStandingRow[] {
  const sorted = [...rows].sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints
    if (b.solvedCount !== a.solvedCount) return b.solvedCount - a.solvedCount
    if (a.effectiveTimeMs !== b.effectiveTimeMs) return a.effectiveTimeMs - b.effectiveTimeMs
    if (a.penaltyCount !== b.penaltyCount) return a.penaltyCount - b.penaltyCount
    const aLast = a.lastSolvedAt ?? Number.MAX_SAFE_INTEGER
    const bLast = b.lastSolvedAt ?? Number.MAX_SAFE_INTEGER
    if (aLast !== bLast) return aLast - bLast
    if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt
    return a.entrantId.localeCompare(b.entrantId)
  })
  return sorted.map((row, index) => ({
    ...row,
    place: index + 1,
  }))
}

/** Deterministic per-entrant shuffle for `order` items so network JSON never leaks the answer order. */
export function shuffleOptionsForEntrant<T extends { id: string }>(
  options: readonly T[],
  seedKey: string,
): T[] {
  if (options.length <= 1) return [...options]
  let h = 2166136261 >>> 0
  for (let i = 0; i < seedKey.length; i++) {
    h ^= seedKey.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  const next = (): number => {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    return (h >>> 0) / 4294967296
  }
  const out = [...options]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  // Ensure at least one element moved when length >= 2 so we don't hand back the sorted answer by luck
  if (out.every((item, idx) => item.id === options[idx].id)) {
    ;[out[0], out[1]] = [out[1], out[0]]
  }
  return out
}
