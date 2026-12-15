/**
 * The public doors of competitions: everything open at the `/k` address.
 *
 * There is not a single teacher door here: those live in
 * `/api/admin/competitions` and ask for `requireStaff`. The split is not
 * cosmetic: it is the boundary along which ALL of a competition's rights run.
 * Nothing below serves the metric code, the row split seed, the hidden
 * answers, the private score before the leaderboard opens, someone else's
 * submission or someone else's trace. Each of these "nots" has its own test
 * (tests/competitions-entrants.test.mts), because each breaks silently: the
 * response gets a little wider, the screen looks the same, and the
 * competition can be won without solving the task.
 *
 * Nor the hidden test (FileVisibility `sealed`): its names and row counts are
 * listed, its bytes have no door here, and a run that read it is shown
 * briefly under the `brief` policy — our words, the cell and the exception's
 * class, never an output, a traceback or the executed notebook
 * (tests/competitions-sealed.test.mts).
 *
 * WHAT IS HERE. The entrant's identity (sign-in key, sign-in, sign-out), the
 * list of competitions with a summary, the page of one, joining, my
 * submissions, sending a notebook as a file, cancelling one's own submission,
 * choosing the scored one, leaderboards, the live stream and downloads: of
 * the open data files, of one's own notebook and of the environment's pip
 * freeze beside its package list.
 *
 * Cancelling does not kill the container itself: it calls the runner's
 * `cancelSubmission(id, 'entrant')`, because knowing what to kill and how is
 * the runner's business, while checking that the submission is YOURS and
 * still running is the business here.
 *
 * WHAT IS DELIBERATELY MISSING. Uploading "from a notebook in a class": the
 * owner removed it from the mockup, and the only way to send a solution is a
 * file.
 */
import busboy from 'busboy'
import path from 'node:path'
import { Router, type Request, type Response } from 'express'
import { sendArchive } from '../publish/zip-send.js'
import { competitionZipPlan } from '../competitions/zip.js'
import { getLocale, tr } from '@shared/i18n'
import { zonedClock } from '@shared/time-zone'
import { currentStaff } from '../admin/auth.js'
import { canSeeCompetition } from '../competitions/scope.js'
import { instanceNextDayStart, instanceTimeZone } from '../time-zone.js'
import { assertCompetitionCapability, competitionCapabilities, notebookNeeds } from '../competitions/capabilities.js'
import { competitionGpuSliceMb, runnerCardsHere, runnerGpuDevices, runnerGpuPerDevice } from '../competitions/gpu.js'
import { competitionRevision } from '../dependencies/store.js'
import { readEnvironmentInventory } from '../environment-inventory.js'
import { createFreezeReader, sendFreeze, type FreezeReader } from '../environments.js'
import { runtimeEnvironment, usingRuntimeBroker } from '../kernel/runtime-client.js'
import { acceptPinnedSubmission, executionRevision, publicExecution } from '../dependencies/service.js'
import { DependencyStoreError } from '../dependencies/store.js'
import { dependencyMessage, dependencyRefusal } from '../dependencies/messages.js'
import { addressForLimits } from '../net/inbound.js'
import { tooOften } from '../net/too-often.js'
import { config } from '../config.js'
import { db } from '../db.js'
import { downloadHeldFile, type HeldFile } from '../secure-files.js'
import {
  clearEntrantCookie,
  currentEntrant,
  issueEntrantCookie,
  requireEntrant,
  slideEntrantCookie,
  type EntrantRequest,
} from '../competitions/identity.js'
import {
  chooseSubmission,
  entrantByKey,
  entrantKeyOf,
  findCompetition,
  getSubmission,
  inFlightCount,
  joinAsNewcomer,
  joinCompetition,
  joinedAt,
  leaderboard,
  leftToday,
  attemptsLeft,
  failedToday,
  listCompetitions,
  listEntrantSubmissions,
  listFiles,
  acceptSubmission,
  competitionSummary,
  getEntrant,
  intakePlan,
  myCompetitionIds,
  queuePaused,
  submissionCounts,
  takesPart,
} from '../competitions/store.js'
import { withoutBaseline } from '../competitions/panel.js'
import { queueForecast } from '../competitions/forecast.js'
import { blocking } from '../competitions/remote/views.js'
import { holdUpload, privateBoardState } from '../competitions/results.js'
import { uploadsPerMinute } from '../competitions/settings.js'
import { cancelSubmission, queueSlots, wakeCompetitionPump } from '../competitions/runner.js'
import {
  answerFileOnDisk,
  baselineDir,
  baselineFileName,
  competitionsFs,
  ensureCompetition,
  holdExecutedNotebook,
  holdOpenFile,
  holdSubmittedAnswerFile,
  holdSubmittedNotebook,
  notebookOnDisk,
  putSubmissionAnswerFile,
  putSubmissionNotebook,
  readOpenHead,
  removeSubmission,
} from '../competitions/storage.js'
import { csvShape, intakeAnswerFile, intakeNotebook, type CsvShape } from '../competitions/intake.js'
import {
  acceptsUploads,
  answerExtension,
  competitionAnswerFile,
  entrantSubmission,
  ENTRANT_SIGN_IN_PATH,
  failedAttemptsCeiling,
  isBlind,
  isCsvAnswer,
  isFileCompetition,
  isTerminal,
  LIMITS,
  maskEntrantName,
  nameForJoin,
  normalizeEntrantKey,
  placesAmongPeople,
  placesByScore,
  publicCompetition,
  shownOnK,
  submissionsOpen,
  type Competition,
  type CompetitionErrorBody,
  type CompetitionRefusal,
  type Entrant,
  type EntrantSubmission,
  type RankedRow,
  type Submission,
} from '@shared/competitions'
import type { CompetitionCounts } from '@shared/competitions-api'
import type { EnvironmentRevision } from '@shared/dependencies'
import type { EnvironmentInventory } from '@shared/environment-inventory'
import type {
  EntrantBoardLine,
  EntrantCompetitionList,
  EntrantFile,
  EntrantSealedFile,
  FailedAttempts,
  EntrantCompetitionView,
  EntrantLeaderboard,
  EntrantMe,
  EntrantSubmissions,
  SubmissionAccepted,
  SubmissionLive,
} from '@shared/competitions-entrant'

/*
 * Responses are assembled through `reply<T>`, not a bare `res.json({…})`.
 *
 * `res.json` takes `any`: a field renamed in `competitions-entrant.ts` breaks
 * neither the server build nor the browser build; the page simply draws an
 * empty space where a number used to be, and people find out during the
 * lesson. One annotation per door turns such a mismatch into a compile error.
 */
function reply<T>(res: Response, body: T): void {
  res.json(body)
}

function refuse(res: Response, status: number, reason: CompetitionRefusal, error: string): void {
  res.status(status).json({ error, reason })
}

/* --------------------------------------------------------- rate limits */

/*
 * The sliding window itself lives in net/too-often.ts, shared with the room
 * door of class pages; the windows and ceilings below are this package's own.
 */

const MINUTE = 60_000
/** Key guessing: 31⁹ combinations, so this protects against noise, not brute force. */
const signIns = new Map<string, number[]>()
const SIGN_IN_WINDOW = 10 * MINUTE
const MAX_SIGN_INS = 40
/** Joining creates an ENTRANT ROW, exactly what a script bloats the database with. */
const joins = new Map<string, number[]>()
const JOIN_WINDOW = 10 * MINUTE
const MAX_JOINS = 60
/*
 * Sending: the real limit is the daily quota; these two pay for parsing the
 * notebook. Per PERSON (the owner's setting, twelve a minute by default),
 * because a class behind one NAT is thirty people at one address, and all of
 * them send in the last minute before the deadline. Per address only a
 * ceiling against floods, generous enough for a whole lecture hall.
 */
const uploadsByEntrant = new Map<string, number[]>()
const uploadsByAddress = new Map<string, number[]>()
const UPLOAD_WINDOW = MINUTE
const MAX_UPLOADS_PER_ADDRESS = 300

/* ----------------------------------------------------------------- helpers */

