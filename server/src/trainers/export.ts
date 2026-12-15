/**
 * Gradebook CSV, 3-sheet XLSX (`workbook` from `quizzes/xlsx.ts`), and
 * portable `.json` (`colloq-trainer-v1`) archive exporters for Trainers & Tests.
 */
import { workbook, type Cell, type Sheet } from '../quizzes/xlsx.js'
import { db } from '../db.js'
import type {
  AdminTrainerGradebook,
  TrainerExportArchive,
} from '@shared/trainers-api'
import { getTrainer, listTrainerItemsWithSecrets } from './store.js'

const FORMULA_START = /^[=+\-@\t\r]/

function csvCell(value: string | number): string {
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : ''
  const guarded = FORMULA_START.test(value) ? `'${value}` : value
  if (/[",\r\n]/.test(guarded)) {
    return `"${guarded.replace(/"/g, '""')}"`
  }
  return guarded
}

function formatSeconds(ms: number): number {
  return Math.round(Math.max(0, ms) / 1000)
}

export function trainerGradebookCsv(gradebook: AdminTrainerGradebook): string {
  const itemHeaders = gradebook.itemStats.map(
    (s) => `${s.ordinalLabel} (${s.points})`,
  )
  const header = [
    'Место',
    'Участник',
    'Статус',
    'Решено',
    'Баллы',
    'Максимум',
    'Процент',
    'Время_сек',
    'Ошибки',
    'Запуски',
    ...itemHeaders,
  ]

  const lines = [header.map(csvCell).join(',')]
  for (const row of gradebook.rows) {
    const pct =
      gradebook.maxPoints > 0 ? Math.round((row.totalPoints / gradebook.maxPoints) * 100) : 0
    const cells = row.cells.map((c) => (c.solved || c.earnedPoints > 0 ? c.earnedPoints : 0))
    const fields: (string | number)[] = [
      row.place,
      row.name,
      row.status,
      row.solvedCount,
      row.totalPoints,
      gradebook.maxPoints,
      pct,
      formatSeconds(row.effectiveTimeMs),
      row.wrongSubmits,
      row.runsUsed,
      ...cells,
    ]
    lines.push(fields.map(csvCell).join(','))
  }
  return '\uFEFF' + lines.join('\r\n') + '\r\n'
}

export async function trainerGradebookXlsx(gradebook: AdminTrainerGradebook): Promise<Buffer> {
  // Sheet 1: «Ведомость»
  const summaryRows: Cell[][] = [
    [
      'Место',
      'Участник',
      'Статус',
      'Решено',
      'Из заданий',
      'Баллы',
      'Макс. балл',
      'Процент %',
      'Время (с)',
      'Ошибки',
      'Запуски',
    ],
  ]
  for (const row of gradebook.rows) {
    const pct =
      gradebook.maxPoints > 0 ? Math.round((row.totalPoints / gradebook.maxPoints) * 100) : 0
    const statusLabel =
      row.status === 'finished'
        ? 'сдал'
        : row.status === 'expired'
          ? 'время вышло'
          : row.status === 'writing'
            ? 'пишет'
            : 'не начал'
    summaryRows.push([
      row.place,
      row.name,
      statusLabel,
      row.solvedCount,
      gradebook.itemStats.length,
      row.totalPoints,
      gradebook.maxPoints,
      pct,
      formatSeconds(row.effectiveTimeMs),
      row.wrongSubmits,
      row.runsUsed,
    ])
  }

  // Sheet 2: «По заданиям»
  const matrixHeader: Cell[] = [
    'Место',
    'Участник',
    ...gradebook.itemStats.map((s) => `${s.ordinalLabel} · ${s.title.slice(0, 18)} (${s.points})`),
    'Сумма',
  ]
  const matrixRows: Cell[][] = [matrixHeader]
  for (const row of gradebook.rows) {
    matrixRows.push([
      row.place,
      row.name,
      ...row.cells.map((c) => (c.solved || c.earnedPoints > 0 ? c.earnedPoints : '')),
      row.totalPoints,
    ])
  }
  if (gradebook.itemStats.length > 0) {
    matrixRows.push([
      '',
      'Решаемость %',
      ...gradebook.itemStats.map((s) => s.solvePct),
      gradebook.medianPoints ?? '',
    ])
  }

  // Sheet 3: «Ответы и код»
  const stateRows = db
    .prepare(
      `SELECT tis.*, e.name AS entrant_name
       FROM trainer_item_states tis
       JOIN entrants e ON e.id = tis.entrant_id
       WHERE tis.trainer_id = ?
       ORDER BY e.name ASC`,
    )
    .all(gradebook.trainer.id) as {
    item_id: string
    entrant_id: string
    entrant_name: string
    solved: number
    earned_points: number
    wrong_submits: number
    runs_used: number
    hint_opened: number
    draft_code: string | null
    last_answer_json: string | null
  }[]
  const itemById = new Map(gradebook.itemStats.map((s) => [s.itemId, s]))

  const answersRows: Cell[][] = [
    ['Участник', 'Задание', 'Тип', 'Решено', 'Баллы', 'Ошибки', 'Запуски', 'Подсказка', 'Код / Ответ'],
  ]
  for (const st of stateRows) {
    const meta = itemById.get(st.item_id)
    const content = st.draft_code ?? st.last_answer_json ?? ''
    answersRows.push([
      st.entrant_name,
      meta ? `${meta.ordinalLabel} · ${meta.title}` : st.item_id,
      meta?.kind ?? '',
      st.solved === 1 ? 'да' : 'нет',
      st.earned_points,
      st.wrong_submits,
      st.runs_used,
      st.hint_opened === 1 ? 'да' : 'нет',
      content,
    ])
  }

  const sheets: Sheet[] = [
    {
      name: 'Ведомость',
      rows: summaryRows,
      widths: [8, 28, 14, 10, 12, 10, 12, 12, 12, 10, 10],
    },
    {
      name: 'По заданиям',
      rows: matrixRows,
      widths: [8, 28, ...gradebook.itemStats.map(() => 14), 12],
    },
    {
      name: 'Ответы и код',
      rows: answersRows,
      widths: [26, 28, 12, 10, 10, 10, 10, 12, 60],
    },
  ]

  return workbook(sheets)
}

export function buildTrainerExportArchive(
  trainerIdValue: string,
  now = Date.now(),
): TrainerExportArchive | null {
  const trainer = getTrainer(trainerIdValue)
  if (!trainer) return null
  const entries = listTrainerItemsWithSecrets(trainer.id)
  return {
    format: 'colloq-trainer-v1',
    exportedAt: now,
    trainer: {
      title: trainer.title,
      slug: trainer.slug,
      blurb: trainer.blurb,
      description: trainer.description,
      preset: trainer.preset,
      environment: trainer.environment,
      chapters: trainer.chapters,
      scoring: trainer.scoring,
      upsolving: trainer.upsolving,
      boardVisibility: trainer.boardVisibility,
      revealPolicy: trainer.revealPolicy,
    },
    items: entries.map(({ item, secret }) => ({
      chapterId: item.chapterId,
      kind: item.kind,
      title: item.title,
      difficulty: item.difficulty,
      points: item.points,
      maxSubmits: item.maxSubmits,
      prompt: item.prompt,
      media: item.media,
      config: item.config,
      secret,
      hint: item.hint,
      explanation: item.explanation,
    })),
  }
}
