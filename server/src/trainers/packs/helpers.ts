import {
  DEFAULT_AST_RULES,
  type TrainerAstRules,
  type TrainerDifficulty,
  type TrainerItemConfig,
  type TrainerItemKind,
  type TrainerItemMedia,
  type TrainerItemSecret,
  type TrainerOption,
  type TrainerPreset,
  type TrainerScoringRules,
} from '@shared/trainers'

export interface TrainerPackItemSeed {
  chapterIndex: number
  kind: TrainerItemKind
  title: string
  difficulty: TrainerDifficulty
  points: number
  maxSubmits?: number | null
  prompt: string
  media?: TrainerItemMedia | null
  config: Partial<TrainerItemConfig>
  secret: Partial<TrainerItemSecret>
  hint?: string
  explanation?: string
}

export interface TrainerPackDefinition {
  id: string
  title: string
  subtitle: string
  defaultSlug: string
  blurb: string
  description: string
  preset: TrainerPreset
  scoring: TrainerScoringRules
  chapters: string[]
  items: TrainerPackItemSeed[]
}

export const NO_LOOPS: TrainerAstRules = {
  ...DEFAULT_AST_RULES,
  forbidLoops: true,
  forbidComprehensions: true,
  forbidImports: ['scipy.spatial', 'sklearn'],
}

export const NO_LOOPS_ONLY: TrainerAstRules = {
  ...DEFAULT_AST_RULES,
  forbidLoops: true,
  forbidComprehensions: true,
  forbidImports: [],
}

/** Concise builder for 1-line Python expression micro-drills (`kind: 'expr'`). */
export function exprSeed(opts: {
  ch: number
  title: string
  prompt: string
  setup: string
  starter: string
  ref: string
  hidden: string
  hint: string
  explanation?: string
  points?: number
  difficulty?: TrainerDifficulty
  forbidComp?: boolean
}): TrainerPackItemSeed {
  return {
    chapterIndex: opts.ch,
    kind: 'expr',
    title: opts.title,
    difficulty: opts.difficulty ?? 1,
    points: opts.points ?? 10,
    prompt: opts.prompt,
    config: {
      setupCode: opts.setup.trim() + '\n',
      starterCode: opts.starter.trim(),
      ast: {
        ...DEFAULT_AST_RULES,
        forbidLoops: true,
        forbidComprehensions: opts.forbidComp ?? true,
      },
    },
    secret: {
      referenceCode: opts.ref.trim(),
      hiddenChecks: opts.hidden.trim(),
    },
    hint: opts.hint,
    explanation: opts.explanation ?? '',
  }
}

export function codeSeed(opts: {
  ch: number
  title: string
  prompt: string
  entry: string
  starter: string
  exampleLabel: string
  exampleCode: string
  ref: string
  hidden: string
  hint: string
  explanation?: string
  points?: number
  difficulty?: TrainerDifficulty
  ast?: TrainerAstRules
}): TrainerPackItemSeed {
  return {
    chapterIndex: opts.ch,
    kind: 'code',
    title: opts.title,
    difficulty: opts.difficulty ?? 2,
    points: opts.points ?? 15,
    prompt: opts.prompt,
    config: {
      entryName: opts.entry,
      starterCode: opts.starter.trim() + '\n',
      ast: opts.ast ?? NO_LOOPS,
      openExamples: [
        {
          id: 'ex1',
          label: opts.exampleLabel,
          code: opts.exampleCode.trim() + '\n',
        },
      ],
    },
    secret: {
      referenceCode: opts.ref.trim() + '\n',
      hiddenChecks: opts.hidden.trim() + '\n',
    },
    hint: opts.hint,
    explanation: opts.explanation ?? '',
  }
}

export function singleSeed(opts: {
  ch: number
  title: string
  prompt: string
  options: [string, string][]
  correct: string
  hint?: string
  explanation?: string
  points?: number
  difficulty?: TrainerDifficulty
  media?: TrainerItemMedia | null
}): TrainerPackItemSeed {
  const mapped: TrainerOption[] = opts.options.map(([id, text]) => ({ id, text }))
  return {
    chapterIndex: opts.ch,
    kind: 'single',
    title: opts.title,
    difficulty: opts.difficulty ?? 1,
    points: opts.points ?? 10,
    prompt: opts.prompt,
    media: opts.media ?? null,
    config: { options: mapped },
    secret: { correct: [opts.correct] },
    hint: opts.hint ?? '',
    explanation: opts.explanation ?? '',
  }
}

export function multipleSeed(opts: {
  ch: number
  title: string
  prompt: string
  options: [string, string][]
  correct: string[]
  hint?: string
  explanation?: string
  points?: number
  difficulty?: TrainerDifficulty
}): TrainerPackItemSeed {
  return {
    chapterIndex: opts.ch,
    kind: 'multiple',
    title: opts.title,
    difficulty: opts.difficulty ?? 1,
    points: opts.points ?? 10,
    prompt: opts.prompt,
    config: {
      partialCredit: true,
      options: opts.options.map(([id, text]) => ({ id, text })),
    },
    secret: { correct: opts.correct },
    hint: opts.hint ?? '',
    explanation: opts.explanation ?? '',
  }
}

export function numberSeed(opts: {
  ch: number
  title: string
  prompt: string
  value: number
  tolerance?: number
  unit?: string
  hint?: string
  explanation?: string
  points?: number
}): TrainerPackItemSeed {
  return {
    chapterIndex: opts.ch,
    kind: 'number',
    title: opts.title,
    difficulty: 1,
    points: opts.points ?? 10,
    prompt: opts.prompt,
    config: { unit: opts.unit ?? '' },
    secret: { number: { value: opts.value, tolerance: opts.tolerance ?? 0 } },
    hint: opts.hint ?? '',
    explanation: opts.explanation ?? '',
  }
}

export function textSeed(opts: {
  ch: number
  title: string
  prompt: string
  accepted: string[]
  hint?: string
  explanation?: string
  points?: number
}): TrainerPackItemSeed {
  return {
    chapterIndex: opts.ch,
    kind: 'text',
    title: opts.title,
    difficulty: 1,
    points: opts.points ?? 10,
    prompt: opts.prompt,
    config: {},
    secret: { accepted: opts.accepted },
    hint: opts.hint ?? '',
    explanation: opts.explanation ?? '',
  }
}

export function orderSeed(opts: {
  ch: number
  title: string
  prompt: string
  steps: [string, string][]
  hint?: string
  explanation?: string
  points?: number
  difficulty?: TrainerDifficulty
}): TrainerPackItemSeed {
  return {
    chapterIndex: opts.ch,
    kind: 'order',
    title: opts.title,
    difficulty: opts.difficulty ?? 2,
    points: opts.points ?? 15,
    prompt: opts.prompt,
    config: {
      partialCredit: false,
      options: opts.steps.map(([id, text]) => ({ id, text })),
    },
    secret: {
      correct: opts.steps.map(([id]) => id),
    },
    hint: opts.hint ?? '',
    explanation: opts.explanation ?? '',
  }
}
