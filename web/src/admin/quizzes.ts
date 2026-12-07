/**
 * The «Квизы» tab: its client and the decisions its screens take, out of the
 * components (Paper «22 · Квизы», Q1–Q3 and R1; docs/architecture/quizzes.md).
 *
 * No Svelte here, and the browser only where a door is opened: these are the
 * words and numbers a teacher acts on with a hall waiting — which quiz is a
 * draft and why, what a question will cost the hall in seconds, which run is
 * live, which question was the hardest — and a slip in them shows only in
 * front of that hall.
 *
 * What is not here: the rules the server applies. Whether a question can be
 * played, how an answer scores, how pasted text becomes a chart all live in
 * `shared/quizzes.ts` and are called from there; a second copy of any of them
 * would not crash, it would quietly disagree with the server's refusal.
 */
import { formatDate, formatNumber, getLocale, tr, type Locale } from '@shared/i18n'
import {
  MEDIA_TYPES,
  QUIZ_LIMITS,
  chartFromText,
  newQuestion,
  questionProblems,
  quizId,
  quizTextParts,
  type QuizChart,
  type QuizChartType,
  type QuizMedia,
  type QuizProblem,
  type QuizQuestion,
  type QuizQuestionKind,
} from '@shared/quizzes'
import type { QuizPhase } from '@shared/quiz-protocol'
import type {
  QuizCreate,
  QuizFull,
  QuizList,
  QuizListRow,
  QuizLiveRun,
  QuizMediaUploaded,
  QuizPlayerResult,
  QuizQuestionStats,
  QuizRunResults,
  QuizRunStarted,
  QuizRunSummary,
  QuizRunsList,
  QuizSave,
} from '@shared/quizzes-api'
import { AdminApiError, adminRequest } from '@/lib/adminApi'

/* ------------------------------------------------------------------ client */

const one = (id: string): string => `/quizzes/${encodeURIComponent(id)}`
const runOf = (runId: string): string => `/quiz-runs/${encodeURIComponent(runId)}`
const body = (value: unknown): RequestInit => ({ body: JSON.stringify(value) })

/**
 * The staff doors (docs/architecture/quizzes.md §4), through the panel's one
 * request function: the cookie, a 401 and a dropped Wi-Fi read the same here
 * as on every other tab, and a refusal keeps its body (`{reason:'stale',
 * revision}`, `{reason:'invalid', problems}`) for the screen to act on.
 */
export const quizzesApi = {
  /** Q1: every quiz the caller may see, and the runs live right now. */
  list: (): Promise<QuizList> => adminRequest<QuizList>('/quizzes'),
  create: (create: QuizCreate): Promise<QuizFull> =>
    adminRequest<QuizFull>('/quizzes', { method: 'POST', ...body(create) }),
  get: (id: string): Promise<QuizFull> => adminRequest<QuizFull>(one(id)),
  /** The whole quiz against the revision it was read at; 409 `{reason:'stale'}` when another tab saved first. */
  save: (id: string, save: QuizSave): Promise<QuizFull> =>
    adminRequest<QuizFull>(one(id), { method: 'PUT', ...body(save) }),
  duplicate: (id: string): Promise<QuizFull> => adminRequest<QuizFull>(`${one(id)}/duplicate`, { method: 'POST' }),
  remove: (id: string): Promise<void> => adminRequest<void>(one(id), { method: 'DELETE' }),
  /**
   * A picture as the raw body, labelled with its own type: the server names
   * the file by its hash and answers the name. The label is the file's, not
   * JSON — `adminRequest` puts its own only where the caller put none.
   */
  uploadMedia: (id: string, file: Blob): Promise<QuizMediaUploaded> =>
    adminRequest<QuizMediaUploaded>(`${one(id)}/media`, {
      method: 'POST',
      body: file,
      headers: { 'content-type': file.type || 'application/octet-stream' },
    }),
  /** Where a picture of the quiz is read from: the editor's previews. */
  mediaUrl: (id: string, file: string): string => `/api/admin${one(id)}/media/${encodeURIComponent(file)}`,
  /** A run in the lobby; refused `{reason:'invalid', problems}` or `{reason:'empty'}`. */
  start: (id: string): Promise<QuizRunStarted> => adminRequest<QuizRunStarted>(`${one(id)}/runs`, { method: 'POST' }),
  /** The quiz's runs, the newest first. */
  runs: (id: string): Promise<QuizRunsList> => adminRequest<QuizRunsList>(`${one(id)}/runs`),
  /** R1. */
  results: (runId: string): Promise<QuizRunResults> => adminRequest<QuizRunResults>(runOf(runId)),
  /** The downloads are addresses, not bytes: a plain link, and the browser saves the file. */
  csvUrl: (runId: string): string => `/api/admin${runOf(runId)}/results.csv`,
  xlsxUrl: (runId: string): string => `/api/admin${runOf(runId)}/results.xlsx`,
}

/* ----------------------------------------------------------------- routes */

export const QUIZZES_PATH = '/admin/quizzes'

/**
 * `/admin/quizzes/<id>` — the editor. `question` opens it on one question;
 * `check` on the first one that cannot be played yet (the list's «Запустить»
 * refused, and the editor knows the order the refusal does not carry).
 */
export function quizPath(id: string, options: { question?: string | null; check?: boolean } = {}): string {
  const query = new URLSearchParams()
  if (options.question) query.set('q', options.question)
  if (options.check) query.set('check', '1')
  const tail = query.toString()
  return `${QUIZZES_PATH}/${encodeURIComponent(id)}${tail ? `?${tail}` : ''}`
}

/** `/admin/quizzes/<id>/runs/<runId>` — the results of one run (R1). */
export function runPath(quizId: string, runId: string): string {
  return `${QUIZZES_PATH}/${encodeURIComponent(quizId)}/runs/${encodeURIComponent(runId)}`
}

