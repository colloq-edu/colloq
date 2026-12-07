/**
 * Quizzes: the questions, their answers and how an answer is scored.
 *
 * One file for the rules both sides apply: the editor validates with the same
 * function the server refuses with, and the server scores with the same
 * function the results page explains. The design is
 * docs/architecture/quizzes.md; the wire is `quiz-protocol.ts`, the REST
 * shapes `quizzes-api.ts`.
 */

/* ------------------------------------------------------------------ kinds */

export type QuizQuestionKind = 'single' | 'multiple' | 'truefalse' | 'number' | 'text' | 'order' | 'poll'

export const QUIZ_KINDS: readonly QuizQuestionKind[] = [
  'single',
  'multiple',
  'truefalse',
  'number',
  'text',
  'order',
  'poll',
]

/** Kinds whose answer is picked among options. */
export function hasOptions(kind: QuizQuestionKind): boolean {
  return kind === 'single' || kind === 'multiple' || kind === 'poll' || kind === 'order'
}

export type QuizPointsMode = 'standard' | 'double' | 'none'

export const POINTS_BASE: Record<QuizPointsMode, number> = { standard: 1000, double: 2000, none: 0 }

/* ----------------------------------------------------------------- limits */

export const QUIZ_LIMITS = {
  questions: 100,
  title: 120,
  description: 1000,
  prompt: 500,
  option: 160,
  optionsMin: 2,
  optionsMax: 6,
  orderMin: 3,
  orderMax: 6,
  accepted: 10,
  textAnswer: 80,
  explanation: 1000,
  timeMin: 5,
  timeMax: 300,
  readingMax: 10,
  code: 4000,
  formula: 1000,
  chartPoints: 500,
  chartBars: 30,
  axis: 40,
  alt: 200,
  imageBytes: 2 * 1024 * 1024,
  name: 24,
  players: 1000,
} as const

/** The time presets the editor offers (Q2). */
export const TIME_PRESETS: readonly number[] = [10, 20, 30, 60, 90]

/** Letters of options: A–F. */
export function optionLetter(index: number): string {
  return String.fromCharCode(65 + index)
}

/* ------------------------------------------------------------------ media */

export type QuizCodeLanguage = 'python' | 'text' | 'sql' | 'cpp'

export const QUIZ_CODE_LANGUAGES: readonly QuizCodeLanguage[] = ['python', 'sql', 'cpp', 'text']

export type QuizChartType = 'scatter' | 'line' | 'bar'

export interface QuizChart {
  type: QuizChartType
  /** Axis captions. */
  x: string
  y: string
  /** Scatter and line: [x, y] pairs. */
  points: [number, number][]
  /** Bars: a label and a value each. */
  bars: { label: string; value: number }[]
  /** Show the chart on the phones too, not only on the projector. */
  phones: boolean
}

export type QuizMedia =
  | { kind: 'chart'; chart: QuizChart }
  | { kind: 'code'; language: QuizCodeLanguage; text: string }
  | { kind: 'formula'; tex: string }
  | { kind: 'image'; id: string; alt: string }

/** A picture's file name in a quiz's media folder: `<sha256 hex>.<ext>`. */
export const MEDIA_FILE = /^[a-f0-9]{64}\.(png|jpg|webp|gif)$/

export const MEDIA_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
}

/* -------------------------------------------------------------- questions */

export interface QuizOption {
  id: string
  text: string
}

export interface QuizQuestion {
  id: string
  kind: QuizQuestionKind
  prompt: string
  media: QuizMedia | null
  /**
   * single, multiple, poll: the options in the order the author wrote them.
   * order: the items IN THE RIGHT ORDER (players get them shuffled).
   */
  options: QuizOption[]
  /** single: one option id; multiple: at least one. Empty for the other kinds. */
  correct: string[]
  /** truefalse: the right answer. */
  truth: boolean
  /** number: the right value and the tolerance either side. */
  number: { value: number; tolerance: number }
  /** text: the accepted answers. */
  accepted: string[]
  /** Shown after the question closes, on the projector and the phones. */
  explanation: string
  /** Seconds the options are open. */
  timeLimit: number
  /** Seconds the question is shown before the options appear. */
  reading: number
  points: QuizPointsMode
  /** A faster right answer earns more. */
  speed: boolean
}

