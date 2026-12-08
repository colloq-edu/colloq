/**
 * The live wire of a quiz run, `/quiz/<runId>` (docs/architecture/quizzes.md
 * §5), as both screens hold it: the player's phone by token, the projector by
 * the staff cookie.
 *
 * The server owns the game. It opens and closes every question, measures every
 * answer by its own clock and sends each socket its own whole view on every
 * change; this client keeps the latest view, corrects its clock against the
 * server's, and reconnects until it is told the run is gone or the player was
 * removed. Nothing here decides anything a screen could argue with.
 *
 * The pure parts — clock skew, the close verdict, the countdown, what happened
 * to the player's answer, what the phone remembers between views — are plain
 * functions above the class, so tests run them without a socket.
 */
import {
  QUIZ_CLOSE_GONE,
  QUIZ_CLOSE_KICKED,
  type QuizClientFrame,
  type QuizRefusal,
  type QuizRole,
  type QuizRunHeader,
  type QuizServerFrame,
  type QuizView,
} from '@shared/quiz-protocol'
import type { QuizAnswer } from '@shared/quizzes'
import { untrack } from 'svelte'
import { reconnectDelay } from './controls'
import { quizSocketUrl } from './quiz-api'

/* ------------------------------------------------------------------ clock */

/**
 * One estimate of `server time − local time`.
 *
 * `rtt` is how much the estimate could be off by: a pong measures its round
 * trip, and half of it is added (the server stamped `now` halfway); a `hello`
 * or a `view` has no round trip to measure, so its `rtt` is infinite and any
 * pong beats it.
 */
export interface SkewSample {
  skew: number
  rtt: number
}

/** The skew one server stamp implies. */
export function clockSkew(serverNow: number, receivedAt: number, rtt = 0): number {
  return serverNow + (Number.isFinite(rtt) ? rtt / 2 : 0) - receivedAt
}

/**
 * Which of two estimates to keep: the one measured over the shorter round trip;
 * of two equally blind ones, the fresher. A phone on hall Wi-Fi sees round trips
 * from 30 ms to two seconds, and the countdown should follow the good minute,
 * not the last bad one.
 */
export function betterSkew(prev: SkewSample | null, next: SkewSample, replace = false): SkewSample {
  return replace || prev === null || next.rtt <= prev.rtt ? next : prev
}

/** Milliseconds left until `until`, by the server's clock. */
export function remainingMs(until: number, serverNow: number): number {
  return Math.max(0, until - serverNow)
}

/** Whole seconds left, as a countdown shows them: 0.2 s left is still «1». */
export function countdownSeconds(until: number, serverNow: number): number {
  return Math.ceil(remainingMs(until, serverNow) / 1000)
}

/** The part of an interval still left, 0–1: the width of a timer bar. */
export function timeLeftShare(from: number, until: number, serverNow: number): number {
  const span = until - from
  if (!(span > 0)) return 0
  return Math.min(1, Math.max(0, (until - serverNow) / span))
}

/* ---------------------------------------------------------------- closing */

/**
 * What a closed socket means.
 *
 * `gone` — the run ended and was deleted, or never was (4404): knocking again
 * would knock forever. `kicked` — the host removed this player (4403): their
 * token is dead by design. `forbidden` — the socket is not ours to hold: a
 * projector without a staff cookie (a 4403 for the host is that, not a kick),
 * or an explicit 4401. Everything else is the network: a dropped Wi-Fi, a
 * restarting server, a phone that slept — and that is retried.
 */
export type CloseVerdict = 'retry' | 'gone' | 'kicked' | 'forbidden'

export const QUIZ_CLOSE_UNAUTHORIZED = 4401

export function closeVerdict(code: number, role: 'player' | 'host'): CloseVerdict {
  if (code === QUIZ_CLOSE_GONE) return 'gone'
  if (code === QUIZ_CLOSE_KICKED) return role === 'host' ? 'forbidden' : 'kicked'
  if (code === QUIZ_CLOSE_UNAUTHORIZED) return 'forbidden'
  return 'retry'
}

/* ----------------------------------------------------------- the answer */

