import type { AdminDependencyOverview, DependencyBundle } from '@shared/dependencies'
import {tr} from '@shared/i18n'
/**
 * The /api/admin client.
 *
 * Every call sends `credentials: 'include'`. The staff cookie is HttpOnly, so
 * the browser is the only thing that can attach it — and fetch leaves it off by
 * default even same-origin, which would make every admin request a silent 401.
 */
import type { RoomRules } from '@shared/rules'
import type {
  AdminAuditPage,
  AdminErrorBody,
  AdminMe,
  AdminRole,
  AdminSeminar,
  OracleSettings,
  OracleTestResult,
  OracleUsage,
  ClaimRequest,
  CreateSeminarRequest,
  EnvironmentsState,
  ImportPreview,
  ImportResult,
  InstanceResources,
  ResourceSettingsResponse,
  UpdateResourceSettingsRequest,
  RunningKernels,
  StopIdleKernelsRequest,
  StopIdleKernelsResponse,
  StopKernelRequest,
  StopKernelResponse,
  InstanceState,
  InstanceSettings,
  InviteTeacherRequest,
  InviteTeacherResponse,
  ListScope,
  MemberTeacher,
  MemberTeachersResponse,
  SaveEnvironmentRequest,
  SeatRequest,
  SignInWithTokenRequest,
  Teacher,
  TeacherWithCourses,
  TeacherWithLink,
  UpdateOracleRequest,
  UpdateSeminarRequest,
} from '@shared/admin'
import type {
  AddressHolder,
  AdminPage,
  Course,
  CourseItem,
  CourseRowHiddenRequest,
  PublishCheck,
  PickedFile,
  PublishInfo,
  RoomAccess,
} from '@shared/publish'
import type {
  CompetitionInput,
  CompetitionLive,
  CompetitionLeaderboard,
  CompetitionView,
  CompetitionsList,
  EntrantRemoved,
  EntrantRow,
  EntrantsList,
  QueueSnapshot,
  SealedFileView,
  SubmissionDetail,
  SubmissionFeed,
} from '@shared/competitions-api'
import type { CompetitionGpuSettingsInput, CompetitionSettings, CompetitionSettingsInput } from '@shared/competitions-settings'
import type { ContestGroup } from '@shared/contests'
import type { AdminMcpConfigResponse } from '@shared/mcp'
import type {
  AdminQuestion,
  AdminQuestions,
  AdminStandings,
  AdminSubmissionDetail,
  AdminSubmissionRow,
  AdminSubmissions,
  AnnouncementBody,
  AnswerBody,
  ArchiveImport,
  ContestEntrantRow,
  ContestList,
  ContestPatch,
  ContestSettings,
  ContestView,
  JudgeStatus,
  NewContestBody,
  NewTestBody,
  ProblemPatch,
  ProblemView,
  TestPatch,
} from '@shared/contests-api'

export type AdminErrorReason = AdminErrorBody['reason']

/**
 * `reason` is the branch callers actually want: 'unauthenticated' means send
 * them to /admin, everything else is a message to show where they stand.
 */
export class AdminApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly reason: AdminErrorReason,
    /**
     * The whole refusal body — not everything in a refusal fits in one phrase.
     *
     * A 409 on an address change names the holder of the name (`holder`), and
     * without it the panel can only repeat "already taken": it has nothing to
     * name the course holding it with, let alone to release the former name.
     */
    readonly body: unknown = null,
  ) {
    super(message)
  }
}

/**
 * The address holder from a 409 refusal — or null if the refusal is about
 * something else.
 *
 * Parsed here, not in the component: this value came over the network and
 * cannot be taken at its word. As long as the server does not name the holder
 * (or names it unclearly), the panel behaves exactly as before — it shows the
 * refusal's phrase and offers nothing to release.
 */
export function addressHolderOf(error: unknown): AddressHolder | null {
  if (!(error instanceof AdminApiError) || error.status !== 409) return null
  const holder = (error.body as { holder?: unknown } | null)?.holder
  if (!holder || typeof holder !== 'object') return null
  const it = holder as Partial<AddressHolder>
  if (it.kind !== 'course' && it.kind !== 'publication') return null
  if (typeof it.id !== 'string' || !it.id) return null
  return {
    kind: it.kind,
    id: it.id,
    name: typeof it.name === 'string' ? it.name : '',
    former: it.former === true,
  }
}

/**
 * The two request DTOs the staff list needs that the shared contract does not
 * name. Nobody is created as an owner: promotion is a second, deliberate act,
 * which is also why the patch carries nothing but the role.
 */
export interface CreateTeacherRequest {
  name: string
  email: string
}

/** The role, personal details or both — the server accepts any combination. */
export interface UpdateTeacherRequest {
  role?: AdminRole
  name?: string
  email?: string
}

/**
 * A public page in its own right, not as a field of a seminar.
 *
 * `orphaned` — a page whose room was deleted: every other publication route
 * is keyed by the room id, so there was nothing to take it down with, even
 * though the server serves it and `make site` deploys it.
 */
export interface AdminPublication {
  id: string
  slug: string | null
  sessionId: string | null
  title: string
  state: 'published' | 'withdrawn'
  publishedAt: number
  publishedBy: string | null
  revision: number
  orphanedAt: number | null
  /** How many materials the page carries: «страница · 4 материала». */
  materials: number
  orphaned: boolean
}

/**
 * What «Опубликовать» sends: the ticked notebooks (by root) and files (by
 * path, folders as 'data/' with the files inside the teacher ticked or
 * unticked against the rules), in page order.
 */
export interface PublishBody {
  notebooks: { root: string; name: string }[]
  files: PickedFile[]
  autoRefresh: boolean
  /** Check ids the teacher confirmed with «Проверил(а) — публиковать как есть». */
  ack: string[]
  /** The class day of a page outside a course. */
  heldOn?: string
  /** Who the page leads into the room; absent keeps the saved setting. */
  roomAccess?: RoomAccess
}

/**
 * Why a ticked file or folder did not go out (server/src/publish/materials.ts
 * · RefusedReason). A folder is refused whole; 'too-many' is a folder over
 * MAX_FOLDER_FILES.
 */
export type RefusedReason = 'missing' | 'too-large' | 'budget' | 'too-many'

export interface PublishResult {
  page: AdminPage
  refused: { path: string; reason: RefusedReason }[]
}

/**
 * Why a build was refused, read from the 409 body: checks nobody confirmed
 * yet, or no saved pick to refresh from. `null` — another refusal, said in
 * its own words.
 */