export interface QuizSettings {
  /** The top five after every question, or only at the end. */
  board: 'every' | 'end'
  /** Phones show the options of single/multiple/poll in a per-player order. */
  shuffle: boolean
}

export const DEFAULT_SETTINGS: QuizSettings = { board: 'every', shuffle: false }

/* ---------------------------------------------------------------- answers */

export type QuizAnswer =
  | { kind: 'single'; option: string }
  | { kind: 'multiple'; options: string[] }
  | { kind: 'truefalse'; value: boolean }
  | { kind: 'number'; value: number }
  | { kind: 'text'; value: string }
  | { kind: 'order'; items: string[] }
  | { kind: 'poll'; option: string }

export interface QuizScore {
  /** `null` for a poll: it has no right answer. */
  correct: boolean | null
  /** 0–1: the part of the answer that is right (partial credit for multiple and order). */
  share: number
  points: number
}

/* ------------------------------------------------------------------- ids */

const ID_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'

/** A short random id for questions and options. */
export function quizId(length = 10): string {
  const bytes = new Uint8Array(length)
  globalThis.crypto.getRandomValues(bytes)
  let out = ''
  for (const byte of bytes) out += ID_ALPHABET[byte % ID_ALPHABET.length]
  return out
}

/* -------------------------------------------------------------- defaults */

/** A fresh question of a kind, as the editor adds it. */
export function newQuestion(kind: QuizQuestionKind = 'single'): QuizQuestion {
  const options =
    kind === 'single' || kind === 'multiple' || kind === 'poll'
      ? [0, 1, 2, 3].map(() => ({ id: quizId(), text: '' }))
      : kind === 'order'
        ? [0, 1, 2].map(() => ({ id: quizId(), text: '' }))
        : []
  return {
    id: quizId(),
    kind,
    prompt: '',
    media: null,
    options,
    correct: kind === 'single' || kind === 'multiple' ? [options[0].id] : [],
    truth: true,
    number: { value: 0, tolerance: 0 },
    accepted: [],
    explanation: '',
    timeLimit: 20,
    reading: 3,
    points: kind === 'poll' ? 'none' : 'standard',
    speed: kind !== 'poll',
  }
}

/**
 * The same question as another kind, keeping what still means something.
 *
 * Switching single ↔ multiple ↔ poll keeps the options; to order keeps their
 * texts as items; to number or text drops them. The prompt, the
 * visualization, the timing and the explanation always stay.
 */
export function changeKind(question: QuizQuestion, kind: QuizQuestionKind): QuizQuestion {
  if (question.kind === kind) return question
  const fresh = newQuestion(kind)
  const keepOptions = hasOptions(kind) && hasOptions(question.kind) && question.options.length > 0
  const options = keepOptions ? question.options : fresh.options
  let correct: string[] = []
  if (kind === 'single') correct = [question.correct[0] ?? options[0]?.id].filter(Boolean) as string[]
  else if (kind === 'multiple') correct = question.correct.length ? [...question.correct] : [options[0]?.id].filter(Boolean) as string[]
  return {
    ...question,
    kind,
    options,
    correct: correct.filter((id) => options.some((option) => option.id === id)),
    points: kind === 'poll' ? 'none' : question.points === 'none' ? 'standard' : question.points,
    // A poll turns speed off; leaving it turns it back on (the default), or a
    // look at «Опрос» would leave the question paying flat points unnoticed.
    speed: kind === 'poll' ? false : question.kind === 'poll' ? true : question.speed,
  }
}