/**
 * What became of the player's answer to the current question.
 *
 * `sending` — written to the socket, not confirmed: it is sent again after a
 * reconnect (the server refuses a second one as `twice`, which counts as
 * taken). `taken` — the server has it. `late` — the question closed first.
 */
export interface AnswerState {
  /** The question (0-based) this belongs to; -1 — none yet. */
  question: number
  status: 'idle' | 'sending' | 'taken' | 'late'
  answer: QuizAnswer | null
  /** A refusal to put in words under the controls; the next send clears it. */
  problem: QuizRefusal | null
}

export const NO_ANSWER: AnswerState = { question: -1, status: 'idle', answer: null, problem: null }

export type AnswerEvent =
  | { t: 'view'; view: QuizView }
  | { t: 'send'; question: number; answer: QuizAnswer }
  | { t: 'accepted'; question: number }
  | { t: 'refused'; reason: QuizRefusal }

export function answerStep(state: AnswerState, event: AnswerEvent): AnswerState {
  switch (event.t) {
    case 'view': {
      const view = event.view
      if (view.phase !== 'reading' && view.phase !== 'open') return state
      const mine = view.phase === 'open' ? view.mine : null
      // A new question starts clean — whatever the last one ended as.
      if (view.index !== state.question) {
        return { question: view.index, status: mine ? 'taken' : 'idle', answer: mine, problem: null }
      }
      // The server's word wins: a reconnect's view says the answer was taken.
      if (mine) return { ...state, status: 'taken', answer: mine, problem: null }
      // No answer in the view does NOT undo `sending`: the view may have left
      // the server before our frame arrived, and the frame is sent again anyway.
      return state
    }
    case 'send':
      return { question: event.question, status: 'sending', answer: event.answer, problem: null }
    case 'accepted':
      return event.question === state.question && state.answer
        ? { ...state, status: 'taken', problem: null }
        : state
    case 'refused':
      if (state.status !== 'sending') return state
      if (event.reason === 'twice') return { ...state, status: 'taken', problem: null }
      if (event.reason === 'late' || event.reason === 'not_open') return { ...state, status: 'late', problem: event.reason }
      return { ...state, status: 'idle', problem: event.reason }
  }
}

/* ---------------------------------------------------------- the memory */

/**
 * What the phone carries from one view to the next.
 *
 * Every view is whole, but a few things on the screen are not in the current
 * one: the score during a question (only reveals and boards carry `mine`),
 * the streak before this reveal («Серия прервана» needs to know there was one)
 * and the prompts of past questions for the final history.
 */
export interface QuizMemory {
  score: number
  streak: number
  /** The streak as it stood before the latest reveal. */
  streakBefore: number
  /** The question whose reveal was last counted in. */
  revealed: number | null
  prompts: Record<number, string>
}

export const EMPTY_MEMORY: QuizMemory = { score: 0, streak: 0, streakBefore: 0, revealed: null, prompts: {} }

export function remember(memory: QuizMemory, view: QuizView): QuizMemory {
  let next = memory
  if ((view.phase === 'reading' || view.phase === 'open' || view.phase === 'reveal') && memory.prompts[view.index] !== view.question.prompt) {
    next = { ...next, prompts: { ...next.prompts, [view.index]: view.question.prompt } }
  }
  if (view.phase === 'reveal' && view.mine) {
    // The same reveal twice (a reconnect) must not shift the streak it compares to.
    const before = memory.revealed === view.index ? memory.streakBefore : memory.streak
    next = { ...next, score: view.mine.score, streak: view.mine.streak, streakBefore: before, revealed: view.index }
  } else if ((view.phase === 'board' || view.phase === 'final') && view.mine) {
    next = { ...next, score: view.mine.score, streak: view.mine.streak }
  }
  return next
}

/* ------------------------------------------------------------ the socket */

/** How often the client asks for a pong, and how long it waits for one. */
export const PING_EVERY_MS = 15_000
export const PONG_WAIT_MS = 8_000
/**
 * The wait for a pong when the phone comes back (the tab shown, the network
 * back). A socket from before a lock screen is often open only on paper, and
 * the person is looking at the question now: eight seconds of a frozen screen
 * is most of the answer time.
 */