/**
 * The competition as an entrant sees it, or `null`.
 *
 * A draft does not exist on `/k` at all: it has no data and no verified
 * baseline yet, but it already has an address, and opened early it would
 * hand the class a task the teacher is still writing. Neither does one taken
 * off by «Снять с публикации» (@shared/competitions · shownOnK): every door
 * answers it with the same 404 and the same words as a missing one.
 *
 * `projector` — the request of a read the projector makes (the page and the
 * board under `?audience=class`, «Лидерборд на экран» opened from the
 * panel): staff who run THIS competition (competitions/scope.ts) still read a
 * hidden one there, and only there. Without the marker the staff cookie opens
 * nothing: the console's «открыть» beside the address shows the teacher just
 * what a student gets — «Такого соревнования нет», not the task, the files
 * and a join panel that would make the unpublish look as if it had failed.
 * Never given on a door that writes, needs an entrant or hands out the task's
 * files: a hidden competition takes no one in and gives nothing out.
 */
function visible(slugOrId: string, projector?: Request): Competition | null {
  const competition = findCompetition(slugOrId)
  if (!competition) return null
  if (shownOnK(competition)) return competition
  if (projector && projector.query.audience === 'class' && competition.state !== 'draft'
    && canSeeCompetition(currentStaff(projector), competition)) return competition
  return null
}

/**
 * The revision the environment window speaks of: the one the competition
 * pinned, while it is of the environment the competition has. The list is
 * read from it, and the pip freeze from its image; a revision of the
 * environment the teacher has since moved the competition off describes
 * nothing it runs.
 */
function pinnedRevision(competition: Competition): EnvironmentRevision | null {
  const retained = competitionRevision(competition.id)
  return retained && retained.environmentName === competition.environment ? retained : null
}

/**
 * Where the environment window's pip freeze comes from: the image its list
 * is of.
 *
 * The pinned revision's image when there is one, since the list is that
 * revision's even after a rebuild moved the tag
 * (tests/environment-inventory.test.mts), and the submissions run in it: a
 * freeze of the rebuilt image would pin other versions than the table above
 * the button and the check that scores the notebook. Without a pin, the image
 * the tag names now, read as the panel reads it, into the very same file.
 * Under the release catalog there is no docker here to read either, and the
 * image is named instead: the pinned one when it is the catalog's reference.
 */
function freezeSource(competition: Competition): { catalog: string } | { pinned: string | null } {
  const pinned = pinnedRevision(competition)?.imageDigest ?? null
  if (usingRuntimeBroker()) {
    return { catalog: pinned?.includes('@') ? pinned : runtimeEnvironment(competition.environment).image }
  }
  return { pinned }
}

/** What the window's foot is told beside the list, in the panel's terms (EnvironmentDetails.svelte · EnvironmentFreeze). */
interface FreezeFacts {
  built: boolean
  catalogImage: string | null
}

/**
 * Whether the window's image can give its pip freeze here, by the lookup the
 * download makes (environments.ts · lookUpFrozen, kept by
 * createFreezeReader); null when docker could not say, and the window then
 * lets a press find out.
 */
async function freezeFacts(competition: Competition, freezes: FreezeReader): Promise<FreezeFacts | null> {
  try {
    const source = freezeSource(competition)
    if ('catalog' in source) return { built: false, catalogImage: source.catalog }
    const found = await freezes.lookUp(competition.environment, source.pinned)
    return found.state === 'failed' ? null : { built: found.state === 'found', catalogImage: null }
  } catch {
    // An unreadable release catalog: nothing to tell, and the press is refused in words.
    return null
  }
}

/**
 * How long the list waits for what its image is once the list itself is
 * ready. A pinned competition's list comes from the database at once, with
 * no docker at all, and a daemon that is slow or hung (its inspect is given
 * up after 8 s) must not hold it. Past this the list goes without `freeze`,
 * which its window reads as an image to read, so a press finds out; the
 * lookup goes on, and the next window is told its answer.
 */
const FREEZE_FACTS_WAIT_MS = 300

/** `pending`'s value if it comes within `ms`, null otherwise; the timer goes as soon as either does. */
async function within<T>(pending: Promise<T>, ms: number): Promise<T | null> {
  let timer: NodeJS.Timeout | undefined
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms)
  })
  try {
    return await Promise.race([pending, late])
  } finally {
    clearTimeout(timer)
  }
}

/** The baseline's public number: the "baseline 0.0587" line in the card (P1). */
function baselineScore(competition: Competition): number | null {
  if (!competition.baselineSubmissionId) return null
  return getSubmission(competition.baselineSubmissionId)?.publicScore ?? null
}

/** Who the sample notebook is recorded under: the table sets its row off with a dashed line at the bottom. */
function baselineEntrantOf(competition: Competition): string | null {
  return competition.baselineEntrantId ?? null
}

/**
 * The competition summary WITHOUT the baseline solution, with the same
 * numbers as the panel.
 *
 * The sample notebook is recorded as an ordinary submission of a service
 * entrant; otherwise there would be no point running it the same way. But "2
 * entrants" in a competition with one person, and "leader 0.5023" where the
 * leader is the baseline, are exactly the small things that make people stop
 * trusting the whole screen. The panel removes it through `withoutBaseline`
 * (competitions/panel.ts), and it is the same here: two different answers to
 * one question are worse than one wrong one.
 */
function summaryOf(competition: Competition): CompetitionCounts {
  const baseline = baselineEntrantOf(competition)
  const rows = baseline ? listEntrantSubmissions(competition.id, baseline) : []
  const best = leaderboard(competition.id, 'public').find(
    (row) => row.entrantId !== baseline,
  )?.score ?? null
  return withoutBaseline(competitionSummary(competition.id), rows, best)
}

/**
 * Whether this visitor may see the competition's leaderboard at all.
 *
 * A `public` board is anyone's who has the link, as every board was before
 * the setting. An `entrants` board is its own entrants' — joined, or with a
 * submission in it (store · takesPart) — and staff's: a teacher checking the
 * page through a student's eyes must still see it, and so must the projector
 * the panel opens.
 *
 * Staff of THIS competition — its creator, its course's teachers, an owner
 * (competitions/scope.ts) — not anyone with a staff cookie: at a university a
 * teacher of another course is, for this board, nobody in particular.
 */
function boardOpenTo(req: Request, competition: Competition, me: Entrant | null): boolean {
  if ((competition.boardVisibility ?? 'public') === 'public') return true
  if (canSeeCompetition(currentStaff(req), competition)) return true
  return me !== null && takesPart(competition.id, me.id)
}

/**
 * Whose names this visitor reads whole.
 *
 * Staff read every name whole: they are the ones who find and write to the
 * people on the board, the reason names are handles at all. Everyone else
 * reads their own name whole and other people's email addresses shortened
 * (@shared/competitions · maskEntrantName): a classmate's mailbox is a
 * contact they were never given, and a public board hands it to the internet.
 *
 * `?audience=class` is the projector's (the panel's "Leaderboard on the
 * projector"): opened from the teacher's own browser, with the staff cookie,
 * and shown to the whole room. There even staff get the class's view, or the
 * one screen everybody reads would print every address in full.
 *
 * Only staff who run this competition (`boardOpenTo` says why): a teacher of
 * another course reads the board like any visitor.
 */
function nameReveal(req: Request, competition: Competition, me: Entrant | null): (entrantId: string) => boolean {
  if (canSeeCompetition(currentStaff(req), competition) && req.query.audience !== 'class') return () => true
  return (entrantId) => me !== null && entrantId === me.id
}

/**
 * A leaderboard row with a name: a place cannot be shown without a name.
 *
 * The submission number and whether its author chose it come here for the
 * "SCORED SUBMISSION" column (P3): "#12 · entrant's choice" and "#19 · best
 * public score" are different things, and one id cannot tell them apart.
 *
 * `counts` are spent submissions (store · submissionCounts), by the same rule
 * the daily quota refuses by: the class reads the "SUBMISSIONS" column against
 * the limit, and a row that is not in the quota has no business in it.
 *
 * The place is the one the page draws: among people, the baseline where it
 * would rank (`placesAmongPeople`). The place the store gives counts the
 * baseline as a row, and an answer that says "5" where the screen says "4"
 * is a second truth waiting for its first reader.
 */