/* ------------------------------------------------------------ validation */

/** What is wrong with a question, as a code the screens put in words. */
export type QuizProblem =
  | 'prompt_empty'
  | 'prompt_long'
  | 'options_few'
  | 'options_many'
  | 'option_empty'
  | 'option_long'
  | 'options_same'
  | 'correct_none'
  | 'correct_one'
  | 'number_bad'
  | 'accepted_none'
  | 'accepted_many'
  | 'accepted_long'
  | 'explanation_long'
  | 'time_bad'
  | 'reading_bad'
  | 'media_bad'

/** Everything wrong with one question; empty — it can be played. */
export function questionProblems(question: QuizQuestion): QuizProblem[] {
  const problems: QuizProblem[] = []
  const prompt = question.prompt.trim()
  if (!prompt) problems.push('prompt_empty')
  if (question.prompt.length > QUIZ_LIMITS.prompt) problems.push('prompt_long')
  if (hasOptions(question.kind)) {
    const min = question.kind === 'order' ? QUIZ_LIMITS.orderMin : QUIZ_LIMITS.optionsMin
    const max = question.kind === 'order' ? QUIZ_LIMITS.orderMax : QUIZ_LIMITS.optionsMax
    if (question.options.length < min) problems.push('options_few')
    if (question.options.length > max) problems.push('options_many')
    if (question.options.some((option) => !option.text.trim())) problems.push('option_empty')
    if (question.options.some((option) => option.text.length > QUIZ_LIMITS.option)) problems.push('option_long')
    const texts = question.options.map((option) => normalizeAnswerText(option.text)).filter(Boolean)
    if (new Set(texts).size !== texts.length) problems.push('options_same')
  }
  if (question.kind === 'single' || question.kind === 'multiple') {
    const known = question.correct.filter((id) => question.options.some((option) => option.id === id))
    if (known.length === 0) problems.push('correct_none')
    else if (question.kind === 'single' && known.length !== 1) problems.push('correct_one')
  }
  if (question.kind === 'number') {
    const { value, tolerance } = question.number
    if (!Number.isFinite(value) || !Number.isFinite(tolerance) || tolerance < 0) problems.push('number_bad')
  }
  if (question.kind === 'text') {
    const accepted = question.accepted.map((text) => text.trim()).filter(Boolean)
    if (accepted.length === 0) problems.push('accepted_none')
    if (question.accepted.length > QUIZ_LIMITS.accepted) problems.push('accepted_many')
    if (question.accepted.some((text) => text.length > QUIZ_LIMITS.textAnswer)) problems.push('accepted_long')
  }
  if (question.explanation.length > QUIZ_LIMITS.explanation) problems.push('explanation_long')
  if (
    !Number.isInteger(question.timeLimit) ||
    question.timeLimit < QUIZ_LIMITS.timeMin ||
    question.timeLimit > QUIZ_LIMITS.timeMax
  ) {
    problems.push('time_bad')
  }
  if (!Number.isInteger(question.reading) || question.reading < 0 || question.reading > QUIZ_LIMITS.readingMax) {
    problems.push('reading_bad')
  }
  if (question.media && !mediaValid(question.media)) problems.push('media_bad')
  return problems
}

function mediaValid(media: QuizMedia): boolean {
  switch (media.kind) {
    case 'chart': {
      const chart = media.chart
      if (chart.x.length > QUIZ_LIMITS.axis || chart.y.length > QUIZ_LIMITS.axis) return false
      if (chart.type === 'bar') {
        return (
          chart.bars.length > 0 &&
          chart.bars.length <= QUIZ_LIMITS.chartBars &&
          chart.bars.every((bar) => Number.isFinite(bar.value) && bar.label.length <= QUIZ_LIMITS.axis)
        )
      }
      return (
        chart.points.length > 0 &&
        chart.points.length <= QUIZ_LIMITS.chartPoints &&
        chart.points.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
      )
    }
    case 'code':
      return media.text.trim().length > 0 && media.text.length <= QUIZ_LIMITS.code
    case 'formula':
      return media.tex.trim().length > 0 && media.tex.length <= QUIZ_LIMITS.formula
    case 'image':
      return MEDIA_FILE.test(media.id) && media.alt.length <= QUIZ_LIMITS.alt
  }
}

