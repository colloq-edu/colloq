/**
 * The player's doors of a quiz (docs/architecture/quizzes.md · §4): look a
 * PIN up, join by name, the address of a picture and of the live socket — and
 * what this phone remembers about the runs it joined.
 *
 * No cookie and no account: a player is a token the server handed out on
 * join, kept in localStorage per run. That token is the whole of "rejoin
 * silently": a reload, a locked screen or a dropped Wi-Fi in the hall finds it
 * here and goes straight back into the game under the same name, without the
 * name form and without a second player on the projector.
 */
import { tr } from '@shared/i18n'
import type { QuizJoin, QuizJoined, QuizJoinRefusal, QuizRunEntry } from '@shared/quizzes-api'

/** `network` — there was no answer at all; `failed` — an answer we cannot name. */
export type QuizApiReason = QuizJoinRefusal | 'network' | 'failed'

export class QuizApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly reason: QuizApiReason,
  ) {
    super(message)
  }
}

const REFUSALS: ReadonlySet<string> = new Set<QuizJoinRefusal>([
  'no_run',
  'name_taken',
  'name_bad',
  'locked',
  'full',
  'ended',
  'too_often',
  'removed',
])

/**
 * A refusal by its status, for an answer whose body says nothing (a proxy's
 * page, an empty 404). The server names its refusals in `reason`; this is
 * only the fallback, and it guesses the way the doors are documented.
 */
export function refusalForStatus(status: number): QuizApiReason {
  if (status === 404) return 'no_run'
  if (status === 409) return 'name_taken'
  if (status === 410) return 'ended'
  if (status === 423) return 'locked'
  if (status === 429) return 'too_often'
  if (status === 400 || status === 422) return 'name_bad'
  return 'failed'
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, {
      ...init,
      // The player has no cookie to send, and the staff cookie of a teacher who
      // tries the game on their own phone must not make the server think twice.
      credentials: 'omit',
      headers: init?.body ? { 'content-type': 'application/json' } : undefined,
    })
  } catch (cause: unknown) {
    // "Failed to fetch" names neither a dropped Wi-Fi nor a restarting server.
    if (cause instanceof TypeError) throw new QuizApiError(tr('common.networkError'), 0, 'network')
    throw cause
  }
  if (!res.ok) {
    let reason = refusalForStatus(res.status)
    let message = tr('common.requestFailed', { status: res.status })
    try {
      const body = (await res.json()) as { error?: unknown; reason?: unknown }
      if (typeof body?.reason === 'string' && REFUSALS.has(body.reason)) reason = body.reason as QuizJoinRefusal
      if (typeof body?.error === 'string') message = body.error
    } catch {
      /* not JSON: the reason by status stays */
    }
    throw new QuizApiError(message, res.status, reason)
  }
  return (await res.json()) as T
}

/** A run by its PIN: what the entry screen shows before the name is asked. */
export function quizEntry(pin: string): Promise<QuizRunEntry> {
  return request<QuizRunEntry>(`/api/q/${encodeURIComponent(pin)}`)
}

/**
 * Join a run by name: the token in the answer is this phone's seat.
 *
 * `previous` is the token of an earlier seat in the same run kept on this
 * phone: the server refuses a player the host removed (`removed`) by it.
 */
export function quizJoin(pin: string, name: string, previous: string | null = null): Promise<QuizJoined> {
  const body: QuizJoin = previous ? { name, previous } : { name }
  return request<QuizJoined>(`/api/q/${encodeURIComponent(pin)}/join`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

/** A picture of the run's questions. */
export function quizMediaUrl(runId: string, file: string): string {
  return `/api/q/runs/${encodeURIComponent(runId)}/media/${encodeURIComponent(file)}`
}

/** The live socket: a player by token, the host by the staff cookie. */
export function quizSocketUrl(
  runId: string,
  who: { token: string } | { host: true },
  where: { protocol: string; host: string } = location,
): string {
  const protocol = where.protocol === 'https:' ? 'wss:' : 'ws:'
  const query = 'token' in who ? `token=${encodeURIComponent(who.token)}` : 'host=1'
  return `${protocol}//${where.host}/quiz/${encodeURIComponent(runId)}?${query}`
}

/* --------------------------------------------------------------- memory */

/** The part of localStorage this file touches; tests pass a Map in its place. */
export type QuizStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>

const SESSION_PREFIX = 'colloq.quiz.player.v1:'
const LAST_PIN_KEY = 'colloq.quiz.last.v1'
/**
 * A seat older than this is forgotten on the next save. A run ends by itself
 * after a day without a move (§3); two days leave room for a class that runs
 * past midnight, and stop the phone from collecting a seat per lecture.
 */
export const SESSION_TTL_MS = 2 * 24 * 60 * 60 * 1000

/** One joined run, as this phone keeps it. */
export interface QuizSession extends QuizJoined {
  pin: string
  savedAt: number
  /**
   * The prompts this phone has seen, by question index: the final screen's
   * history lists them (the final view carries only numbers and points), and a
   * reload in the middle of a game should not turn the first half of the list
   * into «Вопрос 3».
   */
  prompts?: Record<number, string>
  /**
   * The host removed this player. The seat stays — its token goes with the
   * next join to this run as `previous`, so the same phone is not let back in
   * under a new name — but it is never resumed.
   */
  removed?: boolean
  /** The run reached its final: a bare `/q` later is a new game, not the old final. */
  ended?: boolean
}

function browserStore(): QuizStore | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    // Private browsing throws on access, not only on write.
    return null
  }
}