function withNames(
  rows: readonly RankedRow[],
  counts: Map<string, number>,
  me: Entrant | null,
  baseline: string | null,
  reveal: (entrantId: string) => boolean,
): EntrantBoardLine[] {
  return placesAmongPeople(rows, (row) => row.entrantId === baseline).map((row) => {
    const submission = getSubmission(row.submissionId)
    const name = getEntrant(row.entrantId)?.name ?? ''
    return {
      place: row.place,
      entrantId: row.entrantId,
      name: reveal(row.entrantId) ? name : maskEntrantName(name),
      score: row.score,
      submissionId: row.submissionId,
      number: submission?.number ?? 0,
      chosen: submission?.chosen ?? false,
      submissions: counts.get(row.entrantId) ?? 0,
      baseline: baseline !== null && row.entrantId === baseline,
      you: me !== null && row.entrantId === me.id,
    }
  })
}

/* -------------------------------------------------------------- live queue */

/**
 * The queue through one person's eyes: what moves on the screen by itself.
 *
 * The place and the estimate come from the same forecast as the teacher's
 * queue block (competitions/forecast.ts): over the WHOLE instance queue, in
 * the order the runner takes work, aware of how many run at once. "Third in
 * the queue, ≈ 4 min" must mean the same thing on the phone and on the
 * projector, otherwise two screens argue about a number the person checks
 * with a stopwatch.
 */
function liveOf(competition: Competition, me: Entrant, now = Date.now()): SubmissionLive[] {
  const mine = listEntrantSubmissions(competition.id, me.id).filter(
    (submission) => !isTerminal(submission.state),
  )
  if (mine.length === 0) return []
  const forecast = queueForecast(queueSlots(), now)
  const limitMs = competition.limits.wallSeconds * 1000
  return mine.map((submission): SubmissionLive => {
    const spot = forecast.at.get(submission.id) ?? null
    const waiting = [...forecast.eligible, ...forecast.deferred].find((row) => row.submissionId === submission.id)
    /*
     * Whose submission runs right before mine, and only MINE: "starts after
     * submission #12 finishes" says nothing about someone else's number, and
     * the number itself is someone else's row in someone else's list.
     */
    const ahead = spot === null
      ? null
      : [...forecast.running, ...forecast.eligible.slice(0, spot.place - 1)]
          .reverse()
          .find((row) => row.entrantId === me.id) ?? null
    /*
     * A machine's result whose metric runs here now: the notebook has run (on
     * the machine) and the metric's row is this server's, started when the
     * metric did. Read as the run's start, the participant's clock restarted
     * at «0:01 / 10:00» while their notebook's time was already done, and the
     * waiting line counted the whole machine run as «ожидание». So it reads as
     * the metric waiting for its turn reads — «оценивается» — with the clock
     * going on from the notebook's own time (durationMs, which the flip to
     * the metric wrote: runner.ts · continueAsMetric), as a run here goes on
     * from its notebook into its metric.
     */
    const running = forecast.running.find((row) => row.submissionId === submission.id)
    const scoringHere = running?.kind === 'metric' && running.fresh && submission.state === 'running'
    const startedAt = running?.startedAt == null
      ? null
      : scoringHere ? running.startedAt - Math.max(0, submission.durationMs ?? 0) : running.startedAt
    return {
      submissionId: submission.id,
      place: spot?.place ?? null,
      etaMs: spot?.etaMs ?? null,
      resourcePending: (waiting?.resourceRetries ?? 0) > 0,
      startedAt,
      limitMs,
      aheadNumber: ahead ? (getSubmission(ahead.submissionId)?.number ?? null) : null,
      stage: submission.stage,
      cellsDone: submission.cellsDone,
      cellsTotal: submission.cellsTotal,
      // The machines' reasons (remote/views.ts · waitReasons): a word for all of them, and never which one.
      ...(blocking(forecast.reasons.get(submission.id)) ? { preparing: true } : {}),
      ...((waiting?.kind === 'metric' || scoringHere) && submission.state === 'running' ? { scoring: true } : {}),
    }
  })
}

/*
 * Which notebook each submission's download hands out, remembered per version
 * of its row. The live stream rebuilds "My submissions" every second for every
 * person watching, while the answer changes only when a run ends — and the row
 * changes in the same breath (runner.ts publishes the executed copy before it
 * writes the outcome). Asking the disk once a second per submission per
 * person is the whole class's event loop spent on a link.
 */
const notebookSeen = new Map<string, { version: string; notebook: EntrantSubmission['notebook'] }>()

/**
 * What the author's download hands out. A blind run's executed notebook is
 * not theirs to get: its outputs were printed with the hidden test in memory,
 * so the link offers the notebook as sent, exactly what the door serves.
 */
function notebookOf(competition: Competition, submission: Submission, blind = false): EntrantSubmission['notebook'] {
  // Only a finished submission offers the link, so a running one costs no look at the disk.
  if (!isTerminal(submission.state)) return undefined
  const fileMode = isFileCompetition(competition)
  const target = competitionAnswerFile(competition)
  const version = `${submission.state}:${submission.durationMs}:${submission.cellsDone}:${submission.stage}:${blind}:${fileMode ? target : 'nb'}`
  const seen = notebookSeen.get(submission.id)
  if (seen?.version === version) return seen.notebook
  const notebook = fileMode
    ? answerFileOnDisk(competition.id, submission.id, target)
    : notebookOnDisk(competition.id, submission.id, !blind)
  if (notebookSeen.size >= 20_000) notebookSeen.clear()
  notebookSeen.set(submission.id, { version, notebook })
  return notebook
}

/** One submission as its author sees it: the private score by the board, briefly if the run was blind. */
function ownView(competition: Competition, s: Submission, privateOpen: boolean): EntrantSubmission {
  const blind = isBlind(competition, s)
  return {
    ...entrantSubmission(publicExecution(s, competition.environment), privateOpen, blind),
    notebook: notebookOf(competition, s, blind),
  }
}

/** The day's ceiling on failed submissions, as the send box may show it; null — there is none. */
function failedAttemptsOf(competition: Competition, entrantId: string, now = Date.now()): FailedAttempts | null {
  const ceiling = failedAttemptsCeiling(competition.limits.perDay)
  return ceiling === null ? null : { used: failedToday(competition.id, entrantId, now), ceiling }
}

/** "My submissions" in one piece; the live stream serves the same piece. */
function submissionsView(competition: Competition, me: Entrant): EntrantSubmissions {
  const now = Date.now()
  const { open } = privateBoardState(competition, now)
  const accepting = submissionsOpen(competition, now)
  return {
    submissions: listEntrantSubmissions(competition.id, me.id).map((s) => ownView(competition, s, open)),
    leftToday: leftToday(competition, me.id),
    perDay: competition.limits.perDay,
    failedAttempts: failedAttemptsOf(competition, me.id, now),
    inFlight: inFlightCount(competition.id, me.id),
    accepting,
    joined: joinedAt(competition.id, me.id) !== null,
    live: liveOf(competition, me, now),
    paused: queuePaused(),
    replaceable: acceptsUploads(accepting) ? replaceableOf(competition, me.id, now, accepting === 'late') : null,
    resetsAt: competition.limits.perDay > 0 ? instanceNextDayStart(now) : null,
    dayZone: instanceTimeZone(),
  }
}

/**
 * "The limit resets at 00:00 GMT+3." — said after "no submissions left today",
 * in the instance's language and with its zone named: the class reads it on
 * phones set to any zone, and "tomorrow" is nobody's midnight in particular.
 */
function quotaResetWords(now = Date.now(), key = 'competitions.p.quotaResets'): string {
  const time = zonedClock(instanceNextDayStart(now), instanceTimeZone(), getLocale())
  return time ? tr(key, { time }) : ''
}

/** The failed-attempts refusal, with its own reset words: never "the limit". */
function attemptsWords(competition: Competition, now = Date.now()): string {
  const count = failedAttemptsCeiling(competition.limits.perDay) ?? 0
  return [tr('competitions.refusal.dailyAttempts', { count }), quotaResetWords(now, 'competitions.p.attemptsResets')].filter(Boolean).join(' ')
}

/**
 * The waiting submission a new upload would take the place of — only when
 * the upload would actually be accepted: the send box offers exactly what the
 * door will do. A late upload never takes an on-time one's place.
 */
function replaceableOf(competition: Competition, entrantId: string, now: number, late = false): EntrantSubmissions['replaceable'] {
  const plan = intakePlan(competition.id, entrantId, late)
  if (plan === 'in_flight' || plan === 'on_time_waiting' || !plan.replaces) return null
  const left = leftToday(competition, entrantId, now, plan.replaces.id)
  if (left !== null && left <= 0) return null
  const attempts = attemptsLeft(competition, entrantId, now)
  if (attempts !== null && attempts <= 0) return null
  return { submissionId: plan.replaces.id, number: plan.replaces.number }
}