/* ---------------------------------------------------- reading untrusted JSON */

const str = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '')
const num = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback
const idOf = (value: unknown): string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{1,32}$/.test(value) ? value : quizId()

/**
 * A question from untrusted JSON, coerced into shape.
 *
 * Shape only: a field of the wrong type becomes its default and an overlong
 * string is cut. Whether the question can be PLAYED is `questionProblems`'s
 * business — a draft may be incomplete, and the editor saves drafts.
 */
export function readQuestion(input: unknown): QuizQuestion {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>
  const kind = QUIZ_KINDS.includes(raw.kind as QuizQuestionKind) ? (raw.kind as QuizQuestionKind) : 'single'
  const base = newQuestion(kind)
  /*
   * Option ids are unique within the question: an answer, a letter and the
   * order's key all go by id, so two options sharing one would be one option
   * twice. The first keeps the id (and with it any `correct` entry naming
   * it); a later duplicate gets a fresh one.
   */
  const seen = new Set<string>()
  const options = Array.isArray(raw.options)
    ? raw.options.slice(0, QUIZ_LIMITS.optionsMax).map((option) => {
        const o = (typeof option === 'object' && option !== null ? option : {}) as Record<string, unknown>
        let id = idOf(o.id)
        while (seen.has(id)) id = quizId()
        seen.add(id)
        return { id, text: str(o.text, QUIZ_LIMITS.option) }
      })
    : base.options
  const ids = new Set(options.map((option) => option.id))
  const numberRaw = (typeof raw.number === 'object' && raw.number !== null ? raw.number : {}) as Record<string, unknown>
  const points = (['standard', 'double', 'none'] as const).includes(raw.points as QuizPointsMode)
    ? (raw.points as QuizPointsMode)
    : base.points
  return {
    id: idOf(raw.id),
    kind,
    prompt: str(raw.prompt, QUIZ_LIMITS.prompt),
    media: readMedia(raw.media),
    options: hasOptions(kind) ? options : [],
    correct: Array.isArray(raw.correct)
      ? [...new Set(raw.correct.filter((id): id is string => typeof id === 'string' && ids.has(id)))]
      : [],
    truth: typeof raw.truth === 'boolean' ? raw.truth : true,
    number: {
      value: num(numberRaw.value, 0),
      tolerance: Math.max(0, num(numberRaw.tolerance, 0)),
    },
    accepted: Array.isArray(raw.accepted)
      ? raw.accepted.slice(0, QUIZ_LIMITS.accepted).map((text) => str(text, QUIZ_LIMITS.textAnswer))
      : [],
    explanation: str(raw.explanation, QUIZ_LIMITS.explanation),
    timeLimit: Math.round(Math.min(QUIZ_LIMITS.timeMax, Math.max(QUIZ_LIMITS.timeMin, num(raw.timeLimit, 20)))),
    reading: Math.round(Math.min(QUIZ_LIMITS.readingMax, Math.max(0, num(raw.reading, 3)))),
    points: kind === 'poll' ? 'none' : points,
    speed: kind === 'poll' ? false : typeof raw.speed === 'boolean' ? raw.speed : true,
  }
}