/** The projector page the teacher drives a run from (docs/architecture/quizzes.md §7). */
export function hostPath(runId: string): string {
  return `/q/host/${encodeURIComponent(runId)}`
}

export type QuizRoute =
  | { screen: 'list' }
  | { screen: 'editor'; id: string }
  | { screen: 'results'; id: string; runId: string }

/**
 * The address read back. A tail the tab does not know — a typo, a `/runs`
 * without a run — opens the quiz itself: the id is the part people copy.
 */
export function readQuizRoute(path: string): QuizRoute | null {
  const clean = path.replace(/\/+$/, '')
  if (clean === QUIZZES_PATH) return { screen: 'list' }
  const match = /^\/admin\/quizzes\/([A-Za-z0-9_-]{1,64})(?:\/runs\/([A-Za-z0-9_-]{1,64}))?(?:\/.*)?$/.exec(clean)
  if (!match) return null
  if (match[2]) return { screen: 'results', id: match[1], runId: match[2] }
  return { screen: 'editor', id: match[1] }
}

/* --------------------------------------------------------------- the list */

/** A quiz that cannot be launched yet: no question at all, or one the server would refuse. */
export function isDraft(row: Pick<QuizListRow, 'questions' | 'invalid'>): boolean {
  return row.questions === 0 || row.invalid > 0
}

export type QuizGroupKey = 'ready' | 'draft'

/**
 * The rows of Q1 in its two groups, filtered by the search. Ready ones by
 * their last run (the one the teacher ran last week is the one they look
 * for), never-run ones after them by the last edit; drafts by the last edit.
 * Empty groups are not returned.
 */
export function groupQuizzes(rows: readonly QuizListRow[], query = ''): { key: QuizGroupKey; rows: QuizListRow[] }[] {
  const needle = query.trim().toLowerCase()
  const shown = needle
    ? rows.filter((row) =>
        [row.quiz.title, row.quiz.description, row.course?.name ?? ''].some((text) => text.toLowerCase().includes(needle)),
      )
    : [...rows]
  const ready = shown
    .filter((row) => !isDraft(row))
    .sort((a, b) => (b.lastRunAt ?? -1) - (a.lastRunAt ?? -1) || b.quiz.updatedAt - a.quiz.updatedAt)
  const drafts = shown.filter(isDraft).sort((a, b) => b.quiz.updatedAt - a.quiz.updatedAt)
  return [
    { key: 'ready' as const, rows: ready },
    { key: 'draft' as const, rows: drafts },
  ].filter((group) => group.rows.length > 0)
}

/** The live run of each quiz, the newest when a quiz is played in two halls at once. */
export function liveByQuiz(live: readonly QuizLiveRun[]): Map<string, QuizLiveRun> {
  const out = new Map<string, QuizLiveRun>()
  for (const run of live) {
    const known = out.get(run.quizId)
    if (!known || run.startedAt > known.startedAt) out.set(run.quizId, run)
  }
  return out
}

/** The line under a ready quiz's title: what it is about, and whose course it belongs to. */
export function quizMeta(row: Pick<QuizListRow, 'quiz' | 'course'>): string {
  const parts: string[] = []
  const about = row.quiz.description.trim().split('\n')[0]
  if (about) parts.push(about.length > 90 ? `${about.slice(0, 89)}…` : about)
  parts.push(row.course ? tr('admin.quizzes.courseMeta', { name: row.course.name }) : tr('admin.quizzes.noCourseMeta'))
  return parts.join(' · ')
}

/**
 * Why a draft is one, in the list's words. The list row carries how many
 * questions are not ready, not which — the editor names the first one.
 */
export function draftNote(row: Pick<QuizListRow, 'questions' | 'invalid'>): string {
  if (row.questions === 0) return tr('admin.quizzes.draft.empty')
  return tr('admin.quizzes.draft.invalid', { count: row.invalid })
}

/** «68 %» — a share as the panel shows it; a dash when there is none yet. */
export function percent(share: number | null): string {
  if (share === null || !Number.isFinite(share)) return '—'
  return `${formatNumber(Math.round(share * 100))} %`
}

const pad2 = (n: number): string => String(n).padStart(2, '0')

/** «14:06» on the reader's clock. */
export function clockOf(at: number): string {
  const date = new Date(at)
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

function dayIndex(at: number): number {
  const date = new Date(at)
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000)
}

