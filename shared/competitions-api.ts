import type { CompetitionCapabilities } from './capabilities.js'
import type { RemoteAttemptPhase } from './remote-runner.js'
import type { RemoteCompetitionWhere, RemoteConsoleGroup, RemoteReturnReason, RemoteWaitReason } from './remote-admin.js'
/**
 * What the teacher's panel asks the server about competitions, and what it
 * answers.
 *
 * A file separate from `shared/competitions.ts` on purpose: that one holds the
 * rules by which the server and the browser must give the same answer, this
 * one the shape of the wires. The shape changes with the screen (a column
 * added means a field added), the rules do not change at all, and keeping
 * them in one file would mean revisiting the rules every time a label moved
 * in the mockup.
 *
 * Not a single row from here travels to a participant: these are the answers
 * of the `/api/admin` doors, and they carry the metric code, private numbers
 * and sign-in keys. Participants are answered by their own `/k` doors, with
 * their own types and through `publicCompetition`.
 */
import type {
  BoardVisibility,
  Competition,
  CompetitionFile,
  CompetitionLimits,
  Entrant,
  MetricDirection,
  PrivateRelease,
  OutputPolicy,
  RankedRow,
  RunKind,
  ScoringRule,
  Submission,
  SubmissionKind,
  SubmissionRun,
  SubmissionState,
} from './competitions.js'

/* -------------------------------------------------------------- requests */

/**
 * What the editor form (A2) sends to the server.
 *
 * Everything is optional, and that is not laziness: the panel sends ONLY the
 * fields it showed. The draft editor and the "Settings" tab of a running
 * competition are different pieces of one form, and "save everything" would
 * mean the second one wipes fields it has never seen.
 */
export interface CompetitionInput {
  slug?: string
  title?: string
  blurb?: string
  description?: string
  metric?: { name?: string; direction?: MetricDirection; code?: string }
  publicPercent?: number
  limits?: Partial<CompetitionLimits>
  environment?: string
  startsAt?: number | null
  deadlineAt?: number | null
  privateRelease?: PrivateRelease
  scoring?: ScoringRule
  boardVisibility?: BoardVisibility
  /** «Поздние посылки» — strictly true or false on the wire. */
  lateSubmissions?: boolean
  /** What participants upload (`'notebook'` or `'file'`); draft-only before any submissions. */
  submissionKind?: SubmissionKind
  /** Canonical answer file name and extension in `'file'` mode (`submission.csv`, `predictions.json`, …). */
  answerFile?: string
  /** What a participant sees of a run on the hidden test. */
  outputPolicy?: OutputPolicy
  /** «Курс»: one of the caller's courses, or null for none. */
  courseId?: string | null
}

/* --------------------------------------------------------- list and queue */

/**
 * Why the competition cannot be opened yet.
 *
 * A reason, not `false`: the "OPEN COMPETITION" button in A2 goes dim
 * silently, and a person who is missing one answers file hunts for the gap by
 * eye across six sections. The server computes it — it is also the one that
 * refuses — so that the screen and the door do not disagree about readiness.
 */
export type OpenRefusal =
  | 'noData'
  | 'noSolution'
  | 'noMetric'
  | 'noBaseline'
  /** The sample notebook is uploaded but has not yet gone the whole way to a number. */
  | 'baselineNotChecked'
  /** The private leaderboard is opened by the deadline, and there is no deadline. */
  | 'noDeadline'

/** A row of the A1 list — a competition plus everything its row draws as numbers. */
export interface CompetitionRow {
  competition: Competition
  /** People who sent at least one submission. The baseline solution is not counted here. */
  entrants: number
  /** Participants' submissions — without the sample notebook's runs. */
  submissions: number
  /** "BEST PUBLIC" — without the baseline solution: that one is shown separately beside it. */
  bestPublic: number | null
  /**
   * The best counted (private) score once intake is over; null before that
   * and while nothing is scored. The teacher sees the private part anyway.
   */
  bestPrivate?: number | null
  /** Late submissions so far: the list says late intake is open, and how many came. */
  late?: number
  /** "baseline 0.0587" under the best result. */
  baselineScore: number | null
  /** How the sample notebook's last run ended; null — it has not been checked yet. */
  baselineState: SubmissionState | null
  /** `null` — it can be opened. */
  ready: OpenRefusal | null
  /** Results the automatic private release still waits for; 0 — none. */
  privatePending?: number
  /** The course the competition belongs to, by name; null — none (or a course since deleted). */
  course?: { id: string; name: string } | null
}