export function readMedia(input: unknown): QuizMedia | null {
  if (typeof input !== 'object' || input === null) return null
  const raw = input as Record<string, unknown>
  switch (raw.kind) {
    case 'chart': {
      const c = (typeof raw.chart === 'object' && raw.chart !== null ? raw.chart : {}) as Record<string, unknown>
      const type = (['scatter', 'line', 'bar'] as const).includes(c.type as QuizChartType)
        ? (c.type as QuizChartType)
        : 'scatter'
      const points = Array.isArray(c.points)
        ? c.points
            .slice(0, QUIZ_LIMITS.chartPoints)
            .filter((p): p is [number, number] => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(v)))
            .map(([x, y]) => [x, y] as [number, number])
        : []
      const bars = Array.isArray(c.bars)
        ? c.bars.slice(0, QUIZ_LIMITS.chartBars).flatMap((b) => {
            const bar = (typeof b === 'object' && b !== null ? b : {}) as Record<string, unknown>
            return Number.isFinite(bar.value) ? [{ label: str(bar.label, QUIZ_LIMITS.axis), value: bar.value as number }] : []
          })
        : []
      return {
        kind: 'chart',
        chart: {
          type,
          x: str(c.x, QUIZ_LIMITS.axis),
          y: str(c.y, QUIZ_LIMITS.axis),
          points,
          bars,
          phones: typeof c.phones === 'boolean' ? c.phones : true,
        },
      }
    }
    case 'code':
      return {
        kind: 'code',
        language: QUIZ_CODE_LANGUAGES.includes(raw.language as QuizCodeLanguage)
          ? (raw.language as QuizCodeLanguage)
          : 'python',
        text: str(raw.text, QUIZ_LIMITS.code),
      }
    case 'formula':
      return { kind: 'formula', tex: str(raw.tex, QUIZ_LIMITS.formula) }
    case 'image':
      return typeof raw.id === 'string' && MEDIA_FILE.test(raw.id)
        ? { kind: 'image', id: raw.id, alt: str(raw.alt, QUIZ_LIMITS.alt) }
        : null
    default:
      return null
  }
}

export function readSettings(input: unknown): QuizSettings {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>
  return {
    board: raw.board === 'end' ? 'end' : 'every',
    shuffle: raw.shuffle === true,
  }
}

/** An answer from untrusted JSON, or `null` when it does not fit the question. */
export function readAnswer(question: QuizQuestion, input: unknown): QuizAnswer | null {
  if (typeof input !== 'object' || input === null) return null
  const raw = input as Record<string, unknown>
  if (raw.kind !== question.kind) return null
  const ids = new Set(question.options.map((option) => option.id))
  switch (question.kind) {
    case 'single':
    case 'poll':
      return typeof raw.option === 'string' && ids.has(raw.option)
        ? ({ kind: question.kind, option: raw.option } as QuizAnswer)
        : null
    case 'multiple': {
      if (!Array.isArray(raw.options)) return null
      const picked = [...new Set(raw.options.filter((id): id is string => typeof id === 'string' && ids.has(id)))]
      return picked.length > 0 ? { kind: 'multiple', options: picked } : null
    }
    case 'truefalse':
      return typeof raw.value === 'boolean' ? { kind: 'truefalse', value: raw.value } : null
    case 'number':
      return typeof raw.value === 'number' && Number.isFinite(raw.value) ? { kind: 'number', value: raw.value } : null
    case 'text': {
      const value = str(raw.value, QUIZ_LIMITS.textAnswer).trim()
      return value ? { kind: 'text', value } : null
    }
    case 'order': {
      if (!Array.isArray(raw.items) || raw.items.length !== question.options.length) return null
      const items = raw.items.filter((id): id is string => typeof id === 'string' && ids.has(id))
      return new Set(items).size === question.options.length ? { kind: 'order', items } : null
    }
  }
}

/* ---------------------------------------------------------------- scoring */

/** How a text answer is compared: case, ё, spacing and a final period do not count. */
export function normalizeAnswerText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ')
    .replace(/\.$/, '')
    .trim()
}

