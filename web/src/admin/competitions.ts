/**
 * The decisions of the "Competitions" tab, taken out of the components.
 *
 * No Svelte and no browser — as in `admin/panel.ts` and for the same reason:
 * these are the numbers and words a teacher makes decisions by in the middle
 * of a class ("can I fix the metric before the deadline", "why won't it
 * open", "which cell is everyone failing on"), and a mistake in them only
 * shows on a live competition, when it is too late to fix.
 *
 * What is not here: rules that must match the server. Leaderboard order, the
 * counted submission, the row split — all of that lives in
 * `shared/competitions.ts` and is called from there. A second copy of such a
 * rule does not crash; it quietly shows the class a different place.
 */
import { tr, formatDate, formatNumber, translate } from '@shared/i18n'
import {
  boardOf,
  competitionPhase,
  competitionWord,
  countsTowardDailyQuota,
  countsTowardFailedAttempts,
  directionWord,
  privateBoardOpen,
  type BoardEntry,
  type Competition,
  type CompetitionPhase,
  type CompetitionState,
  type Entrant,
  type MetricDirection,
  type RankedRow,
  type Submission,
  type SubmissionState,
} from '@shared/competitions'
import type { CompetitionCapabilities } from '@shared/capabilities'
import type {
  CompetitionRow,
  CompetitionView,
  EntrantRow,
  FileView,
  OpenRefusal,
  QueueSnapshot,
  SealedFileView,
  SubmissionRow,
  WaitingRow,
} from '@shared/competitions-api'

/* ------------------------------------------------------------- numbers */

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/**
 * A metric value the way it is read in a column.
 *
 * The mockup knows exactly one scale — `0.0412`, four digits — and says
 * nothing about the others. Saying nothing is not an option here: the teacher
 * writes the metric, and RMSE in roubles gives `1234.5678`, while log-loss on
 * a good model gives `0.00003`. The first breaks a 96-pixel column, the
 * second prints as `0.0000` for everyone — that is, a leaderboard whose top
 * ten places look the same.
 *
 * Hence three rules. The larger the number, the fewer digits after the point
 * (the column is twelve characters of 13px monospace, and that was measured,
 * not guessed). Very large and very small values go to exponent notation —
 * it is narrow and honest. `NaN`, `inf` and a missing number become a dash:
 * inventing a zero where scoring failed is not allowed.
 */
export function metricNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  const size = Math.abs(value)
  if (size !== 0 && (size >= 1e6 || size < 1e-4)) return value.toExponential(2)
  const digits = size >= 1000 ? 1 : size >= 100 ? 2 : size >= 10 ? 3 : 4
  return value.toFixed(digits)
}

/** An integer with a thousands separator: `7 340`. */
export function count(value: number): string {
  return formatNumber(value)
}

/**
 * A duration in words: "2 min 40 s", "1 min 48 s", "41 s".
 *
 * Seconds are kept for short runs and dropped for long ones: "4 h 12 min
 * 09 s" is not a fact but noise, whereas the difference between "41 s" and
 * "1 min 20 s" on a submission decides whether to wait for it on screen.
 */
export function spanWords(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms < 0) return '—'
  const whole = Math.round(ms / 1000)
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor((whole % 3600) / 60)
  const seconds = whole % 60
  if (hours > 0) return tr('admin.competitions.spanHm', { h: hours, m: minutes })
  if (minutes > 0) return tr('admin.competitions.spanMs', { m: minutes, s: seconds })
  return tr('admin.competitions.spanS', { s: seconds })
}

/**
 * The run timer: `01:12`, `10:00`, `1:02:30`.
 *
 * A monospace counter, not words: it stands next to the limit ("01:12 of
 * 10:00") and has to be compared at a glance, not by reading. Minutes are
 * zero-padded only when there is something to line up with — in the "TOOK"
 * column the mockup writes `3:05`, without a leading zero.
 */