/**
 * The open files as a participant downloads them, the examples a hidden test
 * replaces marked as such; and the hidden test itself as names, rows and the
 * example's columns. The hidden bytes are not read here at all: the row count
 * comes from the database, the columns from the EXAMPLE's header.
 */
function filesOf(competitionId: string): { files: EntrantFile[]; sealedFiles: EntrantSealedFile[] } {
  const open = listFiles(competitionId, 'open')
  const sealed = listFiles(competitionId, 'sealed')
  const sealedNames = new Set(sealed.map((file) => file.name))
  const openNames = new Set(open.map((file) => file.name))
  return {
    files: open.map((file) => ({
      name: file.name,
      bytes: file.bytes,
      rows: file.rows,
      ...(sealedNames.has(file.name) ? { sealed: true } : {}),
    })),
    sealedFiles: sealed.map((file) => {
      const replaces = openNames.has(file.name) ? file.name : null
      const head = replaces && replaces.toLowerCase().endsWith('.csv') ? readOpenHead(competitionId, replaces) : null
      return { name: file.name, rows: file.rows, replaces, columns: head ? csvShape(head)?.columns ?? null : null }
    }),
  }
}

/** The counted (private) board among people, the baseline taken out: places as the final results give them. */
function countedBoard(competition: Competition) {
  const baseline = baselineEntrantOf(competition)
  return placesByScore(leaderboard(competition.id, 'private').filter((row) => row.entrantId !== baseline))
}

/**
 * What a person knows about themselves in this competition: the "YOU" block
 * of the P1 card.
 *
 * The place is counted AMONG PEOPLE: the baseline solution sits in the table
 * as an ordinary row (as in the P3 mockup), but the denominator is entrants
 * everywhere, and a place from the combined table would one day give "2 of
 * 1" in a competition where nobody has beaten the baseline yet.
 *
 * And it is numbered by `placesByScore`, the rule the table itself is
 * numbered by: the list must never tell a person a place that the row
 * beside their name does not say.
 */
function mineIn(competition: Competition, me: Entrant) {
  const baseline = baselineEntrantOf(competition)
  const board = placesByScore(leaderboard(competition.id, 'public').filter((row) => row.entrantId !== baseline))
  const mine = board.find((row) => row.entrantId === me.id) ?? null
  const mySubmissions = listEntrantSubmissions(competition.id, me.id)
  return {
    joined: joinedAt(competition.id, me.id) !== null || mySubmissions.length > 0,
    place: mine?.place ?? null,
    score: mine?.score ?? null,
    submissions: mySubmissions.length,
    inFlight: inFlightCount(competition.id, me.id),
    leftToday: leftToday(competition, me.id),
  }
}

/** The key and the link go only to their owner, and only in these two fields. */
function keyCard(entrant: Entrant): { key: string | null; link: string | null } {
  const key = entrantKeyOf(entrant.id)
  return { key, link: key ? `${config.publicUrl}${ENTRANT_SIGN_IN_PATH}${key}` : null }
}

function sendHeld(res: Response, hold: () => HeldFile, name: string): void {
  let file: HeldFile
  try {
    file = hold()
  } catch {
    return refuse(res, 404, 'not_found', tr('competitions.refusal.fileMissing'))
  }
  downloadHeldFile(res, file, name)
}

/* ------------------------------------------------------------------ doors */