/** A stored seat from untrusted JSON, or null when it is not one for this run. */
export function readQuizSession(raw: unknown, runId: string): QuizSession | null {
  if (typeof raw !== 'object' || raw === null) return null
  const value = raw as Record<string, unknown>
  const text = (key: string) => (typeof value[key] === 'string' && value[key] !== '' ? (value[key] as string) : null)
  const playerId = text('playerId')
  const token = text('token')
  const name = text('name')
  const pin = text('pin')
  if (value.runId !== runId || !playerId || !token || !name || !pin) return null
  const savedAt = typeof value.savedAt === 'number' && Number.isFinite(value.savedAt) ? value.savedAt : 0
  const prompts: Record<number, string> = {}
  if (typeof value.prompts === 'object' && value.prompts !== null) {
    for (const [key, prompt] of Object.entries(value.prompts as Record<string, unknown>)) {
      const index = Number(key)
      if (Number.isInteger(index) && index >= 0 && typeof prompt === 'string') prompts[index] = prompt
    }
  }
  const seat: QuizSession = { runId, playerId, token, name, pin, savedAt, prompts }
  if (value.removed === true) seat.removed = true
  if (value.ended === true) seat.ended = true
  return seat
}

/** A seat to go back into: not removed, not finished, not older than the TTL. */
export function resumable(seat: QuizSession | null, now: number): seat is QuizSession {
  return seat !== null && !seat.removed && !seat.ended && now - seat.savedAt <= SESSION_TTL_MS
}

/** The stored seat of a run, whatever became of it. */
export function storedQuizSession(runId: string, store: QuizStore | null = browserStore()): QuizSession | null {
  if (!store) return null
  try {
    const raw = store.getItem(SESSION_PREFIX + runId)
    return raw ? readQuizSession(JSON.parse(raw), runId) : null
  } catch {
    return null
  }
}

/** The seat to resume in a run, or null: none, removed, finished or too old. */
export function loadQuizSession(runId: string, store: QuizStore | null = browserStore(), now = Date.now()): QuizSession | null {
  const seat = storedQuizSession(runId, store)
  return resumable(seat, now) ? seat : null
}

/** The token of any earlier seat of this run on this phone — the `previous` of a new join. */
export function previousQuizToken(runId: string, store: QuizStore | null = browserStore()): string | null {
  return storedQuizSession(runId, store)?.token ?? null
}

/**
 * Change a stored seat in place — its prompts, or a mark that it ended or was
 * removed — keeping what the caller does not name.
 */
export function patchQuizSession(
  runId: string,
  patch: Partial<Pick<QuizSession, 'prompts' | 'removed' | 'ended'>>,
  now = Date.now(),
  store: QuizStore | null = browserStore(),
): void {
  if (!store) return
  const seat = storedQuizSession(runId, store)
  if (!seat) return
  try {
    store.setItem(SESSION_PREFIX + runId, JSON.stringify({ ...seat, ...patch, savedAt: now }))
  } catch {
    /* storage is optional */
  }
}

/** Forget the seats nobody will come back to. */
export function pruneQuizSessions(now: number, store: QuizStore | null = browserStore()): void {
  if (!store) return
  try {
    const stale: string[] = []
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i)
      if (!key?.startsWith(SESSION_PREFIX)) continue
      let savedAt = 0
      try {
        const parsed = JSON.parse(store.getItem(key) ?? 'null') as { savedAt?: unknown } | null
        savedAt = typeof parsed?.savedAt === 'number' ? parsed.savedAt : 0
      } catch {
        /* unreadable: stale */
      }
      if (now - savedAt > SESSION_TTL_MS) stale.push(key)
    }
    for (const key of stale) store.removeItem(key)
  } catch {
    /* storage is optional */
  }
}

export function saveQuizSession(
  session: QuizJoined & { pin: string; prompts?: Record<number, string> },
  now = Date.now(),
  store: QuizStore | null = browserStore(),
): void {
  if (!store) return
  pruneQuizSessions(now, store)
  try {
    store.setItem(SESSION_PREFIX + session.runId, JSON.stringify({ ...session, savedAt: now }))
    store.setItem(LAST_PIN_KEY, JSON.stringify({ pin: session.pin, runId: session.runId }))
  } catch {
    // A seat we cannot keep still plays this visit; a reload asks for the name again.
  }
}

export function forgetQuizSession(runId: string, store: QuizStore | null = browserStore()): void {
  if (!store) return
  try {
    store.removeItem(SESSION_PREFIX + runId)
    const last = lastQuizPin(store)
    if (last?.runId === runId) store.removeItem(LAST_PIN_KEY)
  } catch {
    /* storage is optional */
  }
}

/** The PIN this phone last joined, for a bare `/q` after a reload. */
export function lastQuizPin(store: QuizStore | null = browserStore()): { pin: string; runId: string } | null {
  if (!store) return null
  try {
    const parsed = JSON.parse(store.getItem(LAST_PIN_KEY) ?? 'null') as { pin?: unknown; runId?: unknown } | null
    return typeof parsed?.pin === 'string' && typeof parsed.runId === 'string'
      ? { pin: parsed.pin, runId: parsed.runId }
      : null
  } catch {
    return null
  }
}

/**
 * Whether a seat this phone holds is still a game to go back into, by what
 * the PIN's lookup said.
 *
 * The same run, not finished — yes. Another run under the same PIN (PINs are
 * freed when a run ends and given out again), a finished run, no run — no:
 * the seat is stale. A lookup that failed for the network says nothing either
 * way; the seat is resumed, and the socket will say whether it is gone.
 */
export function resumeVerdict(
  seat: Pick<QuizSession, 'runId'>,
  found: { entry: QuizRunEntry } | { failure: QuizApiReason },
): 'resume' | 'stale' {
  if ('entry' in found) return found.entry.runId === seat.runId && found.entry.phase !== 'final' ? 'resume' : 'stale'
  return found.failure === 'no_run' || found.failure === 'ended' ? 'stale' : 'resume'
}