export function publishRefusal(
  error: unknown,
): { kind: 'unconfirmed'; checks: PublishCheck[] } | { kind: 'no selection' } | null {
  if (!(error instanceof AdminApiError) || error.status !== 409) return null
  const body = error.body as { error?: unknown; checks?: unknown } | null
  if (body?.error === 'unconfirmed') {
    return { kind: 'unconfirmed', checks: Array.isArray(body.checks) ? (body.checks as PublishCheck[]) : [] }
  }
  if (body?.error === 'no selection') return { kind: 'no selection' }
  return null
}

const BASE = '/api/admin'

/** A body that is not an AdminErrorBody still has a status worth trusting. */
function reasonForStatus(status: number): AdminErrorReason {
  if (status === 401) return 'unauthenticated'
  if (status === 403) return 'forbidden'
  return 'invalid'
}

/**
 * `base` is not decoration: the description of the MACHINE does not live
 * under /api/admin.
 *
 * Instance resources are about the hardware, not the panel, and they have a
 * door of their own (/api/instance/resources). Refusal parsing, the cookie and
 * the network must still be the same: a second copy of this code would drift
 * from the first on the very first change to 401 handling.
 */
async function request<T>(path: string, init?: RequestInit, base = BASE): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${base}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        /*
         * A multipart body never gets here: only the browser knows the
         * boundary, and an `application/json` label from us would turn a file
         * upload into a request the server cannot parse.
         */
        ...(init?.body && !(init.body instanceof FormData)
          ? { 'content-type': 'application/json' }
          : {}),
        ...init?.headers,
      },
    })
  } catch (cause: unknown) {
    // "Failed to fetch" is a debugger phrase, the same for a crashed server, a
    // dropped Wi-Fi and a closed tunnel. It names none of them.
    if (cause instanceof TypeError) {
      throw new AdminApiError(
        tr('common.networkError'),
        0,
        'network',
      )
    }
    throw cause
  }

  if (!res.ok) {
    // HTTP/2 dropped the status line: res.statusText is always empty there, and
    // the refusal reached the screen as an empty string, which `{#if error}`
    // does not draw.
    let message = tr('common.requestFailed',{status:res.status})
    let reason = reasonForStatus(res.status)
    let said: unknown = null
    try {
      const body = (await res.json()) as Partial<AdminErrorBody>
      said = body ?? null
      if (body?.error) message = body.error
      if (body?.reason) reason = body.reason
    } catch {
      /* non-JSON error body */
    }
    throw new AdminApiError(message, res.status, reason, said)
  }

  // Deletes and sign-out answer with no body; asking json() for one throws.
  if (res.status === 204 || res.headers.get('content-length') === '0') return undefined as T
  return (await res.json()) as T
}

const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body) })

/**
 * The same door for a screen that keeps its own client beside its words
 * (admin/runners.ts, the machines that run submissions): one copy of the
 * cookie, the refusal parsing and the network's words, as `base` above says.
 */
export { request as adminRequest }

/**
 * File uploads — with the same refusal parsing as the other doors.
 *
 * A function of its own rather than `request` with a `FormData` body: that
 * one sets `content-type: application/json` on everything that has a body,
 * and the multipart boundary would be lost along with it — the server would
 * answer "a file upload was expected" to a real file upload. Here the header
 * is not set at all: the browser writes it, and only it knows the boundary.
 */
async function sendForm<T>(path: string, form: FormData): Promise<T> {
  return request<T>(path, { method: 'POST', body: form })
}

/** The query string of a list door: empty values are left out rather than sent as `?q=`. */
function queryOf(options: Record<string, string | number | undefined | null>): string {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(options)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value))
  }
  const tail = query.toString()
  return tail ? `?${tail}` : ''
}

/**
 * The contest doors (`/api/admin/contests`, docs/architecture/contests.md §3).
 *
 * A function rather than an object literal inside `adminApi` only so the
 * paths can share their prefixes: `one(id)` is the contest, `problem(id,
 * pid)` one of its problems. Answers are the shapes of shared/contests-api.ts.
 */