export function competitionRoutes(inventory = readEnvironmentInventory, freezes: FreezeReader = createFreezeReader()): Router {
  const router = Router()

  /*
   * The cookie is extended by activity on ALL `/k` pages, not only where a
   * right is asked for: a person may read the task and the leaderboard for a
   * week without sending anything, and must not be signed out because of it.
   */
  router.use('/api/k', (req, res, next) => {
    slideEntrantCookie(req, res)
    next()
  })

  /* ------------------------------------------------------------ identity */

  /** Who I am, my key and sign-in link: the "YOUR SIGN-IN KEY" card (P1). */
  router.get('/api/k/me', (req, res) => {
    const entrant = currentEntrant(req)
    if (!entrant) return reply<EntrantMe>(res, { entrant: null, key: null, link: null })
    reply<EntrantMe>(res, { entrant, ...keyCard(entrant) })
  })

  /**
   * Sign-in by key, both from the "Enter your key" field and from the
   * `/k/t/<key>` link.
   *
   * The key travels in the POST body, not in the door's address: the address
   * ends up in the server log and in the `Referer` header of any image on the
   * page. That it is still visible in the browser's address bar for the
   * sign-in link is the price of the link itself, and the page erases it from
   * there right after the exchange.
   */
  router.post('/api/k/sign-in', (req, res) => {
    if (tooOften(signIns, addressForLimits(req), SIGN_IN_WINDOW, MAX_SIGN_INS)) {
      res.setHeader('Retry-After', '60')
      return refuse(res, 429, 'too_often', tr('competitions.refusal.tooOften'))
    }
    const key = normalizeEntrantKey(typeof req.body?.key === 'string' ? req.body.key : '')
    if (!key) return refuse(res, 404, 'key_unknown', tr('competitions.refusal.keyUnknown'))
    const entrant = entrantByKey(key)
    if (!entrant) return refuse(res, 404, 'key_unknown', tr('competitions.refusal.keyUnknown'))
    /*
     * "Disabled" and "no such key" are different refusals on purpose (see
     * store · entrantByKey): in the first case the person was already issued a
     * new key and has to go get it, in the second they mistyped a letter. One
     * word for both cases would send half the class to the teacher for a key
     * they already have.
     */
    if (entrant.disabled) return refuse(res, 403, 'key_disabled', tr('competitions.refusal.keyDisabled'))
    issueEntrantCookie(res, entrant)
    reply<EntrantMe>(res, { entrant, ...keyCard(entrant) })
  })

  router.post('/api/k/sign-out', (_req, res) => {
    clearEntrantCookie(res)
    res.json({ ok: true })
  })

  /* ------------------------------------------------------- competitions */

  /** The list for P1: running and finished ones, with what the person knows about themselves. */
  router.get('/api/k/competitions', (req, res) => {
    const me = currentEntrant(req)
    const mine = me ? myCompetitionIds(me.id) : new Set<string>()
    const rows = listCompetitions()
      .filter(shownOnK)
      .map((competition) => {
        const summary = summaryOf(competition)
        const about = me ? mineIn(competition, me) : null
        const board = privateBoardState(competition)
        const seen = boardOpenTo(req, competition, me)
        // A finished competition's row speaks of the standings, not of the
        // public part: once the results are open, the winner and the person's
        // own final place come from the counted board.
        const final = board.open ? countedBoard(competition) : null
        const own = final && me ? final.find((row) => row.entrantId === me.id) ?? null : null
        return {
          competition: publicCompetition(competition),
          entrants: summary.entrants,
          submissions: summary.submissions,
          // The leader's number is a line of the board: a closed board keeps
          // it too. The counts are the class's size, not anyone's result.
          bestPublic: seen ? summary.bestPublic : null,
          baselinePublic: baselineScore(competition),
          privateOpen: board.open,
          privatePending: board.pending,
          ...(final ? { bestFinal: seen ? final[0]?.score ?? null : null } : {}),
          mine: about && {
            ...about,
            joined: about.joined || mine.has(competition.id),
            ...(final ? { finalPlace: own?.place ?? null, finalScore: own?.score ?? null } : {}),
          },
        }
      })
    reply<EntrantCompetitionList>(res, { entrant: me, competitions: rows })
  })

  /** The page of one competition: the task, the files to download, the checking conditions. */
  router.get('/api/k/competitions/:slug', async (req, res) => {
    const competition = visible(req.params.slug, req)
    if (!competition) return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    const me = currentEntrant(req)
    const summary = summaryOf(competition)
    const board = privateBoardState(competition)
    reply<EntrantCompetitionView>(res, {
      // publicCompetition is not decoration of the response but the only place
      // where the metric code and the row split seed are stripped from the
      // competition.
      competition: publicCompetition(competition),
      capabilities: await competitionCapabilities(competition.environment, competitionRevision(competition.id)?.imageDigest, notebookNeeds(competition)),
      gpuSliceMb: await competitionGpuSliceMb(competition),
      // One run per card on this machine's cards: the run has the whole card (EntrantCompetitionView.gpuWholeCard).
      gpuWholeCard: competition.limits.gpu === true && runnerCardsHere() && runnerGpuDevices().length > 0 && runnerGpuPerDevice() === 1,
      ...filesOf(competition.id),
      entrants: summary.entrants,
      submissions: summary.submissions,
      bestPublic: boardOpenTo(req, competition, me) ? summary.bestPublic : null,
      baselinePublic: baselineScore(competition),
      privateOpen: board.open,
      privatePending: board.pending,
      accepting: submissionsOpen(competition, Date.now()),
      mine: me ? mineIn(competition, me) : null,
    })
  })

  /**
   * Installed packages are public only through a published competition.
   *
   * `?freeze` is the environment window's (EnvironmentDetails.svelte ·
   * ListedFreeze): a published page knows nothing of the server's images, so
   * its window learns here, beside the packages, whether the image they are
   * of can give its pip freeze, and beside a refusal too, where no image here
   * is why no list came and the window says so rather than «try again». The
   * lookup is kept a few seconds for every window that asks
   * (createFreezeReader), and never holds the list long. Without it the
   * answer is the list alone, as it always was.
   */
  router.get('/api/k/competitions/:slug/environment', async (req, res) => {
    const competition = visible(req.params.slug)
    if (!competition) return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    // Asked beside the list, not after it, and waited for only briefly once the list is ready (FREEZE_FACTS_WAIT_MS).
    const asked = req.query.freeze !== undefined ? freezeFacts(competition, freezes) : null
    const told = async (): Promise<{ freeze?: FreezeFacts }> => {
      const facts = asked && (await within(asked, FREEZE_FACTS_WAIT_MS))
      return facts ? { freeze: facts } : {}
    }
    try {
      const retained = pinnedRevision(competition)
      const list: EnvironmentInventory = retained
        ? { name: retained.environmentName, python: retained.pythonVersion,
            packages: retained.packages, revisionId: retained.id }
        : await inventory(competition.environment)
      reply<EnvironmentInventory & { freeze?: FreezeFacts }>(res, { ...list, ...(await told()) })
    } catch {
      res.status(503).json({
        error: tr('common.environmentUnavailable'),
        reason: 'unavailable',
        ...(await told()),
      } satisfies CompetitionErrorBody & { freeze?: FreezeFacts })
    }
  })

  /**
   * The environment window's «Скачать pip freeze»: the panel's file
   * (environments.ts · readFreeze, sendFreeze), `<env>-pip-freeze.txt` under
   * the same header line, of the image the window's list is of (freezeSource).
   *
   * Open exactly as the list is, to anyone with the page of a published
   * competition; a draft is no competition here at all. It tells them nothing
   * the list does not but the exact lines pip writes, and nothing of the
   * competition's files. Read through `freezes`, kept a few seconds, so
   * however many ask, docker is asked once an image (createFreezeReader).
   *
   * A refusal is words, never a file: the panel's where the state is the
   * environment's (no image here, the release catalog's with no docker to
   * ask), the competition's own where its pinned image was removed since. A
   * read that failed is said as the list beside it says it: readable words,
   * and none of docker's. Its stderr and a release catalog's error name the
   * daemon's socket and the host's paths, which the panel shows its staff
   * and this door would show anyone; the server's log has the read's reason.
   */
  router.get('/api/k/competitions/:slug/environment/freeze', async (req, res) => {
    const competition = visible(req.params.slug)
    if (!competition) return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    const name = competition.environment
    try {
      const source = freezeSource(competition)
      if ('catalog' in source) {
        return refuse(res, 409, 'unavailable', tr('server.environmentFreeze.managed', { name, image: source.catalog }))
      }
      const freeze = await freezes.read(name, source.pinned)
      if (freeze.state === 'missing') {
        const words = source.pinned === null ? 'server.environmentFreeze.unbuilt' : 'server.environmentFreeze.pinnedGone'
        return refuse(res, 409, 'unavailable', tr(words, { name }))
      }
      if (freeze.state === 'failed') return refuse(res, 503, 'unavailable', tr('server.environmentFreeze.unavailable', { name }))
      sendFreeze(res, name, freeze.text)
    } catch {
      // An unreadable release catalog: the list beside it is refused in readable words, and so is this.
      refuse(res, 503, 'unavailable', tr('server.environmentFreeze.unavailable', { name }))
    }
  })

  /**
   * "JOIN": give a name and get a key.
   *
   * One door for two cases, a newcomer and a returning person, because on the
   * screen it is one button. A newcomer gets an instance identity and a key,
   * which they will see once in large print; a signed-in person simply joins,
   * and there is no key in the response: they already have it.
   */
  router.post('/api/k/competitions/:slug/join', (req, res) => {
    const competition = visible(req.params.slug)
    if (!competition) return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    /*
     * One can join only a running one. A finished one has no "JOIN" button on
     * P1 at all, just a "Results and review" link, and adding new people to it
     * would mean adding names to a table that has already been counted. With
     * late intake open, joining is let through: a late submission is in no
     * table, so a newcomer changes none.
     */
    const accepting = submissionsOpen(competition, Date.now())
    if (accepting === 'not_open') return refuse(res, 403, 'not_open', tr('competitions.refusal.notOpen'))
    if (accepting === 'closed') return refuse(res, 403, 'closed', tr('competitions.refusal.closed'))
    const known = currentEntrant(req)
    /*
     * A newly typed name must be a Telegram username or an email address, and
     * it is stored in its one form (`@anya_smirnova`, `anna@mail.ru`) BEFORE
     * the namesake key is taken from it: that is what makes `@Anya_Smirnova`
     * and `anya_smirnova` one person to the unique index. A signed-in person
     * who sends no name, or sends back the one they carry, keeps it even if
     * it predates the rule (shared/competitions.ts · nameForJoin).
     */
    const name = nameForJoin(String(req.body?.name ?? ''), known?.name ?? null)
    if (!name) return refuse(res, 400, 'invalid', tr('competitions.refusal.nameNotHandle'))

    if (!known && tooOften(joins, addressForLimits(req), JOIN_WINDOW, MAX_JOINS)) {
      res.setHeader('Retry-After', '60')
      return refuse(res, 429, 'too_often', tr('competitions.refusal.tooOften'))
    }

    if (known) {
      if (joinCompetition(competition.id, known.id, name) === 'taken') {
        return refuse(res, 409, 'name_taken', tr('competitions.refusal.nameTaken'))
      }
      return reply<EntrantMe>(res, { entrant: getEntrant(known.id), key: null, link: null })
    }
    /*
     * A newcomer's namesake is checked BEFORE an identity is minted, so a
     * refusal leaves neither an entrant nor a cookie (store · joinAsNewcomer):
     * the clash is most likely the same person on a new device, and the
     * refusal sends them to the key they already have.
     */
    const minted = joinAsNewcomer(competition.id, name)
    if (minted === 'taken') return refuse(res, 409, 'name_taken', tr('competitions.refusal.nameTaken'))
    issueEntrantCookie(res, minted.entrant)
    reply<EntrantMe>(res, {
      entrant: getEntrant(minted.entrant.id),
      key: minted.key,
      link: `${config.publicUrl}${ENTRANT_SIGN_IN_PATH}${minted.key}`,
    })
  })

  /**
   * Both leaderboards at once, but the private one only when it is open.
   *
   * One door, because the P3 screen shows them side by side: "FINAL MAPE" and
   * "PUBLIC MAPE · place" in neighboring columns, and the shift arrow is
   * computed from the difference in places. Two requests for this would give
   * two pictures of different seconds.
   *
   * `private: null` means not "empty" but "still closed", and that is exactly
   * what the private part exists for: it cannot be fitted by refreshing the
   * page.
   */
  router.get('/api/k/competitions/:slug/leaderboard', (req, res) => {
    const competition = visible(req.params.slug, req)
    if (!competition) return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    const me = currentEntrant(req)
    /*
     * A board open to entrants only answers a stranger with a refusal the
     * page can name, not with an empty table: "nobody has a score yet" about
     * a board of thirty would be a lie. 401 for someone not signed in (a key
     * would open it), 403 for a signed-in person of another competition.
     */
    if (!boardOpenTo(req, competition, me)) {
      return refuse(res, me ? 403 : 401, 'board_closed', tr('competitions.refusal.boardEntrantsOnly'))
    }
    const reveal = nameReveal(req, competition, me)
    const counts = submissionCounts(competition.id)
    const { open, pending } = privateBoardState(competition)
    const baseline = baselineEntrantOf(competition)
    reply<EntrantLeaderboard>(res, {
      public: withNames(leaderboard(competition.id, 'public'), counts, me, baseline, reveal),
      private: open
        ? withNames(leaderboard(competition.id, 'private'), counts, me, baseline, reveal)
        : null,
      privateOpen: open,
      privatePending: pending,
      baselinePublic: baselineScore(competition),
    })
  })

  /** Open data files. There are no hidden answers here, and no other door either. */
  router.get('/api/k/competitions/:slug/files/:name', (req, res) => {
    const competition = visible(req.params.slug)
    if (!competition) return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    const name = req.params.name
    /*
     * The name is checked against the LIST of open files, not only against the
     * letters of the path. `storage.checkName` rejects `..` and slashes, but it
     * lets the name `solution.csv` through, and if such a file ever ends up in
     * `data/`, the door would serve it. The list is the only source of truth
     * about what is open. A hidden test named like an example gets the
     * EXAMPLE here (from `data/`); one with a name of its own gets a 404.
     */
    if (!listFiles(competition.id, 'open').some((file) => file.name === name)) {
      return refuse(res, 404, 'not_found', tr('competitions.refusal.fileMissing'))
    }
    sendHeld(res, () => holdOpenFile(competition.id, name), name)
  })

  /**
   * Every open file at once (competitions/zip.ts), through the same line as
   * the class archives: up to 200 MB read on the class's process.
   */
  router.get('/api/k/competitions/:slug/files.zip', (req, res, next) => {
    const competition = visible(req.params.slug)
    if (!competition) return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    sendArchive(
      res,
      next,
      `k:${competition.id}`,
      async () => {
        // After the wait, against the files as they are then.
        const plan = await competitionZipPlan(competition)
        return plan ? { plan } : { error: tr('competitions.refusal.fileMissing') }
      },
      'competitions',
    )
  })

  /* --------------------------------------------------------- submissions */

  /** "My submissions": no private score and no trace here; see entrantSubmission. */
  router.get('/api/k/competitions/:slug/submissions', requireEntrant, (req, res) => {
    const competition = visible(req.params.slug)
    if (!competition) return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    reply<EntrantSubmissions>(res, submissionsView(competition, (req as EntrantRequest).entrant!))
  })

  /**
   * The same, but pushed by itself, while the person has something running.
   *
   * Server-sent events, like the live environment build log and the teacher's
   * screen (`/api/admin/competitions/:id/stream`): a one-way stream, the
   * browser reconnects by itself, and no second protocol for the sake of
   * three numbers. The room socket does not fit here at all: this page lives
   * outside a class and has no room, no document and no presence.
   *
   * It is sent on change, not on a timer: a page where nothing happens must
   * not redraw every second, and exactly two things happen here: a stage
   * change and a change of place in the queue.
   *
   * Nothing of anyone else rides here — the person's own submissions, their
   * place in the queue as a number, their own "starts after #12" — so the
   * board's visibility and the shortening of names have nothing to do in it.
   * Keep it that way: a board row added to this stream would have to go
   * through `boardOpenTo` and `nameReveal` like the leaderboard door.
   */
  router.get('/api/k/competitions/:slug/stream', requireEntrant, (req, res) => {
    const competition = visible(req.params.slug)
    if (!competition) return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    const me = (req as EntrantRequest).entrant!
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
      // By default the relay buffers the response, that is, turns a live
      // screen into one packet at the end of the lesson.
      'X-Accel-Buffering': 'no',
    })
    let last = ''
    let tick: ReturnType<typeof setInterval> | undefined
    let beat: ReturnType<typeof setInterval> | undefined
    const stop = (): void => {
      clearInterval(tick)
      clearInterval(beat)
    }
    const push = (): void => {
      // Taken off /k meanwhile: the stream ends, and the reconnect gets the door's 404.
      const fresh = visible(competition.id)
      const viewer = currentEntrant(req)
      if (!fresh || !viewer || viewer.id !== me.id) {
        stop()
        res.end()
        return
      }
      const body = JSON.stringify(submissionsView(fresh, viewer))
      if (body === last) return
      last = body
      res.write(`event: state\ndata: ${body}\n\n`)
    }
    push()
    if (res.writableEnded) return
    tick = setInterval(push, 1000)
    beat = setInterval(() => res.write(': keep-alive\n\n'), 20_000)
    req.on('close', stop)
  })

  /**
   * Sending a notebook as a file.
   *
   * The refusals come in the order a person understands them: first
   * "submissions are closed", then "you have not joined", then "the previous
   * one is still running", then "that is enough for today" (the limit, then
   * the ceiling on failed ones), and only after that is the file parsed. The
   * other way round would be cruel: twenty megabytes over mobile internet for
   * the answer "the deadline passed yesterday".
   *
   * After the deadline with «Поздние посылки» on, the door says `late` and the
   * upload goes on as a late one; whether it really is late is settled once,
   * in the transaction that accepts it (dependencies/service.ts).
   */
  router.post('/api/k/competitions/:slug/submissions', requireEntrant, async (req, res) => {
    /*
     * The deadline is judged by the moment the request arrived, not the moment
     * its body finished: twenty megabytes over a classroom's Wi-Fi take a
     * minute, and a notebook sent at 23:59:50 must not lose to the connection
     * (competitions/results.ts, the grace and its cap).
     */
    const startedAt = Date.now()
    const competition = visible(req.params.slug)
    if (!competition) return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    const me = (req as EntrantRequest).entrant!

    const accepting = submissionsOpen(competition, startedAt)
    if (accepting === 'not_open') return refuse(res, 403, 'not_open', tr('competitions.refusal.notOpen'))
    if (accepting === 'closed') return refuse(res, 403, 'closed', tr('competitions.refusal.closed'))
    /*
     * "Joined" means a row in the table OR at least one earlier submission.
     * The second condition keeps afloat competitions created before joining
     * became a separate step: a person with twelve submissions must not hear
     * "join first" on the thirteenth.
     */
    const joined = joinedAt(competition.id, me.id) !== null
      || listEntrantSubmissions(competition.id, me.id).length > 0
    if (!joined) return refuse(res, 403, 'not_joined', tr('competitions.refusal.notJoined'))
    /*
     * One submission in flight per person, not out of politeness to the queue
     * but out of fairness: ten notebooks from one person queued at once make a
     * lesson in which nobody else sends anything. The queue already takes one
     * at a time from each person (store · turn), but that is about order, not
     * about count. A submission still WAITING is not a reason to refuse: the
     * new notebook takes its place (store · intakePlan) — only a running one
     * is, or a waiting re-run, which already has a result to lose.
     */
    const plan = intakePlan(competition.id, me.id, accepting === 'late')
    if (plan === 'in_flight') {
      return refuse(res, 409, 'in_flight', tr('competitions.refusal.inFlight'))
    }
    if (plan === 'on_time_waiting') {
      return refuse(res, 409, 'in_flight', tr('competitions.refusal.inFlightOnTime'))
    }
    const left = leftToday(competition, me.id, startedAt, plan.replaces?.id ?? null)
    if (left !== null && left <= 0) {
      const words = [tr('competitions.refusal.dailyQuota', { count: competition.limits.perDay }), quotaResetWords(startedAt)]
      return refuse(res, 429, 'quota', words.filter(Boolean).join(' '))
    }
    /*
     * Failures are free, so a day of them is not stopped by the limit: this
     * ceiling is (shared/competitions.ts · failedAttemptsCeiling), with its own
     * reason and its own words.
     */
    const attempts = attemptsLeft(competition, me.id, startedAt)
    if (attempts !== null && attempts <= 0) {
      return refuse(res, 429, 'attempts', attemptsWords(competition, startedAt))
    }
    if (tooOften(uploadsByAddress, addressForLimits(req), UPLOAD_WINDOW, MAX_UPLOADS_PER_ADDRESS)
      || tooOften(uploadsByEntrant, me.id, UPLOAD_WINDOW, uploadsPerMinute().value)) {
      res.setHeader('Retry-After', '60')
      return refuse(res, 429, 'too_often', tr('competitions.refusal.tooOften'))
    }

    /*
     * From here until the body is in (or refused), this upload is a result
     * the final board has to wait for if the deadline passes meanwhile. It is
     * counted before the first await: the runtime probe below may take
     * seconds, and an upload that passed the door at 23:59:59 uncounted let
     * the board open, private scores and all, for exactly that long. Every
     * way out below ends the response, and whichever comes first counts it
     * out: the answer handed to the socket, or the socket gone.
     *
     * A late upload is not held: its result is in no table, and holding it
     * would let late intake keep the final results closed.
     */
    if (accepting === 'open') {
      const release = holdUpload(competition.id)
      res.once('finish', release)
      res.once('close', release)
    }
    try {
      await assertCompetitionCapability('execution', competition.environment, competitionRevision(competition.id)?.imageDigest, notebookNeeds(competition))
    } catch (error) {
      return refuse(res, 503, 'unavailable', error instanceof Error ? error.message : tr('runtime.brokerUnavailable'))
    }

    readNotebook(req, res, competition, async (fileName, body, bundleId) => {
      // Asked with the card again: the owner may have taken the last one back while the body arrived.
      const revision = await executionRevision(competition, notebookNeeds(competition))
      /*
       * The acceptance and the notebook on disk commit together or not at
       * all. A replacement cancels the person's waiting submission inside the
       * acceptance, and a write that failed after that commit (a full disk)
       * left them with neither. In one transaction the failed write rolls the
       * whole intake back and the waiting one keeps its place. The write is
       * synchronous either way: the transaction holds nothing longer than the
       * event loop already did.
       */
      const submission = db.transaction(() => {
        /*
         * The door checked the person before the body; a teacher may have
         * removed them from the competition while twenty megabytes were
         * arriving (competitions/erase.ts). Checked again here, in the same
         * transaction as the acceptance, so a removed person cannot come
         * back as a submission nobody takes part under.
         */
        const still = getEntrant(me.id)
        if (!still || still.disabled || !takesPart(competition.id, me.id)) throw new EntrantGone()
        // Taken off /k while the body was arriving: refused like a missing competition.
        if (!visible(competition.id)) throw new CompetitionGone()
        const accepted = acceptPinnedSubmission(competition, me.id, fileName, body.length, revision, bundleId, { startedAt })
        try {
          ensureCompetition(competition.id)
          if (isFileCompetition(competition)) {
            putSubmissionAnswerFile(competition.id, accepted.id, competitionAnswerFile(competition), body)
          } else {
            putSubmissionNotebook(competition.id, accepted.id, body)
          }
        } catch (error) {
          // The rows roll back with the throw; the half-made folder is ours to remove.
          removeSubmission(competition.id, accepted.id)
          throw error
        }
        return accepted
      })()
      /*
       * Wake the runner at once instead of waiting for its one-second tick.
       *
       * The notebook is already on disk, a queue slot may be free, and still
       * the submission would sit in "QUEUED" for up to a second simply because
       * the timer has not ticked yet. The student is looking at the phone
       * screen in that second and doing nothing else. All the teacher doors
       * wake the pump with the same call; this one was the only one that
       * stayed silent.
       */
      wakeCompetitionPump()
      const fresh = getSubmission(submission.id)!
      reply<SubmissionAccepted>(res, {
        submission: entrantSubmission(
          publicExecution(fresh, competition.environment),
          privateBoardState(competition).open,
          isBlind(competition, fresh),
        ),
        leftToday: leftToday(competition, me.id),
        failedAttempts: failedAttemptsOf(competition, me.id),
        replacedNumber: submission.replaced?.number ?? null,
      })
    })
  })

  /** "Choose for scoring". Someone else's submission cannot be chosen; the store checks that. */
  router.post('/api/k/competitions/:slug/submissions/:id/choose', requireEntrant, (req, res) => {
    const competition = visible(req.params.slug)
    if (!competition) return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    const me = (req as EntrantRequest).entrant!
    const submission = getSubmission(req.params.id)
    if (!submission || submission.competitionId !== competition.id) {
      return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    }
    if (submission.entrantId !== me.id) {
      // A 404 would say "no such submission", and that would be untrue; a 403
      // with these words is more honest and gives nothing away: the person has
      // already seen the submission number.
      return refuse(res, 403, 'forbidden', tr('competitions.refusal.notYours'))
    }
    /*
     * The choice freezes at the deadline, together with submissions.
     *
     * Otherwise the private part stops being hidden for everyone who sent more
     * than one submission: the results open, a person sees the private score
     * of EACH of their submissions in "my submissions" and picks the best one
     * for scoring. That is not getting around the rule but outright fitting to
     * the hidden part, exactly what it was introduced to prevent. This takes
     * away no freedom: before the deadline the choice can be changed any
     * number of times.
     */
    if (submissionsOpen(competition, Date.now()) !== 'open') {
      return refuse(res, 403, 'closed', tr('competitions.refusal.chooseClosed'))
    }
    // A late one stays outside the standings. A deadline moved later has
    // already cleared the mark on what was sent before it (forgiveLateSubmissions).
    if (submission.late) {
      return refuse(res, 409, 'invalid', tr('competitions.refusal.lateNotCounted'))
    }
    if (competition.scoring !== 'chosen') {
      return refuse(res, 409, 'invalid', tr('competitions.refusal.chooseAutomatic'))
    }
    if (!chooseSubmission(competition.id, me.id, submission.id)) {
      return refuse(res, 409, 'invalid', tr('competitions.refusal.notScored'))
    }
    // The whole list, not one row: the choice removes the mark from the
    // previous submission, and a screen that redrew only the pressed one would
    // show two "scored".
    reply<EntrantSubmissions>(res, submissionsView(competition, me))
  })

  /**
   * "Cancel": take one's submission off the queue or cut its run short.
   *
   * A waiting one leaves the queue as a database row; a running one is taken
   * down by the runner, which kills the container (runner ·
   * cancelSubmission). An entrant has no separate "kill" door and cannot have
   * one: they name the submission, and what to do with it is decided by
   * whoever knows what it is busy with right now.
   *
   * `false` from the runner is not an error but "too late": while the request
   * was travelling, the run ended by itself. This case is not drawn in the
   * mockup, and lying about it is not allowed.
   */
  router.post('/api/k/competitions/:slug/submissions/:id/cancel', requireEntrant, async (req, res) => {
    const competition = visible(req.params.slug)
    if (!competition) return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    const me = (req as EntrantRequest).entrant!
    const submission = getSubmission(req.params.id)
    if (!submission || submission.competitionId !== competition.id) {
      return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    }
    if (submission.entrantId !== me.id) {
      return refuse(res, 403, 'forbidden', tr('competitions.refusal.notYours'))
    }
    if (!(await cancelSubmission(submission.id, 'entrant'))) {
      return refuse(res, 409, 'invalid', tr('competitions.refusal.tooLateToCancel'))
    }
    reply<EntrantSubmissions>(res, submissionsView(competition, me))
  })

  /**
   * One's own notebook: the executed one, and the sent one until the run
   * ends.
   *
   * "Download the notebook with output" (P2) is what a person looks at a
   * failed submission for in the first place: the trace in the list is short,
   * and the cause is sometimes visible only in the output of a neighboring
   * cell.
   *
   * The sent notebook goes out only when there is truly no executed one — the
   * run has not ended, or never reached a cell. This door used to ask `out/`
   * for the SENT notebook's name, found nothing there and fell back every
   * time: each download was the person's own file, without a single output.
   * An executed copy that is there but will not open is an error, not a
   * reason to hand out the other file.
   *
   * A blind run (it read the hidden test, the policy is `brief`) hands out
   * the sent notebook only: the executed copy's outputs were printed with the
   * hidden rows in memory.
   */
  router.get('/api/k/competitions/:slug/submissions/:id/notebook', requireEntrant, (req, res) => {
    const competition = visible(req.params.slug)
    if (!competition) return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    const me = (req as EntrantRequest).entrant!
    const submission = getSubmission(req.params.id)
    if (!submission || submission.competitionId !== competition.id) {
      return refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
    }
    if (submission.entrantId !== me.id) {
      return refuse(res, 403, 'forbidden', tr('competitions.refusal.notYours'))
    }
    if (isFileCompetition(competition)) {
      return sendHeld(
        res,
        () => holdSubmittedAnswerFile(competition.id, submission.id, competitionAnswerFile(competition)),
        submission.fileName,
      )
    }
    if (isBlind(competition, submission)) {
      return sendHeld(res, () => holdSubmittedNotebook(competition.id, submission.id), submission.fileName)
    }
    let executed: HeldFile | null
    try {
      executed = holdExecutedNotebook(competition.id, submission.id)
    } catch (error) {
      console.error('[competitions] executed notebook could not be opened', submission.id, error)
      return refuse(res, 503, 'unavailable', tr('common.requestFailed', { status: 503 }))
    }
    if (executed) return downloadHeldFile(res, executed, submission.fileName)
    sendHeld(res, () => holdSubmittedNotebook(competition.id, submission.id), submission.fileName)
  })

  return router
}