/** A run in progress — the "RUNNING NOW" block (A3) and the runner strip (A1). */
export interface RunningNow {
  submissionId: string
  competitionId: string
  competitionSlug: string
  entrantId: string
  entrantName: string
  /** "#12". */
  number: number
  fileName: string
  kind: RunKind
  cellsDone: number
  cellsTotal: number
  startedAt: number
  /** The right half of "01:12 of 10:00", in milliseconds. */
  limitMs: number
  /** The container's name — the same string as in the caption under the progress bar. */
  container: string | null
  /** A run of the sample notebook, not a participant's submission. */
  baseline: boolean
  /** A late submission (outside the standings); the queue takes on-time work first. */
  late?: boolean
  /**
   * Another course's run: the slot it takes is shown, whose it is is not.
   * The queue is one per instance, so a teacher must see why a slot is busy,
   * but the entrant's name, the competition's address, the file and the
   * container belong to a competition the viewer does not run — they arrive
   * blank, and there is no kill button for it.
   */
  hidden?: boolean
  /**
   * The runner card the run holds and the video memory it is promised there —
   * the share it was taken at, whatever the runs per card are now (null — the
   * card did not say its size, so nothing is promised); `null` — a run on the
   * CPU. The card is held until the attempt ends, metric included.
   */
  gpu: { device: string; sliceMb: number | null } | null
  /**
   * The machine the run is on («машины для посылок»); absent or null — this
   * server. The console groups its cells by it (Paper M4), and a run there
   * holds no memory here.
   */
  machine?: { id: string; name: string } | null
  /** Where a run on a machine is: its container may not have started yet (`accepted`, `preparing`). Absent for this server's runs. */
  remotePhase?: RemoteAttemptPhase
}

/** A row of the "WAITING · N" list. */
export interface WaitingRow {
  submissionId: string
  competitionId: string
  entrantId: string
  entrantName: string
  number: number
  /** Delayed resource retries have no claimable place yet. */
  place: number | null
  /** "≈ 3 min"; null — nothing to estimate from (nothing has run yet). */
  etaMs: number | null
  resourcePending: boolean
  baseline: boolean
  /** A late submission (outside the standings); the queue takes on-time work first. */
  late?: boolean
  /**
   * The job needs a share of a runner card: a notebook of a competition with
   * the card on. With every share taken it is passed over while CPU work
   * flows past it, and the console says what it waits for
   * (admin/competitions.ts · waitsForCard). Absent from servers before cards.
   */
  gpu?: boolean
  /**
   * Why no executor takes it yet, when the reason is a machine's rather than
   * its turn (shared/remote-admin.ts · RemoteWaitReason); absent — it waits
   * for its turn. The participant sees «готовится» instead of a place for
   * every reason except `returned`.
   */
  reason?: RemoteWaitReason
  /** With `returned`: the machine it came back from, by name. */
  returnedFrom?: string
  /** With `returned`: why it came back, when home knows (RemoteReturnReason); absent — the console names only the machine. */
  returnedWhy?: RemoteReturnReason
  /**
   * With a reason: this server runs notebooks like it and leaves this one to
   * the machines for its size — more memory than it could ever reserve, or
   * more cores than it has while a machine will take it
   * (server/src/competitions/runner.ts · leftToMachines). `no_runners` then
   * means no machine on line, not a server that only scores.
   */
  tooBig?: boolean
  /** A fresh result waiting for its metric here («оценивается»): its notebook already ran, on a machine or here. */
  scoring?: boolean
}

/**
 * The instance queue — one for all competitions, because there is one runner.
 *
 * It travels both with the A1 list (the runner strip) and with the live state
 * of A3: it is one and the same machinery, and it must not be shown as two
 * different numbers.
 */
