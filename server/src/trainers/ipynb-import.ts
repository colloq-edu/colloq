/**
 * Importer for `.ipynb` exercise notebooks and `.json` (`colloq-trainer-v1`) archives.
 *
 * Supported `.ipynb` conventions:
 * - `# Notebook Title` sets the trainer title (if first H1).
 * - `## Chapter Name` starts a new chapter.
 * - `### Exercise Title [points: 20] [no-loops] [no-comp]` starts a task:
 *   - Question blocks in Markdown:
 *     - `- [x] Right option` / `- [ ] Wrong option` -> `single` (or `multiple` if 2+ `[x]`)
 *     - `[number: 3.14 +- 0.01]` -> `number`
 *     - `[text: variant1 | variant2]` -> `text`
 *   - Or followed by 1+ Python code cells:
 *     - Sections marked `# --- starter ---`, `# --- solution ---`, `# --- example ---`, `# --- hidden ---`
 *     - Or untagged code cell(s): `def fn(...):` becomes `referenceCode` (and auto-generates a clean
 *       `...` starter stub if `# --- starter ---` wasn't provided), while `assert` cells become
 *       open examples / hidden checks!
 */
import {
  DEFAULT_AST_RULES,
  DEFAULT_ITEM_CONFIG,
  DEFAULT_ITEM_SECRET,
  DEFAULT_SCORING_BY_PRESET,
  sanitizeScoringRules,
  trainerId,
  type TrainerChapter,
  type TrainerDifficulty,
  type TrainerItemConfig,
  type TrainerItemKind,
  type TrainerItemMedia,
  type TrainerItemSecret,
  type TrainerPreset,
  type TrainerScoringRules,
} from '@shared/trainers'
import type { TrainerExportArchive } from '@shared/trainers-api'

export interface ImportedTrainerSpec {
  title: string
  blurb: string
  description: string
  preset: TrainerPreset
  scoring: TrainerScoringRules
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
}

function cellText(source: unknown): string {
  if (typeof source === 'string') return source
  if (Array.isArray(source)) return source.map((s) => String(s ?? '')).join('')
  return ''
}

function makeStarterStub(code: string): { entryName: string; starter: string } {
  const fnMatch = code.match(/def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)(?:\s*->\s*([^\n:]+))?:/)
  const imports = code
    .split(/\r?\n/)
    .filter((line) => /^(?:import|from)\s+/.test(line.trim()))
    .join('\n')
  const header = imports || 'import numpy as np'
  if (!fnMatch) {
    return {
      entryName: 'ans',
      starter: `${header}\n\n# Запишите результат в переменную out\nout = None\n`,
    }
  }
  const [, fnName, args, ret] = fnMatch
  const retPart = ret ? ` -> ${ret.trim()}` : ''
  return {
    entryName: fnName,
    starter: `${header}\n\ndef ${fnName}(${args})${retPart}:\n    # Ваше решение\n    ...\n`,
  }
}