/** «2 дек», «2 дек 2025» — a day without the period Intl puts after a Russian short month. */
export function shortDay(at: number, now: number): string {
  const sameYear = new Date(at).getFullYear() === new Date(now).getFullYear()
  return formatDate(at, sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' })
    .replace(/\.(?=\s|$)/g, '')
    .replace(/\s*г$/, '')
}

/** «сегодня», «вчера», «2 дек»: a day as the list says it. */
export function dayWords(at: number, now: number): string {
  const days = dayIndex(now) - dayIndex(at)
  if (days === 0) return tr('admin.quizzes.today')
  if (days === 1) return tr('admin.quizzes.yesterday')
  return shortDay(at, now)
}

/** «сегодня, 14:06», «2 дек, 10:40» — when a quiz was last run (Q1). */
export function momentWords(at: number, now: number): string {
  return `${dayWords(at, now)}, ${clockOf(at)}`
}

/** «изменён вчера» — under a quiz that has never been run. */
export function editedWords(at: number, now: number): string {
  return tr('admin.quizzes.edited', { when: dayWords(at, now) })
}

/** Where a live run is, in a word: the lobby, a question, the final. */
export function phaseWords(phase: QuizPhase): string {
  return tr(`admin.quizzes.phase.${phase}`)
}

/**
 * The «ВОПРОС 7 / 12» of the live strip and its bar: the question being
 * played, or the lobby's nothing and the final's everything.
 */
export function liveProgress(run: Pick<QuizLiveRun, 'phase' | 'index' | 'total'>): { label: string; share: number } {
  if (run.phase === 'final') return { label: phaseWords('final'), share: 1 }
  if (run.index === null || run.phase === 'lobby') return { label: phaseWords('lobby'), share: 0 }
  const shown = Math.min(run.index + 1, Math.max(run.total, 1))
  return { label: `${shown} / ${run.total}`, share: run.total > 0 ? shown / run.total : 0 }
}

/* ------------------------------------------------------------- the editor */

/** The kinds in the order the editor's tabs draw them (Q2). */
export const KIND_ORDER: readonly QuizQuestionKind[] = ['single', 'multiple', 'truefalse', 'number', 'text', 'order', 'poll']

/** «Один ответ», «Верно / неверно» — the kind's tab. */
export function kindWords(kind: QuizQuestionKind): string {
  return tr(`admin.quizzes.kind.${kind}`)
}

/** A prompt without its marks, for a line that has no room for a formula: `$R^2$` reads «R^2». */
export function plainText(text: string): string {
  return quizTextParts(text)
    .map((part) => part.value)
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

/** The media's one word in a note: «график», «код», «формула», «картинка». */
export function mediaWord(media: QuizMedia): string {
  return tr(`admin.quizzes.mediaWord.${media.kind}`)
}

/** A number as the panel writes it: «0,5», «1 000». */
export function numberWords(value: number): string {
  return formatNumber(value, { maximumFractionDigits: 6 })
}

/**
 * The second line of a question in the left column (Q2): its kind and what
 * makes it unlike the others — «один ответ · график», «число ± 0,5 ·
 * картинка», «опрос · без очков», «число · двойные очки».
 */
export function questionNote(question: QuizQuestion): string {
  const parts: string[] = []
  if (question.kind === 'number' && question.number.tolerance > 0) {
    parts.push(tr('admin.quizzes.note.numberTolerance', { tolerance: numberWords(question.number.tolerance) }))
  } else {
    parts.push(tr(`admin.quizzes.note.${question.kind}`))
  }
  if (question.media) parts.push(mediaWord(question.media))
  if (question.kind !== 'poll' && question.points === 'double') parts.push(tr('admin.quizzes.note.double'))
  if (question.kind === 'poll' || question.points === 'none') parts.push(tr('admin.quizzes.note.noPoints'))
  return parts.join(' · ')
}

/** Seconds a quiz takes the hall: each question's reading pause and its time, and nothing for the boards. */
export function quizSeconds(questions: readonly Pick<QuizQuestion, 'timeLimit' | 'reading'>[]): number {
  return questions.reduce((sum, question) => sum + question.timeLimit + question.reading, 0)
}

/** «5:40» — the left column's total. */
export function clockWords(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds))
  return `${Math.floor(whole / 60)}:${pad2(whole % 60)}`
}

/**
 * «~6 мин» — the top bar's estimate: the questions' own seconds and about
 * fifteen more each for the answer and the board, which is what the hall
 * actually spends.
 */
export function minutesWords(questions: readonly Pick<QuizQuestion, 'timeLimit' | 'reading'>[]): string {
  const minutes = Math.max(1, Math.round((quizSeconds(questions) + questions.length * 15) / 60))
  return tr('admin.quizzes.aboutMinutes', { count: minutes })
}

/** «20 с». */
export function secondsShort(seconds: number): string {
  return tr('admin.quizzes.seconds', { count: seconds })
}

/** A problem code in the words of the editor («не отмечен верный ответ»). */
export function problemWords(problem: QuizProblem): string {
  return tr(`admin.quizzes.problem.${problem}`)
}

/** The first question that cannot be played, in the quiz's order; null — every one can. */
export function firstProblem(
  questions: readonly QuizQuestion[],
): { index: number; id: string; problem: QuizProblem } | null {
  for (const [index, question] of questions.entries()) {
    const problems = questionProblems(question)
    if (problems.length > 0) return { index, id: question.id, problem: problems[0] }
  }
  return null
}

/** «Вопрос 4: не отмечен верный ответ» — why «Запустить» will not go. */
export function problemLine(index: number, problem: QuizProblem): string {
  return tr('admin.quizzes.problemAt', { number: index + 1, problem: problemWords(problem) })
}

/** The list after one item moved from `from` to `to`; the same list when the move goes nowhere. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const out = [...list]
  if (from < 0 || from >= out.length || to < 0 || to >= out.length || from === to) return out
  const [item] = out.splice(from, 1)
  out.splice(to, 0, item)
  return out
}

/**
 * A copy of a question to lay down beside it («Дублировать»): new ids for it
 * and its options, the right answers following their options.
 */
export function copyQuestion(question: QuizQuestion, fresh: () => string = quizId): QuizQuestion {
  const ids = new Map(question.options.map((option) => [option.id, fresh()]))
  return {
    ...question,
    id: fresh(),
    media: question.media ? (JSON.parse(JSON.stringify(question.media)) as QuizMedia) : null,
    options: question.options.map((option) => ({ id: ids.get(option.id)!, text: option.text })),
    correct: question.correct.flatMap((id) => (ids.has(id) ? [ids.get(id)!] : [])),
    number: { ...question.number },
    accepted: [...question.accepted],
  }
}

/**
 * A fresh question placed after `after`: the kind and the rhythm (time,
 * pause) of the question the teacher was on — a quiz is usually written in
 * one pace — and a poll's neighbour is a question with an answer again.
 */
export function nextQuestion(after: QuizQuestion | null): QuizQuestion {
  if (!after) return newQuestion('single')
  const fresh = newQuestion(after.kind === 'poll' ? 'single' : after.kind)
  return { ...fresh, timeLimit: after.timeLimit, reading: after.reading }
}

