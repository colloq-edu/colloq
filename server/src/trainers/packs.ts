/**
 * Built-in starter packs for Trainers & Tests (`A1 · Шаблоны`):
 * - `numpy-100`: 100 genuine NumPy vectorization micro-drills, functions & questions
 * - `pandas-100`: 100 genuine Pandas DataFrame/Series micro-drills, functions & questions
 * - `class-check-20`: 20-minute post-class check mixing questions, Pandas expression & Python code
 */
import {
  DEFAULT_AST_RULES,
  DEFAULT_ITEM_CONFIG,
  DEFAULT_ITEM_SECRET,
  defaultMaxSubmitsForKind,
  isExecutableItemKind,
  trainerId,
  type TrainerChapter,
  type TrainerDifficulty,
  type TrainerItemConfig,
  type TrainerItemKind,
  type TrainerItemMedia,
  type TrainerItemSecret,
} from '@shared/trainers'
import type { TrainerPackSummary } from '@shared/trainers-api'
import type { TrainerPackDefinition, TrainerPackItemSeed } from './packs/helpers.js'
import { NUMPY_100_PACK } from './packs/numpy100.js'
import { PANDAS_100_PACK } from './packs/pandas100.js'
import { CLASS_CHECK_20_PACK } from './packs/classCheck.js'

export type { TrainerPackDefinition, TrainerPackItemSeed }

export const TRAINER_PACKS: readonly TrainerPackDefinition[] = [
  NUMPY_100_PACK,
  PANDAS_100_PACK,
  CLASS_CHECK_20_PACK,
]

export function listTrainerPacks(): TrainerPackSummary[] {
  return TRAINER_PACKS.map((pack) => {
    const codeCount = pack.items.filter((i) => isExecutableItemKind(i.kind)).length
    return {
      id: pack.id,
      title: pack.title,
      subtitle: pack.subtitle,
      preset: pack.preset,
      itemCount: pack.items.length,
      chapterCount: pack.chapters.length,
      codeCount,
      questionCount: pack.items.length - codeCount,
    }
  })
}

export function getTrainerPack(packId: string): TrainerPackDefinition | null {
  return TRAINER_PACKS.find((p) => p.id === packId) ?? null
}

export function materializePackSeed(pack: TrainerPackDefinition): {
  chapters: TrainerChapter[]
  items: {
    chapterId: string | null
    kind: TrainerItemKind
    title: string
    difficulty: TrainerDifficulty
    points: number
    maxSubmits: number | null
    prompt: string
    media: TrainerItemMedia | null
    config: TrainerItemConfig
    secret: TrainerItemSecret
    hint: string
    explanation: string
  }[]
} {
  const chapters: TrainerChapter[] = pack.chapters.map((title) => ({
    id: trainerId('ch', 8),
    title,
  }))
  const items = pack.items.map((seed) => ({
    chapterId: chapters[seed.chapterIndex]?.id ?? chapters[0]?.id ?? null,
    kind: seed.kind,
    title: seed.title,
    difficulty: seed.difficulty,
    points: seed.points,
    maxSubmits: seed.maxSubmits ?? defaultMaxSubmitsForKind(seed.kind, pack.preset),
    prompt: seed.prompt,
    media: seed.media ?? null,
    config: {
      ...DEFAULT_ITEM_CONFIG,
      ...seed.config,
      ast: { ...DEFAULT_AST_RULES, ...(seed.config.ast ?? {}) },
      openExamples: (seed.config.openExamples ?? []).map((ex) => ({ ...ex })),
      options: (seed.config.options ?? []).map((o) => ({ ...o })),
    },
    secret: {
      ...DEFAULT_ITEM_SECRET,
      ...seed.secret,
      correct: [...(seed.secret.correct ?? [])],
      accepted: [...(seed.secret.accepted ?? [])],
      number: seed.secret.number ? { ...seed.secret.number } : { value: 0, tolerance: 0 },
    },
    hint: seed.hint ?? '',
    explanation: seed.explanation ?? '',
  }))
  return { chapters, items }
}