function contestDoors() {
  const one = (id: string) => `/contests/${encodeURIComponent(id)}`
  const problem = (id: string, pid: string) => `${one(id)}/problems/${encodeURIComponent(pid)}`
  const test = (id: string, pid: string, ordinal: number) => `${problem(id, pid)}/tests/${encodeURIComponent(String(ordinal))}`
  const post = <T>(path: string, body?: unknown) =>
    request<T>(path, body === undefined ? { method: 'POST' } : { method: 'POST', ...json(body) })
  return {
    /** A1: every contest the caller may see, and the judge's strip. */
    list: () => request<ContestList>('/contests'),
    /** A new one is always a draft. */
    create: (body: NewContestBody) => post<ContestView>('/contests', body),
    /** The instance's judge settings (slots); the owner writes them. */
    settings: () => request<ContestSettings>('/contests/settings'),
    saveSettings: (body: { judgeSlots: number | null }) =>
      request<ContestSettings>('/contests/settings', { method: 'PUT', ...json(body) }),
    /** «Приостановить проверку» / «Возобновить»: what is running finishes. */
    pauseJudge: (paused: boolean) => post<JudgeStatus>('/contests/judge/pause', { paused }),

    get: (id: string) => request<ContestView>(one(id)),
    /** Only the fields sent change (ContestPatch): the editor and the console's settings send their own slices. */
    update: (id: string, body: ContestPatch) => request<ContestView>(one(id), { method: 'PATCH', ...json(body) }),
    /** With its problems, tests and every submission. */
    remove: (id: string) => request<unknown>(one(id), { method: 'DELETE' }),
    /** Refused with the readiness list when a reference does not pass. */
    open: (id: string) => post<ContestView>(`${one(id)}/open`),
    finish: (id: string) => post<ContestView>(`${one(id)}/finish`),
    reopen: (id: string) => post<ContestView>(`${one(id)}/reopen`),
    /** The frozen board revealed to the class — a moment of the class, not of the clock. */
    unfreeze: (id: string) => post<ContestView>(`${one(id)}/unfreeze`),
    /** «Снять с публикации»: every participant door answers as for a missing contest. */
    hide: (id: string) => post<ContestView>(`${one(id)}/hide`),
    show: (id: string) => post<ContestView>(`${one(id)}/show`),

    /* problems */
    createProblem: (id: string, body: ProblemPatch) => post<ProblemView>(`${one(id)}/problems`, body),
    updateProblem: (id: string, pid: string, body: ProblemPatch) =>
      request<ProblemView>(problem(id, pid), { method: 'PATCH', ...json(body) }),
    deleteProblem: (id: string, pid: string) => request<ContestView>(problem(id, pid), { method: 'DELETE' }),
    /** The letters follow the order: `ids` is every problem of the contest, first to last. */
    orderProblems: (id: string, ids: string[]) =>
      request<ContestView>(`${one(id)}/problems/order`, { method: 'PUT', ...json({ ids }) }),
    /** A whole problem of another contest, tests and reference included, as a new last letter. */
    copyProblem: (id: string, fromProblemId: string) => post<ProblemView>(`${one(id)}/problems/copy`, { fromProblemId }),
    /** A problem from an archive (statement, tests, checker, reference — what the archive holds). */
    importProblem: (id: string, file: File) => {
      const form = new FormData()
      form.append('file', file, file.name)
      return sendForm<ProblemView>(`${one(id)}/problems/import`, form)
    },

    /* tests */
    uploadTests: (id: string, pid: string, file: File, mode: 'replace' | 'append') => {
      const form = new FormData()
      form.append('file', file, file.name)
      return sendForm<ArchiveImport>(`${problem(id, pid)}/tests/archive${queryOf({ mode })}`, form)
    },
    addTest: (id: string, pid: string, body: NewTestBody) => post<ProblemView>(`${problem(id, pid)}/tests`, body),
    updateTest: (id: string, pid: string, ordinal: number, body: TestPatch) =>
      request<ProblemView>(test(id, pid, ordinal), { method: 'PATCH', ...json(body) }),
    deleteTest: (id: string, pid: string, ordinal: number) => request<ProblemView>(test(id, pid, ordinal), { method: 'DELETE' }),
    deleteTests: (id: string, pid: string) => request<ProblemView>(`${problem(id, pid)}/tests`, { method: 'DELETE' }),
    /** A test's input or answer as a download — the address, not the bytes (they may be 64 MB). */
    testFileUrl: (id: string, pid: string, ordinal: number, which: 'input' | 'answer') =>
      `${BASE}${test(id, pid, ordinal)}/${which}`,
    /** IOI groups' points, the whole table at once. */
    saveGroups: (id: string, pid: string, groups: ContestGroup[]) =>
      request<ProblemView>(`${problem(id, pid)}/groups`, { method: 'PUT', ...json({ groups }) }),

    /* the reference */
    /** Judge the reference on the current tests; the answer carries it queued. */
    checkReference: (id: string, pid: string) => post<ProblemView>(`${problem(id, pid)}/reference/check`),
    /** «Ответы из эталона»: the reference writes the answers the tests lack. */
    writeAnswers: (id: string, pid: string) => post<ProblemView>(`${problem(id, pid)}/reference/answers`),
    /** «Перепроверить задачу»: every submission of the problem judged again. */
    rejudgeProblem: (id: string, pid: string) => post<{ queued: number }>(`${problem(id, pid)}/rejudge`),

    /* the console */
    submissions: (
      id: string,
      options: { problem?: string; verdict?: string; entrant?: string; q?: string; limit?: number; offset?: number } = {},
    ) => request<AdminSubmissions>(`${one(id)}/submissions${queryOf(options)}`),
    submission: (id: string, sid: string) =>
      request<AdminSubmissionDetail>(`${one(id)}/submissions/${encodeURIComponent(sid)}`),
    rejudge: (id: string, sid: string) =>
      post<AdminSubmissionRow>(`${one(id)}/submissions/${encodeURIComponent(sid)}/rejudge`),
    /** Unfrozen with full names; `class` — as the participants see it, freeze and all. */
    standings: (id: string, audience: 'staff' | 'class' = 'staff') =>
      request<AdminStandings>(`${one(id)}/standings${audience === 'class' ? '?audience=class' : ''}`),
    standingsCsvUrl: (id: string) => `${BASE}${one(id)}/standings.csv`,
    entrants: (id: string) => request<{ entrants: ContestEntrantRow[] }>(`${one(id)}/entrants`),
    removeEntrant: (id: string, entrantId: string) =>
      request<unknown>(`${one(id)}/entrants/${encodeURIComponent(entrantId)}`, { method: 'DELETE' }),
    questions: (id: string) => request<AdminQuestions>(`${one(id)}/questions`),
    answer: (id: string, qid: string, body: AnswerBody) =>
      post<AdminQuestion>(`${one(id)}/questions/${encodeURIComponent(qid)}/answer`, body),
    announce: (id: string, body: AnnouncementBody) => post<AdminQuestion>(`${one(id)}/announcements`, body),
    deleteQuestion: (id: string, qid: string) =>
      request<unknown>(`${one(id)}/questions/${encodeURIComponent(qid)}`, { method: 'DELETE' }),
    /** The live stream's address (`EventSource`, event `state`: ContestLiveState); the screen holds the subscription. */
    streamUrl: (id: string) => `${BASE}${one(id)}/stream`,
  }
}