/**
 * The projector's night palette as custom properties (index.css' dark set),
 * for a preview drawn inside the light panel: the shared quiz components
 * read tokens, so the same components paint night colours inside it.
 */
export const NIGHT_PALETTE = [
  '--canvas: 6 12 28',
  '--surface: 10 19 48',
  '--raised: 14 27 61',
  '--sunken: 6 12 28',
  '--line: 22 36 75',
  '--line-soft: 16 25 58',
  '--ink: 230 231 232',
  '--muted: 155 166 190',
  '--competition-muted: 184 195 214',
  '--faint: 94 107 133',
  '--primary: 15 160 215',
  '--primary-ink: 6 32 58',
  '--positive: 62 201 167',
  '--warning: 242 163 60',
  '--accent-text: 15 160 215',
  '--danger: 242 73 95',
  '--syn-text: #d6dce8',
  '--syn-keyword: #b98fe8',
  '--syn-fn: #ffd746',
  '--syn-type: #7da0d2',
  '--syn-string: #8fd9a8',
  '--syn-number: #eb8c3c',
  '--syn-comment: #758096',
  '--syn-meta: #eb691e',
  '--syn-literal: #ce5c5c',
  '--syn-punct: #9ba6be',
  'color-scheme: dark',
].join('; ')

/** «01» — a question's number in the left column and on the projector. */
export function questionNumber(index: number): string {
  return pad2(index + 1)
}

/**
 * The question a launch refusal names (`{reason:'invalid', problems}`): the
 * problems per question id, as QuizFull carries them, or a list of them.
 * With the questions at hand the first in the quiz's order wins; without,
 * the first the server listed. Null — the refusal names none.
 */
export function refusedQuestion(refusal: unknown, questions: readonly Pick<QuizQuestion, 'id'>[] = []): string | null {
  const problems = (refusal as { problems?: unknown } | null)?.problems
  let named: string[] = []
  if (Array.isArray(problems)) {
    named = problems.flatMap((entry) => {
      const id = (entry as { id?: unknown; questionId?: unknown } | null)?.id ?? (entry as { questionId?: unknown } | null)?.questionId
      return typeof id === 'string' ? [id] : []
    })
  } else if (problems && typeof problems === 'object') {
    named = Object.entries(problems as Record<string, unknown>)
      .filter(([, list]) => !Array.isArray(list) || list.length > 0)
      .map(([id]) => id)
  }
  if (named.length === 0) return null
  const order = questions.map((question) => question.id)
  const known = named.filter((id) => order.includes(id)).sort((a, b) => order.indexOf(a) - order.indexOf(b))
  return known[0] ?? named[0]
}

/* --------------------------------------------------------------- launching */

export type LaunchOutcome =
  | { kind: 'opened'; runId: string; pin: string }
  /** The browser kept the new tab shut: the screen offers the address as a link. */
  | { kind: 'blocked'; runId: string; pin: string; url: string }
  | { kind: 'invalid'; question: string | null }
  | { kind: 'empty' }
  | { kind: 'failed'; message: string; signedOut: boolean }

/**
 * Start a run and open its projector page in a new tab.
 *
 * The tab is opened after the server answered, inside the press's user
 * activation (a few seconds in Chrome); a browser that refuses anyway gets
 * the address as a link rather than a silent nothing. The panel stays where
 * it was: the teacher drives the hall from the projector tab and comes back
 * here for the results.
 */
export async function launchRun(
  quizId: string,
  options: {
    start?: (id: string) => Promise<QuizRunStarted>
    open?: (url: string) => Window | null
    questions?: readonly Pick<QuizQuestion, 'id'>[]
  } = {},
): Promise<LaunchOutcome> {
  const start = options.start ?? quizzesApi.start
  const open = options.open ?? ((url: string) => window.open(url, '_blank'))
  let started: QuizRunStarted
  try {
    started = await start(quizId)
  } catch (error) {
    if (error instanceof AdminApiError) {
      const reason = (error.body as { reason?: unknown } | null)?.reason
      if (reason === 'invalid') return { kind: 'invalid', question: refusedQuestion(error.body, options.questions) }
      if (reason === 'empty') return { kind: 'empty' }
      return { kind: 'failed', message: error.message, signedOut: error.status === 401 }
    }
    return { kind: 'failed', message: tr('admin.quizzes.requestFailed'), signedOut: false }
  }
  const url = hostPath(started.runId)
  const tab = open(url)
  if (!tab) return { kind: 'blocked', runId: started.runId, pin: started.pin, url }
  // Our own origin, but the projector page has no business with this one.
  try {
    tab.opener = null
  } catch {
    /* a browser that will not let go of it: harmless */
  }
  return { kind: 'opened', runId: started.runId, pin: started.pin }
}

/* ----------------------------------------------------------- visualization */

/** A data row of the chart sheet as typed: x and y, or a label and a value. */
export interface ChartRow {
  a: string
  b: string
}

/**
 * A number as a field shows it, to be typed back and read by `readNumber`:
 * every digit the value has, no grouping, the decimal mark of the language.
 * Not `formatNumber`: its grouping turns 1969 into «1,969» in English, which
 * reads back as a decimal — or, for 12 345,5, not at all.
 */
export function numberField(value: number, locale: Locale = getLocale()): string {
  if (!Number.isFinite(value)) return ''
  const plain = String(value)
  return locale === 'ru' ? plain.replace('.', ',') : plain
}

/**
 * A number as a person types it; null — not a number.
 *
 * Spaces group digits in either language («1 000»), «−» is a minus. The
 * comma is where the languages part. In Russian it is the decimal mark
 * («1,5»), and a dot is taken as one too — pasted data uses it — but not
 * both in one number. In English it groups thousands, and only in the
 * places grouping puts it («12,345.5»): «1,5» is refused rather than
 * guessed at.
 */