/** The part of the answer that is right, 0–1; `null` for a poll. */
export function answerShare(question: QuizQuestion, answer: QuizAnswer): number | null {
  switch (answer.kind) {
    case 'poll':
      return null
    case 'single':
      return question.correct.includes(answer.option) ? 1 : 0
    case 'multiple': {
      const right = new Set(question.correct)
      if (right.size === 0) return 0
      let hits = 0
      let wrong = 0
      for (const id of answer.options) {
        if (right.has(id)) hits += 1
        else wrong += 1
      }
      return Math.max(0, (hits - wrong) / right.size)
    }
    case 'truefalse':
      return answer.value === question.truth ? 1 : 0
    case 'number':
      return Math.abs(answer.value - question.number.value) <= question.number.tolerance + 1e-9 ? 1 : 0
    case 'text': {
      const given = normalizeAnswerText(answer.value)
      return question.accepted.some((text) => normalizeAnswerText(text) === given && given !== '') ? 1 : 0
    }
    case 'order': {
      const n = question.options.length
      if (n === 0) return 0
      let placed = 0
      for (let i = 0; i < n; i += 1) if (answer.items[i] === question.options[i].id) placed += 1
      return placed / n
    }
  }
}

/**
 * Score one answer.
 *
 * `timeMs` is measured by the server from the opening of the options; with
 * speed on, an instant right answer earns the whole base and one at the last
 * moment half of it (docs/architecture/quizzes.md §1).
 */
export function scoreAnswer(question: QuizQuestion, answer: QuizAnswer, timeMs: number): QuizScore {
  const share = answerShare(question, answer)
  if (share === null) return { correct: null, share: 0, points: 0 }
  const base = POINTS_BASE[question.points]
  const limitMs = question.timeLimit * 1000
  const t = Math.min(Math.max(timeMs, 0), limitMs)
  const speed = question.speed ? 1 - t / (2 * limitMs) : 1
  return { correct: share >= 1, share, points: Math.round(base * share * speed) }
}

/** The largest score a quiz can give: every question right at once. */
export function maxScore(questions: readonly QuizQuestion[]): number {
  return questions.reduce((sum, question) => sum + (question.kind === 'poll' ? 0 : POINTS_BASE[question.points]), 0)
}

/* --------------------------------------------------------------- shuffling */