export function clock(ms: number | null | undefined, pad = false): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms < 0) return '—'
  const whole = Math.floor(ms / 1000)
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor((whole % 3600) / 60)
  const seconds = whole % 60
  const ss = String(seconds).padStart(2, '0')
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${ss}`
  return `${pad ? String(minutes).padStart(2, '0') : String(minutes)}:${ss}`
}

/**
 * How much is left: "6 d 4 h", "1 h 12 min", "40 s".
 *
 * Two units, never three: "6 d 4 h 17 min" takes longer to read than it is
 * worth, and the only decision made from this line is whether I will make it
 * or not.
 */
export function leftWords(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return tr('admin.competitions.leftNone')
  if (ms >= DAY) {
    const days = Math.floor(ms / DAY)
    const hours = Math.floor((ms % DAY) / HOUR)
    return hours > 0
      ? tr('admin.competitions.leftDh', { d: days, h: hours })
      : tr('admin.competitions.leftD', { d: days })
  }
  if (ms >= HOUR) {
    const hours = Math.floor(ms / HOUR)
    const minutes = Math.floor((ms % HOUR) / MINUTE)
    return minutes > 0
      ? tr('admin.competitions.leftHm', { h: hours, m: minutes })
      : tr('admin.competitions.leftH', { h: hours })
  }
  if (ms >= MINUTE) return tr('admin.competitions.leftM', { m: Math.floor(ms / MINUTE) })
  return tr('admin.competitions.leftS', { s: Math.max(1, Math.round(ms / 1000)) })
}

/**
 * How much time has passed: "yesterday", "3 d ago", "a week ago".
 *
 * Its own, not `panel.ts · ago`: that scale ends at days, and a competition
 * finished a month ago was labelled "45 d ago" — a number nobody converts to
 * weeks in their head. Here the scale goes up to months, because the list of
 * competitions lives for a semester, not for one class.
 */
export function sinceWords(from: number, now: number): string {
  const ms = Math.max(0, now - from)
  if (ms < MINUTE) return tr('admin.competitions.sinceNow')
  if (ms < HOUR) return tr('admin.competitions.sinceM', { count: Math.floor(ms / MINUTE) })
  if (ms < DAY) return tr('admin.competitions.sinceH', { count: Math.floor(ms / HOUR) })
  const days = Math.floor(ms / DAY)
  if (days === 1) return tr('admin.competitions.sinceYesterday')
  if (days < 7) return tr('admin.competitions.sinceD', { count: days })
  if (days < 31) return tr('admin.competitions.sinceW', { count: Math.floor(days / 7) })
  return tr('admin.competitions.sinceMonth', { count: Math.max(1, Math.floor(days / 30)) })
}

/* ------------------------------------------------------------ deadline */

/** Deadline date and its caption — the two lines of the "DEADLINE" column. */
export interface DeadlineLine {
  /** `27.09, 23:59`, `today, 21:00` or "not set". */
  when: string
  /** "6 d 4 h left", "a week ago", "opens once it passes the check". */
  note: string
  /** The caption is lit: less than half a day to the deadline. */
  hot: boolean
}

/**
 * A moment in the "WHEN" column: `18:58` for today, `13.09` for earlier.
 *
 * The column is 74 pixels wide, and both at once do not fit. The choice is
 * made for the person, and it is the only meaningful one: the feed of a
 * running competition is almost entirely today's, and what tells yesterday's
 * row from today's is not the minute but the day.
 */
export function feedWhen(at: number, now: number): string {
  const sameDay = new Date(at).toDateString() === new Date(now).toDateString()
  return sameDay
    ? formatDate(at, { hour: '2-digit', minute: '2-digit' })
    : formatDate(at, { day: '2-digit', month: '2-digit' })
}

/** A moment as date and time; "today" instead of the date while it is today. */
export function moment(at: number, now: number): string {
  const time = formatDate(at, { hour: '2-digit', minute: '2-digit' })
  const sameDay = new Date(at).toDateString() === new Date(now).toDateString()
  if (sameDay) return tr('admin.competitions.todayAt', { time })
  return `${formatDate(at, { day: '2-digit', month: '2-digit' })}, ${time}`
}

/**
 * The threshold past which the deadline caption turns yellow.
 *
 * Half a day, not "today": a 23:59 deadline arrives just as suddenly for
 * someone who sat down to the task at nine in the evening as for someone who
 * opened the screen at midnight — and calendar days tell them apart only on a
 * technicality. And not an hour: with an hour left the teacher can no longer
 * do anything on their side, and the list row is there precisely so that
 * they still can.
 */
const HOT_MS = 12 * HOUR

export function deadlineLine(
  c: Pick<Competition, 'state' | 'deadlineAt'>,
  now: number,
  ready: OpenRefusal | null = null,
): DeadlineLine {
  if (c.deadlineAt === null) {
    return {
      when: tr('admin.competitions.deadlineNone'),
      // A draft without a date is not told "no date" (that is visible on the
      // left anyway) but what happens to it next: it waits for a check, not
      // for a date.
      note: c.state === 'draft' ? openNote(ready) : tr('admin.competitions.deadlineOpenEnded'),
      hot: false,
    }
  }
  const when = moment(c.deadlineAt, now)
  if (c.state === 'draft') return { when, note: openNote(ready), hot: false }
  const left = c.deadlineAt - now
  if (c.state === 'finished' || left <= 0) {
    return { when, note: sinceWords(c.deadlineAt, now), hot: false }
  }
  return {
    when,
    note: tr('admin.competitions.left', { time: leftWords(left) }),
    hot: left < HOT_MS,
  }
}

/** A draft's caption: it will open once it passes the check. */
function openNote(ready: OpenRefusal | null): string {
  return ready === null
    ? tr('admin.competitions.readyToOpen')
    : tr('admin.competitions.opensAfterCheck')
}

/* ----------------------------------------------------------- list rows */

/**
 * The title's second line: "MAPE · lower is better · public part 30%".
 *
 * The third piece changes with the state, and that is not decoration: for a
 * draft its place holds the one thing stopping it from opening, for a
 * finished one — whether the final result is open. One line answers the
 * question "what is wrong with it right now", which is why people open the
 * list in the first place.
 */
export function metricLine(row: CompetitionRow, now: number): string {
  const c = row.competition
  const head = `${c.metric.name || tr('admin.competitions.metricUnnamed')} · ${directionWord(c.metric.direction)}`
  if (c.state === 'draft') {
    return `${head} · ${row.ready === null ? tr('admin.competitions.readyToOpen') : tr('admin.competitions.baselineNotPassed')}`
  }
  if (competitionPhase(c, now) === 'over') return `${head} · ${resultsWords(c, now, row.privatePending ?? 0)}`
  return `${head} · ${tr('admin.competitions.publicPart', { percent: c.publicPercent })}`
}

/** "the private leaderboard is open" / "…still closed": what a finished competition waits for, if anything. */
export function resultsWords(c: Competition, now: number, pending = 0): string {
  return privateBoardOpen(c, now, pending)
    ? tr('admin.competitions.privateBoardOpen')
    : tr('admin.competitions.privateBoardClosed')
}

/**
 * The caption under the best public score: "baseline 0.0587" or its trouble.
 *
 * The baseline is what the class's best result is compared with while the
 * competition runs: "0.0412 against 0.0587" is what a list row can say about
 * the quality of the solutions. Once intake is over the row leads with the
 * counted score instead (`bestLine`), and this caption gives way to the
 * public one beside it.
 */
export function baselineNote(row: CompetitionRow): { text: string; bad: boolean } {
  if (row.baselineState === null) return { text: tr('admin.competitions.baselineNotRun'), bad: false }
  if (row.baselineState === 'metricFailed') {
    return { text: tr('admin.competitions.baselineMetricFailed'), bad: true }
  }
  if (row.baselineState !== 'scored') {
    return { text: tr('admin.competitions.baselineFailed'), bad: true }
  }
  return { text: tr('admin.competitions.baselineScore', { score: metricNumber(row.baselineScore) }), bad: false }
}

/* --------------------------------------------------------- queue strip */

/** The runner strip's two phrases: what is running and on what terms. */
export interface RunnerLine {
  head: string
  tail: string
}

/**
 * "running 1 submission · 2 waiting" and "one at a time · no network · 37 run
 * today, 2 min 40 s on average".
 *
 * The pause is said first and in words: a paused queue looks exactly like an
 * empty one — nothing is running — and only this line tells them apart. A
 * competition whose submissions have silently not been scored for two days
 * starts right here.
 */
export function runnerLine(queue: QueueSnapshot): RunnerLine {
  const parts: string[] = []
  if (queue.paused) parts.push(tr('admin.competitions.queuePaused'))
  parts.push(
    queue.running.length > 0
      ? tr('admin.competitions.runningN', { count: queue.running.length })
      : tr('admin.competitions.runningNone'),
  )
  // The runner cards, when any are given to submissions: "GPUs 2 of 4" —
  // a GPU run holds a slot AND a place on a card, and either can be the wait.
  const cards = queue.gpu ?? null
  if (cards) parts.push(tr('admin.competitions.gpuBusyN', { busy: cards.busy, count: cards.slots }))
  if (queue.waiting > 0) parts.push(tr('admin.competitions.waitingN', { count: queue.waiting }))
  const tail = [
    tr('admin.competitions.slots', { count: queue.slots }),
    tr('admin.competitions.noNetwork'),
    queue.averageMs === null
      ? tr('admin.competitions.doneToday', { count: queue.doneToday })
      : tr('admin.competitions.doneTodayAvg', {
          count: queue.doneToday,
          avg: spanWords(queue.averageMs),
        }),
  ]
  return { head: parts.join(' · '), tail: tail.join(' · ') }
}

/**
 * Whether a waiting job waits for a place on a runner card (Paper 15 · G3):
 * a notebook that needs a card share (WaitingRow.gpu), with every share of
 * every runner card taken — or none to take: a class still holds the cards,
 * or no card is given to submissions at all. Such a job is passed over while
 * CPU work flows past it, and «ждёт» alone would read as the queue being
 * stuck. A job postponed by a resource retry waits for that instead.
 *
 * No card picture (`queue.gpu` null) is two different things, told apart by
 * the row's place. Under the cluster the cluster places GPU work itself, and
 * the forecast gives a GPU notebook its place like any other job: nothing to
 * say here. On this machine with no card given to submissions the server
 * sends zero places while GPU work waits (routes/admin-competitions.ts ·
 * queueSnapshot), but one from before that sent no picture at all — and then
 * the forecast gives a GPU notebook no place, since it starts nowhere
 * (forecast.ts · forecastGpuSlots is 0). That is the wait the console must
 * name: twenty rows that never move under free executors read as a queue
 * that stopped for no reason. A caller that passes no place keeps the old
 * answer.
 */
export function waitsForCard(
  row: Pick<WaitingRow, 'gpu' | 'resourcePending'> & Partial<Pick<WaitingRow, 'place'>>,
  queue: Pick<QueueSnapshot, 'gpu'> | null,
): boolean {
  if (row.gpu !== true || row.resourcePending || queue === null) return false
  const cards = queue.gpu ?? null
  return cards === null ? row.place === null : cards.busy >= cards.slots
}

/**
 * Whether the GPU work in the queue has no place on any card to start on —
 * no card is given to submissions, or a class still holds every one — rather
 * than every share being busy for the moment. Then the rows' «ждёт место на
 * видеокарте» is not enough: nothing will free a share by itself, and the
 * console says why and who can change it (admin.competitions.gpuNoPlace).
 */
export function noPlaceOnCards(
  waiting: ReadonlyArray<Pick<WaitingRow, 'gpu' | 'resourcePending'> & Partial<Pick<WaitingRow, 'place'>>>,
  queue: Pick<QueueSnapshot, 'gpu'> | null,
): boolean {
  const cards = queue?.gpu ?? null
  if (cards !== null && cards.slots > 0) return false
  return waiting.some((row) => waitsForCard(row, queue))
}

/**
 * "4 waiting, one of them for a GPU" — the console's count of the queue with
 * the jobs that wait for a card named inside it (`onCards`, from the rows this
 * console sees), or "2 waiting for a GPU" when that is all of them.
 *
 * «одна из них» is said for exactly one and nothing else: the Russian 'one'
 * plural form also takes 21, 31, 101, and «23 ждут, одна из них —
 * видеокарту» was the console's line with 21 notebooks waiting for a card.
 */
export function waitingWords(count: number, onCards: number): string {
  if (onCards > 0 && onCards >= count) return tr('admin.competitions.waitingAllCard', { count })
  const head = tr('admin.competitions.waitingCount', { count })
  if (onCards <= 0) return head
  const part = onCards === 1 ? tr('admin.competitions.waitingCardOne') : tr('admin.competitions.waitingCard', { count: onCards })
  return `${head}, ${part}`
}

/** "≈ 3 min"; with no estimate it says so, rather than "≈ 0 min". */
export function etaWords(ms: number | null): string {
  if (ms === null) return tr('admin.competitions.etaUnknown')
  if (ms < MINUTE) return tr('admin.competitions.etaSoon')
  return tr('admin.competitions.eta', { time: leftWords(ms) })
}

/**
 * "the last result in ≈ 2 min", or "…any moment now" under a minute — the
 * console's status line. Its own words, not `etaWords` dropped into the
 * sentence: that one brings its own «≈», and the line read «≈ через ≈ 1 мин»
 * and «≈ через вот-вот».
 */
export function lastResultWords(ms: number): string {
  if (ms < MINUTE) return tr('admin.competitions.lastResultSoon')
  return tr('admin.competitions.lastResult', { eta: leftWords(ms) })
}

/* ------------------------------------------------ why it will not open */

/** The editor section where the reason for a refusal lives. */
export type EditorSection = 'basics' | 'data' | 'baseline' | 'metric' | 'terms'

/**
 * Where to take the person for a refusal.
 *
 * A refusal names a reason, not a place, and "There is no answer file" on a
 * screen of six sections is six places to look for it. The order of checks
 * on the server (`competitions/panel.ts` · openRefusal) is the order of the
 * sections from top to bottom, so the mapping is unambiguous.
 */
export function refusalSection(refusal: OpenRefusal): EditorSection {
  switch (refusal) {
    case 'noData':
    case 'noSolution':
      return 'data'
    case 'noMetric':
      return 'metric'
    case 'noBaseline':
    case 'baselineNotChecked':
      return 'baseline'
    case 'noDeadline':
      return 'terms'
  }
}

/** The refusal phrase — the same one the `/open` door refuses with. */
export function refusalText(refusal: OpenRefusal): string {
  return tr(`competitions.refusal.open.${refusal}`)
}

/* --------------------------------------------- what the executor can run */

/**
 * Whether work that runs only the metric — «Проверить метрику», a rescore —
 * can go now: the executor can run anything at all, or all it lacks is the
 * competition's card (`gpu_unavailable`), which the metric never gets
 * (server/src/routes/admin-competitions.ts · executionAvailable). The view's
 * verdict is the notebook's — CompetitionView.capabilities is asked with the
 * card — and read as it stands it kept the metric check disabled once the
 * owner had given the cards back to classes, while the server would have run
 * it at once. No verdict at all (a server from before it) refuses nothing.
 */
export function metricWorkAvailable(capabilities: CompetitionCapabilities | null | undefined): boolean {
  const execution = capabilities?.execution
  return !execution || execution.available || execution.code === 'gpu_unavailable'
}

/* ------------------------------------------------- the metric's image */

/** The server's texts for a metric whose pinned image left the server (runner.ts · gpuScoringImage). */
const METRIC_IMAGE_GONE = ['competitions.answer.scoringImageGone', 'competitions.answer.ownScoringImageGone'] as const

/** A message's sentence with any parameter in it, as a pattern; `null` — the dictionary does not have it. */
function messagePattern(locale: 'ru' | 'en', key: string): RegExp | null {
  const marker = '\u0000'
  const text = translate(locale, key, { environment: marker, light: marker })
  if (text === key) return null
  const parts = text.split(marker).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return new RegExp(`^${parts.join('\\S+')}$`)
}

/**
 * Whether a metric failed because the image the competition's metric is
 * pinned to is no longer on this server — `scoringImageGone`, or
 * `ownScoringImageGone` for a metric pinned to each submission's own image
 * (runner.ts · gpuScoringImage). That one failure a rescore cannot mend:
 * every metric of the competition fails the same way until the image comes
 * back or the metric moves to the current kaggle-base (POST …/metric/image,
 * adminApi.moveCompetitionMetricImage), and the text itself tells the
 * teacher to move it — advice nobody could take while no button did it.
 *
 * Recognised by the server's own sentence, in either language: the
 * submission carries no code for it, and the server writes it in its own
 * language, which need not be the panel's. A language whose dictionary this
 * tab has not loaded is not recognised, and the row offers no move; the
 * competition's metric section has it whatever the rows say.
 */
export function metricImageGone(teacherError: string | null | undefined): boolean {
  const text = teacherError?.trim()
  if (!text) return false
  return METRIC_IMAGE_GONE.some((key) =>
    (['ru', 'en'] as const).some((locale) => messagePattern(locale, key)?.test(text) === true),
  )
}

/** The question before the move (window.confirm): every submission of the competition is scored again. */
export function moveMetricQuestion(title: string): string {
  return tr('admin.competitions.metricImage.question', { title })
}

/** What the move came to: how many submissions went back to the queue to be scored in the current kaggle-base. */
export function moveMetricOutcome(answer: { queued: number }): string {
  return tr('admin.competitions.metricImage.moved', { count: answer.queued })
}

/**
 * The note of the metric section's «Образ метрики» row, or `null` — no row:
 * the metric scores in the competition's own pin, moved with its base, and
 * the move door would refuse it (competitions.refusal.metricImageCpu).
 *
 * The row stands wherever the metric scores in the kaggle-base pinned to the
 * competition, by the server's own reading (CompetitionView.metricScoresInPin,
 * runner.ts · scoresInPin). Drawn by the card switch, it was gone for a
 * competition whose card was turned off after its metric was pinned: that
 * metric still scores in the pinned kaggle-base, and the panel had no way
 * left to move it. With the card off, the note says why the row is there.
 */
export function metricImageNote(view: Pick<CompetitionView, 'competition' | 'metricScoresInPin'>): string | null {
  if (!view.metricScoresInPin) return null
  return tr(view.competition.limits.gpu === true ? 'admin.competitions.metricImage.note' : 'admin.competitions.metricImage.noteCardOff')
}

/* ---------------------------------------------------- metric templates */

/** A template: the chip's name, which way the metric points and its code. */
export interface MetricPreset {
  name: string
  direction: MetricDirection
}

/**
 * The seven "TEMPLATES" chips — exactly the ones drawn, in the same order.
 *
 * The direction travels with the name: a MAPE that is "higher is better" is
 * a leaderboard turned upside down, and the one who notices is whoever ends
 * up last.
 */
export const METRIC_PRESETS: readonly MetricPreset[] = [
  { name: 'MAPE', direction: 'lower' },
  { name: 'RMSE', direction: 'lower' },
  { name: 'MAE', direction: 'lower' },
  { name: 'ROC AUC', direction: 'higher' },
  { name: 'F1', direction: 'higher' },
  { name: 'accuracy', direction: 'higher' },
  { name: 'QWK', direction: 'higher' },
]

/** Answer file columns: they tell a template what to merge with what. */
export interface AnswerColumns {
  /** The row key — the first column of `solution.csv`. */
  id: string
  /** What is predicted — the second. */
  target: string
}

/**
 * Columns from the answer file's header; no file — generic names.
 *
 * A template that puts `target` where the answers say `orders` fails on the
 * very first check — with a traceback the teacher will read as a bug in the
 * product. The server has already sent the answers' header (`FileView ·
 * columns`), and the only thing it lacked was someone to read it.
 */
export function answerColumns(columns: readonly string[] | null | undefined): AnswerColumns {
  const named = (columns ?? []).filter((name) => typeof name === 'string' && name.trim() !== '')
  // The `Usage` column marks the row split, it is not a prediction: it sits
  // in the answer file next to the target and does not go into the metric
  // (shared · splitByUsage).
  const useful = named.filter((name) => name.toLowerCase() !== 'usage')
  return { id: useful[0] ?? 'id', target: useful[1] ?? 'target' }
}

/** The `score` body for a template — with this competition's real column names. */
export function presetCode(name: string, columns: AnswerColumns): string {
  const { id, target } = columns
  const guard = [
    `    if list(submission.columns) != [${quote(id)}, ${quote(target)}]:`,
    `        raise ParticipantVisibleError(${quote(tr('admin.competitions.preset.columns', { cols: `${id}, ${target}` }))})`,
    `    merged = solution.merge(submission, on=${quote(id)}, how="left", suffixes=("", "_pred"))`,
    `    if merged[${quote(`${target}_pred`)}].isna().any():`,
    `        raise ParticipantVisibleError(${quote(tr('admin.competitions.preset.missing'))})`,
  ].join('\n')
  const head = (imports: string): string =>
    `${imports}\n\ndef score(solution: pd.DataFrame, submission: pd.DataFrame) -> float:\n${guard}\n`
  const truth = `merged[${quote(target)}]`
  const guess = `merged[${quote(`${target}_pred`)}]`
  switch (name) {
    case 'MAPE':
      return `${head('import numpy as np, pandas as pd')}    err = (${truth} - ${guess}).abs() / ${truth}\n    return float(err.mean())\n`
    case 'RMSE':
      return `${head('import numpy as np, pandas as pd')}    err = (${truth} - ${guess}) ** 2\n    return float(np.sqrt(err.mean()))\n`
    case 'MAE':
      return `${head('import numpy as np, pandas as pd')}    return float((${truth} - ${guess}).abs().mean())\n`
    case 'ROC AUC':
      return `${head('import pandas as pd\nfrom sklearn.metrics import roc_auc_score')}    return float(roc_auc_score(${truth}, ${guess}))\n`
    case 'F1':
      return `${head('import pandas as pd\nfrom sklearn.metrics import f1_score')}    return float(f1_score(${truth}, ${guess}, average="macro"))\n`
    case 'accuracy':
      return `${head('import pandas as pd\nfrom sklearn.metrics import accuracy_score')}    return float(accuracy_score(${truth}, ${guess}))\n`
    case 'QWK':
      return `${head('import pandas as pd\nfrom sklearn.metrics import cohen_kappa_score')}    return float(cohen_kappa_score(${truth}, ${guess}, weights="quadratic"))\n`
    default:
      return `${head('import pandas as pd')}    return float((${truth} - ${guess}).abs().mean())\n`
  }
}

/** A Python string: the same quotes as the rest of the template code. */
function quote(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
}

/** The metric after a template chip is pressed. */
export interface MetricDraft {
  name: string
  direction: MetricDirection
  code: string
}

/**
 * What a template chip does to what has already been typed.
 *
 * It always changes the name and the direction — that is what it is pressed
 * for. But it puts in code ONLY over an empty field or over another,
 * untouched template: half an hour of work on your own metric, wiped by an
 * accidental hit on a chip, cannot be brought back, and Ctrl+Z in the code
 * field undoes typing, not someone else's substitution.
 */
export function applyPreset(current: MetricDraft, name: string, columns: AnswerColumns): MetricDraft {
  const preset = METRIC_PRESETS.find((one) => one.name === name)
  if (!preset) return current
  const next: MetricDraft = { name: preset.name, direction: preset.direction, code: current.code }
  if (current.code.trim() === '' || isUntouchedPreset(current.code, columns)) {
    next.code = presetCode(preset.name, columns)
  }
  return next
}

/**
 * Starter template for non-CSV file competitions (`score_files(solution, submission)`).
 *
 * Uses `colloq_metric.split_ids(ids)` so the competition's public percentage and
 * recorded split seed split any keyed dictionary/JSON/archive deterministically.
 */
export function filePresetCode(): string {
  return [
    'import json',
    'from pathlib import Path',
    'from colloq_metric import ParticipantVisibleError, split_ids',
    '',
    'def score_files(solution: Path, submission: Path) -> dict[str, float]:',
    '    truth = json.loads(solution.read_text(encoding="utf-8"))',
    '    try:',
    '        preds = json.loads(submission.read_text(encoding="utf-8"))',
    '    except Exception as exc:',
    '        raise ParticipantVisibleError(f"Could not read JSON: {exc}")',
    '    if not isinstance(preds, dict):',
    '        raise ParticipantVisibleError("Expected a JSON object mapping id -> value.")',
    '    missing = set(truth) - set(preds)',
    '    if missing:',
    '        raise ParticipantVisibleError(f"Missing predictions for {len(missing)} ids.")',
    '    public_ids, private_ids = split_ids(sorted(truth))',
    '    def acc(keys: list[str]) -> float:',
    '        return sum(float(preds[k] == truth[k]) for k in keys) / len(keys)',
    '    return {"public": acc(public_ids), "private": acc(private_ids)}',
    '',
  ].join('\n')
}

/** Code that matches some template exactly — so it belongs to nobody. */
export function isUntouchedPreset(code: string, columns: AnswerColumns): boolean {
  const trimmed = code.trim()
  if (trimmed === filePresetCode().trim()) return true
  return METRIC_PRESETS.some((preset) => presetCode(preset.name, columns).trim() === trimmed)
}

/* ---------------------------------------------------------- A3 summary */

/** "Notebooks most often die on cell 7 — 11 submissions out of 27". */
export interface WorstCell {
  cell: number
  hits: number
  total: number
}

/**
 * The cell on which the most notebooks fail.
 *
 * The only number on this screen that speaks about the TASK rather than the
 * machine: if twenty-seven people out of a hundred stumble on the seventh
 * cell, the problem is not them but the data or the wording — and you can
 * only see that by piling other people's failures into one heap.
 *
 * `null` where the heap is not a heap yet: one or two failures are just
 * someone's `KeyError`, and calling that a pattern would send the teacher to
 * fix their task because of one person.
 */
export function worstCell(rows: readonly SubmissionRow[], least = 3): WorstCell | null {
  const failed = rows.filter(
    (row) => !row.baseline && row.submission.state === 'notebookFailed' && row.submission.cellsDone > 0,
  )
  if (failed.length === 0) return null
  const tally = new Map<number, number>()
  for (const row of failed) {
    const cell = row.submission.cellsDone
    tally.set(cell, (tally.get(cell) ?? 0) + 1)
  }
  let best: WorstCell | null = null
  for (const [cell, hits] of tally) {
    if (best === null || hits > best.hits || (hits === best.hits && cell < best.cell)) {
      best = { cell, hits, total: failed.length }
    }
  }
  return best !== null && best.hits >= least ? best : null
}

/**
 * A leaderboard from the submission feed, both parts at once.
 *
 * Only for complete local snapshots. The live screen gets the authoritative
 * table from the server: a page of the feed never serves as input for
 * ranking.
 *
 * The baseline solution is taken out of the table: it is not an entrant and
 * is not entitled to a place. The screen draws it as a "baseline" row —
 * separately and without a number.
 */
export function boardFromFeed(
  rows: readonly SubmissionRow[],
  c: Pick<Competition, 'scoring' | 'metric'>,
  part: 'public' | 'private',
): RankedRow[] {
  const people = new Map<string, BoardEntry[]>()
  for (const row of rows) {
    if (row.baseline) continue
    const entries = people.get(row.submission.entrantId) ?? []
    entries.push(entryOf(row.submission))
    people.set(row.submission.entrantId, entries)
  }
  return boardOf(
    [...people].map(([entrantId, entries]) => ({ entrantId, entries })),
    c.scoring,
    c.metric.direction,
    part,
  )
}

function entryOf(submission: Submission): BoardEntry {
  return {
    id: submission.id,
    number: submission.number,
    acceptedAt: submission.acceptedAt,
    state: submission.state,
    publicScore: submission.publicScore,
    privateScore: submission.privateScore,
    chosen: submission.chosen,
    // A late submission is never counted (countedSubmission): the teacher's
    // board built from the feed must agree with the server's.
    late: submission.late,
  }
}

/* --------------------------------------------------------------- words */

/**
 * What happened to a submission — the "WHAT HAPPENED" column.
 *
 * A late score says "not counted" before anything else: "new best" on a row
 * that is in no table is the one word that would mislead the teacher into
 * thinking the standings moved. A failure on the hidden test is summed up as
 * "cell 9 · ValueError" and its full text goes into the box under the row
 * (sealedErrorBox): that text can be a traceback quoting the hidden rows, and
 * a one-line column is not where a teacher reads it.
 */
export function outcomeLine(row: SubmissionRow, best: boolean): string {
  const s = row.submission
  if (s.state === 'metricFailed') return tr('admin.competitions.outcome.metricFailed')
  if (s.state === 'scored') {
    if (s.late) return tr('admin.competitions.outcome.late')
    if (best) return tr('admin.competitions.outcome.newBest')
    if (s.chosen) return tr('admin.competitions.outcome.chosen')
    return ''
  }
  if (s.sealedInputs && s.state === 'notebookFailed' && s.cellsDone > 0) {
    return s.errorType
      ? tr('admin.competitions.outcome.cellType', { cell: s.cellsDone, type: s.errorType })
      : tr('admin.competitions.outcome.cellFailed', { cell: s.cellsDone })
  }
  if (s.participantError) return s.participantError
  if (s.state === 'notebookFailed' && s.cellsDone > 0) {
    return tr('admin.competitions.outcome.cellFailed', { cell: s.cellsDone })
  }
  return ''
}

/**
 * The full error text of a run on the hidden test, for the box under its
 * row; null when the column already says all of it.
 *
 * The teacher always reads the whole text, whatever the participant is shown
 * (Competition.outputPolicy): it is the teacher's task that may be broken, and
 * switching the policy must not need a rerun to see why.
 */
export function sealedErrorBox(row: SubmissionRow): string | null {
  const s = row.submission
  if (!s.sealedInputs || !s.participantError) return null
  return s.participantError === outcomeLine(row, row.best) ? null : s.participantError
}

/* ------------------------------------------------- the limit, per row */

/** The line under "WHAT HAPPENED": what the submission did to its author's day. */
export interface LimitNote {
  text: string
  /** `positive` — the limit was spared, which is the news; `muted` — the ordinary case. */
  tone: 'positive' | 'muted'
}

/**
 * What a submission did to its author's daily limit.
 *
 * Since 4 Oct 2026 only a score spends one, and the teacher hears the
 * question "why did my failed one eat my limit" from the class more than any
 * other. The answer is written under each row, from the same rule the server
 * counts by (countsTowardDailyQuota, countsTowardFailedAttempts): a copy of
 * the rule here would quietly disagree on the day the rule changes again.
 *
 * A metric failure says one thing more — it is not the participant's doing,
 * so it does not go toward the ceiling on failed ones either. With the limit
 * off there is nothing to spend, and only a late score keeps its note.
 */
export function limitNote(row: SubmissionRow, perDay: number): LimitNote | null {
  if (row.baseline) return null
  const s = row.submission
  const late = s.late && s.state === 'scored' ? tr('admin.competitions.outcome.lateNote') : null
  if (!Number.isFinite(perDay) || perDay <= 0) return late ? { text: late, tone: 'muted' } : null
  if (countsTowardDailyQuota(s)) {
    const spent = s.state === 'scored' ? tr('admin.competitions.limitSpent') : tr('admin.competitions.limitHeld')
    return { text: [late, spent].filter(Boolean).join(' · '), tone: 'muted' }
  }
  const ceiling = !countsTowardFailedAttempts(s) && s.state !== 'cancelled'
  return {
    text: ceiling ? tr('admin.competitions.limitNotSpentCeiling') : tr('admin.competitions.limitNotSpent'),
    tone: 'positive',
  }
}

/* ----------------------------------------------------- late in the feed */

/** The feed's filter: everything, the standings only, or the late ones only. */
export type LateFilter = 'all' | 'onTime' | 'late'

/** The filter as the feed door's `late` parameter: '1', '0', or nothing. */
export function lateQuery(filter: LateFilter): '1' | '0' | undefined {
  return filter === 'late' ? '1' : filter === 'onTime' ? '0' : undefined
}

/**
 * Where the "DEADLINE" rule goes in the feed: before the first row that was
 * sent by the deadline and has a late row above it; -1 — nowhere.
 *
 * The feed is newest first, so after the deadline it reads late rows on top
 * and the standings under them, and the rule is the only thing that says
 * where one ends. Judged by the moment the upload began (`sentAt`), as the
 * server judges it: a notebook sent at 23:59:50 that arrived at 00:00:40 is on
 * time and belongs under the rule. No late row above — no rule: a line that
 * separates nothing from something is noise.
 */
export function deadlineDividerAt(rows: readonly SubmissionRow[], deadlineAt: number | null): number {
  if (deadlineAt === null) return -1
  let lateAbove = false
  for (let index = 0; index < rows.length; index += 1) {
    const s = rows[index].submission
    if (s.late) {
      lateAbove = true
      continue
    }
    if (lateAbove && (s.sentAt ?? s.acceptedAt) <= deadlineAt) return index
  }
  return -1
}

/* ---------------------------------------------------------- hidden test */

/**
 * A typed target name as the server's `name` field wants it: the name in
 * `data/`, without the folder. People type the path the notebook reads —
 * "data/test.csv" or "/data/test.csv" — and both mean `test.csv`.
 */
export function sealedTarget(typed: string): string {
  return typed.trim().replace(/^\/?data\//, '')
}

/** One path in `data/`: what the participant downloads there, and what the check reads. */
export interface SealedPath {
  name: string
  open: FileView | null
  sealed: SealedFileView | null
}

/**
 * The "WHAT IS AT THIS PATH" table: for the name in the path field, or the
 * first hidden file when the field is empty; null — nothing to show yet.
 *
 * The whole point of a hidden test is that one path holds two different
 * files, and the teacher must see both side by side: the 200-row example the
 * class downloads and the 2 000 rows the check reads in its place.
 */
export function sealedPath(
  view: Pick<CompetitionView, 'openFiles' | 'sealedFiles'>,
  typed: string,
): SealedPath | null {
  const name = sealedTarget(typed) || view.sealedFiles?.[0]?.name || ''
  if (!name) return null
  return {
    name,
    open: view.openFiles.find((file) => file.name === name) ?? null,
    sealed: view.sealedFiles?.find((file) => file.name === name) ?? null,
  }
}

/** Whether a hidden file has its example's columns: `null` — nothing to compare. */
export type ColumnsCheck =
  | { same: true; count: number }
  | { same: false; sealed: string; open: string }

/**
 * The hidden test against the example it replaces, by header.
 *
 * The one mistake a hidden test makes silently: a test whose columns differ
 * from the example breaks every notebook written against the example, and
 * the class reads it as their own bug. Order matters too — `pd.read_csv` hands
 * a notebook columns by position as often as by name.
 */
export function columnsCheck(sealed: FileView, open: FileView | null): ColumnsCheck | null {
  if (!open || !sealed.columns || !open.columns) return null
  const same =
    sealed.columns.length === open.columns.length &&
    sealed.columns.every((name, index) => name === open.columns?.[index])
  return same
    ? { same: true, count: sealed.columns.length }
    : { same: false, sealed: sealed.columns.join(', '), open: open.columns.join(', ') }
}

/** A competition's state as a word — one copy for the list and the header. */
export function stateWord(state: CompetitionState): string {
  return competitionWord(state)
}

/**
 * The tone of a competition's badge, per the mockup's table: live — accent,
 * draft — warning, finished — neutral.
 */
export function stateTone(state: CompetitionState): 'accent' | 'warning' | 'neutral' {
  return state === 'live' ? 'accent' : state === 'draft' ? 'warning' : 'neutral'
}

/**
 * The tone of a phase badge (Paper 07 · D2): running and about to start —
 * accent, draft — warning, over — neutral. The phase, not the stored state:
 * past its deadline a competition reads as finished (competitionPhase).
 */
export function phaseTone(phase: CompetitionPhase): 'accent' | 'warning' | 'neutral' {
  return phase === 'open' || phase === 'soon' ? 'accent' : phase === 'draft' ? 'warning' : 'neutral'
}

/**
 * The "BEST" column: the public best and the baseline while intake is open;
 * once it is over, the best counted score with the public one under it — the
 * standings are what a finished competition is about.
 */
export function bestLine(row: CompetitionRow, now: number): { score: number | null; note: string | null } {
  if (competitionPhase(row.competition, now) === 'over' && row.bestPrivate !== undefined && row.bestPrivate !== null) {
    return {
      score: row.bestPrivate,
      note: tr('admin.competitions.bestCountedNote', { score: metricNumber(row.bestPublic) }),
    }
  }
  return { score: row.bestPublic, note: null }
}

/**
 * The status line under a competition's title in its console (D3): the
 * deadline that passed, or the time left, and whether the results are open.
 */
export function statusNote(c: Competition, now: number, pending: number): string {
  const phase = competitionPhase(c, now)
  if (phase !== 'over') return deadlineLine(c, now).note
  const ended = c.deadlineAt !== null && c.deadlineAt <= now
    ? tr('admin.competitions.deadlinePassedAgo', { ago: sinceWords(c.deadlineAt, now) })
    : tr('admin.competitions.finishedEarly')
  return `${ended} · ${resultsWords(c, now, pending)}`
}

/**
 * «Снять с публикации» in words, for the console's header: since when the
 * class does not see it. Null while it is published.
 */
export function hiddenNote(c: Pick<Competition, 'hiddenAt'>, now: number): string | null {
  return c.hiddenAt ? tr('admin.competitions.hiddenSince', { when: moment(c.hiddenAt, now) }) : null
}

/** Whether a submission is in flight now; queue rows are not drawn in the feed. */
export function inFlight(state: SubmissionState): boolean {
  return state === 'queued' || state === 'running'
}

/* -------------------------------------------------------- participants */

/**
 * A Participants row after "Issue a new key": the new key, and `disabled`,
 * which issuing one clears (server · store.ts · rotateEntrantKey), over the
 * row as it was.
 *
 * The door answers with the instance-wide row, which has no place and no
 * submission count for THIS competition (null and 0). Spread over the row, it
 * blanked both until a reload; the rename takes only the name for the same
 * reason.
 */
export function withNewKey(
  row: EntrantRow,
  made: { entrant: Pick<Entrant, 'disabled'>; key: string },
): EntrantRow {
  return { ...row, key: made.key, disabled: made.entrant.disabled }
}
