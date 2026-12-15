/**
 * SQLite store for Trainers & Tests («Тесты и тренажёры»).
 *
 * Manages trainer & item CRUD, reference verification status, entrant join &
 * personal timers, instant question grading, queued Python `run`/`submit`/`verify`
 * attempts, score locking, standings, gradebook statistics, and cross-module
 * entrant cleanup.
 */
import { db } from '../db.js'
import './schema.js'
import '../contests/schema.js'
import { BOOT, createEntrant, getEntrant, renameEntrant } from '../competitions/store.js'
import {
  entrantNameKey,
  maskEntrantName,
  type BoardVisibility,
  type Entrant,
  type MintedEntrant,
} from '@shared/competitions'
import { suggestSlug } from '@shared/publish'
import {
  DEFAULT_AST_RULES,
  DEFAULT_ITEM_CONFIG,
  DEFAULT_ITEM_SECRET,
  DEFAULT_SCORING_BY_PRESET,
  TRAINER_ITEM_KINDS,
  TRAINER_LIMITS,
  TRAINER_PRESETS,
  TRAINER_REVEAL_POLICIES,
  computeItemPoints,
  computeTrainerStandings,
  defaultMaxSubmitsForKind,
  effectiveMaxSubmits,
  gradeQuestionAnswer,
  isExecutableItemKind,
  itemOrdinalLabel,
  parseTrainerSlug,
  publicTrainer,
  sanitizeScoringRules,
  shuffleOptionsForEntrant,
  trainerAccepting,
  trainerId,
  trainerPhase,
  trainerShownToParticipants,
  validateTrainerItem,
  verdictCostsSubmit,
  type Trainer,
  type TrainerAttemptKind,
  type TrainerChapter,
  type TrainerDifficulty,
  type TrainerItem,
  type TrainerItemConfig,
  type TrainerItemKind,
  type TrainerItemMedia,
  type TrainerItemSecret,
  type TrainerJudgeState,
  type TrainerPreset,
  type TrainerQuestionAnswer,
  type TrainerRevealPolicy,
  type TrainerRunReport,
  type TrainerScoringRules,
  type TrainerStandingCell,
  type TrainerStandingInput,
  type TrainerState,
  type TrainerVerdict,
} from '@shared/trainers'
import type {
  AdminTrainerAttemptRow,
  AdminTrainerGradebook,
  AdminTrainerGradebookRow,
  AdminTrainerItemAccuracy,
  AdminTrainerItemView,
  TrainerItemPatch,
  TrainerPatch,
  TrainerReferenceStatus,
} from '@shared/trainers-api'
import type {
  EntrantTrainerAttempt,
  EntrantTrainerBoard,
  EntrantTrainerItemDetail,
  EntrantTrainerItemMine,
  EntrantTrainerItemSummary,
  EntrantTrainerRow,
  EntrantTrainerSessionMine,
  EntrantTrainerView,
} from '@shared/trainers-entrant'
import type { TrainerRunOutcome } from './runner/port.js'
import { noteTrainer } from './events.js'
import type { ImportedTrainerSpec } from './ipynb-import.js'

/* -------------------------------------------------------------------- rows */

interface TrainerRow {
  id: string
  slug: string
  title: string
  blurb: string
  description: string
  preset: string
  state: string
  environment: string
  chapters_json: string
  scoring_json: string
  starts_at: number | null
  ends_at: number | null
  upsolving: number
  board_visibility: string
  reveal_policy: string
  course_id: string | null
  created_by: string | null
  hidden_at: number | null
  revision: number
  created_at: number
  updated_at: number
}

interface TrainerItemRow {
  id: string
  trainer_id: string
  chapter_id: string | null
  position: number
  kind: string
  title: string
  difficulty: number
  points: number
  max_submits: number | null
  prompt: string
  media_json: string | null
  config_json: string
  secret_json: string
  hint: string
  explanation: string
  verified_revision: number | null
  item_revision: number
  created_at: number
  updated_at: number
}

interface TrainerSessionRow {
  trainer_id: string
  entrant_id: string
  name_key: string
  joined_at: number
  started_at: number | null
  finished_at: number | null
  extra_minutes: number
  total_points: number
  solved_count: number
  effective_time_ms: number
  penalty_count: number
  last_solved_at: number | null
}

interface TrainerItemStateRow {
  trainer_id: string
  item_id: string
  entrant_id: string
  solved: number
  earned_points: number
  wrong_submits: number
  runs_used: number
  hint_opened: number
  draft_code: string | null
  last_answer_json: string | null
  first_opened_at: number | null
  solved_at: number | null
  practice_started_at?: number | null
  last_solve_ms?: number | null
  best_solve_ms?: number | null
  previous_solve_ms?: number | null
  practice_count?: number
  solved_first_try?: number
}

const MAX_ACTIVE_ITEM_SOLVE_MS = 30 * 60_000

export interface TrainerAttemptRow {
  id: string
  trainer_id: string
  item_id: string
  entrant_id: string | null
  kind: string
  number: number
  answer_json: string | null
  code: string | null
  state: string
  verdict: string | null
  passed: number | null
  total: number | null
  points_delta: number | null
  time_ms: number | null
  memory_kb: number | null
  report_json: string | null
  system_detail: string | null
  created_at: number
  judged_at: number | null
  boot: string | null
}

function safeJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function rowToTrainer(row: TrainerRow): Trainer {
  const preset: TrainerPreset = row.preset === 'check' ? 'check' : 'trainer'
  const chapters = safeJson<TrainerChapter[]>(row.chapters_json, [])
  const scoring = sanitizeScoringRules(safeJson<Partial<TrainerScoringRules>>(row.scoring_json, {}), preset)
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    blurb: row.blurb,
    description: row.description,
    preset,
    state: (row.state === 'live' || row.state === 'finished' ? row.state : 'draft') as TrainerState,
    environment: row.environment || 'base',
    chapters: Array.isArray(chapters) ? chapters : [],
    scoring,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    upsolving: row.upsolving === 1,
    boardVisibility: (
      row.board_visibility === 'entrants' ? 'entrants' : 'public'
    ) as BoardVisibility,
    revealPolicy: (
      TRAINER_REVEAL_POLICIES.includes(row.reveal_policy as TrainerRevealPolicy)
        ? row.reveal_policy
        : 'after_solve'
    ) as TrainerRevealPolicy,
    courseId: row.course_id,
    createdBy: row.created_by,
    hiddenAt: row.hidden_at,
    revision: row.revision,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function rowToItem(row: TrainerItemRow): { item: TrainerItem; secret: TrainerItemSecret } {
  const rawCfg = safeJson<Partial<TrainerItemConfig>>(row.config_json, {})
  const config: TrainerItemConfig = {
    ...DEFAULT_ITEM_CONFIG,
    ...rawCfg,
    ast: { ...DEFAULT_AST_RULES, ...(rawCfg.ast ?? {}) },
    openExamples: Array.isArray(rawCfg.openExamples) ? rawCfg.openExamples : [],
    options: Array.isArray(rawCfg.options) ? rawCfg.options : [],
  }
  const rawSec = safeJson<Partial<TrainerItemSecret>>(row.secret_json, {})
  const secret: TrainerItemSecret = {
    ...DEFAULT_ITEM_SECRET,
    ...rawSec,
    correct: Array.isArray(rawSec.correct) ? rawSec.correct : [],
    accepted: Array.isArray(rawSec.accepted) ? rawSec.accepted : [],
    number:
      rawSec.number && typeof rawSec.number === 'object'
        ? {
            value: Number(rawSec.number.value ?? 0),
            tolerance: Math.max(0, Number(rawSec.number.tolerance ?? 0)),
          }
        : { value: 0, tolerance: 0 },
  }
  const kind: TrainerItemKind = TRAINER_ITEM_KINDS.includes(row.kind as TrainerItemKind)
    ? (row.kind as TrainerItemKind)
    : 'code'
  const difficulty: TrainerDifficulty = row.difficulty === 3 ? 3 : row.difficulty === 2 ? 2 : 1
  return {
    item: {
      id: row.id,
      trainerId: row.trainer_id,
      chapterId: row.chapter_id,
      position: row.position,
      kind,
      title: row.title,
      difficulty,
      points: row.points,
      maxSubmits: row.max_submits,
      prompt: row.prompt,
      media: safeJson<TrainerItemMedia | null>(row.media_json, null),
      config,
      hint: row.hint,
      explanation: row.explanation,
      verifiedRevision: row.verified_revision,
      itemRevision: row.item_revision,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    },
    secret,
  }
}

/* ------------------------------------------- cross-module entrant cleanup */

const selectStillHeld = db.prepare(`
  SELECT 1 FROM competition_entrants WHERE entrant_id = @e
  UNION ALL SELECT 1 FROM submissions WHERE entrant_id = @e
  UNION ALL SELECT 1 FROM competitions WHERE baseline_entrant_id = @e
  UNION ALL SELECT 1 FROM contest_entrants WHERE entrant_id = @e
  UNION ALL SELECT 1 FROM contest_submissions WHERE entrant_id = @e
  UNION ALL SELECT 1 FROM trainer_sessions WHERE entrant_id = @e
  UNION ALL SELECT 1 FROM trainer_item_states WHERE entrant_id = @e
  UNION ALL SELECT 1 FROM trainer_attempts WHERE entrant_id = @e
  LIMIT 1
`)
const deleteEntrantIdentity = db.prepare('DELETE FROM entrants WHERE id = ?')

function cleanupOrphanEntrants(entrantIds: Iterable<string>): number {
  let removed = 0
  for (const eid of entrantIds) {
    if (!eid) continue
    if (selectStillHeld.get({ e: eid }) === undefined) {
      removed += deleteEntrantIdentity.run(eid).changes
    }
  }
  return removed
}

/* ------------------------------------------------------------ slug helper */

export function uniqueTrainerSlug(preferred: string, excludeId: string | null = null): string {
  const baseCandidate = parseTrainerSlug(preferred) ?? parseTrainerSlug(suggestSlug(preferred)) ?? 'trainer'
  const base = baseCandidate.slice(0, 56)
  for (let n = 1; n <= 999; n++) {
    const slug = n === 1 ? base : `${base}-${n}`
    const parsed = parseTrainerSlug(slug)
    if (!parsed) continue
    const hit = db
      .prepare('SELECT id FROM trainers WHERE slug = ?')
      .get(parsed) as { id: string } | undefined
    if (!hit || hit.id === excludeId) return parsed
  }
  return `${base}-${trainerId('', 4)}`
}

/* ------------------------------------------------------------ trainer CRUD */

export function getTrainer(id: string): Trainer | null {
  const row = db.prepare('SELECT * FROM trainers WHERE id = ?').get(id) as TrainerRow | undefined
  return row ? rowToTrainer(row) : null
}

export function getTrainerBySlug(slug: string): Trainer | null {
  const clean = parseTrainerSlug(slug)
  if (!clean) return null
  const row = db.prepare('SELECT * FROM trainers WHERE slug = ?').get(clean) as
    | TrainerRow
    | undefined
  return row ? rowToTrainer(row) : null
}

export function listAllTrainers(): Trainer[] {
  const rows = db
    .prepare('SELECT * FROM trainers ORDER BY updated_at DESC, created_at DESC')
    .all() as TrainerRow[]
  return rows.map(rowToTrainer)
}

export function listTrainerItemsWithSecrets(
  trainerIdValue: string,
): { item: TrainerItem; secret: TrainerItemSecret }[] {
  const rows = db
    .prepare('SELECT * FROM trainer_items WHERE trainer_id = ? ORDER BY position ASC, created_at ASC')
    .all(trainerIdValue) as TrainerItemRow[]
  return rows.map(rowToItem)
}

export function getTrainerItemWithSecret(
  trainerIdValue: string,
  itemId: string,
): { item: TrainerItem; secret: TrainerItemSecret } | null {
  const row = db
    .prepare('SELECT * FROM trainer_items WHERE trainer_id = ? AND id = ?')
    .get(trainerIdValue, itemId) as TrainerItemRow | undefined
  return row ? rowToItem(row) : null
}

export const createTrainerFromSpec = db.transaction(
  (opts: {
    spec: ImportedTrainerSpec
    slug?: string
    environment?: string
    courseId?: string | null
    createdBy?: string | null
    now?: number
  }): Trainer => {
    const now = opts.now ?? Date.now()
    const id = trainerId('tr', 10)
    const slug = uniqueTrainerSlug(opts.slug || opts.spec.title || 'trainer')
    const preset: TrainerPreset = TRAINER_PRESETS.includes(opts.spec.preset)
      ? opts.spec.preset
      : 'trainer'
    const chapters =
      opts.spec.chapters.length > 0
        ? opts.spec.chapters.slice(0, TRAINER_LIMITS.chapters)
        : [{ id: trainerId('ch', 8), title: 'Задания' }]
    const scoring = sanitizeScoringRules(opts.spec.scoring, preset)

    db.prepare(
      `INSERT INTO trainers (
        id, slug, title, blurb, description, preset, state, environment,
        chapters_json, scoring_json, starts_at, ends_at, upsolving,
        board_visibility, reveal_policy, course_id, created_by, hidden_at,
        revision, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, 'draft', ?,
        ?, ?, NULL, NULL, 1,
        'public', 'after_solve', ?, ?, NULL,
        1, ?, ?
      )`,
    ).run(
      id,
      slug,
      (opts.spec.title || 'Новый тренажёр').slice(0, TRAINER_LIMITS.title),
      (opts.spec.blurb || '').slice(0, TRAINER_LIMITS.blurb),
      (opts.spec.description || '').slice(0, TRAINER_LIMITS.description),
      preset,
      opts.environment || 'base',
      JSON.stringify(chapters),
      JSON.stringify(scoring),
      opts.courseId ?? null,
      opts.createdBy ?? null,
      now,
      now,
    )

    const insertItem = db.prepare(
      `INSERT INTO trainer_items (
        id, trainer_id, chapter_id, position, kind, title, difficulty,
        points, max_submits, prompt, media_json, config_json, secret_json,
        hint, explanation, verified_revision, item_revision, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 1, ?, ?)`,
    )

    const items = opts.spec.items.slice(0, TRAINER_LIMITS.items)
    items.forEach((it, index) => {
      insertItem.run(
        trainerId('ti', 10),
        id,
        it.chapterId ?? chapters[0]?.id ?? null,
        index,
        it.kind,
        (it.title || `Задание ${index + 1}`).slice(0, TRAINER_LIMITS.title),
        it.difficulty,
        Math.max(1, Math.min(TRAINER_LIMITS.pointsMax, Math.round(it.points || 10))),
        it.maxSubmits ?? null,
        (it.prompt || '').slice(0, TRAINER_LIMITS.prompt),
        it.media ? JSON.stringify(it.media) : null,
        JSON.stringify(it.config),
        JSON.stringify(it.secret),
        (it.hint || '').slice(0, TRAINER_LIMITS.hint),
        (it.explanation || '').slice(0, TRAINER_LIMITS.explanation),
        now,
        now,
      )
    })

    noteTrainer(id, 'revision')
    return getTrainer(id)!
  },
)

export function createEmptyTrainer(opts: {
  title: string
  slug?: string
  preset?: TrainerPreset
  environment?: string
  courseId?: string | null
  createdBy?: string | null
  now?: number
}): Trainer {
  const preset: TrainerPreset = opts.preset === 'check' ? 'check' : 'trainer'
  const chId = trainerId('ch', 8)
  const spec: ImportedTrainerSpec = {
    title: opts.title.trim() || (preset === 'check' ? 'Тест после занятия' : 'Новый тренажёр'),
    blurb: '',
    description: '',
    preset,
    scoring: { ...DEFAULT_SCORING_BY_PRESET[preset] },
    chapters: [{ id: chId, title: preset === 'check' ? 'Вопросы и задачи' : '01 · Основные задачи' }],
    items: [
      {
        chapterId: chId,
        kind: 'code',
        title: 'Сумма положительных элементов массива',
        difficulty: 1,
        points: 15,
        maxSubmits: null,
        prompt:
          'Реализуйте функцию `sum_positive(x)`, возвращающую сумму строго положительных элементов массива `x` (`float`) без циклов `for` / `while`.',
        media: null,
        config: {
          ...DEFAULT_ITEM_CONFIG,
          entryName: 'sum_positive',
          starterCode:
            'import numpy as np\n\ndef sum_positive(x: np.ndarray) -> float:\n    ...\n',
          ast: { ...DEFAULT_AST_RULES, forbidLoops: true },
          openExamples: [
            {
              id: 'ex1',
              label: 'Пример 1',
              code: 'out = sum_positive(np.array([-2.0, 3.5, 0.0, 1.5]))\nassert abs(float(out) - 5.0) < 1e-7\n',
            },
          ],
        },
        secret: {
          ...DEFAULT_ITEM_SECRET,
          referenceCode:
            'import numpy as np\n\ndef sum_positive(x: np.ndarray) -> float:\n    arr = np.asarray(x, dtype=np.float64)\n    return float(arr[arr > 0].sum())\n',
          hiddenChecks:
            'assert abs(float(sol.sum_positive(np.array([-5.0, -1.0]))) - 0.0) < 1e-7\nassert abs(float(sol.sum_positive(np.array([1.0, 2.0, 3.0]))) - 6.0) < 1e-7\n',
        },
        hint: 'Используйте булеву маску `x[x > 0].sum()`.',
        explanation: '',
      },
    ],
  }
  return createTrainerFromSpec({
    spec,
    slug: opts.slug,
    environment: opts.environment,
    courseId: opts.courseId,
    createdBy: opts.createdBy,
    now: opts.now,
  })
}

export function patchTrainer(
  id: string,
  patch: TrainerPatch,
  now = Date.now(),
): Trainer | 'slug_taken' | 'invalid_slug' | null {
  const existing = getTrainer(id)
  if (!existing) return null

  let nextSlug = existing.slug
  if (patch.slug !== undefined) {
    const clean = parseTrainerSlug(patch.slug)
    if (!clean) return 'invalid_slug'
    const clash = db
      .prepare('SELECT id FROM trainers WHERE slug = ? AND id != ?')
      .get(clean, id) as { id: string } | undefined
    if (clash) return 'slug_taken'
    nextSlug = clean
  }

  const nextPreset: TrainerPreset =
    patch.preset !== undefined && TRAINER_PRESETS.includes(patch.preset)
      ? patch.preset
      : existing.preset

  const nextChapters: TrainerChapter[] =
    patch.chapters !== undefined
      ? patch.chapters
          .slice(0, TRAINER_LIMITS.chapters)
          .map((ch) => ({
            id: String(ch.id || trainerId('ch', 8)),
            title: String(ch.title || 'Глава').slice(0, TRAINER_LIMITS.chapterTitle),
          }))
      : existing.chapters

  const nextScoring =
    patch.scoring !== undefined
      ? sanitizeScoringRules({ ...existing.scoring, ...patch.scoring }, nextPreset)
      : patch.preset !== undefined && patch.preset !== existing.preset
        ? sanitizeScoringRules(DEFAULT_SCORING_BY_PRESET[nextPreset], nextPreset)
        : existing.scoring

  const nextBoard: BoardVisibility =
    patch.boardVisibility === 'entrants' || patch.boardVisibility === 'public'
      ? patch.boardVisibility
      : existing.boardVisibility

  const nextReveal: TrainerRevealPolicy =
    patch.revealPolicy !== undefined && TRAINER_REVEAL_POLICIES.includes(patch.revealPolicy)
      ? patch.revealPolicy
      : existing.revealPolicy

  db.prepare(
    `UPDATE trainers SET
      slug = ?,
      title = ?,
      blurb = ?,
      description = ?,
      preset = ?,
      environment = ?,
      chapters_json = ?,
      scoring_json = ?,
      starts_at = ?,
      ends_at = ?,
      upsolving = ?,
      board_visibility = ?,
      reveal_policy = ?,
      course_id = ?,
      revision = revision + 1,
      updated_at = ?
     WHERE id = ?`,
  ).run(
    nextSlug,
    patch.title !== undefined
      ? String(patch.title).trim().slice(0, TRAINER_LIMITS.title) || existing.title
      : existing.title,
    patch.blurb !== undefined ? String(patch.blurb).slice(0, TRAINER_LIMITS.blurb) : existing.blurb,
    patch.description !== undefined
      ? String(patch.description).slice(0, TRAINER_LIMITS.description)
      : existing.description,
    nextPreset,
    patch.environment !== undefined ? String(patch.environment).trim() || 'base' : existing.environment,
    JSON.stringify(nextChapters),
    JSON.stringify(nextScoring),
    patch.startsAt !== undefined ? patch.startsAt : existing.startsAt,
    patch.endsAt !== undefined ? patch.endsAt : existing.endsAt,
    (patch.upsolving !== undefined ? patch.upsolving : existing.upsolving) ? 1 : 0,
    nextBoard,
    nextReveal,
    patch.courseId !== undefined ? patch.courseId : existing.courseId,
    now,
    id,
  )

  if (patch.scoring !== undefined || (patch.preset !== undefined && patch.preset !== existing.preset)) {
    recomputeAllSessions(id)
  }

  noteTrainer(id, 'revision')
  return getTrainer(id)
}

export const deleteTrainer = db.transaction((id: string): 'ok' | 'running' | 'missing' => {
  const existing = getTrainer(id)
  if (!existing) return 'missing'
  const active = db
    .prepare("SELECT 1 FROM trainer_attempts WHERE trainer_id = ? AND state = 'running' LIMIT 1")
    .get(id)
  if (active) return 'running'

  const entrants = (
    db
      .prepare('SELECT DISTINCT entrant_id FROM trainer_sessions WHERE trainer_id = ?')
      .all(id) as { entrant_id: string }[]
  ).map((r) => r.entrant_id)

  db.prepare('DELETE FROM trainer_attempts WHERE trainer_id = ?').run(id)
  db.prepare('DELETE FROM trainer_item_states WHERE trainer_id = ?').run(id)
  db.prepare('DELETE FROM trainer_sessions WHERE trainer_id = ?').run(id)
  db.prepare('DELETE FROM trainer_items WHERE trainer_id = ?').run(id)
  db.prepare('DELETE FROM trainers WHERE id = ?').run(id)

  cleanupOrphanEntrants(entrants)
  return 'ok'
})

/* --------------------------------------------------------------- item CRUD */

export function addTrainerItem(
  trainerIdValue: string,
  patch: TrainerItemPatch = {},
  now = Date.now(),
): { item: TrainerItem; secret: TrainerItemSecret } | 'limit' | null {
  const trainer = getTrainer(trainerIdValue)
  if (!trainer) return null
  const existing = listTrainerItemsWithSecrets(trainerIdValue)
  if (existing.length >= TRAINER_LIMITS.items) return 'limit'

  const kind: TrainerItemKind =
    patch.kind && TRAINER_ITEM_KINDS.includes(patch.kind) ? patch.kind : 'code'
  const id = trainerId('ti', 10)
  const position = existing.length
  const chapterId = patch.chapterId ?? trainer.chapters[0]?.id ?? null

  const defaultOptions =
    kind === 'single' || kind === 'multiple'
      ? [
          { id: 'a', text: 'Вариант A' },
          { id: 'b', text: 'Вариант B' },
          { id: 'c', text: 'Вариант C' },
        ]
      : kind === 'order'
        ? [
            { id: 's1', text: 'Шаг 1' },
            { id: 's2', text: 'Шаг 2' },
            { id: 's3', text: 'Шаг 3' },
          ]
        : []

  const config: TrainerItemConfig = {
    ...DEFAULT_ITEM_CONFIG,
    ...(kind === 'expr'
      ? {
          entryName: '',
          setupCode:
            'import pandas as pd\ndf = pd.DataFrame({"city": ["MSK", "SPB", "MSK"], "sales": [100, 80, 150]})\n',
          starterCode: 'df',
        }
      : {}),
    options: defaultOptions,
    ...(patch.config ?? {}),
    ast: { ...DEFAULT_AST_RULES, ...(patch.config?.ast ?? {}) },
    openExamples:
      patch.config?.openExamples ??
      (kind === 'code'
        ? [{ id: 'ex1', label: 'Пример 1', code: 'out = solve(1)\nassert out == 1\n' }]
        : []),
  }

  const secret: TrainerItemSecret = {
    ...DEFAULT_ITEM_SECRET,
    referenceCode:
      kind === 'code'
        ? patch.secret?.referenceCode ?? 'import numpy as np\n\ndef solve(x):\n    return x * 2\n'
        : kind === 'expr'
          ? patch.secret?.referenceCode ?? 'df.groupby("city")["sales"].sum()'
          : '',
    hiddenChecks:
      kind === 'code'
        ? patch.secret?.hiddenChecks ?? 'assert sol.solve(5) == 10\n'
        : kind === 'expr'
          ? patch.secret?.hiddenChecks ??
            'df = pd.DataFrame({"city": ["A", "A"], "sales": [10, 20]})\n'
          : '',
    correct:
      patch.secret?.correct ??
      (kind === 'single' || kind === 'multiple'
        ? ['a']
        : kind === 'order'
          ? ['s1', 's2', 's3']
          : []),
    accepted: patch.secret?.accepted ?? (kind === 'text' ? ['ответ'] : []),
    number: patch.secret?.number ?? { value: 0, tolerance: 0 },
  }

  const defaultMax =
    patch.maxSubmits !== undefined
      ? patch.maxSubmits
      : defaultMaxSubmitsForKind(kind, trainer.preset)

  db.prepare(
    `INSERT INTO trainer_items (
      id, trainer_id, chapter_id, position, kind, title, difficulty,
      points, max_submits, prompt, media_json, config_json, secret_json,
      hint, explanation, verified_revision, item_revision, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 1, ?, ?)`,
  ).run(
    id,
    trainerIdValue,
    chapterId,
    position,
    kind,
    (patch.title?.trim() || `Задание ${position + 1}`).slice(0, TRAINER_LIMITS.title),
    patch.difficulty === 3 ? 3 : patch.difficulty === 2 ? 2 : 1,
    Math.max(
      1,
      Math.min(
        TRAINER_LIMITS.pointsMax,
        Math.round(patch.points ?? (isExecutableItemKind(kind) ? 15 : 10)),
      ),
    ),
    defaultMax,
    (patch.prompt ?? 'Сформулируйте условие задания.').slice(0, TRAINER_LIMITS.prompt),
    patch.media ? JSON.stringify(patch.media) : null,
    JSON.stringify(config),
    JSON.stringify(secret),
    (patch.hint ?? '').slice(0, TRAINER_LIMITS.hint),
    (patch.explanation ?? '').slice(0, TRAINER_LIMITS.explanation),
    now,
    now,
  )

  db.prepare('UPDATE trainers SET revision = revision + 1, updated_at = ? WHERE id = ?').run(
    now,
    trainerIdValue,
  )
  noteTrainer(trainerIdValue, 'revision')
  return getTrainerItemWithSecret(trainerIdValue, id)!
}

export function patchTrainerItem(
  trainerIdValue: string,
  itemId: string,
  patch: TrainerItemPatch,
  now = Date.now(),
): { item: TrainerItem; secret: TrainerItemSecret } | null {
  const found = getTrainerItemWithSecret(trainerIdValue, itemId)
  if (!found) return null
  const { item, secret } = found

  const nextKind: TrainerItemKind =
    patch.kind && TRAINER_ITEM_KINDS.includes(patch.kind) ? patch.kind : item.kind
  const nextConfig: TrainerItemConfig = {
    ...item.config,
    ...(patch.config ?? {}),
    ast: { ...item.config.ast, ...(patch.config?.ast ?? {}) },
    openExamples: patch.config?.openExamples ?? item.config.openExamples,
    options: patch.config?.options ?? item.config.options,
  }
  const nextSecret: TrainerItemSecret = {
    ...secret,
    ...(patch.secret ?? {}),
    correct: patch.secret?.correct ?? secret.correct,
    accepted: patch.secret?.accepted ?? secret.accepted,
    number: patch.secret?.number
      ? {
          value: Number(patch.secret.number.value ?? secret.number.value),
          tolerance: Math.max(0, Number(patch.secret.number.tolerance ?? secret.number.tolerance)),
        }
      : secret.number,
  }

  // Bumping item_revision invalidates verified_revision ONLY when verification-sensitive fields change
  const codeVerificationChanged =
    nextKind !== item.kind ||
    JSON.stringify(nextConfig.ast) !== JSON.stringify(item.config.ast) ||
    JSON.stringify(nextConfig.openExamples) !== JSON.stringify(item.config.openExamples) ||
    nextConfig.entryName !== item.config.entryName ||
    nextConfig.setupCode !== item.config.setupCode ||
    nextConfig.starterCode !== item.config.starterCode ||
    nextSecret.referenceCode !== secret.referenceCode ||
    nextSecret.hiddenChecks !== secret.hiddenChecks

  const nextPoints =
    patch.points !== undefined
      ? Math.max(1, Math.min(TRAINER_LIMITS.pointsMax, Math.round(patch.points)))
      : item.points

  const questionKeyChanged =
    !isExecutableItemKind(nextKind) &&
    (JSON.stringify(nextSecret.correct) !== JSON.stringify(secret.correct) ||
      JSON.stringify(nextSecret.accepted) !== JSON.stringify(secret.accepted) ||
      nextSecret.number.value !== secret.number.value ||
      nextSecret.number.tolerance !== secret.number.tolerance ||
      nextConfig.partialCredit !== item.config.partialCredit)

  const pointsChanged = nextPoints !== item.points
  const nextRevision = codeVerificationChanged ? item.itemRevision + 1 : item.itemRevision

  db.prepare(
    `UPDATE trainer_items SET
      chapter_id = ?,
      kind = ?,
      title = ?,
      difficulty = ?,
      points = ?,
      max_submits = ?,
      prompt = ?,
      media_json = ?,
      config_json = ?,
      secret_json = ?,
      hint = ?,
      explanation = ?,
      item_revision = ?,
      updated_at = ?
     WHERE trainer_id = ? AND id = ?`,
  ).run(
    patch.chapterId !== undefined ? patch.chapterId : item.chapterId,
    nextKind,
    patch.title !== undefined
      ? String(patch.title).trim().slice(0, TRAINER_LIMITS.title) || item.title
      : item.title,
    patch.difficulty !== undefined
      ? patch.difficulty === 3
        ? 3
        : patch.difficulty === 2
          ? 2
          : 1
      : item.difficulty,
    nextPoints,
    patch.maxSubmits !== undefined ? patch.maxSubmits : item.maxSubmits,
    patch.prompt !== undefined ? String(patch.prompt).slice(0, TRAINER_LIMITS.prompt) : item.prompt,
    patch.media !== undefined
      ? patch.media
        ? JSON.stringify(patch.media)
        : null
      : item.media
        ? JSON.stringify(item.media)
        : null,
    JSON.stringify(nextConfig),
    JSON.stringify(nextSecret),
    patch.hint !== undefined ? String(patch.hint).slice(0, TRAINER_LIMITS.hint) : item.hint,
    patch.explanation !== undefined
      ? String(patch.explanation).slice(0, TRAINER_LIMITS.explanation)
      : item.explanation,
    nextRevision,
    now,
    trainerIdValue,
    itemId,
  )

  const refreshed = getTrainerItemWithSecret(trainerIdValue, itemId)
  if (refreshed && (questionKeyChanged || pointsChanged)) {
    regradeItemStatesAfterEdit(trainerIdValue, refreshed.item, refreshed.secret, questionKeyChanged, now)
  }

  db.prepare('UPDATE trainers SET revision = revision + 1, updated_at = ? WHERE id = ?').run(
    now,
    trainerIdValue,
  )
  noteTrainer(trainerIdValue, 'revision')
  return refreshed
}

export function countItemStudentAttempts(trainerIdValue: string, itemId: string): number {
  const row = db
    .prepare(
      'SELECT COUNT(*) AS c FROM trainer_attempts WHERE trainer_id = ? AND item_id = ? AND entrant_id IS NOT NULL',
    )
    .get(trainerIdValue, itemId) as { c: number }
  return row?.c ?? 0
}

function regradeItemStatesAfterEdit(
  trainerIdValue: string,
  item: TrainerItem,
  secret: TrainerItemSecret,
  keyChanged: boolean,
  now: number,
): void {
  const trainer = getTrainer(trainerIdValue)
  if (!trainer) return
  const states = db
    .prepare('SELECT * FROM trainer_item_states WHERE trainer_id = ? AND item_id = ?')
    .all(trainerIdValue, item.id) as TrainerItemStateRow[]
  if (states.length === 0) return

  if (isExecutableItemKind(item.kind)) {
    // Recompute earned points proportionally / using scoring rules for already solved code/expr states
    const upd = db.prepare(
      'UPDATE trainer_item_states SET earned_points = ? WHERE item_id = ? AND entrant_id = ?',
    )
    for (const st of states) {
      if (st.solved === 1) {
        const calc = computeItemPoints({
          basePoints: item.points,
          rules: trainer.scoring,
          wrongSubmits: st.wrong_submits,
          runsUsed: st.runs_used,
          hintOpened: st.hint_opened === 1,
        })
        upd.run(calc.potentialPoints, item.id, st.entrant_id)
      }
    }
    recomputeAllSessions(trainerIdValue)
    return
  }

  // Re-grade question answers from stored submission history or last_answer_json
  for (const st of states) {
    const attempts = db
      .prepare(
        `SELECT id, answer_json, created_at FROM trainer_attempts
         WHERE item_id = ? AND entrant_id = ? AND kind = 'submit'
         ORDER BY created_at ASC`,
      )
      .all(item.id, st.entrant_id) as { id: string; answer_json: string | null; created_at: number }[]

    if (!keyChanged && st.solved === 1) {
      const calc = computeItemPoints({
        basePoints: item.points,
        rules: trainer.scoring,
        wrongSubmits: st.wrong_submits,
        runsUsed: st.runs_used,
        hintOpened: st.hint_opened === 1,
      })
      db.prepare(
        'UPDATE trainer_item_states SET earned_points = ? WHERE item_id = ? AND entrant_id = ?',
      ).run(calc.potentialPoints, item.id, st.entrant_id)
      continue
    }

    let solved = 0
    let earned = 0
    let wrong = 0
    let solvedAt: number | null = null

    for (const att of attempts) {
      const parsed = safeJson<TrainerQuestionAnswer | null>(att.answer_json, null)
      if (!parsed) continue
      const graded = gradeQuestionAnswer(item, secret, parsed)
      let delta = 0
      if (solved === 0) {
        if (graded.verdict === 'OK' || graded.verdict === 'PARTIAL') {
          const calc = computeItemPoints({
            basePoints: item.points,
            rules: trainer.scoring,
            wrongSubmits: wrong,
            runsUsed: st.runs_used,
            hintOpened: st.hint_opened === 1,
            share: graded.share,
          })
          const nextEarned = Math.max(earned, calc.potentialPoints)
          delta = Math.max(0, nextEarned - earned)
          earned = nextEarned
          if (graded.verdict === 'OK') {
            solved = 1
            solvedAt = att.created_at || now
          } else {
            wrong++
          }
        } else {
          wrong++
        }
      }
      db.prepare(
        'UPDATE trainer_attempts SET verdict = ?, passed = ?, points_delta = ? WHERE id = ?',
      ).run(graded.verdict, graded.verdict === 'OK' ? 1 : 0, delta, att.id)
    }

    db.prepare(
      `UPDATE trainer_item_states SET
        solved = ?,
        earned_points = ?,
        wrong_submits = ?,
        solved_at = ?
       WHERE item_id = ? AND entrant_id = ?`,
    ).run(solved, earned, wrong, solvedAt, item.id, st.entrant_id)
  }

  recomputeAllSessions(trainerIdValue)
}

export const deleteTrainerItem = db.transaction(
  (trainerIdValue: string, itemId: string, now = Date.now()): boolean => {
    const res = db
      .prepare('DELETE FROM trainer_items WHERE trainer_id = ? AND id = ?')
      .run(trainerIdValue, itemId)
    if (res.changes === 0) return false
    db.prepare('DELETE FROM trainer_item_states WHERE trainer_id = ? AND item_id = ?').run(
      trainerIdValue,
      itemId,
    )
    db.prepare('DELETE FROM trainer_attempts WHERE trainer_id = ? AND item_id = ?').run(
      trainerIdValue,
      itemId,
    )
    const left = db
      .prepare('SELECT id FROM trainer_items WHERE trainer_id = ? ORDER BY position ASC')
      .all(trainerIdValue) as { id: string }[]
    const upd = db.prepare('UPDATE trainer_items SET position = ? WHERE id = ?')
    left.forEach((r, idx) => upd.run(idx, r.id))

    recomputeAllSessions(trainerIdValue)
    db.prepare('UPDATE trainers SET revision = revision + 1, updated_at = ? WHERE id = ?').run(
      now,
      trainerIdValue,
    )
    noteTrainer(trainerIdValue, 'revision')
    return true
  },
)

export const reorderTrainerItems = db.transaction(
  (trainerIdValue: string, orderedIds: string[], now = Date.now()): boolean => {
    const existing = listTrainerItemsWithSecrets(trainerIdValue)
    if (existing.length !== orderedIds.length) return false
    const valid = new Set(existing.map((e) => e.item.id))
    if (orderedIds.some((id) => !valid.has(id)) || new Set(orderedIds).size !== existing.length) {
      return false
    }
    const upd = db.prepare('UPDATE trainer_items SET position = ? WHERE trainer_id = ? AND id = ?')
    orderedIds.forEach((id, idx) => upd.run(idx, trainerIdValue, id))
    db.prepare('UPDATE trainers SET revision = revision + 1, updated_at = ? WHERE id = ?').run(
      now,
      trainerIdValue,
    )
    noteTrainer(trainerIdValue, 'revision')
    return true
  },
)

/* ------------------------------------------- readiness & reference status */

export function itemReferenceStatus(
  item: TrainerItem,
  secret: TrainerItemSecret,
): TrainerReferenceStatus {
  if (!isExecutableItemKind(item.kind)) {
    return {
      state: 'not_applicable',
      verdict: null,
      passed: null,
      total: null,
      timeMs: null,
      memoryKb: null,
      checkedAt: null,
      attemptId: null,
      error: null,
    }
  }
  if (!secret.referenceCode.trim()) {
    return {
      state: 'missing',
      verdict: null,
      passed: null,
      total: null,
      timeMs: null,
      memoryKb: null,
      checkedAt: null,
      attemptId: null,
      error: null,
    }
  }

  const latestVerify = db
    .prepare(
      `SELECT * FROM trainer_attempts
       WHERE item_id = ? AND kind = 'verify'
       ORDER BY created_at DESC LIMIT 1`,
    )
    .get(item.id) as TrainerAttemptRow | undefined

  if (latestVerify && (latestVerify.state === 'queued' || latestVerify.state === 'running')) {
    return {
      state: latestVerify.state,
      verdict: null,
      passed: null,
      total: null,
      timeMs: null,
      memoryKb: null,
      checkedAt: null,
      attemptId: latestVerify.id,
      error: null,
    }
  }

  if (item.verifiedRevision === item.itemRevision) {
    return {
      state: 'passes',
      verdict: 'OK',
      passed: latestVerify?.passed ?? null,
      total: latestVerify?.total ?? null,
      timeMs: latestVerify?.time_ms ?? null,
      memoryKb: latestVerify?.memory_kb ?? null,
      checkedAt: latestVerify?.judged_at ?? item.updatedAt,
      attemptId: latestVerify?.id ?? null,
      error: null,
    }
  }

  if (latestVerify && latestVerify.state === 'done' && latestVerify.verdict !== 'OK') {
    const rep = safeJson<TrainerRunReport | null>(latestVerify.report_json, null)
    const firstErr =
      rep?.astViolation?.message ??
      rep?.cases.find((c) => !c.passed)?.error ??
      latestVerify.system_detail ??
      null
    return {
      state: 'fails',
      verdict: (latestVerify.verdict as TrainerVerdict) ?? 'WA',
      passed: latestVerify.passed,
      total: latestVerify.total,
      timeMs: latestVerify.time_ms,
      memoryKb: latestVerify.memory_kb,
      checkedAt: latestVerify.judged_at,
      attemptId: latestVerify.id,
      error: firstErr,
    }
  }

  return {
    state: 'unchecked',
    verdict: null,
    passed: null,
    total: null,
    timeMs: null,
    memoryKb: null,
    checkedAt: null,
    attemptId: null,
    error: null,
  }
}

export function buildAdminItemViews(trainerIdValue: string): AdminTrainerItemView[] {
  const entries = listTrainerItemsWithSecrets(trainerIdValue)
  return entries.map(({ item, secret }, idx) => ({
    ...item,
    ordinalLabel: itemOrdinalLabel(idx),
    secret,
    issues: validateTrainerItem(item, secret),
    reference: itemReferenceStatus(item, secret),
  }))
}

export function trainerReadiness(trainerIdValue: string): {
  ready: boolean
  reasons: string[]
  notReadyOrdinals: string[]
} {
  const views = buildAdminItemViews(trainerIdValue)
  const reasons: string[] = []
  const notReadyOrdinals: string[] = []
  if (views.length === 0) {
    reasons.push('Добавьте хотя бы одно задание')
    return { ready: false, reasons, notReadyOrdinals }
  }
  for (const v of views) {
    if (v.issues.length > 0) {
      notReadyOrdinals.push(v.ordinalLabel)
      reasons.push(`Задание ${v.ordinalLabel}: ${v.issues[0]}`)
      continue
    }
    if (isExecutableItemKind(v.kind) && v.reference.state !== 'passes') {
      notReadyOrdinals.push(v.ordinalLabel)
      reasons.push(`Задание ${v.ordinalLabel}: эталонное решение ещё не проверено`)
    }
  }
  return { ready: reasons.length === 0, reasons, notReadyOrdinals }
}

export function setTrainerLifecycleState(
  id: string,
  action: 'open' | 'finish' | 'reopen' | 'hide' | 'show',
  now = Date.now(),
): { ok: true; trainer: Trainer } | { ok: false; reasons: string[] } | null {
  const existing = getTrainer(id)
  if (!existing) return null

  if (action === 'open' || action === 'reopen') {
    const check = trainerReadiness(id)
    if (!check.ready) return { ok: false, reasons: check.reasons }
    db.prepare(
      "UPDATE trainers SET state = 'live', hidden_at = NULL, revision = revision + 1, updated_at = ? WHERE id = ?",
    ).run(now, id)
  } else if (action === 'finish') {
    db.prepare(
      "UPDATE trainers SET state = 'finished', revision = revision + 1, updated_at = ? WHERE id = ?",
    ).run(now, id)
  } else if (action === 'hide') {
    db.prepare(
      'UPDATE trainers SET hidden_at = ?, revision = revision + 1, updated_at = ? WHERE id = ?',
    ).run(now, now, id)
  } else if (action === 'show') {
    db.prepare(
      'UPDATE trainers SET hidden_at = NULL, revision = revision + 1, updated_at = ? WHERE id = ?',
    ).run(now, id)
  }

  noteTrainer(id, 'revision')
  return { ok: true, trainer: getTrainer(id)! }
}

/* ------------------------------------------- sessions, timers & standings */

function personalEndsAtOf(
  trainer: Trainer,
  session: Pick<TrainerSessionRow, 'started_at' | 'extra_minutes'>,
): number | null {
  const dur = trainer.scoring.durationMinutes
  if (dur === null) return trainer.endsAt
  if (session.started_at === null) return null
  const personal = session.started_at + (dur + (session.extra_minutes || 0)) * 60_000
  return trainer.endsAt !== null ? Math.min(personal, trainer.endsAt) : personal
}

export function isSessionTimerExpired(
  trainer: Trainer,
  session: Pick<TrainerSessionRow, 'started_at' | 'finished_at' | 'extra_minutes'>,
  now = Date.now(),
): boolean {
  if (session.finished_at !== null) return true
  const ends = personalEndsAtOf(trainer, session)
  if (ends !== null && now >= ends && !trainer.upsolving) return true
  if (trainer.scoring.durationMinutes !== null && session.started_at !== null) {
    const personal = session.started_at + (trainer.scoring.durationMinutes + (session.extra_minutes || 0)) * 60_000
    if (now >= personal) return true
  }
  return false
}

function refreshSessionNameKeys(trainerIdValue: string): void {
  const rows = db
    .prepare(
      `SELECT ts.entrant_id, ts.name_key, e.name
       FROM trainer_sessions ts
       JOIN entrants e ON e.id = ts.entrant_id
       WHERE ts.trainer_id = ?`,
    )
    .all(trainerIdValue) as { entrant_id: string; name_key: string; name: string }[]
  const upd = db.prepare(
    'UPDATE OR IGNORE trainer_sessions SET name_key = ? WHERE trainer_id = ? AND entrant_id = ?',
  )
  for (const r of rows) {
    const key = entrantNameKey(r.name)
    if (key !== r.name_key) upd.run(key, trainerIdValue, r.entrant_id)
  }
}

export const joinTrainer = db.transaction(
  (
    trainerIdValue: string,
    known: Entrant | null,
    name: string,
    now = Date.now(),
  ): { entrant: Entrant; issuedKey: string | null } | 'name_taken' => {
    refreshSessionNameKeys(trainerIdValue)
    const key = entrantNameKey(name)
    const clash = db
      .prepare('SELECT entrant_id FROM trainer_sessions WHERE trainer_id = ? AND name_key = ?')
      .get(trainerIdValue, key) as { entrant_id: string } | undefined

    if (clash && (!known || clash.entrant_id !== known.id)) {
      return 'name_taken'
    }

    let entrant: Entrant
    let issuedKey: string | null = null
    if (!known) {
      const minted: MintedEntrant = createEntrant(name)
      entrant = minted.entrant
      issuedKey = minted.key
    } else {
      if (entrantNameKey(known.name) !== key) {
        const ren = renameEntrant(known.id, name)
        if (ren === 'taken') return 'name_taken'
      }
      entrant = getEntrant(known.id) ?? known
    }

    const trainer = getTrainer(trainerIdValue)!
    const autoStart = trainer.scoring.durationMinutes === null ? now : null

    const existingSession = db
      .prepare('SELECT * FROM trainer_sessions WHERE trainer_id = ? AND entrant_id = ?')
      .get(trainerIdValue, entrant.id) as TrainerSessionRow | undefined

    if (!existingSession) {
      db.prepare(
        `INSERT INTO trainer_sessions (
          trainer_id, entrant_id, name_key, joined_at, started_at, finished_at,
          extra_minutes, total_points, solved_count, effective_time_ms, penalty_count, last_solved_at
        ) VALUES (?, ?, ?, ?, ?, NULL, 0, 0, 0, 0, 0, NULL)`,
      ).run(trainerIdValue, entrant.id, key, now, autoStart)
      noteTrainer(trainerIdValue, 'attempt', entrant.id)
    } else if (existingSession.name_key !== key) {
      db.prepare(
        'UPDATE trainer_sessions SET name_key = ? WHERE trainer_id = ? AND entrant_id = ?',
      ).run(key, trainerIdValue, entrant.id)
    }

    return { entrant, issuedKey }
  },
)

export function startTrainerSession(
  trainerIdValue: string,
  entrantId: string,
  now = Date.now(),
): boolean {
  const row = db
    .prepare('SELECT * FROM trainer_sessions WHERE trainer_id = ? AND entrant_id = ?')
    .get(trainerIdValue, entrantId) as TrainerSessionRow | undefined
  if (!row) return false
  if (row.started_at === null) {
    db.prepare(
      'UPDATE trainer_sessions SET started_at = ? WHERE trainer_id = ? AND entrant_id = ?',
    ).run(now, trainerIdValue, entrantId)
    noteTrainer(trainerIdValue, 'attempt', entrantId)
  }
  return true
}

export function finishTrainerSession(
  trainerIdValue: string,
  entrantId: string,
  now = Date.now(),
): boolean {
  const row = db
    .prepare('SELECT * FROM trainer_sessions WHERE trainer_id = ? AND entrant_id = ?')
    .get(trainerIdValue, entrantId) as TrainerSessionRow | undefined
  if (!row) return false
  if (row.finished_at === null) {
    db.prepare(
      'UPDATE trainer_sessions SET finished_at = ?, started_at = COALESCE(started_at, ?) WHERE trainer_id = ? AND entrant_id = ?',
    ).run(now, now, trainerIdValue, entrantId)
    noteTrainer(trainerIdValue, 'attempt', entrantId)
  }
  return true
}

export function adjustEntrantTimer(
  trainerIdValue: string,
  entrantId: string,
  action: { kind: 'add_minutes'; minutes: number } | { kind: 'reset_timer' },
  now = Date.now(),
): boolean {
  const row = db
    .prepare('SELECT * FROM trainer_sessions WHERE trainer_id = ? AND entrant_id = ?')
    .get(trainerIdValue, entrantId) as TrainerSessionRow | undefined
  if (!row) return false
  if (action.kind === 'add_minutes') {
    const add = Math.max(1, Math.min(120, Math.round(action.minutes)))
    db.prepare(
      'UPDATE trainer_sessions SET extra_minutes = extra_minutes + ?, finished_at = NULL WHERE trainer_id = ? AND entrant_id = ?',
    ).run(add, trainerIdValue, entrantId)
  } else {
    db.prepare(
      'UPDATE trainer_sessions SET started_at = ?, finished_at = NULL, extra_minutes = 0 WHERE trainer_id = ? AND entrant_id = ?',
    ).run(now, trainerIdValue, entrantId)
  }
  noteTrainer(trainerIdValue, 'attempt', entrantId)
  return true
}

export const removeTrainerEntrant = db.transaction(
  (trainerIdValue: string, entrantId: string): 'ok' | 'running' | 'missing' => {
    const session = db
      .prepare('SELECT 1 FROM trainer_sessions WHERE trainer_id = ? AND entrant_id = ?')
      .get(trainerIdValue, entrantId)
    if (!session) return 'missing'
    const active = db
      .prepare(
        "SELECT 1 FROM trainer_attempts WHERE trainer_id = ? AND entrant_id = ? AND state = 'running' LIMIT 1",
      )
      .get(trainerIdValue, entrantId)
    if (active) return 'running'

    db.prepare('DELETE FROM trainer_attempts WHERE trainer_id = ? AND entrant_id = ?').run(
      trainerIdValue,
      entrantId,
    )
    db.prepare('DELETE FROM trainer_item_states WHERE trainer_id = ? AND entrant_id = ?').run(
      trainerIdValue,
      entrantId,
    )
    db.prepare('DELETE FROM trainer_sessions WHERE trainer_id = ? AND entrant_id = ?').run(
      trainerIdValue,
      entrantId,
    )
    cleanupOrphanEntrants([entrantId])
    noteTrainer(trainerIdValue, 'attempt', entrantId)
    return 'ok'
  },
)

function ensureItemState(
  trainerIdValue: string,
  itemId: string,
  entrantId: string,
  now = Date.now(),
): TrainerItemStateRow {
  let row = db
    .prepare('SELECT * FROM trainer_item_states WHERE item_id = ? AND entrant_id = ?')
    .get(itemId, entrantId) as TrainerItemStateRow | undefined
  if (!row) {
    db.prepare(
      `INSERT INTO trainer_item_states (
        trainer_id, item_id, entrant_id, solved, earned_points, wrong_submits,
        runs_used, hint_opened, draft_code, last_answer_json, first_opened_at, solved_at,
        practice_started_at, last_solve_ms, best_solve_ms, previous_solve_ms, practice_count, solved_first_try
      ) VALUES (?, ?, ?, 0, 0, 0, 0, 0, NULL, NULL, ?, NULL, ?, NULL, NULL, NULL, 0, 0)`,
    ).run(trainerIdValue, itemId, entrantId, now, now)
    row = db
      .prepare('SELECT * FROM trainer_item_states WHERE item_id = ? AND entrant_id = ?')
      .get(itemId, entrantId) as TrainerItemStateRow
  }
  return row
}

function clampActiveSolveMs(rawMs: number): number {
  if (!Number.isFinite(rawMs) || rawMs <= 0) return 1000
  return Math.min(MAX_ACTIVE_ITEM_SOLVE_MS, Math.max(1000, Math.round(rawMs)))
}

function recomputeSessionTotals(trainerIdValue: string, entrantId: string): void {
  const trainer = getTrainer(trainerIdValue)
  if (!trainer) return
  const session = db
    .prepare('SELECT * FROM trainer_sessions WHERE trainer_id = ? AND entrant_id = ?')
    .get(trainerIdValue, entrantId) as TrainerSessionRow | undefined
  if (!session) return

  const states = db
    .prepare('SELECT * FROM trainer_item_states WHERE trainer_id = ? AND entrant_id = ?')
    .all(trainerIdValue, entrantId) as TrainerItemStateRow[]

  let totalPoints = 0
  let solvedCount = 0
  let lastSolvedAt: number | null = null
  let penaltyCount = 0
  let activeSolveSumMs = 0

  const anchor = session.started_at ?? session.joined_at
  for (const s of states) {
    const extraRuns =
      trainer.scoring.freeRuns === null
        ? 0
        : Math.max(0, s.runs_used - trainer.scoring.freeRuns)
    penaltyCount += s.wrong_submits + extraRuns
    if (s.solved === 1 || s.earned_points > 0) {
      totalPoints += s.earned_points
      if (s.solved === 1) {
        solvedCount++
        if (s.solved_at !== null && (lastSolvedAt === null || s.solved_at > lastSolvedAt)) {
          lastSolvedAt = s.solved_at
        }
        const itemSolve =
          s.best_solve_ms ??
          s.last_solve_ms ??
          (s.solved_at !== null && s.first_opened_at !== null
            ? clampActiveSolveMs(s.solved_at - s.first_opened_at)
            : 1000)
        activeSolveSumMs += Math.max(0, itemSolve)
      }
    }
  }

  // Timed checks measure wall-clock elapsed time from pressing Start; untimed trainers sum active per-item solve times so multi-day breaks do not inflate time!
  const effectiveTimeMs =
    trainer.scoring.durationMinutes !== null
      ? session.finished_at !== null
        ? Math.max(0, session.finished_at - anchor)
        : lastSolvedAt !== null
          ? Math.max(0, lastSolvedAt - anchor)
          : 0
      : activeSolveSumMs

  db.prepare(
    `UPDATE trainer_sessions SET
      total_points = ?,
      solved_count = ?,
      effective_time_ms = ?,
      penalty_count = ?,
      last_solved_at = ?
     WHERE trainer_id = ? AND entrant_id = ?`,
  ).run(totalPoints, solvedCount, effectiveTimeMs, penaltyCount, lastSolvedAt, trainerIdValue, entrantId)
}

function recomputeAllSessions(trainerIdValue: string): void {
  const sessions = db
    .prepare('SELECT entrant_id FROM trainer_sessions WHERE trainer_id = ?')
    .all(trainerIdValue) as { entrant_id: string }[]
  for (const s of sessions) recomputeSessionTotals(trainerIdValue, s.entrant_id)
}

/* ------------------------------------------- draft, hint & submissions */

export function saveTrainerItemDraft(
  trainerIdValue: string,
  itemId: string,
  entrantId: string,
  code: string,
  now = Date.now(),
): void {
  const st = ensureItemState(trainerIdValue, itemId, entrantId, now)
  const nextPracticeStart =
    st.solved === 1 && !st.practice_started_at ? now : (st.practice_started_at ?? null)
  db.prepare(
    'UPDATE trainer_item_states SET draft_code = ?, practice_started_at = ? WHERE item_id = ? AND entrant_id = ?',
  ).run(code.slice(0, TRAINER_LIMITS.codeBytes), nextPracticeStart, itemId, entrantId)
}

export function revealTrainerItemHint(
  trainerIdValue: string,
  itemId: string,
  entrantId: string,
  now = Date.now(),
): string | null {
  const found = getTrainerItemWithSecret(trainerIdValue, itemId)
  if (!found || !found.item.hint.trim()) return null
  const state = ensureItemState(trainerIdValue, itemId, entrantId, now)
  if (state.hint_opened === 0 && state.solved === 0) {
    db.prepare(
      'UPDATE trainer_item_states SET hint_opened = 1 WHERE item_id = ? AND entrant_id = ?',
    ).run(itemId, entrantId)
    noteTrainer(trainerIdValue, 'attempt', entrantId)
  }
  return found.item.hint
}

function nextAttemptNumber(itemId: string, entrantId: string | null): number {
  const row = db
    .prepare(
      'SELECT COALESCE(MAX(number), 0) AS m FROM trainer_attempts WHERE item_id = ? AND COALESCE(entrant_id, \'\') = ?',
    )
    .get(itemId, entrantId ?? '') as { m: number }
  return (row?.m ?? 0) + 1
}

export function timerRemainingRatioOf(
  trainer: Trainer,
  session: Pick<TrainerSessionRow, 'started_at' | 'extra_minutes'>,
  now: number,
): number {
  if (trainer.scoring.durationMinutes === null || session.started_at === null) return 0
  const totalMs = (trainer.scoring.durationMinutes + (session.extra_minutes || 0)) * 60_000
  if (totalMs <= 0) return 0
  const leftMs = Math.max(0, session.started_at + totalMs - now)
  return Math.max(0, Math.min(1, leftMs / totalMs))
}

/** Instant scored submission for question items (`single`, `multiple`, `number`, `text`, `order`). */
export const submitQuestionAnswer = db.transaction(
  (
    trainerIdValue: string,
    itemId: string,
    entrantId: string,
    answer: TrainerQuestionAnswer,
    now = Date.now(),
  ): EntrantTrainerAttempt | 'attempts' | 'missing' => {
    const trainer = getTrainer(trainerIdValue)
    const found = getTrainerItemWithSecret(trainerIdValue, itemId)
    const session = db
      .prepare('SELECT * FROM trainer_sessions WHERE trainer_id = ? AND entrant_id = ?')
      .get(trainerIdValue, entrantId) as TrainerSessionRow | undefined
    if (!trainer || !found || !session || isExecutableItemKind(found.item.kind)) return 'missing'

    const state = ensureItemState(trainerIdValue, itemId, entrantId, now)
    const cap = effectiveMaxSubmits(found.item, trainer.scoring, trainer.preset)
    if (state.solved === 0 && cap !== null && state.wrong_submits >= cap) {
      return 'attempts'
    }

    const graded = gradeQuestionAnswer(found.item, found.secret, answer)
    const ratio = timerRemainingRatioOf(trainer, session, now)
    let pointsDelta = 0

    if (state.solved === 0) {
      if (graded.verdict === 'OK' || graded.verdict === 'PARTIAL') {
        const calc = computeItemPoints({
          basePoints: found.item.points,
          rules: trainer.scoring,
          wrongSubmits: state.wrong_submits,
          runsUsed: state.runs_used,
          hintOpened: state.hint_opened === 1,
          share: graded.share,
          timerRemainingRatio: ratio,
        })
        const nextEarned = Math.max(state.earned_points, calc.potentialPoints)
        pointsDelta = Math.max(0, nextEarned - state.earned_points)
        const nextSolved = graded.verdict === 'OK' ? 1 : 0
        const nextWrong = graded.verdict === 'PARTIAL' ? state.wrong_submits + 1 : state.wrong_submits
        const solveMs =
          nextSolved === 1
            ? clampActiveSolveMs(now - (state.practice_started_at ?? state.first_opened_at ?? now))
            : null
        const firstTry = nextSolved === 1 && state.wrong_submits === 0 ? 1 : 0
        db.prepare(
          `UPDATE trainer_item_states SET
            solved = ?,
            earned_points = ?,
            wrong_submits = ?,
            last_answer_json = ?,
            solved_at = CASE WHEN ? = 1 THEN COALESCE(solved_at, ?) ELSE solved_at END,
            practice_started_at = CASE WHEN ? = 1 THEN NULL ELSE practice_started_at END,
            last_solve_ms = COALESCE(?, last_solve_ms),
            best_solve_ms = COALESCE(?, best_solve_ms),
            practice_count = CASE WHEN ? = 1 THEN 1 ELSE practice_count END,
            solved_first_try = CASE WHEN ? = 1 THEN ? ELSE solved_first_try END
           WHERE item_id = ? AND entrant_id = ?`,
        ).run(
          nextSolved,
          nextEarned,
          nextWrong,
          JSON.stringify(answer),
          nextSolved,
          now,
          nextSolved,
          solveMs,
          solveMs,
          nextSolved,
          nextSolved,
          firstTry,
          itemId,
          entrantId,
        )
      } else {
        db.prepare(
          `UPDATE trainer_item_states SET
            wrong_submits = wrong_submits + 1,
            last_answer_json = ?
           WHERE item_id = ? AND entrant_id = ?`,
        ).run(JSON.stringify(answer), itemId, entrantId)
      }
      recomputeSessionTotals(trainerIdValue, entrantId)
    } else {
      // Already solved: in `'trainer'` mode, allow re-practice for fluency without altering earned points!
      if (graded.verdict === 'OK' && trainer.preset === 'trainer') {
        const solveMs = clampActiveSolveMs(now - (state.practice_started_at ?? now))
        const prevMs = state.last_solve_ms ?? null
        const bestMs =
          state.best_solve_ms == null ? solveMs : Math.min(state.best_solve_ms, solveMs)
        db.prepare(
          `UPDATE trainer_item_states SET
            last_answer_json = ?,
            previous_solve_ms = ?,
            last_solve_ms = ?,
            best_solve_ms = ?,
            practice_count = COALESCE(practice_count, 1) + 1,
            practice_started_at = NULL
           WHERE item_id = ? AND entrant_id = ?`,
        ).run(JSON.stringify(answer), prevMs, solveMs, bestMs, itemId, entrantId)
        recomputeSessionTotals(trainerIdValue, entrantId)
      } else {
        db.prepare(
          'UPDATE trainer_item_states SET last_answer_json = ? WHERE item_id = ? AND entrant_id = ?',
        ).run(JSON.stringify(answer), itemId, entrantId)
      }
    }

    const attemptId = trainerId('ta', 12)
    const num = nextAttemptNumber(itemId, entrantId)
    db.prepare(
      `INSERT INTO trainer_attempts (
        id, trainer_id, item_id, entrant_id, kind, number, answer_json, code,
        state, verdict, passed, total, points_delta, time_ms, memory_kb,
        report_json, system_detail, created_at, judged_at, boot
      ) VALUES (?, ?, ?, ?, 'submit', ?, ?, NULL, 'done', ?, ?, 1, ?, 0, NULL, NULL, NULL, ?, ?, ?)`,
    ).run(
      attemptId,
      trainerIdValue,
      itemId,
      entrantId,
      num,
      JSON.stringify(answer),
      graded.verdict,
      graded.verdict === 'OK' ? 1 : 0,
      pointsDelta,
      now,
      now,
      BOOT,
    )

    noteTrainer(trainerIdValue, 'attempt', entrantId)
    return rowToEntrantAttempt(
      db.prepare('SELECT * FROM trainer_attempts WHERE id = ?').get(attemptId) as TrainerAttemptRow,
    )
  },
)

/** Enqueues a Python `run`, `submit`, or teacher `verify` attempt for the runner pump. */
export const enqueueCodeAttempt = db.transaction(
  (opts: {
    trainerId: string
    itemId: string
    entrantId: string | null
    kind: TrainerAttemptKind
    code: string
    now?: number
  }): TrainerAttemptRow | 'attempts' | 'in_flight' | 'missing' => {
    const now = opts.now ?? Date.now()
    const trainer = getTrainer(opts.trainerId)
    const found = getTrainerItemWithSecret(opts.trainerId, opts.itemId)
    if (!trainer || !found || !isExecutableItemKind(found.item.kind)) return 'missing'

    if (opts.kind !== 'verify' && opts.entrantId) {
      const inflight = db
        .prepare(
          "SELECT COUNT(*) AS c FROM trainer_attempts WHERE entrant_id = ? AND state IN ('queued', 'running')",
        )
        .get(opts.entrantId) as { c: number }
      if ((inflight?.c ?? 0) >= 2) return 'in_flight'

      const state = ensureItemState(opts.trainerId, opts.itemId, opts.entrantId, now)
      if (opts.kind === 'submit' && state.solved === 0) {
        const cap = effectiveMaxSubmits(found.item, trainer.scoring, trainer.preset)
        if (cap !== null && state.wrong_submits >= cap) return 'attempts'
      }
      const nextPracticeStart =
        state.solved === 1 && !state.practice_started_at
          ? now
          : (state.practice_started_at ?? state.first_opened_at ?? now)
      db.prepare(
        'UPDATE trainer_item_states SET draft_code = ?, practice_started_at = ? WHERE item_id = ? AND entrant_id = ?',
      ).run(
        opts.code.slice(0, TRAINER_LIMITS.codeBytes),
        nextPracticeStart,
        opts.itemId,
        opts.entrantId,
      )
    }

    const id = trainerId('ta', 12)
    const num = nextAttemptNumber(opts.itemId, opts.entrantId)
    db.prepare(
      `INSERT INTO trainer_attempts (
        id, trainer_id, item_id, entrant_id, kind, number, answer_json, code,
        state, verdict, passed, total, points_delta, time_ms, memory_kb,
        report_json, system_detail, created_at, judged_at, boot
      ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, 'queued', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, ?, NULL, ?)`,
    ).run(
      id,
      opts.trainerId,
      opts.itemId,
      opts.entrantId,
      opts.kind,
      num,
      opts.code.slice(0, TRAINER_LIMITS.codeBytes),
      now,
      BOOT,
    )

    noteTrainer(
      opts.trainerId,
      opts.kind === 'run' ? 'run' : opts.kind === 'verify' ? 'revision' : 'attempt',
      opts.entrantId,
    )
    return db.prepare('SELECT * FROM trainer_attempts WHERE id = ?').get(id) as TrainerAttemptRow
  },
)

/** Settles a finished Python runner execution into `trainer_attempts` and `trainer_item_states`. */
export const finishCodeAttempt = db.transaction(
  (
    attemptId: string,
    outcome: TrainerRunOutcome,
    expectedItemRevision: number,
    now = Date.now(),
  ): void => {
    const attempt = db
      .prepare('SELECT * FROM trainer_attempts WHERE id = ?')
      .get(attemptId) as TrainerAttemptRow | undefined
    if (!attempt || attempt.state === 'done') return

    const trainer = getTrainer(attempt.trainer_id)
    const found = getTrainerItemWithSecret(attempt.trainer_id, attempt.item_id)
    let pointsDelta = 0

    if (attempt.kind === 'verify' && found) {
      if (outcome.verdict === 'OK' && found.item.itemRevision === expectedItemRevision) {
        db.prepare(
          'UPDATE trainer_items SET verified_revision = ? WHERE id = ? AND item_revision = ?',
        ).run(expectedItemRevision, found.item.id, expectedItemRevision)
      }
    } else if (trainer && found && attempt.entrant_id) {
      const state = ensureItemState(attempt.trainer_id, attempt.item_id, attempt.entrant_id, now)
      const session = db
        .prepare('SELECT * FROM trainer_sessions WHERE trainer_id = ? AND entrant_id = ?')
        .get(attempt.trainer_id, attempt.entrant_id) as TrainerSessionRow | undefined

      if (attempt.kind === 'run') {
        // Count preliminary run only if not yet solved and not a free syntax/AST/system check
        if (
          state.solved === 0 &&
          outcome.verdict !== 'CE' &&
          outcome.verdict !== 'STYLE' &&
          outcome.verdict !== 'SE'
        ) {
          db.prepare(
            'UPDATE trainer_item_states SET runs_used = runs_used + 1 WHERE item_id = ? AND entrant_id = ?',
          ).run(attempt.item_id, attempt.entrant_id)
          recomputeSessionTotals(attempt.trainer_id, attempt.entrant_id)
        }
      } else if (attempt.kind === 'submit') {
        if (state.solved === 0) {
          if (outcome.verdict === 'OK') {
            const ratio = session ? timerRemainingRatioOf(trainer, session, now) : 0
            const calc = computeItemPoints({
              basePoints: found.item.points,
              rules: trainer.scoring,
              wrongSubmits: state.wrong_submits,
              runsUsed: state.runs_used,
              hintOpened: state.hint_opened === 1,
              timerRemainingRatio: ratio,
            })
            pointsDelta = Math.max(0, calc.potentialPoints - state.earned_points)
            const solveMs = clampActiveSolveMs(
              now - (state.practice_started_at ?? state.first_opened_at ?? attempt.created_at ?? now),
            )
            const firstTry = state.wrong_submits === 0 ? 1 : 0
            db.prepare(
              `UPDATE trainer_item_states SET
                solved = 1,
                earned_points = ?,
                solved_at = COALESCE(solved_at, ?),
                practice_started_at = NULL,
                last_solve_ms = ?,
                best_solve_ms = ?,
                previous_solve_ms = NULL,
                practice_count = 1,
                solved_first_try = ?
               WHERE item_id = ? AND entrant_id = ?`,
            ).run(calc.potentialPoints, now, solveMs, solveMs, firstTry, attempt.item_id, attempt.entrant_id)
            recomputeSessionTotals(attempt.trainer_id, attempt.entrant_id)
          } else if (verdictCostsSubmit(outcome.verdict)) {
            db.prepare(
              'UPDATE trainer_item_states SET wrong_submits = wrong_submits + 1 WHERE item_id = ? AND entrant_id = ?',
            ).run(attempt.item_id, attempt.entrant_id)
            recomputeSessionTotals(attempt.trainer_id, attempt.entrant_id)
          }
        } else if (outcome.verdict === 'OK' && trainer.preset === 'trainer') {
          // Re-solving an already solved item in `'trainer'` mode updates personal speed fluency without adding duplicate points!
          const solveMs = clampActiveSolveMs(
            now - (state.practice_started_at ?? attempt.created_at ?? now),
          )
          const prevMs = state.last_solve_ms ?? null
          const bestMs =
            state.best_solve_ms == null ? solveMs : Math.min(state.best_solve_ms, solveMs)
          db.prepare(
            `UPDATE trainer_item_states SET
              previous_solve_ms = ?,
              last_solve_ms = ?,
              best_solve_ms = ?,
              practice_count = COALESCE(practice_count, 1) + 1,
              practice_started_at = NULL
             WHERE item_id = ? AND entrant_id = ?`,
          ).run(prevMs, solveMs, bestMs, attempt.item_id, attempt.entrant_id)
          recomputeSessionTotals(attempt.trainer_id, attempt.entrant_id)
        }
      }
    }

    db.prepare(
      `UPDATE trainer_attempts SET
        state = 'done',
        verdict = ?,
        passed = ?,
        total = ?,
        points_delta = ?,
        time_ms = ?,
        memory_kb = ?,
        report_json = ?,
        system_detail = ?,
        judged_at = ?
       WHERE id = ?`,
    ).run(
      outcome.verdict,
      outcome.passed,
      outcome.total,
      pointsDelta,
      outcome.timeMs,
      outcome.memoryKb,
      JSON.stringify(outcome.report),
      outcome.systemDetail,
      now,
      attemptId,
    )

    noteTrainer(
      attempt.trainer_id,
      attempt.kind === 'verify' ? 'revision' : attempt.kind === 'run' ? 'run' : 'attempt',
      attempt.entrant_id,
    )
  },
)

/* --------------------------------------------------- participant views */

function rowToEntrantAttempt(row: TrainerAttemptRow): EntrantTrainerAttempt {
  return {
    id: row.id,
    itemId: row.item_id,
    kind: (row.kind === 'run' ? 'run' : 'submit') as 'run' | 'submit',
    number: row.number,
    state: (row.state === 'queued' || row.state === 'running' ? row.state : 'done') as TrainerJudgeState,
    verdict: (row.verdict as TrainerVerdict) ?? null,
    passed: row.passed,
    total: row.total,
    pointsDelta: row.points_delta,
    timeMs: row.time_ms,
    memoryKb: row.memory_kb,
    code: row.code,
    answer: safeJson<TrainerQuestionAnswer | null>(row.answer_json, null),
    report: safeJson<TrainerRunReport | null>(row.report_json, null),
    createdAt: row.created_at,
    judgedAt: row.judged_at,
  }
}

function buildStandingInputs(trainer: Trainer, items: TrainerItem[]): TrainerStandingInput[] {
  const sessions = db
    .prepare(
      `SELECT ts.*, e.name
       FROM trainer_sessions ts
       JOIN entrants e ON e.id = ts.entrant_id
       WHERE ts.trainer_id = ?`,
    )
    .all(trainer.id) as (TrainerSessionRow & { name: string })[]
  if (sessions.length === 0) return []

  const allStates = db
    .prepare('SELECT * FROM trainer_item_states WHERE trainer_id = ?')
    .all(trainer.id) as TrainerItemStateRow[]
  const stateMap = new Map<string, TrainerItemStateRow>()
  for (const st of allStates) stateMap.set(`${st.entrant_id}:${st.item_id}`, st)

  const pendingRows = db
    .prepare(
      "SELECT DISTINCT entrant_id, item_id FROM trainer_attempts WHERE trainer_id = ? AND state IN ('queued', 'running') AND entrant_id IS NOT NULL",
    )
    .all(trainer.id) as { entrant_id: string; item_id: string }[]
  const pendingSet = new Set(pendingRows.map((p) => `${p.entrant_id}:${p.item_id}`))

  return sessions.map((s) => {
    let wrongSubmits = 0
    let runsUsed = 0
    const cells: TrainerStandingCell[] = items.map((it) => {
      const st = stateMap.get(`${s.entrant_id}:${it.id}`)
      const runs = st?.runs_used ?? 0
      const wrong = st?.wrong_submits ?? 0
      wrongSubmits += wrong
      runsUsed += runs
      const extraRunsUsed =
        trainer.scoring.freeRuns === null ? 0 : Math.max(0, runs - trainer.scoring.freeRuns)
      return {
        itemId: it.id,
        solved: (st?.solved ?? 0) === 1,
        earnedPoints: st?.earned_points ?? 0,
        wrongSubmits: wrong,
        runsUsed: runs,
        extraRunsUsed,
        hintOpened: (st?.hint_opened ?? 0) === 1,
        pending: pendingSet.has(`${s.entrant_id}:${it.id}`),
      }
    })
    return {
      entrantId: s.entrant_id,
      name: s.name,
      joinedAt: s.joined_at,
      startedAt: s.started_at,
      finishedAt: s.finished_at,
      totalPoints: s.total_points,
      solvedCount: s.solved_count,
      effectiveTimeMs: s.effective_time_ms,
      wrongSubmits,
      runsUsed,
      penaltyCount: s.penalty_count,
      lastSolvedAt: s.last_solved_at,
      cells,
    }
  })
}

export function listParticipantTrainers(entrant: Entrant | null): EntrantTrainerRow[] {
  const trainers = listAllTrainers().filter(trainerShownToParticipants)
  return trainers.map((t) => {
    const items = listTrainerItemsWithSecrets(t.id).map((x) => x.item)
    const codeItems = items.filter((i) => isExecutableItemKind(i.kind)).length
    const maxPoints = items.reduce((acc, i) => acc + i.points, 0)
    const standings = computeTrainerStandings(buildStandingInputs(t, items))
    let mine: EntrantTrainerRow['mine'] = null
    if (entrant) {
      const myRow = standings.find((r) => r.entrantId === entrant.id)
      if (myRow) {
        mine = {
          joined: true,
          startedAt: myRow.startedAt,
          finishedAt: myRow.finishedAt,
          solved: myRow.solvedCount,
          totalPoints: myRow.totalPoints,
          place: myRow.place,
        }
      } else {
        mine = {
          joined: false,
          startedAt: null,
          finishedAt: null,
          solved: 0,
          totalPoints: 0,
          place: null,
        }
      }
    }
    return {
      trainer: publicTrainer(t),
      items: items.length,
      codeItems,
      questionItems: items.length - codeItems,
      maxPoints,
      entrants: standings.length,
      mine,
    }
  })
}

function buildItemMine(
  trainer: Trainer,
  item: TrainerItem,
  state: TrainerItemStateRow | undefined,
  pending: boolean,
  ratio: number,
): EntrantTrainerItemMine {
  const solved = (state?.solved ?? 0) === 1
  const wrongSubmits = state?.wrong_submits ?? 0
  const runsUsed = state?.runs_used ?? 0
  const hintOpened = (state?.hint_opened ?? 0) === 1
  const cap = effectiveMaxSubmits(item, trainer.scoring, trainer.preset)
  const submitsLeft = cap === null ? null : Math.max(0, cap - wrongSubmits)
  const points = computeItemPoints({
    basePoints: item.points,
    rules: trainer.scoring,
    wrongSubmits,
    runsUsed,
    hintOpened,
    timerRemainingRatio: ratio,
  })
  return {
    solved,
    earnedPoints: state?.earned_points ?? 0,
    wrongSubmits,
    runsUsed,
    hintOpened,
    pending,
    submitsLeft,
    points,
    firstOpenedAt: state?.first_opened_at ?? null,
    solvedAt: state?.solved_at ?? null,
    lastSolveMs: state?.last_solve_ms ?? null,
    bestSolveMs: state?.best_solve_ms ?? null,
    previousSolveMs: state?.previous_solve_ms ?? null,
    practiceCount: state?.practice_count ?? (solved ? 1 : 0),
    solvedFirstTry: solved && (state?.solved_first_try ?? (wrongSubmits === 0 ? 1 : 0)) === 1,
  }
}

export function buildEntrantTrainerView(
  trainer: Trainer,
  entrant: Entrant | null,
  isStaffPreview = false,
  now = Date.now(),
): EntrantTrainerView {
  const entries = listTrainerItemsWithSecrets(trainer.id)
  const items = entries.map((e) => e.item)
  const maxPoints = items.reduce((acc, i) => acc + i.points, 0)
  const standings = computeTrainerStandings(buildStandingInputs(trainer, items))

  let sessionRow: TrainerSessionRow | undefined
  if (entrant) {
    sessionRow = db
      .prepare('SELECT * FROM trainer_sessions WHERE trainer_id = ? AND entrant_id = ?')
      .get(trainer.id, entrant.id) as TrainerSessionRow | undefined
  }

  const timed = trainer.scoring.durationMinutes !== null
  const lockedBeforeStart =
    !isStaffPreview &&
    (trainerAccepting(trainer, now) === 'soon' ||
      (timed && (!sessionRow || sessionRow.started_at === null)))

  const states = new Map<string, TrainerItemStateRow>()
  const pendingItems = new Set<string>()
  if (entrant && sessionRow) {
    const stRows = db
      .prepare('SELECT * FROM trainer_item_states WHERE trainer_id = ? AND entrant_id = ?')
      .all(trainer.id, entrant.id) as TrainerItemStateRow[]
    for (const r of stRows) states.set(r.item_id, r)

    const pRows = db
      .prepare(
        "SELECT DISTINCT item_id FROM trainer_attempts WHERE trainer_id = ? AND entrant_id = ? AND state IN ('queued', 'running')",
      )
      .all(trainer.id, entrant.id) as { item_id: string }[]
    for (const p of pRows) pendingItems.add(p.item_id)
  }

  const ratio = sessionRow ? timerRemainingRatioOf(trainer, sessionRow, now) : 0

  const summaries: EntrantTrainerItemSummary[] = items.map((it, idx) => ({
    id: it.id,
    chapterId: it.chapterId,
    position: idx,
    ordinalLabel: itemOrdinalLabel(idx),
    kind: it.kind,
    title: lockedBeforeStart ? `Задание ${itemOrdinalLabel(idx)}` : it.title,
    difficulty: it.difficulty,
    points: it.points,
    maxSubmits: effectiveMaxSubmits(it, trainer.scoring, trainer.preset),
    hasHint: it.hint.trim().length > 0,
    forbidLoops: isExecutableItemKind(it.kind) && it.config.ast.forbidLoops,
    mine:
      entrant && sessionRow
        ? buildItemMine(trainer, it, states.get(it.id), pendingItems.has(it.id), ratio)
        : null,
  }))

  let mine: EntrantTrainerSessionMine | null = null
  if (entrant) {
    if (sessionRow) {
      const myRank = standings.find((r) => r.entrantId === entrant.id)
      mine = {
        joined: true,
        startedAt: sessionRow.started_at,
        finishedAt: sessionRow.finished_at,
        personalEndsAt: personalEndsAtOf(trainer, sessionRow),
        timerExpired: isSessionTimerExpired(trainer, sessionRow, now),
        totalPoints: sessionRow.total_points,
        solvedCount: sessionRow.solved_count,
        effectiveTimeMs: sessionRow.effective_time_ms,
        place: myRank?.place ?? null,
      }
    } else {
      mine = {
        joined: false,
        startedAt: null,
        finishedAt: null,
        personalEndsAt: null,
        timerExpired: false,
        totalPoints: 0,
        solvedCount: 0,
        effectiveTimeMs: 0,
        place: null,
      }
    }
  }

  return {
    trainer: publicTrainer(trainer),
    accepting: trainerAccepting(trainer, now),
    now,
    maxPoints,
    chapters: trainer.chapters,
    lockedBeforeStart,
    items: summaries,
    entrants: standings.length,
    mine,
  }
}

export function buildEntrantItemDetail(
  trainer: Trainer,
  itemId: string,
  entrant: Entrant | null,
  isStaffPreview = false,
  now = Date.now(),
): EntrantTrainerItemDetail | 'locked' | null {
  const entries = listTrainerItemsWithSecrets(trainer.id)
  const idx = entries.findIndex((e) => e.item.id === itemId)
  if (idx === -1) return null
  const { item } = entries[idx]

  let sessionRow: TrainerSessionRow | undefined
  if (entrant) {
    sessionRow = db
      .prepare('SELECT * FROM trainer_sessions WHERE trainer_id = ? AND entrant_id = ?')
      .get(trainer.id, entrant.id) as TrainerSessionRow | undefined
  }

  const timed = trainer.scoring.durationMinutes !== null
  if (
    !isStaffPreview &&
    (trainerAccepting(trainer, now) === 'soon' ||
      (timed && (!sessionRow || sessionRow.started_at === null)))
  ) {
    return 'locked'
  }

  const state =
    entrant && sessionRow
      ? isStaffPreview
        ? (db
            .prepare('SELECT * FROM trainer_item_states WHERE item_id = ? AND entrant_id = ?')
            .get(item.id, entrant.id) as TrainerItemStateRow | undefined)
        : ensureItemState(trainer.id, item.id, entrant.id, now)
      : undefined

  const pending =
    entrant && sessionRow
      ? Boolean(
          db
            .prepare(
              "SELECT 1 FROM trainer_attempts WHERE item_id = ? AND entrant_id = ? AND state IN ('queued', 'running') LIMIT 1",
            )
            .get(item.id, entrant.id),
        )
      : false

  const ratio = sessionRow ? timerRemainingRatioOf(trainer, sessionRow, now) : 0
  const mine =
    entrant && sessionRow ? buildItemMine(trainer, item, state, pending, ratio) : null

  // Shuffle options deterministically per entrant on `order` items so network JSON never leaks the answer order!
  const publicConfig: TrainerItemConfig = {
    ...item.config,
    options:
      item.kind === 'order' && !isStaffPreview
        ? shuffleOptionsForEntrant(item.config.options, `${entrant?.id ?? 'anon'}:${item.id}`)
        : item.config.options.map((o) => ({ ...o })),
  }

  const showExplanation =
    item.explanation.trim().length > 0 &&
    (isStaffPreview ||
      (trainer.revealPolicy === 'after_solve' && Boolean(mine?.solved)) ||
      (trainer.revealPolicy === 'after_close' && trainerPhase(trainer, now) === 'over'))

  const attempts =
    entrant && sessionRow
      ? (
          db
            .prepare(
              `SELECT * FROM trainer_attempts
               WHERE item_id = ? AND entrant_id = ? AND kind IN ('run', 'submit')
               ORDER BY created_at DESC LIMIT 25`,
            )
            .all(item.id, entrant.id) as TrainerAttemptRow[]
        ).map(rowToEntrantAttempt)
      : []

  return {
    id: item.id,
    chapterId: item.chapterId,
    position: idx,
    ordinalLabel: itemOrdinalLabel(idx),
    kind: item.kind,
    title: item.title,
    difficulty: item.difficulty,
    points: item.points,
    maxSubmits: effectiveMaxSubmits(item, trainer.scoring, trainer.preset),
    hasHint: item.hint.trim().length > 0,
    forbidLoops: isExecutableItemKind(item.kind) && item.config.ast.forbidLoops,
    mine,
    prompt: item.prompt,
    media: item.media,
    config: publicConfig,
    hintText: isStaffPreview || mine?.hintOpened ? item.hint || null : null,
    explanationText: showExplanation ? item.explanation : null,
    draftCode: state?.draft_code ?? null,
    lastAnswer: safeJson<TrainerQuestionAnswer | null>(state?.last_answer_json, null),
    attempts,
  }
}

export function buildEntrantBoard(
  trainer: Trainer,
  viewerEntrantId: string | null,
  unmaskAll = false,
  now = Date.now(),
): EntrantTrainerBoard {
  const items = listTrainerItemsWithSecrets(trainer.id).map((e) => e.item)
  const maxPoints = items.reduce((acc, i) => acc + i.points, 0)
  const standings = computeTrainerStandings(buildStandingInputs(trainer, items))

  const itemStats = items.map((it, idx) => {
    let solvedCount = 0
    let attemptedCount = 0
    for (const r of standings) {
      const cell = r.cells[idx]
      if (!cell) continue
      if (cell.solved) solvedCount++
      if (cell.solved || cell.wrongSubmits > 0 || cell.runsUsed > 0) attemptedCount++
    }
    return {
      itemId: it.id,
      chapterId: it.chapterId,
      ordinalLabel: itemOrdinalLabel(idx),
      kind: it.kind,
      points: it.points,
      solvedCount,
      attemptedCount,
    }
  })

  let myPlace: number | null = null
  const rows = standings.map((row) => {
    const isMe = viewerEntrantId !== null && row.entrantId === viewerEntrantId
    if (isMe) myPlace = row.place
    return {
      ...row,
      name: unmaskAll || isMe ? row.name : maskEntrantName(row.name),
      isMe,
    }
  })

  return {
    trainer: publicTrainer(trainer),
    now,
    maxPoints,
    items: itemStats,
    rows,
    myPlace,
  }
}

/* ------------------------------------------- admin gradebook & analytics */

export function buildAdminGradebook(trainer: Trainer, now = Date.now()): AdminTrainerGradebook {
  const items = listTrainerItemsWithSecrets(trainer.id).map((e) => e.item)
  const maxPoints = items.reduce((acc, i) => acc + i.points, 0)
  const standings = computeTrainerStandings(buildStandingInputs(trainer, items))

  const sessionsMap = new Map<string, TrainerSessionRow>()
  const sessionRows = db
    .prepare('SELECT * FROM trainer_sessions WHERE trainer_id = ?')
    .all(trainer.id) as TrainerSessionRow[]
  for (const s of sessionRows) sessionsMap.set(s.entrant_id, s)

  // Latest active item per entrant
  const latestItemByEntrant = new Map<string, string>()
  const recentAttempts = db
    .prepare(
      `SELECT entrant_id, item_id FROM trainer_attempts
       WHERE trainer_id = ? AND entrant_id IS NOT NULL
       ORDER BY created_at DESC`,
    )
    .all(trainer.id) as { entrant_id: string; item_id: string }[]
  const ordById = new Map(items.map((it, idx) => [it.id, itemOrdinalLabel(idx)]))
  for (const ra of recentAttempts) {
    if (!latestItemByEntrant.has(ra.entrant_id)) {
      latestItemByEntrant.set(ra.entrant_id, ordById.get(ra.item_id) ?? '01')
    }
  }

  let finishedEntrants = 0
  let writingEntrants = 0
  const finishedTimes: number[] = []

  const rows: AdminTrainerGradebookRow[] = standings.map((st) => {
    const s = sessionsMap.get(st.entrantId)
    const pEnds = s ? personalEndsAtOf(trainer, s) : null
    const rem = pEnds !== null ? Math.max(0, pEnds - now) : null
    let status: AdminTrainerGradebookRow['status'] = 'writing'
    if (trainer.scoring.durationMinutes !== null && (!s || s.started_at === null)) {
      status = 'not_started'
    } else if (s?.finished_at !== null || st.solvedCount === items.length) {
      status = 'finished'
    } else if (s && isSessionTimerExpired(trainer, s, now)) {
      status = 'expired'
    } else {
      status = 'writing'
    }

    if (status === 'finished' || status === 'expired') {
      finishedEntrants++
      if (st.effectiveTimeMs > 0) finishedTimes.push(st.effectiveTimeMs)
    } else if (status === 'writing') {
      writingEntrants++
    }

    return {
      ...st,
      personalEndsAt: pEnds,
      remainingMs: rem,
      status,
      currentItemOrdinal: latestItemByEntrant.get(st.entrantId) ?? null,
    }
  })

  const scores = standings.map((r) => r.totalPoints).sort((a, b) => a - b)
  const medianPoints =
    scores.length === 0
      ? null
      : scores.length % 2 === 1
        ? scores[(scores.length - 1) / 2]
        : Math.round((scores[scores.length / 2 - 1] + scores[scores.length / 2]) / 2)

  const maxEarnedPoints = scores.length === 0 ? null : scores[scores.length - 1]
  const averageTimeMs =
    finishedTimes.length === 0
      ? null
      : Math.round(finishedTimes.reduce((a, b) => a + b, 0) / finishedTimes.length)

  const itemStats: AdminTrainerItemAccuracy[] = items.map((it, idx) => {
    let solvedCount = 0
    let attemptedCount = 0
    let totalRuns = 0
    let totalWrong = 0
    for (const r of standings) {
      const c = r.cells[idx]
      if (!c) continue
      if (c.solved) solvedCount++
      if (c.solved || c.wrongSubmits > 0 || c.runsUsed > 0) attemptedCount++
      totalRuns += c.runsUsed
      totalWrong += c.wrongSubmits
    }
    const denom = standings.length > 0 ? standings.length : 1
    const solvePct = standings.length === 0 ? 0 : Math.round((solvedCount / denom) * 100)

    const lastFail = db
      .prepare(
        `SELECT verdict FROM trainer_attempts
         WHERE item_id = ? AND kind = 'submit' AND verdict IS NOT NULL AND verdict != 'OK'
         GROUP BY verdict ORDER BY COUNT(*) DESC LIMIT 1`,
      )
      .get(it.id) as { verdict: string } | undefined

    return {
      itemId: it.id,
      chapterId: it.chapterId,
      ordinalLabel: itemOrdinalLabel(idx),
      title: it.title,
      kind: it.kind,
      points: it.points,
      solvedCount,
      attemptedCount,
      solvePct,
      avgRuns:
        attemptedCount === 0 ? 0 : Math.round((totalRuns / attemptedCount) * 10) / 10,
      avgWrongSubmits:
        attemptedCount === 0 ? 0 : Math.round((totalWrong / attemptedCount) * 10) / 10,
      commonError: lastFail?.verdict ?? null,
    }
  })

  const attemptedItems = itemStats.filter((s) => s.attemptedCount > 0)
  const hardestItem =
    attemptedItems.length === 0
      ? null
      : [...attemptedItems].sort(
          (a, b) => a.solvePct - b.solvePct || b.avgWrongSubmits - a.avgWrongSubmits,
        )[0]

  return {
    trainer,
    phase: trainerPhase(trainer, now),
    now,
    maxPoints,
    totalEntrants: standings.length,
    finishedEntrants,
    writingEntrants,
    medianPoints,
    maxEarnedPoints,
    averageTimeMs,
    hardestItem,
    itemStats,
    rows,
  }
}

export function listAdminTrainerAttempts(
  trainerIdValue: string,
  limit = 100,
): AdminTrainerAttemptRow[] {
  const items = listTrainerItemsWithSecrets(trainerIdValue).map((e) => e.item)
  const itemMeta = new Map(
    items.map((it, idx) => [it.id, { ordinalLabel: itemOrdinalLabel(idx), title: it.title }]),
  )

  const rows = db
    .prepare(
      `SELECT ta.*, e.name AS entrant_name
       FROM trainer_attempts ta
       LEFT JOIN entrants e ON e.id = ta.entrant_id
       WHERE ta.trainer_id = ?
       ORDER BY ta.created_at DESC
       LIMIT ?`,
    )
    .all(trainerIdValue, Math.max(1, Math.min(500, limit))) as (TrainerAttemptRow & {
    entrant_name: string | null
  })[]

  return rows.map((r) => {
    const meta = itemMeta.get(r.item_id)
    return {
      id: r.id,
      itemId: r.item_id,
      ordinalLabel: meta?.ordinalLabel ?? '??',
      itemTitle: meta?.title ?? '',
      entrantId: r.entrant_id,
      entrantName: r.entrant_name,
      kind: (r.kind === 'run' || r.kind === 'verify' ? r.kind : 'submit') as TrainerAttemptKind,
      number: r.number,
      state: (r.state === 'queued' || r.state === 'running' ? r.state : 'done') as TrainerJudgeState,
      verdict: (r.verdict as TrainerVerdict) ?? null,
      passed: r.passed,
      total: r.total,
      pointsDelta: r.points_delta,
      timeMs: r.time_ms,
      memoryKb: r.memory_kb,
      code: r.code,
      answer: safeJson<TrainerQuestionAnswer | null>(r.answer_json, null),
      report: safeJson<TrainerRunReport | null>(r.report_json, null),
      systemDetail: r.system_detail,
      createdAt: r.created_at,
      judgedAt: r.judged_at,
    }
  })
}

export function countTrainerAttempts(trainerIdValue: string): number {
  const row = db
    .prepare('SELECT COUNT(*) AS c FROM trainer_attempts WHERE trainer_id = ?')
    .get(trainerIdValue) as { c: number }
  return row?.c ?? 0
}

/** Fast batched session summary for `GET /api/admin/trainers` without building full per-cell gradebooks. */
export function summarizeTrainerSessions(
  trainer: Trainer,
  itemCount: number,
  now = Date.now(),
): {
  entrants: number
  finishedEntrants: number
  activeEntrants: number
  medianPoints: number | null
  averageSolved: number | null
} {
  const rows = db
    .prepare(
      'SELECT started_at, finished_at, extra_minutes, total_points, solved_count FROM trainer_sessions WHERE trainer_id = ? ORDER BY total_points ASC',
    )
    .all(trainer.id) as Pick<
    TrainerSessionRow,
    'started_at' | 'finished_at' | 'extra_minutes' | 'total_points' | 'solved_count'
  >[]
  if (rows.length === 0) {
    return {
      entrants: 0,
      finishedEntrants: 0,
      activeEntrants: 0,
      medianPoints: null,
      averageSolved: null,
    }
  }
  let finishedEntrants = 0
  let activeEntrants = 0
  let solvedSum = 0
  for (const r of rows) {
    solvedSum += r.solved_count
    if (trainer.scoring.durationMinutes !== null && r.started_at === null) {
      continue
    }
    if (
      r.finished_at !== null ||
      (itemCount > 0 && r.solved_count >= itemCount) ||
      isSessionTimerExpired(trainer, r, now)
    ) {
      finishedEntrants++
    } else {
      activeEntrants++
    }
  }
  const mid = Math.floor(rows.length / 2)
  const medianPoints =
    rows.length % 2 === 1
      ? rows[mid].total_points
      : Math.round((rows[mid - 1].total_points + rows[mid].total_points) / 2)
  const averageSolved = Math.round((solvedSum / rows.length) * 10) / 10
  return {
    entrants: rows.length,
    finishedEntrants,
    activeEntrants,
    medianPoints,
    averageSolved,
  }
}