function splitTaggedCode(codeBlocks: string[]): {
  isExpr: boolean
  setup: string
  starter: string
  solution: string
  examples: string[]
  hidden: string
  entryName: string
} {
  const joined = codeBlocks.join('\n\n')
  const markerRe =
    /^#\s*---\s*(setup|fixture|starter|solution|reference|example|tests|hidden)\s*---\s*$/gim
  const matches = [...joined.matchAll(markerRe)]

  let setup = ''
  let starter = ''
  let solution = ''
  const examples: string[] = []
  const hiddenParts: string[] = []

  if (matches.length > 0) {
    for (let i = 0; i < matches.length; i++) {
      const tag = matches[i][1].toLowerCase()
      const start = (matches[i].index ?? 0) + matches[i][0].length
      const end = i + 1 < matches.length ? (matches[i + 1].index ?? joined.length) : joined.length
      const body = joined.slice(start, end).trim()
      if (!body) continue
      if (tag === 'setup' || tag === 'fixture') setup = body
      else if (tag === 'starter') starter = body
      else if (tag === 'solution' || tag === 'reference') solution = body
      else if (tag === 'example' || tag === 'tests') examples.push(body)
      else if (tag === 'hidden') hiddenParts.push(body)
    }
  } else {
    // Heuristic split across code cells: function definition cell(s) vs assertion cell(s)
    for (const block of codeBlocks) {
      const trimmed = block.trim()
      if (!trimmed) continue
      const hasDef = /\bdef\s+[A-Za-z_][A-Za-z0-9_]*\s*\(/.test(trimmed)
      const onlyAsserts = !hasDef && /\bassert(?:_allclose|_array_equal|_frame_equal)?\b/.test(trimmed)
      if (onlyAsserts) {
        examples.push(trimmed)
      } else if (!solution) {
        // Strip trailing asserts from single-cell exercise if present
        const lines = trimmed.split(/\r?\n/)
        const defLines: string[] = []
        const assertLines: string[] = []
        for (const l of lines) {
          if (/^assert\b|^np\.testing\.|^pd\.testing\./.test(l.trim())) assertLines.push(l)
          else defLines.push(l)
        }
        solution = defLines.join('\n').trim() || trimmed
        if (assertLines.length > 0) examples.push(assertLines.join('\n').trim())
      } else {
        hiddenParts.push(trimmed)
      }
    }
  }

  if (setup) {
    const refExpr = (solution || starter || 'df').trim()
    const starterExpr = starter ? starter.trim() : 'None'
    return {
      isExpr: true,
      setup: setup + '\n',
      starter: starterExpr === refExpr ? 'None' : starterExpr,
      solution: refExpr,
      examples,
      hidden: hiddenParts.join('\n# ---\n'),
      entryName: '',
    }
  }

  if (!solution && starter) solution = starter
  const stub = makeStarterStub(solution || starter)
  if (!starter) starter = stub.starter
  if (examples.length === 0 && hiddenParts.length === 0) {
    examples.push(`# Автоматическая проверка вызова ${stub.entryName}\n`)
  }
  return {
    isExpr: false,
    setup: '',
    starter: starter + '\n',
    solution: (solution || starter) + '\n',
    examples,
    hidden: hiddenParts.join('\n\n'),
    entryName: stub.entryName,
  }
}

export function importTrainerFromIpynb(rawJson: string, fallbackTitle = 'Импорт из тетради'): ImportedTrainerSpec {
  let nb: { cells?: { cell_type?: string; source?: unknown }[] }
  try {
    nb = JSON.parse(rawJson) as { cells?: { cell_type?: string; source?: unknown }[] }
  } catch {
    throw new Error('Файл .ipynb не является корректным JSON')
  }
  if (!Array.isArray(nb.cells)) {
    throw new Error('В файле .ipynb отсутствует список ячеек cells')
  }

  let title = fallbackTitle
  let description = ''
  const chapters: TrainerChapter[] = []
  let currentChapterId: string | null = null

  interface PendingTask {
    chapterId: string | null
    title: string
    points: number
    forbidLoops: boolean
    forbidComp: boolean
    hint: string
    promptLines: string[]
    codeCells: string[]
  }

  const tasks: PendingTask[] = []
  let currentTask: PendingTask | null = null

  const ensureChapter = (name: string): string => {
    const ch: TrainerChapter = { id: trainerId('ch', 8), title: name.slice(0, 80) }
    chapters.push(ch)
    currentChapterId = ch.id
    return ch.id
  }

  for (const cell of nb.cells) {
    const text = cellText(cell.source).trim()
    if (!text) continue

    if (cell.cell_type === 'markdown') {
      const lines = text.split(/\r?\n/)
      let idx = 0
      while (idx < lines.length) {
        const line = lines[idx]
        const h1 = line.match(/^#\s+(.+)$/)
        const h2 = line.match(/^##\s+(.+)$/)
        const h3 = line.match(/^###\s+(.+)$/)

        if (h1 && tasks.length === 0 && !currentTask) {
          title = h1[1].trim().slice(0, 140)
          idx++
          continue
        }
        if (h2) {
          if (currentTask) {
            tasks.push(currentTask)
            currentTask = null
          }
          ensureChapter(h2[1].trim())
          idx++
          continue
        }
        if (h3) {
          if (currentTask) tasks.push(currentTask)
          let rawHeading = h3[1].trim()
          let points = 15
          const ptsMatch = rawHeading.match(/\[points:\s*(\d+)\]/i)
          if (ptsMatch) {
            points = Math.max(1, Math.min(500, Number(ptsMatch[1])))
            rawHeading = rawHeading.replace(ptsMatch[0], '').trim()
          }
          const forbidLoops = /\[no-loops\]/i.test(rawHeading)
          const forbidComp = /\[no-comp\]/i.test(rawHeading)
          rawHeading = rawHeading.replace(/\[no-loops\]|\[no-comp\]/gi, '').trim()

          if (!currentChapterId) ensureChapter('Задания')
          currentTask = {
            chapterId: currentChapterId,
            title: rawHeading || `Задание ${tasks.length + 1}`,
            points,
            forbidLoops,
            forbidComp,
            hint: '',
            promptLines: [],
            codeCells: [],
          }
          idx++
          continue
        }

        if (currentTask) {
          const hintMatch = line.match(/^>\s*(?:Подсказка|Hint):\s*(.+)$/i)
          if (hintMatch) {
            currentTask.hint = hintMatch[1].trim()
          } else {
            currentTask.promptLines.push(line)
          }
        } else if (!description) {
          description = line.trim()
        }
        idx++
      }
    } else if (cell.cell_type === 'code') {
      if (!currentTask) {
        if (!currentChapterId) ensureChapter('Задания')
        currentTask = {
          chapterId: currentChapterId,
          title: `Задача ${tasks.length + 1}`,
          points: 15,
          forbidLoops: false,
          forbidComp: false,
          hint: '',
          promptLines: ['Реализуйте требуемую функцию Python.'],
          codeCells: [text],
        }
      } else {
        currentTask.codeCells.push(text)
      }
    }
  }
  if (currentTask) tasks.push(currentTask)

  if (tasks.length === 0) {
    throw new Error('В тетради .ipynb не найдено ни одного задания (используйте заголовки ### или ячейки с кодом)')
  }

  const items: ImportedTrainerSpec['items'] = tasks.map((t) => {
    const rawPrompt = t.promptLines.join('\n').trim()

    // Check if markdown task defines checklist options (- [x] / - [ ]) without code cells
    if (t.codeCells.length === 0) {
      const optionLines = t.promptLines.filter((l) => /^-\s*\[([ xX])\]\s+.+/.test(l.trim()))
      if (optionLines.length >= 2) {
        const options = optionLines.map((l, idx) => {
          const m = l.trim().match(/^-\s*\[([ xX])\]\s+(.+)$/)!
          return {
            id: `o${idx + 1}`,
            checked: m[1].toLowerCase() === 'x',
            text: m[2].trim(),
          }
        })
        const cleanPrompt = t.promptLines
          .filter((l) => !/^-\s*\[([ xX])\]\s+.+/.test(l.trim()))
          .join('\n')
          .trim()
        const correct = options.filter((o) => o.checked).map((o) => o.id)
        const kind: TrainerItemKind = correct.length > 1 ? 'multiple' : 'single'
        return {
          chapterId: t.chapterId,
          kind,
          title: t.title,
          difficulty: 1 as TrainerDifficulty,
          points: t.points,
          maxSubmits: null,
          prompt: cleanPrompt || t.title,
          media: null,
          config: {
            ...DEFAULT_ITEM_CONFIG,
            options: options.map(({ id, text }) => ({ id, text })),
            partialCredit: kind === 'multiple',
          },
          secret: {
            ...DEFAULT_ITEM_SECRET,
            correct: correct.length > 0 ? correct : [options[0].id],
          },
          hint: t.hint,
          explanation: '',
        }
      }

      const numMatch = rawPrompt.match(/\[number:\s*([+-]?\d+(?:\.\d+)?)(?:\s*\+-\s*(\d+(?:\.\d+)?))?\]/i)
      if (numMatch) {
        return {
          chapterId: t.chapterId,
          kind: 'number',
          title: t.title,
          difficulty: 1 as TrainerDifficulty,
          points: t.points,
          maxSubmits: null,
          prompt: rawPrompt.replace(numMatch[0], '').trim() || t.title,
          media: null,
          config: { ...DEFAULT_ITEM_CONFIG },
          secret: {
            ...DEFAULT_ITEM_SECRET,
            number: { value: Number(numMatch[1]), tolerance: Number(numMatch[2] ?? 0) },
          },
          hint: t.hint,
          explanation: '',
        }
      }

      const txtMatch = rawPrompt.match(/\[text:\s*([^\]]+)\]/i)
      if (txtMatch) {
        const accepted = txtMatch[1]
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean)
        return {
          chapterId: t.chapterId,
          kind: 'text',
          title: t.title,
          difficulty: 1 as TrainerDifficulty,
          points: t.points,
          maxSubmits: null,
          prompt: rawPrompt.replace(txtMatch[0], '').trim() || t.title,
          media: null,
          config: { ...DEFAULT_ITEM_CONFIG },
          secret: {
            ...DEFAULT_ITEM_SECRET,
            accepted: accepted.length > 0 ? accepted : ['ok'],
          },
          hint: t.hint,
          explanation: '',
        }
      }
    }

    const split = splitTaggedCode(t.codeCells)
    return {
      chapterId: t.chapterId,
      kind: split.isExpr ? 'expr' : 'code',
      title: t.title,
      difficulty: (t.points >= 20 ? 2 : 1) as TrainerDifficulty,
      points: t.points,
      maxSubmits: null,
      prompt: rawPrompt || t.title,
      media: null,
      config: {
        ...DEFAULT_ITEM_CONFIG,
        entryName: split.entryName,
        setupCode: split.setup,
        starterCode: split.starter,
        ast: {
          ...DEFAULT_AST_RULES,
          forbidLoops: t.forbidLoops,
          forbidComprehensions: t.forbidComp,
        },
        openExamples: split.examples.map((code, idx) => ({
          id: `ex${idx + 1}`,
          label: `Пример ${idx + 1}`,
          code,
        })),
      },
      secret: {
        ...DEFAULT_ITEM_SECRET,
        referenceCode: split.solution,
        hiddenChecks: split.hidden,
      },
      hint: t.hint,
      explanation: '',
    }
  })

  return {
    title,
    blurb: description.slice(0, 200),
    description,
    preset: 'trainer',
    scoring: { ...DEFAULT_SCORING_BY_PRESET.trainer },
    chapters,
    items,
  }
}

export function importTrainerFromArchiveJson(rawJson: string): ImportedTrainerSpec {
  let archive: TrainerExportArchive
  try {
    archive = JSON.parse(rawJson) as TrainerExportArchive
  } catch {
    throw new Error('JSON-файл повреждён')
  }
  if (archive?.format !== 'colloq-trainer-v1' || !archive.trainer || !Array.isArray(archive.items)) {
    throw new Error('Ожидался архив формата colloq-trainer-v1')
  }
  const preset: TrainerPreset = archive.trainer.preset === 'check' ? 'check' : 'trainer'
  const chapterMap = new Map<string, string>()
  const chapters: TrainerChapter[] = (archive.trainer.chapters ?? []).map((ch) => {
    const newId = trainerId('ch', 8)
    chapterMap.set(ch.id, newId)
    return { id: newId, title: String(ch.title || 'Глава').slice(0, 80) }
  })

  const items: ImportedTrainerSpec['items'] = archive.items.map((it) => ({
    chapterId: it.chapterId ? (chapterMap.get(it.chapterId) ?? chapters[0]?.id ?? null) : null,
    kind: it.kind,
    title: String(it.title || 'Задание').slice(0, 140),
    difficulty: (it.difficulty === 3 ? 3 : it.difficulty === 2 ? 2 : 1) as TrainerDifficulty,
    points: Math.max(1, Math.min(500, Math.round(Number(it.points) || 10))),
    maxSubmits: typeof it.maxSubmits === 'number' && it.maxSubmits > 0 ? Math.round(it.maxSubmits) : null,
    prompt: String(it.prompt || ''),
    media: it.media ?? null,
    config: {
      ...DEFAULT_ITEM_CONFIG,
      ...(it.config ?? {}),
      ast: { ...DEFAULT_AST_RULES, ...(it.config?.ast ?? {}) },
      openExamples: (it.config?.openExamples ?? []).map((ex) => ({ ...ex })),
      options: (it.config?.options ?? []).map((o) => ({ ...o })),
    },
    secret: {
      ...DEFAULT_ITEM_SECRET,
      ...(it.secret ?? {}),
    },
    hint: String(it.hint ?? ''),
    explanation: String(it.explanation ?? ''),
  }))

  return {
    title: String(archive.trainer.title || 'Импортированный тренажёр').slice(0, 140),
    blurb: String(archive.trainer.blurb || '').slice(0, 240),
    description: String(archive.trainer.description || '').slice(0, 4000),
    preset,
    scoring: sanitizeScoringRules(archive.trainer.scoring, preset),
    chapters,
    items,
  }
}