/* ----------------------------------------------------- notebook parsing */

/** The person was removed, or their key turned off, while their upload was arriving. */
class EntrantGone extends Error {}
class CompetitionGone extends Error {}

/*
 * The intake transaction re-checks what the door checked before the body
 * (the deadline, one in flight, the day's quota), and the answer must be the
 * same word the door would have said: the screen branches on `reason`, and
 * "invalid" after a passed deadline dims nothing.
 */
const INTAKE_REFUSALS: Record<string, { reason: CompetitionRefusal; say: (c: Competition) => string }> = {
  dependency_closed: { reason: 'closed', say: () => tr('competitions.refusal.closed') },
  dependency_submission_active: { reason: 'in_flight', say: () => tr('competitions.refusal.inFlight') },
  dependency_submission_on_time: { reason: 'in_flight', say: () => tr('competitions.refusal.inFlightOnTime') },
  dependency_submission_quota: { reason: 'quota', say: () => dependencyMessage('dependency_submission_quota') },
  dependency_submission_attempts: { reason: 'attempts', say: (c) => attemptsWords(c) },
}

/**
 * Read one notebook from multipart and hand over its bytes.
 *
 * Into memory, not into a temp file, and that is a decision about the
 * number: the cap here is its own, `LIMITS.notebookBytes`, twenty megabytes,
 * because `nbformat.read` in the container will parse the whole file anyway.
 * Real notebooks are two orders of magnitude smaller; bigger ones carry
 * forgotten cell output with images, and the honest answer to them is "clear
 * the output", not "out of memory" after ten minutes of execution.
 *
 * `config.maxUploadBytes` (room files) is no good here either as a cap or as
 * a guide: it is about the dataset a student brings to the lesson.
 */