export interface QueueSnapshot {
  paused: boolean
  pausedAt: number | null
  running: RunningNow[]
  waiting: number
  /** How many submissions the runner takes at a time. */
  slots: number
  /** "37 run today" — by the machine's local time zone. */
  doneToday: number
  /** "2 min 40 s on average"; null — nothing has finished today yet. */
  averageMs: number | null
  /**
   * The runner cards, when any are given to submissions: how many GPU runs
   * may go at once (cards × runs per card, less the cards a class still
   * holds), how many of those places are taken now, and the video memory each
   * is promised (null — unknown). A run taken when fewer runs shared a card
   * holds the places of its bigger share until it ends, so `busy` may exceed
   * the runs on the cards. A GPU run needs a general slot AND a share of a
   * card, so `slots` above stays the ceiling for both kinds. With no card
   * given while GPU notebooks wait, zero places (`slots: 0`): they wait for a
   * card nobody gave. `null` — no card is given and no GPU work waits, or the
   * cards are the cluster's.
   */
  gpu: { slots: number; busy: number; sliceMb: number | null } | null
  /**
   * The console's grid groups (Paper M4): this server first, then each
   * machine that takes work or still holds runs. Absent — no machine was ever
   * connected, and the grid stays one block as before.
   */
  groups?: RemoteConsoleGroup[]
}

export interface CompetitionsList {
  competitions: CompetitionRow[]
  queue: QueueSnapshot
}

/* ------------------------------------------------------------ editor (A2) */

/** An open data file or an answers file, as A2 sees it. */
export interface FileView extends CompetitionFile {
  /** CSV columns — "397 rows · id, orders". null: not CSV, or the file is too big. */
  columns: string[] | null
}

/**
 * A hidden-test file as the teacher sees it: its name in `data/`, rows,
 * columns, and the open example of the same name it replaces during the
 * check. Its bytes go only to the teachers who may open the competition —
 * its own link on the row and the materials archive, each download a row in
 * the audit log — and never to an entrant.
 */
export interface SealedFileView extends FileView {
  /** The open file of the same name the check swaps out; null — none, the name is new to `data/`. */
  replaces: string | null
}

/** The card of the sample notebook and of its check. */
export interface BaselineView {
  inputsCurrent?: boolean
  inputRevision?: number | null
  notebookInputRevision?: number | null
  fileName: string
  bytes: number
  /** "14 cells"; null — the file did not parse as a notebook. */
  cells: number | null
  uploadedAt: number
  /** The submission of the last run; null — the notebook is uploaded but was not checked. */
  submissionId: string | null
  state: SubmissionState | null
  publicScore: number | null
  privateScore: number | null
  durationMs: number | null
  /** The text a participant would read: the metric's ParticipantVisibleError. */
  participantError: string | null
  /** The traceback — for the teacher only, and only here. */
  teacherError: string | null
}

/** How the answer rows will be split: "119 rows count right away, 278 after the deadline". */
export interface SplitView {
  total: number
  publicRows: number
  privateRows: number
  /** The split is set by the Usage column in the answers file, not by the seed. */
  byUsage: boolean
}

export interface CompetitionView {
  capabilities?: CompetitionCapabilities
  competition: Competition
  /**
   * The video memory each run of this competition is promised, MB, next to
   * its limits: a runner card's memory over the runs sharing it, the smallest
   * card's. `null` — the competition runs on the CPU (`limits.gpu` off), or
   * the size is unknown (no card given yet, a card that did not say, or a
   * cluster that decides it). Never a number that is not enforced.
   */
  gpuSliceMb: number | null
  /**
   * Whether the metric scores in the kaggle-base pinned to the competition
   * (server/src/competitions/runner.ts · scoresInPin): with a card, and with
   * the card turned off after the metric was pinned — the pin outlives the
   * switch. The editor's «Образ метрики» row, the one way to move that pin,
   * stands while this is true; `false` — the metric scores in the
   * competition's own pin, moved with its base.
   */
  metricScoresInPin: boolean
  openFiles: FileView[]
  /** Hidden answers: names, rows and columns — the contents are never handed out. */
  hiddenFiles: FileView[]
  /** The hidden test (sealed inputs): read by the notebook during the check; downloaded by the competition's teachers only, each time into the audit log. */
  sealedFiles?: SealedFileView[]
  /** How much the hidden test weighs against the `LIMITS.sealedBytes` ceiling. */
  sealedBytes?: number
  baseline: BaselineView | null
  split: SplitView | null
  counts: CompetitionCounts
  ready: OpenRefusal | null
  /** How much the open files weigh against the `LIMITS.dataBytes` ceiling. */
  dataBytes: number
  /**
   * Intake is over, but the automatic private release waits for submissions
   * accepted before it: "results are still being counted: N left".
   */
  privatePending?: number
  /**
   * «Где считается» (Paper M6): this server and the machines that can run
   * this competition's notebooks, and the editor's three warnings — an
   * environment only this server has, a hidden test only trusted machines
   * get, a GPU competition with no card anywhere. Absent — no machine was
   * ever connected (shared/remote-admin.ts · RemoteCompetitionWhere).
   */
  where?: RemoteCompetitionWhere
}