export const WAKE_PONG_WAIT_MS = 2_500
/**
 * An answer with no `accepted` (or refusal) in this long went into a dead
 * socket: drop it and reconnect — the answer goes again on `hello`.
 */
export const ANSWER_WAIT_MS = 3_000

function parseFrame(data: unknown): QuizServerFrame | null {
  if (typeof data !== 'string') return null
  try {
    const frame = JSON.parse(data) as { t?: unknown }
    return typeof frame === 'object' && frame !== null && typeof frame.t === 'string' ? (frame as QuizServerFrame) : null
  } catch {
    return null
  }
}

export interface QuizLiveOptions {
  runId: string
  /** A player's token; `null` — the host, by the staff cookie. */
  token: string | null
  /** The player's memory from an earlier visit (prompts seen before a reload). */
  memory?: QuizMemory
}

/**
 * One socket to one run, reconnecting with jitter until told to stop.
 *
 * Construct it inside a component and `dispose()` it when the component goes;
 * every field a screen reads is a rune.
 */
export class QuizLive {
  readonly runId: string
  readonly as: 'player' | 'host'
  readonly #token: string | null

  header = $state.raw<QuizRunHeader | null>(null)
  role = $state.raw<QuizRole | null>(null)
  me = $state.raw<{ playerId: string; name: string } | null>(null)
  view = $state.raw<QuizView | null>(null)
  /** The socket is open and greeted; false while reconnecting. */
  connected = $state(false)
  /** Why the socket stopped for good; `null` — it has not. */
  stopped = $state<Exclude<CloseVerdict, 'retry'> | null>(null)
  /** Players in the run, from whichever frame said it last. */
  players = $state(0)
  answer = $state.raw<AnswerState>(NO_ANSWER)
  memory = $state.raw<QuizMemory>(EMPTY_MEMORY)
  /** The latest refusal, with when it came, so a screen can show it once. */
  refusal = $state.raw<{ reason: QuizRefusal; at: number } | null>(null)
  #skew = $state.raw<SkewSample | null>(null)

  #socket: WebSocket | null = null
  #retries = 0
  #retryTimer: ReturnType<typeof setTimeout> | undefined
  #pingTimer: ReturnType<typeof setInterval> | undefined
  #pongTimer: ReturnType<typeof setTimeout> | undefined
  /** When the pong in flight is given up on, local ms. */
  #pongDeadline = 0
  #pingSentAt = 0
  #answerTimer: ReturnType<typeof setTimeout> | undefined
  /**
   * The next clock sample replaces the kept one, whatever its round trip: set
   * by a new connection. The old estimate stays until then — nulling it made
   * every countdown jump by the whole skew for the moment of a reconnect.
   */
  #freshSkew = false
  #disposed = false