export const adminApi = {
  getInstanceSettings: () => request<InstanceSettings>('/instance/settings'),
  updateInstanceSettings: (body: InstanceSettings) => request<InstanceSettings>('/instance/settings', {method:'PATCH',...json(body)}),
  /* ------------------------------------------------------------- session */

  /** Open to anyone: it is what tells the panel whether to show the claim form. */
  state: () => request<InstanceState>('/state'),

  me: () => request<AdminMe>('/me'),

  claim: (body: ClaimRequest) => request<AdminMe>('/claim', { method: 'POST', ...json(body) }),

  signInWithToken: (token: string) =>
    request<AdminMe>('/signin/token', {
      method: 'POST',
      ...json({ token } satisfies SignInWithTokenRequest),
    }),

  /**
   * The key travels in the body rather than the path: a URL ends up in access
   * logs and proxy traces, and this one is a credential until it is spent.
   */
  signInWithKey: (key: string) =>
    request<AdminMe>('/signin/key', { method: 'POST', ...json({ key }) }),

  signOut: () => request<void>('/signout', { method: 'POST' }),

  /* ---------------------------------------------------- import from GitHub */

  /** What the link would produce — before anything is created. */
  previewImport: (url: string) =>
    request<ImportPreview>('/import/preview', { method: 'POST', ...json({ url }) }),

  importSeminar: (body: {
    url: string
    name?: string
    environment?: string | null
    /*
     * The mode — the same rules preset as for an empty room (see
     * CreateSeminarRequest.mode). All three doors have it, because a lecture
     * is started from a ready notebook more often than from a blank page.
     */
    mode?: 'lab' | 'lecture' | 'council'
    rules?: Partial<RoomRules>
    /** Seat the room into a course row in the same request (see SeatRequest). */
    seat?: SeatRequest
  }) => request<ImportResult>('/import', { method: 'POST', ...json(body) }),

  /* -------------------------------------------------------- environments */

  listEnvironments: () => request<EnvironmentsState>('/environments'),

  /** The file itself. The list carries parsed packages; the editor needs text. */
  readEnvironment: (name: string) =>
    request<{ name: string; source: string }>(`/environments/${encodeURIComponent(name)}`),

  /**
   * Write a package list; in create mode — only if the name does not exist yet.
   *
   * The PUT is the same for "created an environment" and "fixed the list", but
   * the intentions differ: the create form on a taken name overwrote someone
   * else's list entirely, and checking against the list on screen covers that
   * only as long as no second tab is open. `If-None-Match: *` means "only if
   * there is no such thing yet": the server answers 409 with reason 'exists'
   * and leaves the file alone.
   */
  saveEnvironment: (name: string, source: string, opts?: { creating?: boolean }) =>
    request<{ name: string; source: string }>(`/environments/${encodeURIComponent(name)}`, {
      method: 'PUT',
      headers: opts?.creating ? { 'if-none-match': '*' } : {},
      ...json({ name, source } satisfies SaveEnvironmentRequest),
    }),

  deleteEnvironment: (name: string) =>
    request<void>(`/environments/${encodeURIComponent(name)}`, { method: 'DELETE' }),

  buildEnvironment: (name: string) =>
    request<{ name: string }>(`/environments/${encodeURIComponent(name)}/build`, {
      method: 'POST',
    }),

  cancelEnvironmentBuild: (name: string) =>
    request<{ cancelled: boolean }>(`/environments/${encodeURIComponent(name)}/cancel`, {
      method: 'POST',
    }),

  useEnvironment: (name: string) =>
    request<{ active: string }>(`/environments/${encodeURIComponent(name)}/use`, {
      method: 'POST',
    }),

  /* ------------------------------------------------------ competitions */

  /** The A1 list plus the runner's state: the strip on top is about the same queue. */
  listCompetitions: () => request<CompetitionsList>('/competitions'),

  /** The instance queue on its own — there is one for all competitions. */
  competitionQueue: () => request<QueueSnapshot>('/competitions/queue'),

  /** "Pause the queue" / "Resume the queue". A run in progress is left alone. */
  pauseCompetitionQueue: (paused: boolean) =>
    request<QueueSnapshot>('/competitions/queue/pause', { method: 'POST', ...json({ paused }) }),

  /**
   * "Kill" — interrupt the run in progress. A refusal means nothing was running.
   *
   * `onMachine`: the stop is aimed at a run on a machine («Работают сейчас»,
   * a machine's page, a machine's cell in the console), and the door refuses
   * it (409) once the run's notebook is no longer there — finished, its
   * answer on its way here or waiting for its metric — instead of cancelling
   * a finished result the press was never about.
   */
  killCompetitionRun: (submissionId: string, options: { onMachine?: boolean } = {}) =>
    request<{ killed: boolean }>('/competitions/queue/kill', {
      method: 'POST',
      ...json(options.onMachine ? { submissionId, onMachine: true } : { submissionId }),
    }),

  /** The instance's competition settings: slots, uploads per minute, defaults for new competitions. */
  competitionSettings: () => request<CompetitionSettings>('/competitions/settings'),

  /**
   * Owner only. `null` in a field forgets the saved value and falls back to
   * the default. The runner cards travel in the same body, as their own half
   * (CompetitionGpuSettingsInput: a list of cards is not a number field).
   */
  saveCompetitionSettings: (body: CompetitionSettingsInput & CompetitionGpuSettingsInput) =>
    request<CompetitionSettings>('/competitions/settings', { method: 'PUT', ...json(body) }),

  competitionDependencies: (id: string) => request<AdminDependencyOverview>(`/competitions/${encodeURIComponent(id)}/dependencies`),
  updateDependencyPolicy: (id: string, policy: { enabled: boolean; maxDownloadBytes: number }) =>
    request<AdminDependencyOverview>(`/competitions/${encodeURIComponent(id)}/dependencies/policy`, { method: 'PATCH', ...json(policy) }),
  refreshDependencyBase: (id: string) =>
    request<AdminDependencyOverview>(`/competitions/${encodeURIComponent(id)}/dependencies/refresh-base`, { method: 'POST' }),
  cancelCompetitionDependencies: (id: string, bundleId: string) =>
    request<DependencyBundle>(`/competitions/${encodeURIComponent(id)}/dependencies/${encodeURIComponent(bundleId)}/cancel`, { method: 'POST' }),

  competition: (id: string) => request<CompetitionView>(`/competitions/${encodeURIComponent(id)}`),

  /** A new one is always a draft: a separate action, with a check, opens it. */
  createCompetition: (body: CompetitionInput) =>
    request<CompetitionView>('/competitions', { method: 'POST', ...json(body) }),

  /**
   * An edit changes only what was sent.
   *
   * The server touches the fields that arrived and leaves the rest alone, so a
   * form can send its own slice: the editor and the "Settings" tab show
   * different things.
   */
  updateCompetition: (id: string, body: CompetitionInput) =>
    request<CompetitionView>(`/competitions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      ...json(body),
    }),

  /** Together with the directory that holds the answers. Owner only. */
  deleteCompetition: (id: string) =>
    request<void>(`/competitions/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  /** The metric code has its own door: the code editor never saw the rest of the form. */
  saveCompetitionMetric: (
    id: string,
    metric: { name?: string; direction?: 'lower' | 'higher'; code?: string },
  ) =>
    request<CompetitionView>(`/competitions/${encodeURIComponent(id)}/metric`, {
      method: 'PUT',
      ...json(metric),
    }),

  /** Public data files: what an entrant will see in `data/`. */
  uploadCompetitionData: (id: string, files: readonly File[]) => {
    const form = new FormData()
    for (const file of files) form.append('file', file, file.name)
    return sendForm<CompetitionView>(`/competitions/${encodeURIComponent(id)}/files`, form)
  },

  deleteCompetitionFile: (id: string, name: string) =>
    request<CompetitionView>(
      `/competitions/${encodeURIComponent(id)}/files/${encodeURIComponent(name)}`,
      { method: 'DELETE' },
    ),

  /**
   * The answers — through a door of their own, not a parameter of the one
   * above.
   *
   * A mixed-up directory here means "handed the answers to the class", and
   * such a mistake must look like a different method name, not a different
   * field value.
   */
  uploadCompetitionSolution: (id: string, file: File) => {
    const form = new FormData()
    form.append('file', file, file.name)
    return sendForm<CompetitionView>(`/competitions/${encodeURIComponent(id)}/solution`, form)
  },

  deleteCompetitionSolution: (id: string, name: string) =>
    request<CompetitionView>(
      `/competitions/${encodeURIComponent(id)}/solution/${encodeURIComponent(name)}`,
      { method: 'DELETE' },
    ),

  /**
   * The hidden test — a third door, for the same reason as the answers'.
   *
   * `name` is the file's name in `data/` when it should differ from its own
   * ("my test_full.csv is data/test.csv during the check"); the server takes
   * it for one file only. An empty name means the file's own.
   */
  uploadCompetitionSealed: (id: string, files: readonly File[], name = '') => {
    const form = new FormData()
    if (name.trim()) form.append('name', name.trim())
    for (const file of files) form.append('file', file, file.name)
    return sendForm<CompetitionView>(`/competitions/${encodeURIComponent(id)}/sealed`, form)
  },

  competitionSealed: (id: string) =>
    request<{ sealedFiles: SealedFileView[] }>(`/competitions/${encodeURIComponent(id)}/sealed`),

  deleteCompetitionSealed: (id: string, name: string) =>
    request<CompetitionView>(
      `/competitions/${encodeURIComponent(id)}/sealed/${encodeURIComponent(name)}`,
      { method: 'DELETE' },
    ),

  uploadCompetitionBaseline: (id: string, file: File) => {
    const form = new FormData()
    form.append('file', file, file.name)
    return sendForm<CompetitionView>(`/competitions/${encodeURIComponent(id)}/baseline`, form)
  },

  /** Check the whole sample notebook: it goes into the shared queue as a submission. */
  checkCompetitionBaseline: (id: string) =>
    request<{ submissionId: string }>(`/competitions/${encodeURIComponent(id)}/baseline/check`, {
      method: 'POST',
    }),

  /** "Check against the baseline" — the metric only, the notebook is not re-run. */
  checkCompetitionMetric: (id: string) =>
    request<{ submissionId: string }>(`/competitions/${encodeURIComponent(id)}/metric/check`, {
      method: 'POST',
    }),

  /**
   * Move the metric of a competition with a card to the current kaggle-base
   * and rescore every submission in it (POST …/metric/image, runner.ts ·
   * moveMetricToLightImage) — the one way that metric's image changes. 202
   * with the revision it now runs in and how many submissions went back to
   * the queue; 409 for a competition on the CPU, 503 with no kaggle-base
   * here, each in the server's words.
   */
  moveCompetitionMetricImage: (id: string) =>
    request<{ revisionId: string; queued: number }>(`/competitions/${encodeURIComponent(id)}/metric/image`, {
      method: 'POST',
    }),

  /** A refusal arrives with reason 'not_ready' and a phrase about the missing section. */
  openCompetition: (id: string) =>
    request<CompetitionView>(`/competitions/${encodeURIComponent(id)}/open`, { method: 'POST' }),

  /** "Finish now". Owner only: submissions close for the whole class. */
  finishCompetition: (id: string) =>
    request<CompetitionView>(`/competitions/${encodeURIComponent(id)}/finish`, { method: 'POST' }),

  /** «Снять с публикации»: off /k for the class, everything kept. Not for a draft. */
  unpublishCompetition: (id: string) =>
    request<CompetitionView>(`/competitions/${encodeURIComponent(id)}/unpublish`, { method: 'POST' }),

  /** «Опубликовать снова»: back on /k exactly as it was. */
  republishCompetition: (id: string) =>
    request<CompetitionView>(`/competitions/${encodeURIComponent(id)}/republish`, { method: 'POST' }),

  /** "I will open it by hand — at the review". */
  openPrivateBoard: (id: string) =>
    request<CompetitionView>(`/competitions/${encodeURIComponent(id)}/private-board`, {
      method: 'POST',
    }),

  /** One snapshot of the A3 live state — for a screen without the stream. */
  competitionLeaderboard: (id: string) =>
    request<CompetitionLeaderboard>(`/competitions/${encodeURIComponent(id)}/leaderboard`),

  competitionLeaderboardCsvUrl: (id: string) =>
    `${BASE}/competitions/${encodeURIComponent(id)}/leaderboard.csv`,

  competitionLive: (id: string) =>
    request<CompetitionLive>(`/competitions/${encodeURIComponent(id)}/live`),

  /**
   * The address of the live stream (`EventSource`), not the stream itself.
   *
   * The screen holds the subscription: it lives as long as the screen does,
   * and whoever opened it must close it. Here is only the knowledge of where
   * it lives.
   */
  competitionStreamUrl: (id: string) => `${BASE}/competitions/${encodeURIComponent(id)}/stream`,

  /** `late`: '1' — late submissions only, '0' — on-time only; absent — both. */
  competitionSubmissions: (
    id: string,
    opts: {
      state?: string
      entrant?: string
      q?: string
      late?: '1' | '0'
      limit?: number
      offset?: number
    } = {},
  ) => {
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(opts)) {
      if (value !== undefined && value !== '') query.set(key, String(value))
    }
    const tail = query.toString()
    return request<SubmissionFeed>(
      `/competitions/${encodeURIComponent(id)}/submissions${tail ? `?${tail}` : ''}`,
    )
  },

  /** "All output": the runs, the metric trace and what is left on disk. */
  competitionSubmission: (id: string, submissionId: string) =>
    request<SubmissionDetail>(
      `/competitions/${encodeURIComponent(id)}/submissions/${encodeURIComponent(submissionId)}`,
    ),

  /** "Open the executed notebook" — the link it is served from. */
  submissionFileUrl: (id: string, submissionId: string, name: string) =>
    `${BASE}/competitions/${encodeURIComponent(id)}/submissions/${encodeURIComponent(
      submissionId,
    )}/file/${encodeURIComponent(name)}`,

  /** Download the answer file of a direct file-submission competition. */
  submissionAnswerUrl: (id: string, submissionId: string) =>
    `${BASE}/competitions/${encodeURIComponent(id)}/submissions/${encodeURIComponent(
      submissionId,
    )}/answer`,

  /** "Run again": the same notebook, a new container, from scratch. */
  rerunSubmission: (id: string, submissionId: string) =>
    request<{ submissionId: string }>(
      `/competitions/${encodeURIComponent(id)}/submissions/${encodeURIComponent(
        submissionId,
      )}/rerun`,
      { method: 'POST' },
    ),

  /** Rescore a single submission — the notebook is not run. */
  rescoreSubmission: (id: string, submissionId: string) =>
    request<{ submissionId: string }>(
      `/competitions/${encodeURIComponent(id)}/submissions/${encodeURIComponent(
        submissionId,
      )}/rescore`,
      { method: 'POST' },
    ),

  /** "Drop from the standings". Owner only: it is someone else's result. */
  dropSubmission: (id: string, submissionId: string) =>
    request<{ submission: unknown }>(
      `/competitions/${encodeURIComponent(id)}/submissions/${encodeURIComponent(
        submissionId,
      )}/drop`,
      { method: 'POST' },
    ),

  /** "Fix the metric and rescore everyone" — after the code is edited. */
  rescoreCompetition: (id: string) =>
    request<{ queued: number }>(`/competitions/${encodeURIComponent(id)}/rescore`, {
      method: 'POST',
    }),

  /** The competition's entrants: rank, submissions and sign-in key. */
  competitionEntrants: (id: string) =>
    request<EntrantsList>(`/competitions/${encodeURIComponent(id)}/entrants`),

  /** Remove a person from this competition, their submissions and files with them. */
  deleteCompetitionEntrant: (id: string, entrantId: string) =>
    request<EntrantRemoved>(
      `/competitions/${encodeURIComponent(id)}/entrants/${encodeURIComponent(entrantId)}`,
      { method: 'DELETE' },
    ),

  /** Every entrant on the instance — their identity is shared, not per room. Owner only. */
  listEntrants: () => request<EntrantsList>('/competitions/entrants'),

  /* ------------------------------------------------------------ contests */

  /**
   * The «Контесты» tab's doors (docs/architecture/contests.md §3), grouped
   * rather than spelled flat beside the competitions': a contest is a module
   * of its own, and forty `contestSomething` names among sixty
   * `competitionSomething` ones would be a list nobody finds a door in.
   *
   * Every path is built here, once: the server's routes are written beside
   * this file in the same release, and a disagreement is fixed in one line.
   */
  contests: contestDoors(),

  /**
   * A new person with a key, joined to this competition at once: a person
   * made outside any competition would be visible to no teacher.
   */
  createEntrant: (competitionId: string, name: string) =>
    request<{ entrant: EntrantRow; key: string }>(`/competitions/${encodeURIComponent(competitionId)}/entrants`, {
      method: 'POST',
      ...json({ name }),
    }),

  updateEntrant: (id: string, body: { name?: string; disabled?: boolean }) =>
    request<{ entrant: EntrantRow }>(`/competitions/entrants/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      ...json(body),
    }),

  /** A new key. The old one stops working the same second — owner only. */
  rotateEntrantKey: (id: string) =>
    request<{ entrant: EntrantRow; key: string }>(
      `/competitions/entrants/${encodeURIComponent(id)}/rotate`,
      { method: 'POST' },
    ),

  /* ------------------------------------------------------------ seminars */

  /* --------------------------------------------------------- resources */

  /**
   * What the machine has: memory, cores, GPUs and kernel defaults per
   * environment.
   *
   * Read by the class form, so that the "how much memory" field is not a
   * guess. A door of its own, bypassing /api/admin: this describes the
   * machine, not the panel.
   */
  resources: () => request<InstanceResources>('/resources', undefined, '/api/instance'),

  /**
   * The instance-wide resource defaults: each value with where it came from
   * (saved, the environment, the built-in default), the bounds, the machine
   * and how much of it is promised right now. Staff may read it.
   */
  resourceSettings: () => request<ResourceSettingsResponse>('/resources'),

  /**
   * Owner only. Send only what changes; `null` forgets the saved value, and
   * the environment or the default answers again. The answer is the fresh
   * GET payload, clamped numbers included.
   */
  updateResourceSettings: (body: UpdateResourceSettingsRequest) =>
    request<ResourceSettingsResponse>('/resources', { method: 'PUT', ...json(body) }),

  /**
   * «Работают сейчас»: every class container with what it reserves and
   * really uses, the competition runs and package preparations holding
   * memory. Staff may read it; another course's class arrives as numbers
   * only (`hidden`).
   */
  runningKernels: () => request<RunningKernels>('/resources/running'),

  /**
   * Owner only. Stop a class's kernels (`class`: both containers, every
   * notebook and the terminal) or only its personal notebooks' (`own`).
   * A 409 `busy` carries what is running in `body.busy` (StopKernelBusy);
   * pass `force` to stop it anyway. A 409 `stopping`: a stop or a deletion
   * of this class is already under way.
   */
  stopKernel: (sessionId: string, what: StopKernelRequest['what'], force = false) =>
    request<StopKernelResponse>(`/resources/running/${encodeURIComponent(sessionId)}/stop`, {
      method: 'POST',
      ...json({ what, force } satisfies StopKernelRequest),
    }),

  /**
   * Owner only. Stop the idle classes the confirmation listed, each
   * re-checked at its moment; the answer lists what was skipped and why,
   * and never names a class outside `ids`.
   */
  stopIdleKernels: (ids: string[]) =>
    request<StopIdleKernelsResponse>('/resources/running/stop-idle', {
      method: 'POST',
      ...json({ ids } satisfies StopIdleKernelsRequest),
    }),

  /**
   * The rooms the caller teaches — or, for an owner who passes 'all', every
   * room on the instance. A teacher asking for 'all' gets a 403.
   */
  listSeminars: (scope: ListScope = 'mine') =>
    request<AdminSeminar[]>(scope === 'all' ? '/seminars?scope=all' : '/seminars'),

  createSeminar: (body: CreateSeminarRequest) =>
    request<AdminSeminar>('/seminars', { method: 'POST', ...json(body) }),

  updateSeminar: (id: string, body: UpdateSeminarRequest) =>
    request<AdminSeminar>(`/seminars/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      ...json(body),
    }),

  /* ---------------------------------------------------------- courses */

  /** The courses the caller teaches, or every course for an owner who passes 'all'. */
  listCourses: (scope: ListScope = 'mine') =>
    request<{ courses: Course[] }>(scope === 'all' ? '/courses?scope=all' : '/courses').then((r) => r.courses),

  course: (id: string) =>
    request<{ course: Course }>(`/courses/${encodeURIComponent(id)}`).then((r) => r.course),

  createCourse: (body: { name: string; blurb?: string }) =>
    request<{ course: Course }>('/courses', { method: 'POST', ...json(body) }).then(
      (r) => r.course,
    ),

  updateCourse: (id: string, body: { name?: string; blurb?: string | null }) =>
    request<{ course: Course }>(`/courses/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      ...json(body),
    }).then((r) => r.course),

  /**
   * Contents and order — as a whole, with a version comparison.
   *
   * A 409 carries the course as it is now: this is not an error but a race,
   * and the screen must show the truth rather than argue with it.
   */
  setCourseItems: (id: string, rev: number, items: CourseItem[]) =>
    request<{ course: Course }>(`/courses/${encodeURIComponent(id)}/items`, {
      method: 'PUT',
      ...json({ rev, items }),
    }).then((r) => r.course),

  /**
   * «Скрыть из курса» / «Показать в курсе» for one class row: only the row's
   * flag changes, the page stays as it is (routes/courses.ts).
   */
  setCourseRowHidden: (courseId: string, rowId: string, hidden: boolean) =>
    request<{ course: Course }>(
      `/courses/${encodeURIComponent(courseId)}/rows/${encodeURIComponent(rowId)}/hidden`,
      { method: 'PUT', ...json({ hidden } satisfies CourseRowHiddenRequest) },
    ).then((r) => r.course),

  /**
   * The name in the address — for a course or a publication.
   *
   * A separate call, not a field in PATCH: a taken name is a refusal that has
   * to be put into words, not a loss among other fields that saved fine.
   */
  setSlug: (kind: 'course' | 'publication', id: string, slug: string | null) =>
    request<{ slug: string | null }>(`/slug/${kind}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      ...json({ slug }),
    }),

  /**
   * Release one's own former name in the address.
   *
   * A former name is held forever, and for a reason: a link with it was
   * written down in the group chat. But the course "ml-2025", renamed to
   * "ml-2025-fall", held "ml-2025" against next year's course too — forever,
   * and nothing could free it except deleting the owning course. `id` here is
   * the holder's, not that of whoever needs the name: only the name's owner
   * releases it, and only a former one.
   *
   * The cost is irreversible and said out loud on screen: the old link will
   * become a 404.
   */
  releaseFormerSlug: (kind: AddressHolder['kind'], id: string, slug: string) =>
    request<void>(
      `/slug/${kind}/${encodeURIComponent(id)}/former/${encodeURIComponent(slug)}`,
      { method: 'DELETE' },
    ),

  deleteCourse: (id: string) =>
    request<void>(`/courses/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  /* ------------------------------------------------------ publication */

  /**
   * The instance's «сегодня», from a course's public view.
   *
   * The panel has no zone of its own, and the browser's day is not the
   * class's: a teacher abroad would see Sunday's class as «tomorrow». The
   * course view already carries the instance day (shared/publish.ts ·
   * PublicCourseView.today), so the panel asks the same place the students'
   * page does.
   */
  courseToday: (courseId: string) =>
    request<{ course: { today: string } }>(
      `/c/${encodeURIComponent(courseId)}`,
      undefined,
      '/api',
    ).then((r) => r.course.today),

  /**
   * Everything «Страница занятия» shows: the room's notebooks and files with
   * their default ticks and reasons, the checks, and the page if there is one
   * (shared/publish.ts · PublishInfo). A page whose room was deleted is asked
   * for by the page's own id.
   */
  publishInfo: (id: string) => request<PublishInfo>(`/seminars/${encodeURIComponent(id)}/publish`),

  /**
   * Build the page from the teacher's pick.
   *
   * `refused` names what did not make it (a file gone from the room, over the
   * upload limit, past the page budget): the page went out without it, and
   * the screen has to say so. A 409 `unconfirmed` carries the checks that
   * still need «Проверил(а)» (publishRefusal below).
   */
  publish: (id: string, body: PublishBody) =>
    request<PublishResult>(`/seminars/${encodeURIComponent(id)}/publish`, {
      method: 'POST',
      ...json(body),
    }),

  /** Rebuild from the saved pick, with no questions: «Обновить страницу» on a course row. */
  refreshPage: (id: string) =>
    request<PublishResult>(`/seminars/${encodeURIComponent(id)}/publish/refresh`, {
      method: 'POST',
    }),

  /**
   * Take one material off a page, and out of its saved pick. The last one
   * stays (409): a page with nothing on it is a withdrawal, and that has its
   * own button.
   */
  removeMaterial: (pubId: string, key: string) =>
    request<{ page: AdminPage }>(
      `/publications/${encodeURIComponent(pubId)}/materials/${encodeURIComponent(key)}`,
      { method: 'DELETE' },
    ),

  /**
   * «Вход в комнату со страницы», saved on its own: no rebuild, the page's
   * materials and revision stay as they are. A page without a saved pick
   * answers 409; the setting then rides with the next publish.
   */
  setRoomAccess: (pubId: string, roomAccess: RoomAccess) =>
    request<{ roomAccess: RoomAccess }>(`/publications/${encodeURIComponent(pubId)}`, {
      method: 'PATCH',
      ...json({ roomAccess }),
    }),

  withdraw: (id: string) =>
    request<void>(`/seminars/${encodeURIComponent(id)}/publish`, { method: 'DELETE' }),

  republish: (id: string) =>
    request<void>(`/seminars/${encodeURIComponent(id)}/publish/restore`, { method: 'POST' }),

  /**
   * The room — and, if so decided, its public page.
   *
   * The server's default is to keep the page: a link handed out to the class
   * cannot be recalled. But it declares the choice ("the page's fate is asked
   * separately"), and only the panel can ask the question — otherwise an
   * orphaned page could no longer be taken down by anything.
   */
  deleteSeminar: (id: string, dropReading = false) =>
    request<void>(`/seminars/${encodeURIComponent(id)}${dropReading ? '?reading=drop' : ''}`, {
      method: 'DELETE',
    }),

  /* ------------------------------------------- pages without a room */

  /**
   * Publications keyed by their own address.
   *
   * Everything else here asks for a publication by seminar, and an orphaned
   * one has no seminar any more: `withdraw`/`republish` answer it with 404,
   * and the only way to take it down was editing SQLite.
   */
  listPublications: () =>
    request<{ publications: AdminPublication[] }>('/publications').then((r) => r.publications),

  withdrawPublication: (id: string) =>
    request<void>(`/publications/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  restorePublication: (id: string) =>
    request<void>(`/publications/${encodeURIComponent(id)}/restore`, { method: 'POST' }),

  /** For good: the page's rows are erased, the tombstone in the course loses its link. */
  erasePublication: (id: string) =>
    request<void>(`/publications/${encodeURIComponent(id)}/forever`, { method: 'DELETE' }),

  /* ----------------------------------------------------------- oracle */

  oracle: () => request<OracleSettings>('/oracle'),

  /**
   * A whole-settings write: omitting `apiKey` leaves the stored secret alone,
   * which is the only way a form that never receives the key can save the rest.
   */
  updateOracle: (body: UpdateOracleRequest) =>
    request<OracleSettings>('/oracle', { method: 'PUT', ...json(body) }),

  /** Talks to the configured provider from the server, so it proves the real path. */
  testOracle: () => request<OracleTestResult>('/oracle/test', { method: 'POST' }),

  /** `since` is a timestamp in ms; the server clamps it and picks a term by default. */
  oracleUsage: (since?: number) =>
    request<OracleUsage>(since ? `/oracle/usage?since=${since}` : '/oracle/usage'),

  /* ----------------------------------------------------------- audit log */

  /**
   * One page of the staff audit log, newest first; owners only. `before` is
   * the `next` of the previous page.
   */
  auditLog: (before?: number | null, limit?: number) => {
    const query = new URLSearchParams()
    if (before) query.set('before', String(before))
    if (limit) query.set('limit', String(limit))
    const tail = query.toString()
    return request<AdminAuditPage>(tail ? `/audit-log?${tail}` : '/audit-log')
  },

  /* ------------------------------------------------------------ teachers */

  /** Everyone on the staff list, each with the courses the caller may see them teach. */
  listTeachers: () => request<TeacherWithCourses[]>('/teachers'),

  /* ------------------------------------------- who teaches a course or room */

  /** «Ведут»: a course's teachers. */
  courseTeachers: (courseId: string) =>
    request<MemberTeachersResponse>(`/courses/${encodeURIComponent(courseId)}/teachers`).then((r) => r.teachers),

  /** Add someone already on the staff list; answers with the course's teachers after the change. */
  addCourseTeacher: (courseId: string, staffId: string): Promise<MemberTeacher[]> =>
    request<MemberTeachersResponse>(`/courses/${encodeURIComponent(courseId)}/teachers`, {
      method: 'POST',
      ...json({ staffId }),
    }).then((r) => r.teachers),

  /**
   * «Пригласить по почте». A new address becomes a teacher of the course and
   * `signInUrl` carries their personal link, once; an address already on the
   * staff list is only added (`signInUrl: null`).
   */
  inviteCourseTeacher: (courseId: string, body: InviteTeacherRequest) =>
    request<InviteTeacherResponse>(`/courses/${encodeURIComponent(courseId)}/teachers/invite`, {
      method: 'POST',
      ...json(body),
    }),

  /** A course keeps at least one teacher unless an owner removes the last (409 otherwise). */
  removeCourseTeacher: (courseId: string, staffId: string): Promise<MemberTeacher[]> =>
    request<MemberTeachersResponse>(
      `/courses/${encodeURIComponent(courseId)}/teachers/${encodeURIComponent(staffId)}`,
      { method: 'DELETE' },
    ).then((r) => r.teachers),

  /** «Ведущие»: a room's own teachers (not its course's). */
  roomTeachers: (sessionId: string) =>
    request<MemberTeachersResponse>(`/seminars/${encodeURIComponent(sessionId)}/teachers`).then((r) => r.teachers),

  addRoomTeacher: (sessionId: string, staffId: string): Promise<MemberTeacher[]> =>
    request<MemberTeachersResponse>(`/seminars/${encodeURIComponent(sessionId)}/teachers`, {
      method: 'POST',
      ...json({ staffId }),
    }).then((r) => r.teachers),

  /** A room outside courses keeps at least one teacher unless an owner removes the last (409 otherwise). */
  removeRoomTeacher: (sessionId: string, staffId: string): Promise<MemberTeacher[]> =>
    request<MemberTeachersResponse>(
      `/seminars/${encodeURIComponent(sessionId)}/teachers/${encodeURIComponent(staffId)}`,
      { method: 'DELETE' },
    ).then((r) => r.teachers),

  /** Answers with the link, which is the only moment it is ever readable. */
  createTeacher: (body: CreateTeacherRequest) =>
    request<TeacherWithLink>('/teachers', { method: 'POST', ...json(body) }),

  /**
   * The third door: a notebook from disk.
   *
   * A JSON body, not multipart: an .ipynb is JSON already, and reading it in
   * the browser is cheaper than bringing up multipart parsing for one field.
   *
   * Only the cells travel — `cell_type` and `source` — not the whole file. The
   * body limit is shared, 1 MB, and a saved notebook with a couple of plots
   * broke through it: its outputs are megabytes of base64, which the server
   * throws away anyway.
   */
  importNotebook: (body: {
    cells: unknown[]
    filename: string
    name?: string
    environment?: string | null
    mode?: 'lab' | 'lecture' | 'council'
    rules?: unknown
    seat?: SeatRequest
  }) => request<ImportResult>('/import/notebook', { method: 'POST', ...json(body) }),

  /**
   * Material into the room, on the teacher's behalf.
   *
   * Goes around `${BASE}`: this is a seminar route, not a panel one, and it
   * accepts the teacher's cookie on a par with a participant's token.
   * `credentials: 'include'` here is the whole of the authorization.
   */
  uploadMaterial: async (sessionId: string, file: File): Promise<void> => {
    const form = new FormData()
    form.append('file', file, file.name)
    const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/files`, {
      method: 'POST',
      credentials: 'include',
      body: form,
    })
    if (!res.ok) {
      let message = res.statusText || `The upload failed (${res.status})`
      try {
        const body = (await res.json()) as { error?: string }
        if (body?.error) message = body.error
      } catch {
        /* non-JSON error body */
      }
      throw new AdminApiError(message, res.status, reasonForStatus(res.status))
    }
  },

  updateTeacher: (id: string, body: UpdateTeacherRequest) =>
    request<Teacher>(`/teachers/${encodeURIComponent(id)}`, { method: 'PATCH', ...json(body) }),

  deleteTeacher: (id: string) =>
    request<void>(`/teachers/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  /** Mints a fresh link and kills the old one in the same call. */
  rotateTeacherLink: (id: string) =>
    request<TeacherWithLink>(`/teachers/${encodeURIComponent(id)}/rotate`, { method: 'POST' }),

  /**
   * The existing link, for re-sending it to someone who mislaid theirs. Owner
   * only. It goes to the clipboard, never onto the screen — the row keeps
   * showing the masked shape.
   */
  teacherLink: (id: string) => request<TeacherWithLink>(`/teachers/${encodeURIComponent(id)}/link`),

  /**
   * Revoke the setup token and get a new one.
   *
   * The token signs whoever enters in as the oldest owner and is printed by
   * `make host` on every start: it is in terminal history, in photos of the
   * projector and in the chats it was forwarded to. There was no way to
   * revoke it.
   */
  rotateSetupToken: () => request<{ token: string }>('/setup-token/rotate', { method: 'POST' }),

  mcpConfig: () => request<AdminMcpConfigResponse>('/mcp/config'),
}