const baselineShapeCache = new Map<string, { mtimeMs: number; size: number; shape: CsvShape | null }>()

function expectedCsvShapeForCompetition(competition: Competition): CsvShape | null {
  if (!isFileCompetition(competition) || !isCsvAnswer(competition)) return null
  // Custom `score_files` metrics parse raw CSV paths themselves; tabular `def score(` requires aligned schema & row count.
  if (/\bdef\s+score_files\s*\(/.test(competition.metric.code) && !/\bdef\s+score\s*\(/.test(competition.metric.code)) {
    return null
  }
  try {
    const file = path.join(baselineDir(competition.id), baselineFileName(competition))
    if (!competitionsFs.existsSync(file)) return null
    const st = competitionsFs.statSync(file)
    if (!st.isFile() || st.size > LIMITS.submissionBytes) return null
    const hit = baselineShapeCache.get(competition.id)
    if (hit && hit.mtimeMs === st.mtimeMs && hit.size === st.size) return hit.shape
    const bytes = competitionsFs.readFileSync(file) as Buffer
    const shape = csvShape(bytes)
    baselineShapeCache.set(competition.id, { mtimeMs: st.mtimeMs, size: st.size, shape })
    return shape
  } catch {
    return null
  }
}

function readNotebook(req: Request, res: Response, competition: Competition, done: (fileName: string, body: Buffer, bundleId: string | null) => void | Promise<void>): void {
  const fileMode = isFileCompetition(competition)
  const maxBytes = fileMode ? LIMITS.submissionBytes : LIMITS.notebookBytes
  const ext = answerExtension(competition)
  let bb: ReturnType<typeof busboy>
  try {
    bb = busboy({
      headers: req.headers,
      // Otherwise busboy reads the file name as latin-1, and `модель.ipynb`
      // arrives as mojibake: exactly the same fix as in routes/files.ts.
      defParamCharset: 'utf8',
      limits: { fileSize: maxBytes, files: 1, fields: 2, fieldSize: 4096 },
    })
  } catch {
    return refuse(res, 400, 'invalid', fileMode ? tr('competitions.refusal.noAnswerFile', { ext }) : tr('competitions.refusal.noFile'))
  }

  const chunks: Buffer[] = []
  let fileName = ''
  let answered = false
  let tooBig = false
  let bundleId: string | null = null
  let sawBundle = false

  const say = (status: number, reason: CompetitionRefusal, error: string) => {
    if (answered) return
    answered = true
    req.unpipe(bb)
    req.resume()
    refuse(res, status, reason, error)
  }

  bb.on('file', (field, stream, info) => {
    if (field !== 'file' || fileName) return stream.resume()
    fileName = path.basename(info.filename ?? '')
    stream.on('limit', () => {
      tooBig = true
      stream.resume()
    })
    stream.on('data', (chunk: Buffer) => {
      if (!tooBig) chunks.push(chunk)
    })
  })

  bb.on('field', (field, value, info) => {
    if (field !== 'bundleId') return
    if (sawBundle || info.valueTruncated || (value !== '' && !/^[a-f0-9]{32}$/.test(value))) {
      say(400, 'invalid', dependencyMessage('dependency_owner'))
      return
    }
    sawBundle = true
    bundleId = value || null
  })
  bb.on('fieldsLimit', () => say(400, 'invalid', dependencyMessage('dependency_limits')))
  bb.on('filesLimit', () => say(400, 'invalid', fileMode ? tr('competitions.refusal.wrongExtension', { ext }) : tr('competitions.refusal.notIpynb')))

  bb.on('error', () => say(400, 'invalid', fileMode ? tr('competitions.refusal.noAnswerFile', { ext }) : tr('competitions.refusal.noFile')))

  bb.on('close', () => {
    if (answered) return
    if (tooBig) {
      const count = Math.round(maxBytes / (1024 * 1024))
      return say(413, 'too_big', fileMode ? tr('competitions.refusal.fileTooBig', { count }) : tr('competitions.refusal.tooBig', { count }))
    }
    if (!fileName || chunks.length === 0) {
      return say(400, 'invalid', fileMode ? tr('competitions.refusal.noAnswerFile', { ext }) : tr('competitions.refusal.noFile'))
    }
    if (fileMode && bundleId) {
      return say(400, 'invalid', tr('competitions.refusal.noPackagesInFileMode'))
    }
    if (!fileMode && !fileName.toLowerCase().endsWith('.ipynb')) {
      return say(400, 'invalid', tr('competitions.refusal.notIpynb'))
    }
    /*
     * Parsing BEFORE the queue. Broken JSON in a one-off container becomes
     * "the notebook failed": a verdict on code the person never wrote, and a
     * slot of everyone's queue spent on it (@shared/competitions ·
     * whyNotebookRefused). In file mode, wrong extensions, empty files and
     * binary archives renamed to .csv are caught by intakeAnswerFile.
     */
    const { body, refusal } = fileMode
      ? intakeAnswerFile(
          fileName,
          Buffer.concat(chunks),
          competitionAnswerFile(competition),
          expectedCsvShapeForCompetition(competition),
        )
      : intakeNotebook(Buffer.concat(chunks))
    if (refusal) return say(400, 'invalid', refusal)
    answered = true
    void Promise.resolve().then(() => done(fileName, body, bundleId)).catch((error: unknown) => {
      if (res.headersSent) return
      if (error instanceof EntrantGone) {
        refuse(res, 401, 'unauthenticated', tr('competitions.refusal.signIn'))
      } else if (error instanceof CompetitionGone) {
        refuse(res, 404, 'not_found', tr('competitions.refusal.notFound'))
      } else if (error instanceof DependencyStoreError) {
        const intake = INTAKE_REFUSALS[error.code]
        if (intake) refuse(res, error.status, intake.reason, intake.say(competition))
        // With its numbers: "the set needs 379 MB of the 1.0 GB a submission gets".
        else refuse(res, error.status, 'invalid', dependencyRefusal(error.code, error.detail))
      } else {
        console.error('[competitions] accepting notebook failed', error)
        refuse(res, 503, 'unavailable', tr('common.requestFailed', { status: 503 }))
      }
    })
  })

  req.pipe(bb)
}