export function readNumber(text: string, locale: Locale = getLocale()): number | null {
  let clean = text.trim().replace(/[\s\u00a0\u202f]/g, '').replace(/[\u2212\u2013]/g, '-')
  if (clean.includes(',')) {
    if (locale === 'ru') {
      if (clean.includes('.') || clean.indexOf(',') !== clean.lastIndexOf(',')) return null
      clean = clean.replace(',', '.')
    } else {
      if (!/^[-+]?\d{1,3}(,\d{3})+(\.\d*)?$/.test(clean)) return null
      clean = clean.replace(/,/g, '')
    }
  }
  if (clean === '' || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(clean)) return null
  const value = Number(clean)
  return Number.isFinite(value) ? value : null
}

/** The table of a chart, one editable row per point or bar. */
export function chartRows(chart: Pick<QuizChart, 'type' | 'points' | 'bars'>): ChartRow[] {
  if (chart.type === 'bar') return chart.bars.map((bar) => ({ a: bar.label, b: String(bar.value) }))
  return chart.points.map(([x, y]) => ({ a: String(x), b: String(y) }))
}

/**
 * The chart the table makes. Blank rows are skipped; a row whose number does
 * not read is reported by its index and left out, so the preview still draws
 * what does read and the sheet says which rows did not.
 */
export function chartFromRows(
  base: Pick<QuizChart, 'type' | 'x' | 'y' | 'phones'>,
  rows: readonly ChartRow[],
): { chart: QuizChart; bad: number[] } {
  const bad: number[] = []
  const points: [number, number][] = []
  const bars: { label: string; value: number }[] = []
  for (const [index, row] of rows.entries()) {
    if (row.a.trim() === '' && row.b.trim() === '') continue
    if (base.type === 'bar') {
      const value = readNumber(row.b)
      if (value === null) bad.push(index)
      else bars.push({ label: row.a.trim().slice(0, QUIZ_LIMITS.axis), value })
    } else {
      const x = readNumber(row.a)
      const y = readNumber(row.b)
      if (x === null || y === null) bad.push(index)
      else points.push([x, y])
    }
  }
  return {
    chart: {
      type: base.type,
      x: base.x.slice(0, QUIZ_LIMITS.axis),
      y: base.y.slice(0, QUIZ_LIMITS.axis),
      points: points.slice(0, QUIZ_LIMITS.chartPoints),
      bars: bars.slice(0, QUIZ_LIMITS.chartBars),
      phones: base.phones,
    },
    bad,
  }
}

/**
 * Pasted CSV, TSV or `df.to_csv()` as table rows (shared/quizzes.ts ·
 * chartFromText decides the columns): bars when it found a label column,
 * points when two numeric ones. Null — nothing to read in it.
 */
export function pastedChart(
  text: string,
): { bars: boolean; rows: ChartRow[]; x: string; y: string } | null {
  const read = chartFromText(text)
  if (!read) return null
  if (read.kind === 'bars') {
    return { bars: true, rows: read.bars.map((bar) => ({ a: bar.label, b: String(bar.value) })), x: read.x, y: read.y }
  }
  return { bars: false, rows: read.points.map(([x, y]) => ({ a: String(x), b: String(y) })), x: read.x, y: read.y }
}

/** A chart to start the sheet's «График» from. */
export function emptyChart(): QuizChart {
  return { type: 'scatter', x: '', y: '', points: [], bars: [], phones: true }
}

/** «Точечный график», «Линия», «Столбцы». */
export function chartTypeWords(type: QuizChartType): string {
  return tr(`admin.quizzes.chart.${type}`)
}

/** «19 точек · оси x, y» — what a chart is, beside its preview (Q2). */
export function chartSummary(chart: QuizChart): string {
  const count =
    chart.type === 'bar'
      ? tr('admin.quizzes.chart.bars', { count: chart.bars.length })
      : tr('admin.quizzes.chart.points', { count: chart.points.length })
  const axes = [chart.x, chart.y].filter(Boolean)
  return axes.length > 0 ? `${count} · ${tr('admin.quizzes.chart.axes', { axes: axes.join(', ') })}` : count
}

/** What a screen reader says for a chart instead of the picture: its kind, axes and size. */
export function chartLabel(media: QuizMedia | null): string {
  if (!media || media.kind !== 'chart') return tr('admin.quizzes.media.chart')
  return `${chartTypeWords(media.chart.type)}: ${chartSummary(media.chart)}`
}

/** The media's title beside its preview: «Точечный график», «Код · Python», «Формула», «Картинка». */
export function mediaTitle(media: QuizMedia): string {
  if (media.kind === 'chart') return chartTypeWords(media.chart.type)
  if (media.kind === 'code') return `${tr('admin.quizzes.media.code')} · ${codeLanguageWords(media.language)}`
  return tr(`admin.quizzes.media.${media.kind}`)
}

/** «Python», «SQL», «C++», «Текст». */
export function codeLanguageWords(language: 'python' | 'text' | 'sql' | 'cpp'): string {
  return tr(`admin.quizzes.language.${language}`)
}

export type MediaProblem = 'chart_empty' | 'chart_rows' | 'code_empty' | 'formula_empty' | 'image_missing' | 'alt_missing'

/**
 * Why «Готово» in the sheet will not apply a visualization; null — it will.
 * Stricter than the server's shape check in one place: a picture needs its
 * words, for whoever in the hall cannot see it.
 */