  constructor(options: QuizLiveOptions) {
    this.runId = options.runId
    this.#token = options.token
    this.as = options.token === null ? 'host' : 'player'
    if (options.memory) this.memory = options.memory
    if (typeof window !== 'undefined') {
      document.addEventListener('visibilitychange', this.#onVisible)
      window.addEventListener('online', this.#onOnline)
    }
    this.#connect()
  }

  /** `server time − local time`, ms. */
  get skew(): number {
    return this.#skew?.skew ?? 0
  }

  /** The server's clock now, as well as this phone can tell. */
  serverNow(): number {
    return Date.now() + this.skew
  }

  /** Send a frame; false — the socket is not open (it is not queued). */
  send(frame: QuizClientFrame): boolean {
    const socket = this.#socket
    if (socket?.readyState !== WebSocket.OPEN) return false
    socket.send(JSON.stringify(frame))
    return true
  }

  /** The player's answer: remembered until the server takes or refuses it. */
  submit(question: number, answer: QuizAnswer): void {
    this.answer = answerStep(this.answer, { t: 'send', question, answer })
    this.#sendAnswer(question, answer)
  }

  /**
   * Send an answer and watch for its receipt. Not over a socket that is not
   * open: the answer waits for `hello` then, and a connecting socket is not
   * cut for being slow to connect.
   */
  #sendAnswer(question: number, answer: QuizAnswer): void {
    clearTimeout(this.#answerTimer)
    this.#answerTimer = undefined
    const socket = this.#socket
    if (!socket || !this.send({ t: 'answer', question, answer })) return
    this.#answerTimer = setTimeout(() => {
      this.#answerTimer = undefined
      if (this.answer.status !== 'sending' || this.answer.question !== question) return
      // Closing hands the rest to onclose: reconnect, and `hello` sends it again.
      if (this.#socket === socket) socket.close()
    }, ANSWER_WAIT_MS)
  }

  dispose(): void {
    this.#disposed = true
    clearTimeout(this.#retryTimer)
    clearTimeout(this.#answerTimer)
    this.#stopHeartbeat()
    if (typeof window !== 'undefined') {
      document.removeEventListener('visibilitychange', this.#onVisible)
      window.removeEventListener('online', this.#onOnline)
    }
    const socket = this.#socket
    this.#socket = null
    if (socket) {
      socket.onopen = socket.onmessage = socket.onclose = socket.onerror = null
      socket.close()
    }
  }

  #connect(): void {
    if (this.#disposed || this.stopped) return
    clearTimeout(this.#retryTimer)
    this.#retryTimer = undefined
    const url = quizSocketUrl(this.runId, this.#token === null ? { host: true } : { token: this.#token })
    let socket: WebSocket
    try {
      socket = new WebSocket(url)
    } catch {
      this.#schedule()
      return
    }
    this.#socket = socket
    // A new connection is a new network: the old round trips say nothing about
    // it, so its first sample replaces the old estimate — but only once there is
    // one; until then the countdowns keep the old.
    this.#freshSkew = true
    socket.onopen = () => this.#startHeartbeat()
    socket.onmessage = (event) => {
      const frame = parseFrame(event.data)
      if (frame) this.#onFrame(frame, Date.now())
    }
    socket.onclose = (event) => {
      if (this.#socket !== socket) return
      this.#socket = null
      this.connected = false
      this.#stopHeartbeat()
      clearTimeout(this.#answerTimer)
      this.#answerTimer = undefined
      const verdict = this.stopped ?? closeVerdict(event.code, this.as)
      if (verdict !== 'retry') {
        this.stopped = verdict
        return
      }
      this.#schedule()
    }
  }

  #schedule(): void {
    if (this.#disposed || this.stopped || this.#retryTimer !== undefined) return
    // The jitter is load-bearing: a hall's Wi-Fi drops thirty phones at once
    // (lib/controls.ts · reconnectDelay).
    const delay = reconnectDelay(this.#retries)
    this.#retries += 1
    this.#retryTimer = setTimeout(() => {
      this.#retryTimer = undefined
      this.#connect()
    }, delay)
  }

  /** Coming back to the tab or to the network: knock now, not at the end of the backoff. */
  #knockNow(): void {
    if (this.#disposed || this.stopped) return
    const socket = this.#socket
    if (socket === null) {
      this.#connect()
      return
    }
    // A phone that slept may hold a socket that is open only on paper: ask,
    // and do not wait long for the answer.
    if (socket.readyState === WebSocket.OPEN) this.#ping(WAKE_PONG_WAIT_MS)
  }

  #onVisible = (): void => {
    if (document.visibilityState === 'visible') this.#knockNow()
  }

  #onOnline = (): void => this.#knockNow()

  #startHeartbeat(): void {
    this.#stopHeartbeat()
    this.#pingTimer = setInterval(() => this.#ping(), PING_EVERY_MS)
  }

  #stopHeartbeat(): void {
    clearInterval(this.#pingTimer)
    clearTimeout(this.#pongTimer)
    this.#pingTimer = undefined
    this.#pongTimer = undefined
  }

  #ping(waitMs = PONG_WAIT_MS): void {
    const socket = this.#socket
    if (socket?.readyState !== WebSocket.OPEN) return
    const now = Date.now()
    if (this.#pongTimer !== undefined) {
      // A ping is already out: wait for its pong no longer than this caller can.
      if (now + waitMs >= this.#pongDeadline) return
      clearTimeout(this.#pongTimer)
    } else {
      this.#pingSentAt = now
      socket.send(JSON.stringify({ t: 'ping' } satisfies QuizClientFrame))
    }
    // No pong in time: the socket is dead without knowing it. Closing it
    // hands the rest to onclose, which reconnects.
    this.#pongDeadline = now + waitMs
    this.#pongTimer = setTimeout(() => {
      this.#pongTimer = undefined
      if (this.#socket === socket) socket.close()
    }, waitMs)
  }

  #sample(serverNow: number, receivedAt: number, rtt: number): void {
    if (!Number.isFinite(serverNow)) return
    this.#skew = betterSkew(this.#skew, { skew: clockSkew(serverNow, receivedAt, rtt), rtt }, this.#freshSkew)
    this.#freshSkew = false
  }

  #onFrame(frame: QuizServerFrame, receivedAt: number): void {
    switch (frame.t) {
      case 'hello':
        this.#sample(frame.now, receivedAt, Number.POSITIVE_INFINITY)
        this.header = frame.run
        this.role = frame.role
        this.me = frame.me
        this.connected = true
        this.#retries = 0
        // An answer the last socket took to its grave goes again; a second
        // copy is refused as `twice`, which counts as taken.
        if (this.answer.status === 'sending' && this.answer.answer) {
          this.#sendAnswer(this.answer.question, this.answer.answer)
        }
        // And measure this connection's clock at once, not in fifteen seconds.
        this.#ping()
        return
      case 'view': {
        this.#sample(frame.now, receivedAt, Number.POSITIVE_INFINITY)
        const view = frame.view
        this.view = view
        if (view.phase === 'lobby' || view.phase === 'open') this.players = view.players
        else if (view.phase === 'reveal') this.players = view.distribution.players
        this.answer = answerStep(this.answer, { t: 'view', view })
        this.memory = remember(this.memory, view)
        return
      }
      case 'count': {
        this.players = frame.players
        const view = this.view
        if (view?.phase === 'open') this.view = { ...view, answered: frame.answered, players: frame.players }
        return
      }
      case 'lobby': {
        this.players = frame.players
        if (this.header && this.header.locked !== frame.locked) this.header = { ...this.header, locked: frame.locked }
        const view = this.view
        if (view?.phase === 'lobby') this.view = { phase: 'lobby', players: frame.players, names: frame.names ?? view.names }
        return
      }
      case 'accepted':
        clearTimeout(this.#answerTimer)
        this.#answerTimer = undefined
        this.answer = answerStep(this.answer, { t: 'accepted', question: frame.question })
        return
      case 'refused':
        clearTimeout(this.#answerTimer)
        this.#answerTimer = undefined
        this.answer = answerStep(this.answer, { t: 'refused', reason: frame.reason })
        this.refusal = { reason: frame.reason, at: receivedAt }
        if (frame.reason === 'kicked') this.stopped = 'kicked'
        else if (frame.reason === 'not_player' || frame.reason === 'not_host') this.stopped = 'forbidden'
        if (this.stopped) this.#socket?.close()
        return
      case 'kicked':
        // The server closes with 4403 right after; not waiting for it keeps a
        // half-closed socket from knocking again in between.
        this.stopped = 'kicked'
        this.#socket?.close()
        return
      case 'pong':
        clearTimeout(this.#pongTimer)
        this.#pongTimer = undefined
        this.#sample(frame.now, receivedAt, Math.max(0, receivedAt - this.#pingSentAt))
        return
    }
  }
}

/**
 * The server's clock as a rune, ticking while `active()` holds.
 *
 * requestAnimationFrame rather than an interval: it stops by itself when the
 * phone locks or the tab hides, and a countdown nobody sees costs nothing.
 * `everyMs` thins the frames out — a phone redraws its timer bar four or five
 * times a second, the projector's ring more often. Call it during a
 * component's setup: it owns an effect.
 */
export function serverClock(
  live: { serverNow(): number },
  active: () => boolean,
  everyMs = 200,
): { readonly now: number } {
  let now = $state(live.serverNow())
  $effect(() => {
    if (!active()) return
    // Untracked: the clock reads the skew rune, and a better estimate must not
    // restart the animation loop.
    now = untrack(() => live.serverNow())
    let last = performance.now()
    let frame = 0
    const step = (at: number) => {
      if (at - last >= everyMs) {
        last = at
        now = live.serverNow()
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  })
  return {
    get now() {
      return now
    },
  }
}