/** A 32-bit FNV-1a hash: a stable seed from strings. */
export function hash32(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** A permutation of `items` fixed by `seed` (mulberry32 + Fisher–Yates). */
export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  let state = hash32(seed)
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const out = [...items]
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * The order in which one player sees a question's options.
 *
 * `order` is always shuffled — its options ARE the answer — and never left in
 * the right order when it can be helped. The others follow the quiz's
 * `shuffle` setting.
 */
export function optionsFor(question: QuizQuestion, playerSeed: string | null, shuffle: boolean): QuizOption[] {
  if (question.kind === 'order') {
    const seed = `${playerSeed ?? 'room'}:${question.id}`
    let out = seededShuffle(question.options, seed)
    for (let attempt = 1; attempt < 8 && out.every((option, i) => option.id === question.options[i].id); attempt += 1) {
      out = seededShuffle(question.options, `${seed}:${attempt}`)
    }
    return out
  }
  if (!shuffle || playerSeed === null || !hasOptions(question.kind)) return question.options
  return seededShuffle(question.options, `${playerSeed}:${question.id}`)
}

/* ----------------------------------------------------------------- places */

export interface QuizStandingInput {
  playerId: string
  name: string
  score: number
  /** Sum of answer times, ms: breaks ties (the faster total ranks higher). */
  timeMs: number
}

/**
 * Places, distinct: the higher score first, a tie goes to the faster total
 * time, then the name (the owner's rule for every board: «места на доске
 * разные»).
 */
export function rankStandings<T extends QuizStandingInput>(rows: readonly T[]): (T & { place: number })[] {
  return [...rows]
    .sort((a, b) => b.score - a.score || a.timeMs - b.timeMs || a.name.localeCompare(b.name, 'ru'))
    .map((row, i) => ({ ...row, place: i + 1 }))
}

/* -------------------------------------------------------- chart from text */

/**
 * Points or bars from pasted text: CSV, TSV, or the output of
 * `df.to_csv()` with its index column.
 *
 * Two numeric columns make points (the first pair of numeric columns, after
 * an index if there is one); a text column and a numeric one make bars. A
 * header row is recognised by its non-numeric cells and becomes the axis
 * captions.
 */
export function chartFromText(
  text: string,
): { kind: 'points'; points: [number, number][]; x: string; y: string } | { kind: 'bars'; bars: { label: string; value: number }[]; x: string; y: string } | null {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length === 0) return null
  const sep = lines[0].includes('\t') ? '\t' : lines[0].includes(';') && !lines[0].includes(',') ? ';' : ','
  const rows = lines.map((line) => line.split(sep).map((cell) => cell.trim().replace(/^"(.*)"$/, '$1')))
  const asNumber = (cell: string): number | null => {
    if (cell === '') return null
    const value = Number(cell.replace(/\s/g, '').replace(/,(?=\d+$)/, '.'))
    return Number.isFinite(value) ? value : null
  }
  const header = rows[0].some((cell, i) => i > 0 && asNumber(cell) === null) || rows[0].every((cell) => asNumber(cell) === null)
  const body = header ? rows.slice(1) : rows
  if (body.length === 0) return null
  const width = Math.max(...body.map((row) => row.length))
  const numeric: number[] = []
  for (let col = 0; col < width; col += 1) {
    if (body.every((row) => row[col] !== undefined && asNumber(row[col]) !== null)) numeric.push(col)
  }
  const names = header ? rows[0] : []
  // A pandas index is the first column, numeric, 0..n-1, often with an empty header.
  const isIndex = (col: number) =>
    col === 0 && header && (names[0] ?? '') === '' && body.every((row, i) => asNumber(row[0]) === i)
  const valueCols = numeric.filter((col) => !isIndex(col))
  if (valueCols.length >= 2) {
    const [cx, cy] = valueCols
    return {
      kind: 'points',
      points: body.slice(0, QUIZ_LIMITS.chartPoints).map((row) => [asNumber(row[cx])!, asNumber(row[cy])!]),
      x: (names[cx] ?? '').slice(0, QUIZ_LIMITS.axis),
      y: (names[cy] ?? '').slice(0, QUIZ_LIMITS.axis),
    }
  }
  if (valueCols.length === 1) {
    const cv = valueCols[0]
    const cl = [...Array(width).keys()].find((col) => !numeric.includes(col)) ?? (isIndex(0) ? 0 : -1)
    if (cl === -1) return null
    return {
      kind: 'bars',
      bars: body.slice(0, QUIZ_LIMITS.chartBars).map((row) => ({
        label: (row[cl] ?? '').slice(0, QUIZ_LIMITS.axis),
        value: asNumber(row[cv])!,
      })),
      x: (names[cl] ?? '').slice(0, QUIZ_LIMITS.axis),
      y: (names[cv] ?? '').slice(0, QUIZ_LIMITS.axis),
    }
  }
  return null
}

/* -------------------------------------------------------------------- PIN */

/** A run's PIN: six digits, never starting with 0 (it is read aloud and typed). */
export const PIN_PATTERN = /^[1-9]\d{5}$/

/** «482913» → «482 913», the way the projector and the phone show it. */
export function pinSpaced(pin: string): string {
  return pin.length === 6 ? `${pin.slice(0, 3)} ${pin.slice(3)}` : pin
}

/** What a person typed as a PIN: digits only (spaces, dashes dropped). */
export function readPin(text: string): string {
  return text.replace(/\D/g, '').slice(0, 6)
}