/* --------------------------------------------------------- live competition */

/** The five numbers of the A3 summary plus what the A1 row needs. */
export interface CompetitionCounts {
  submissions: number
  /** "REACHED A SCORE". */
  scored: number
  notebookFailed: number
  rejected: number
  timedOut: number
  outOfMemory: number
  metricFailed: number
  cancelled: number
  entrants: number
  bestPublic: number | null
  /**
   * Late submissions, apart from every number above: those are about the
   * standings, and a late one is outside them. Absent where nothing counted it.
   */
  late?: number
}

/** A row of the submission feed (A3). */
export interface SubmissionRow {
  submission: Submission
  entrantName: string
  /** A run of the sample notebook: it is in the feed, but it does not count as a participant's. */
  baseline: boolean
  /** The competition's best public result — "a new best result". */
  best: boolean
}

export interface SubmissionFeed {
  rows: SubmissionRow[]
  /** How many rows match the filter in total — for "and N more". */
  total: number
}

/** The live state of the A3 screen: what changes by itself while someone watches it. */
export interface CompetitionLive {
  revision?: number
  counts: CompetitionCounts
  queue: QueueSnapshot
  /** Those waiting in THIS competition; the queue is shared, but the screen is about one. */
  waiting: WaitingRow[]
  /** Median run time of this competition's submissions, ms. */
  medianMs: number | null
  /** The same count as in `CompetitionView.privatePending`, live. */
  privatePending?: number
}

/** All the output of one submission — the row menu, the "All output" item. */
export interface SubmissionDetail {
  submission: Submission
  entrant: Pick<Entrant, 'id' | 'name'>
  runs: SubmissionRun[]
  /** Files left over from the run: `run.json`, `submission.csv`, the notebook with output. */
  artifacts: { name: string; bytes: number }[]
}

/* ---------------------------------------------------------- participants */

/**
 * A participant in the teacher's list — together with the sign-in key.
 *
 * The key is here on purpose: it is dictated aloud and pasted into the course
 * chat, and it is the only way to bring a person back from another device.
 * The door that hands it out is a panel door (`requireStaff`), and there is
 * no other place in the product where the key is visible.
 */
export interface EntrantRow extends Entrant {
  /**
   * `K7Q-M2X-9FD` — the decrypted sign-in key; null if the instance secret was
   * changed and the old key no longer works for anyone.
   */
  key: string | null
  /** Submissions in this competition; in the instance-wide list — 0. */
  submissions: number
  /** Place on this competition's public leaderboard; null — they are not on it. */
  place: number | null
  /** The sample notebook is recorded under a service participant — never shown to people. */
  baseline: boolean
  /**
   * In how many OTHER competitions the person takes part (only in one
   * competition's list): removing them here leaves their key working there.
   * A teacher counts only the ones they run: how many competitions of other
   * courses a person is in is not theirs to track. When some are hidden,
   * `keyWithheld` says so.
   */
  otherCompetitions?: number
  /**
   * The key is withheld (then `key` is null): the person also takes part in a
   * competition this teacher does not run. A key works in every competition
   * of its holder, so reading it here would be a working sign-in there; the
   * owner still sees it, and so does the person on their own card.
   */
  keyWithheld?: boolean
  /**
   * Renaming or switching off is open to this teacher: every competition of
   * the person is theirs. A rename reaches every competition, so one in
   * another course leaves it to the owner. Absent — open (the owner's view).
   */
  editable?: boolean
}

/** The answer to removing a participant from a competition. */
export interface EntrantRemoved {
  /** How many of their submissions went, files and all. */
  submissions: number
  /** Their identity and sign-in key went too: they took part in no other competition. */
  identityRemoved: boolean
}

export interface EntrantsList {
  entrants: EntrantRow[]
}

/** Full authoritative standings, independent of submission feed pagination. */
export interface CompetitionLeaderboard {
  baseline?: BaselineView | null
  revision: number
  public: (RankedRow & { entrantName: string })[]
  private: (RankedRow & { entrantName: string })[]
}