export function mediaProblem(media: QuizMedia, badRows = 0): MediaProblem | null {
  switch (media.kind) {
    case 'chart':
      if (badRows > 0) return 'chart_rows'
      return (media.chart.type === 'bar' ? media.chart.bars.length : media.chart.points.length) === 0 ? 'chart_empty' : null
    case 'code':
      return media.text.trim() ? null : 'code_empty'
    case 'formula':
      return media.tex.trim() ? null : 'formula_empty'
    case 'image':
      if (!media.id) return 'image_missing'
      return media.alt.trim() ? null : 'alt_missing'
  }
}

/** Why a chosen file will not go up as a picture; null — it will. */
export function imageRefusal(file: Pick<Blob, 'type' | 'size'>): string | null {
  if (!Object.values(MEDIA_TYPES).includes(file.type)) return tr('admin.quizzes.image.badType')
  if (file.size > QUIZ_LIMITS.imageBytes) {
    return tr('admin.quizzes.image.tooBig', { mb: formatNumber(QUIZ_LIMITS.imageBytes / (1024 * 1024)) })
  }
  return null
}

/* ---------------------------------------------------------------- saving */

/** What the top bar says about the draft (Q2, «Сохранено 14:02»). */
export type SaveState =
  /** Everything typed is on the server; `at` — when it landed, null — nothing typed since the load. */
  | { kind: 'saved'; at: number | null }
  /** Typed; the short pause before it is sent. */
  | { kind: 'waiting' }
  | { kind: 'saving' }
  /** The server did not answer; the same draft goes again shortly. */
  | { kind: 'retrying'; message: string }
  /** Another tab saved first: nothing more is sent until the teacher chooses. */
  | { kind: 'stale'; revision: number | null }
  /** Refused for good (forbidden, gone, too big): the text stays, the words say why. */
  | { kind: 'failed'; message: string }

export type SaveFailure =
  | { kind: 'stale'; revision: number | null }
  | { kind: 'retry'; message: string }
  | { kind: 'fail'; message: string; signedOut: boolean }

/** How a failed save is met: a lost connection is waited out, a stale revision and a refusal are not. */
export function saveFailure(error: unknown): SaveFailure {
  if (error instanceof AdminApiError) {
    const said = error.body as { reason?: unknown; revision?: unknown } | null
    if (error.status === 409 && said?.reason === 'stale') {
      return { kind: 'stale', revision: typeof said.revision === 'number' ? said.revision : null }
    }
    if (error.status === 0 || error.status === 408 || error.status === 429 || error.status >= 500) {
      return { kind: 'retry', message: error.message }
    }
    return { kind: 'fail', message: error.message, signedOut: error.status === 401 }
  }
  return { kind: 'retry', message: tr('admin.quizzes.requestFailed') }
}

type Timers = { set: (run: () => void, ms: number) => unknown; clear: (handle: unknown) => void }

export interface AutosaverOptions {
  /** The revision the draft was read at. */
  revision: number
  /** The draft as it stands at the moment of sending: read late, so a send carries every keystroke before it. */
  read: () => Omit<QuizSave, 'revision'>
  send: (save: QuizSave) => Promise<QuizFull>
  onstate: (state: SaveState) => void
  /** A save landed: the answer's revision is the next one to save against. */
  onsaved?: (answer: QuizFull) => void
  /** A refusal for good — a 401 among them, which the screen turns into the sign-in. */
  onfailure?: (failure: Extract<SaveFailure, { kind: 'fail' }>) => void
  /** The pause after a keystroke before the draft goes (ms). */
  delay?: number
  /** The waits between attempts while the server does not answer (ms); the last repeats. */
  backoff?: readonly number[]
  now?: () => number
  timers?: Timers
}

/**
 * The editor's saving: the whole quiz, a short pause after the last
 * keystroke, one PUT in flight at a time.
 *
 * Nothing typed is ever dropped. The draft on screen is the truth and the
 * server's answer gives back only the revision, so a keystroke made while a
 * save is in flight is simply sent by the next one. A lost connection keeps
 * the draft and tries again with growing pauses; a stale revision (another
 * tab saved first) stops sending — two drafts silently overwriting each other
 * by turns is the one way this could lose words — and waits for the teacher
 * to reload or to keep their own version.
 */
export class QuizAutosaver {
  #options: AutosaverOptions
  #revision: number
  #dirty = false
  #flight: Promise<void> | null = null
  #timer: unknown = null
  #attempt = 0
  #blocked: 'stale' | 'failed' | null = null
  #disposed = false
  #timers: Timers
  #delay: number
  #backoff: readonly number[]