/** A player's name: trimmed, inner spaces collapsed, ≤ 24 characters; `null` — none left. */
export function readPlayerName(text: unknown): string | null {
  if (typeof text !== 'string') return null
  // Control and format characters (zero-width, bidi) make two names look alike.
  const clean = text.replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim()
  if (!clean) return null
  return [...clean].slice(0, QUIZ_LIMITS.name).join('')
}

/** The key two names collide on: case, ё and spacing do not make a different name. */
export function playerNameKey(name: string): string {
  return normalizeAnswerText(name).replace(/\.$/, '')
}

/* ------------------------------------------------------------- inline text */

export type QuizTextPart = { kind: 'text' | 'math' | 'code'; value: string }

/**
 * A prompt, an option or an explanation, split into its only markup:
 * `$…$` is a formula and `` `…` `` is code; `\$` is a dollar sign. An
 * unclosed `$` or backtick is text, so «стоит $5» reads as written.
 */
export function quizTextParts(text: string): QuizTextPart[] {
  const parts: QuizTextPart[] = []
  let plain = ''
  const flush = () => {
    if (plain) parts.push({ kind: 'text', value: plain })
    plain = ''
  }
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (ch === '\\' && text[i + 1] === '$') {
      plain += '$'
      i += 2
      continue
    }
    if (ch === '`' || ch === '$') {
      const end = text.indexOf(ch, i + 1)
      const inner = end === -1 ? '' : text.slice(i + 1, end)
      // `$$` and `$ $` are not formulas: a price, a pair of dollars.
      if (end !== -1 && inner.trim() !== '' && !(ch === '$' && inner.includes('\n'))) {
        flush()
        parts.push({ kind: ch === '$' ? 'math' : 'code', value: inner })
        i = end + 1
        continue
      }
    }
    plain += ch
    i += 1
  }
  flush()
  return parts
}

/* -------------------------------------------------------------- chart axes */

/** Round tick values covering [min, max]: 3–6 of them, at 1, 2 or 5 × 10ⁿ steps. */
export function niceTicks(min: number, max: number, wanted = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0]
  if (min === max) {
    const pad = Math.abs(min) > 0 ? Math.abs(min) * 0.5 : 1
    min -= pad
    max += pad
  }
  const raw = (max - min) / Math.max(1, wanted - 1)
  const power = 10 ** Math.floor(Math.log10(raw))
  // The round step whose ticks, covering the data, come closest to `wanted`.
  const span = (step: number) => {
    const first = Math.floor(min / step + 1e-9) * step
    const last = Math.ceil(max / step - 1e-9) * step
    return { first, count: Math.round((last - first) / step) + 1 }
  }
  // Among the steps giving a sensible count (wanted − 1 … wanted + 2 ticks),
  // the one that wastes the least of the plot beyond the data: 0–20–40 for
  // data up to 21 leaves half the chart empty, 0–10–20–30 does not.
  let step = power
  let best = Infinity
  for (const k of [1, 2, 5, 10]) {
    const { first, count } = span(k * power)
    const miss = Math.abs(count - wanted)
    const waste = ((first + (count - 1) * k * power - first) - (max - min)) / (max - min)
    const score = count >= wanted - 1 && count <= wanted + 2 ? waste : 10 + miss
    if (score < best) {
      best = score
      step = k * power
    }
  }
  const { first, count } = span(step)
  const ticks: number[] = []
  for (let i = 0; i < Math.min(count, 12); i += 1) ticks.push(Number((first + i * step).toPrecision(12)))
  return ticks
}

/** A tick as the axis shows it: «0,5», «1 000», «2e-7» (Russian decimal comma by default). */
export function tickLabel(value: number, locale = 'ru'): string {
  if (value !== 0 && (Math.abs(value) >= 1e6 || Math.abs(value) < 1e-3)) return value.toExponential(0).replace('+', '')
  return value.toLocaleString(locale, { maximumFractionDigits: 3 })
}