  constructor(options: AutosaverOptions) {
    this.#options = options
    this.#revision = options.revision
    this.#delay = options.delay ?? 800
    this.#backoff = options.backoff ?? [1000, 2000, 5000, 10_000, 30_000]
    this.#timers = options.timers ?? {
      set: (run, ms) => globalThis.setTimeout(run, ms),
      clear: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
    }
  }

  get revision(): number {
    return this.#revision
  }

  /** Something typed is not on the server yet: leaving now would lose it. */
  get pending(): boolean {
    return this.#dirty || this.#flight !== null
  }

  /** The draft changed. */
  touch(): void {
    if (this.#disposed) return
    this.#dirty = true
    // Stale or refused: the text is kept on screen, nothing more is sent.
    if (this.#blocked) return
    // In flight: the answer arms the next send. Retrying: the backoff's
    // pause is kept — a keystroke must not turn a dead connection into a
    // request per word.
    if (this.#flight || this.#attempt > 0) return
    this.#options.onstate({ kind: 'waiting' })
    this.#arm(this.#delay)
  }

  /**
   * Send now and wait until everything typed is on the server — before a
   * run freezes its copy of the questions, before leaving the editor. False
   * when it could not be (no connection, stale, refused); the draft stays.
   */
  async flush(): Promise<boolean> {
    for (let round = 0; round < 3; round += 1) {
      if (this.#flight) await this.#flight
      if (this.#blocked) return false
      if (!this.#dirty) return true
      this.#clear()
      await this.#send()
      if (this.#blocked || this.#attempt > 0) return false
    }
    return !this.#dirty && !this.#blocked
  }

  /** «Загрузить заново»: the screen took the server's version; this is its revision. */
  rebase(revision: number): void {
    this.#clear()
    this.#revision = revision
    this.#dirty = false
    this.#attempt = 0
    this.#blocked = null
    this.#options.onstate({ kind: 'saved', at: null })
  }

  /** «Оставить мою версию»: the draft on screen goes over the server's `revision`. */
  overwrite(revision: number): Promise<boolean> {
    this.#revision = revision
    this.#blocked = null
    this.#attempt = 0
    this.#dirty = true
    return this.flush()
  }

  /** «Повторить» after a refusal: the same draft once more. */
  retry(): Promise<boolean> {
    this.#blocked = null
    this.#attempt = 0
    this.#dirty = true
    return this.flush()
  }

  dispose(): void {
    this.#disposed = true
    this.#clear()
  }

  #clear(): void {
    if (this.#timer !== null) this.#timers.clear(this.#timer)
    this.#timer = null
  }

  #arm(ms: number): void {
    this.#clear()
    this.#timer = this.#timers.set(() => {
      this.#timer = null
      void this.#send()
    }, ms)
  }

  async #send(): Promise<void> {
    if (this.#flight || !this.#dirty || this.#blocked || this.#disposed) return
    this.#dirty = false
    const save: QuizSave = { ...this.#options.read(), revision: this.#revision }
    this.#options.onstate({ kind: 'saving' })
    const flight = (async () => {
      try {
        const answer = await this.#options.send(save)
        this.#revision = answer.revision
        this.#attempt = 0
        this.#options.onsaved?.(answer)
        if (this.#disposed) return
        if (this.#dirty) {
          this.#options.onstate({ kind: 'waiting' })
          this.#arm(this.#delay)
        } else {
          this.#options.onstate({ kind: 'saved', at: (this.#options.now ?? Date.now)() })
        }
      } catch (error) {
        // What was sent did not land: it is still to be sent.
        this.#dirty = true
        if (this.#disposed) return
        const failure = saveFailure(error)
        if (failure.kind === 'stale') {
          this.#blocked = 'stale'
          this.#options.onstate({ kind: 'stale', revision: failure.revision })
        } else if (failure.kind === 'fail') {
          this.#blocked = 'failed'
          this.#options.onstate({ kind: 'failed', message: failure.message })
          this.#options.onfailure?.(failure)
        } else {
          const wait = this.#backoff[Math.min(this.#attempt, this.#backoff.length - 1)]
          this.#attempt += 1
          this.#options.onstate({ kind: 'retrying', message: failure.message })
          this.#arm(wait)
        }
      }
    })()
    this.#flight = flight
    try {
      await flight
    } finally {
      this.#flight = null
    }
  }
}

/* ------------------------------------------------------------ the stash */

/** What the editor saves, without the revision: the draft itself. */
export type QuizBody = Omit<QuizSave, 'revision'>

/** The draft of a quiz as the server holds it. */
export function quizBody(full: Pick<QuizFull, 'title' | 'description' | 'courseId' | 'questions' | 'settings'>): QuizBody {
  return {
    title: full.title,
    description: full.description,
    courseId: full.courseId,
    questions: full.questions,
    settings: full.settings,
  }
}

/**
 * A draft that is not on the server yet, kept in the tab's sessionStorage.
 *
 * The saver keeps typed text on screen through a lost connection or a
 * stale revision, but the screen itself can go: a 401 swaps the editor for
 * the sign-in, the browser's «back» leaves it. Whatever was not sent is
 * written here on every change and removed once the server has it, so the
 * editor opened again in this tab — after the sign-in, after «forward», after
 * a reload — finds it.
 */
export interface QuizStash {
  id: string
  /** The revision the edits were made against. */
  revision: number
  /** When the last of them was typed. */
  at: number
  body: QuizBody
}

type StashStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const stashKey = (id: string): string => `colloq.quiz-draft.${id}`

/** The tab's sessionStorage; null where the browser refuses it (a sandbox, a private mode). */
export function sessionStore(): StashStore | null {
  try {
    return globalThis.sessionStorage ?? null
  } catch {
    return null
  }
}

/** Keep a draft; `body` is its JSON as the editor already has it. A full store keeps the old one. */
export function writeStash(store: StashStore | null, stash: Omit<QuizStash, 'body'> & { body: string }): void {
  try {
    store?.setItem(
      stashKey(stash.id),
      `{"id":${JSON.stringify(stash.id)},"revision":${stash.revision},"at":${stash.at},"body":${stash.body}}`,
    )
  } catch {
    /* over quota: the draft is still on screen */
  }
}

export function clearStash(store: StashStore | null, id: string): void {
  try {
    store?.removeItem(stashKey(id))
  } catch {
    /* nothing to clear */
  }
}

/** The kept draft of a quiz, if one is there and is whole. */
export function readStash(store: StashStore | null, id: string): QuizStash | null {
  let raw: string | null = null
  try {
    raw = store?.getItem(stashKey(id)) ?? null
  } catch {
    return null
  }
  if (!raw) return null
  try {
    const stash = JSON.parse(raw) as Partial<QuizStash> | null
    const body = stash?.body as Partial<QuizBody> | undefined
    if (
      stash?.id !== id ||
      typeof stash.revision !== 'number' ||
      typeof stash.at !== 'number' ||
      !body ||
      typeof body.title !== 'string' ||
      typeof body.description !== 'string' ||
      (body.courseId !== null && typeof body.courseId !== 'string') ||
      !Array.isArray(body.questions) ||
      !body.settings ||
      typeof body.settings !== 'object'
    ) {
      return null
    }
    return stash as QuizStash
  } catch {
    return null
  }
}

/** JSON with the keys in order: the same draft reads the same whoever built its objects. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).filter(([, one]) => one !== undefined)
    entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    return `{${entries.map(([key, one]) => `${JSON.stringify(key)}:${canonical(one)}`).join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

/**
 * What to do with a kept draft when the editor opens:
 * - `none` — there is none;
 * - `drop` — the server already has exactly this;
 * - `restore` — the edits were made against the revision the server still
 *   has: nobody else saved since, so they are put back and sent;
 * - `offer` — the server moved on since: the teacher chooses.
 */
export function stashDecision(
  stash: QuizStash | null,
  server: Pick<QuizFull, 'revision' | 'title' | 'description' | 'courseId' | 'questions' | 'settings'>,
): 'none' | 'drop' | 'restore' | 'offer' {
  if (!stash) return 'none'
  if (canonical(stash.body) === canonical(quizBody(server))) return 'drop'
  return stash.revision === server.revision ? 'restore' : 'offer'
}

/** The top bar's words for a save state, and whether it is a worry. */
export function saveWords(state: SaveState): { text: string; tone: 'calm' | 'busy' | 'warning' | 'danger' } {
  switch (state.kind) {
    case 'saved':
      return {
        text: state.at === null ? tr('admin.quizzes.save.loaded') : tr('admin.quizzes.save.saved', { time: clockOf(state.at) }),
        tone: 'calm',
      }
    case 'waiting':
    case 'saving':
      return { text: tr('admin.quizzes.save.saving'), tone: 'busy' }
    case 'retrying':
      return { text: tr('admin.quizzes.save.retrying'), tone: 'warning' }
    case 'stale':
      return { text: tr('admin.quizzes.save.stale'), tone: 'danger' }
    case 'failed':
      return { text: tr('admin.quizzes.save.failed'), tone: 'danger' }
  }
}

/* --------------------------------------------------------------- results */

/** The run is still being played: its results are not final. */
export function runIsLive(run: Pick<QuizRunSummary, 'endedAt' | 'phase'>): boolean {
  return run.endedAt === null && run.phase !== 'final'
}

/** «6,8 с» — a time to an answer; a dash when nobody answered. */
export function secondsWords(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '—'
  const seconds = ms / 1000
  return tr('admin.quizzes.secondsValue', {
    value: formatNumber(seconds, { maximumFractionDigits: seconds < 10 ? 1 : 0, minimumFractionDigits: seconds < 10 ? 1 : 0 }),
  })
}

/**
 * «запуск 7 декабря, 14:10–14:31» — when a run was played; a live one says
 * since when.
 */
export function runWhen(run: Pick<QuizRunSummary, 'startedAt' | 'endedAt' | 'phase'>): string {
  const day = formatDate(run.startedAt, { day: 'numeric', month: 'long' })
  if (run.endedAt === null) return tr('admin.quizzes.results.whenLive', { day, from: clockOf(run.startedAt) })
  return tr('admin.quizzes.results.when', { day, from: clockOf(run.startedAt), to: clockOf(run.endedAt) })
}

/** One question's bar in «Вопросы по трудности» (R1). */
export interface DifficultyBar {
  index: number
  id: string
  /** 0–1; null — a poll, which has no right answer to be hard about. */
  share: number | null
  tone: 'easiest' | 'hardest' | 'plain' | 'poll'
}

/**
 * The questions in their own order, the easiest green and the hardest red.
 * Only when there is a difference to speak of: two questions answered
 * equally well have neither, and a poll never takes part.
 */
export function difficultyBars(questions: readonly Pick<QuizQuestionStats, 'index' | 'id' | 'share'>[]): DifficultyBar[] {
  const scored = questions.filter((question) => question.share !== null)
  const shares = scored.map((question) => question.share as number)
  const high = shares.length > 1 ? Math.max(...shares) : null
  const low = shares.length > 1 ? Math.min(...shares) : null
  const easiest = high !== null && high !== low ? scored.find((question) => question.share === high)?.id : undefined
  const hardest = low !== null && high !== low ? scored.find((question) => question.share === low)?.id : undefined
  return questions.map((question) => ({
    index: question.index,
    id: question.id,
    share: question.share,
    tone:
      question.share === null ? 'poll' : question.id === easiest ? 'easiest' : question.id === hardest ? 'hardest' : 'plain',
  }))
}

/** Questions a player could be right on: every one but the polls. */
export function scoredCount(questions: readonly Pick<QuizQuestionStats, 'kind'>[]): number {
  return questions.filter((question) => question.kind !== 'poll').length
}

/** «8,2 верных из 12 на человека» — the accuracy tile's line. */
export function rightPerPlayer(
  players: readonly Pick<QuizPlayerResult, 'right'>[],
  questions: readonly Pick<QuizQuestionStats, 'kind'>[],
): string | null {
  if (players.length === 0) return null
  const mean = players.reduce((sum, player) => sum + player.right, 0) / players.length
  return tr('admin.quizzes.results.rightPerPlayer', {
    right: formatNumber(mean, { maximumFractionDigits: 1 }),
    total: scoredCount(questions),
  })
}

/** How a player's cell for one question is drawn (R1's ✓ / ✗ / —). */
export function cellLook(cell: QuizPlayerResult['cells'][number]): { mark: string; tone: 'right' | 'wrong' | 'none' | 'poll' } {
  if (cell.correct === 'none') return { mark: '—', tone: 'none' }
  if (cell.correct === null) return { mark: '•', tone: 'poll' }
  return cell.correct ? { mark: '✓', tone: 'right' } : { mark: '✗', tone: 'wrong' }
}
