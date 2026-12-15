/**
 * A run being played: its phases, its one timer, and the views its sockets
 * get (docs/architecture/quizzes.md §3, §5).
 *
 * THE SERVER OWNS TIME. A question opens and closes by this process's clock,
 * an answer's time is the receipt minus the opening (clamped to the limit),
 * and a phone's clock is never asked: it only gets `now` in every view, to
 * count down from the server's `opensAt` and `closesAt`. An answer is taken
 * until `closesAt` + ANSWER_GRACE_MS, so the one sent in the last tenth of a
 * second over a slow phone network still counts; the reveal waits for that
 * grace, not for the bare deadline.
 *
 * EVERY MOVE IS WRITTEN BEFORE IT IS TOLD. The phase, the question number
 * and the two moments go to quiz_runs (store.ts · writePhase) and only then
 * to the sockets, so a restart finds the run where the hall saw it: a
 * reading pause or an open question with time left goes on, an open question
 * whose time ran out meanwhile is revealed (resume). One timer per run holds
 * the next automatic step; nothing else is scheduled but the throttled
 * counters.
 *
 * WHOLE VIEWS, EACH SOCKET ITS OWN. A change of phase sends every socket its
 * view of the phase rather than a delta: thirty to a few hundred sockets and
 * a handful of changes per question, and a whole view is what a reconnecting
 * phone needs anyway. The host's views carry the names and the projector's
 * option order; a player's carry their own shuffle and their own outcome; no
 * view of a question still being asked carries its key (tally.ts ·
 * publicQuestion). What every view of one state shares — the standings, the
 * distribution — is computed once per state (snapshotOf) and dropped on the
 * next change.
 *
 * IN MEMORY: what the DATABASE ALREADY HOLDS, nothing more. A run's state is
 * loaded on first use (liveOf) and every write goes to the tables first, so
 * the memory can be dropped at any moment (forgetLiveQuizzes) and rebuilt
 * from them — which is exactly what a restart does.
 *
 * The clock is injectable (useQuizClock): the tests move time by hand
 * instead of sleeping through a twenty-second question.
 */
import { WebSocket } from 'ws'
import { config } from '../config.js'
import {
  QUIZ_LIMITS,
  playerNameKey,
  readAnswer,
  readPlayerName,
  scoreAnswer,
} from '@shared/quizzes'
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
import type { QuizJoinRefusal, QuizJoined } from '@shared/quizzes-api'
import {
  addPlayer,
  answersOf,
  getRun,
  insertAnswer,
  kickPlayer,
  liveRuns,
  newPlayerToken,
  playerByToken,
  playersOf,
  writeEnded,
  writeLocked,
  writePhase,
  type PhaseWrite,
  type StoredAnswer,
  type StoredPlayer,
  type StoredRun,
} from './store.js'
import {
  boardRows,
  bookOf,
  distributionOf,
  factsOf,
  fastestOf,
  historyOf,
  keyOf,
  mineOf,
  noteAnswer,
  publicQuestion,
  standingsThrough,
  type AnswerBook,
  type Standings,
  type Viewer,
} from './tally.js'

/* ------------------------------------------------------------------ clock */

export interface QuizClock {
  now(): number
  /** Call `fn` at the moment `at` (ms since the epoch); the returned function cancels it. */
  at(at: number, fn: () => void): () => void
}

const realClock: QuizClock = {
  now: () => Date.now(),
  at(at, fn) {
    const timer = setTimeout(fn, Math.max(0, at - Date.now()))
    timer.unref?.()
    return () => clearTimeout(timer)
  },
}

let clock: QuizClock = realClock

/** Tests: a clock of their own; null — the real one again. */
export function useQuizClock(next: QuizClock | null): void {
  clock = next ?? realClock
}

export function quizNow(): number {
  return clock.now()
}

/* -------------------------------------------------------------- constants */

/** An answer is taken this long after `closesAt`: the network's share, not the player's. */
export const ANSWER_GRACE_MS = 300
/** `count` and `lobby` frames: at most four a second per run, the last one always sent. */
const FRAME_EVERY_MS = 250
/** The board after a question shows the top five; the final, the top ten (the podium is its first three). */
const BOARD_ROWS = 5
const FINAL_ROWS = 10
/** The host's sockets of one run: projectors, a second laptop, a teacher's phone. */
export const HOST_SOCKETS = 20
/** A phone that reconnects before its old socket is known dead holds two for a while; more is a loop. */
const SOCKETS_PER_PLAYER = 3
/**
 * The players' sockets of one run: one each for the most players a run
 * holds, and room for phones whose old socket is not known dead yet. A full
 * hall never shuts the host out: the two are counted apart (socketRoom).
 */
export const PLAYER_SOCKETS = QUIZ_LIMITS.players + 200
/** A client frame per 50 ms on average is far beyond any hand; more is ignored. */
const FRAMES_PER_SECOND = 20
/** The heartbeat of the other sockets (control.ts, collab/index.ts): a ping a 25 s, dropped on the second silence. */
const PING_INTERVAL_MS = 25_000
const MAX_MISSED_PONGS = 2
/** A socket this far behind on reading is a dead phone, not a slow one. */
const MAX_BUFFERED = 1024 * 1024

/* ------------------------------------------------------------------ state */

interface QuizSocket {
  ws: WebSocket
  role: QuizRole
  playerId: string | null
  missed: number
  windowAt: number
  frames: number
  warned: boolean
}

/** What every view of one state shares, computed once per state. */
interface Snapshot {
  active: StoredPlayer[]
  activeIds: Set<string>
  /** Active players who answered the current question. */
  answered: number
  standings: Standings | null
  before: Standings | null
  distribution: ReturnType<typeof distributionOf> | null
  facts: ReturnType<typeof factsOf> | null
  /** The board's fastest fully right answer to the question just played. */
  fastest: ReturnType<typeof fastestOf>
}

interface Live {
  run: StoredRun
  /** Every player of the run, removed ones too (their answers stay). */
  players: Map<string, StoredPlayer>
  book: AnswerBook
  sockets: Set<QuizSocket>
  timer: (() => void) | null
  countTimer: (() => void) | null
  lastCountAt: number
  lobbyTimer: (() => void) | null
  lastLobbyAt: number
  pingTimer: NodeJS.Timeout | null
  snapshot: Snapshot | null
}

const lives = new Map<string, Live>()

/** The run's live state, loaded from the tables on first use; null — no such run. */
function liveOf(runId: string): Live | null {
  const known = lives.get(runId)
  if (known) return known
  const run = getRun(runId)
  if (!run) return null
  const live: Live = {
    run,
    players: new Map(playersOf(runId).map((player) => [player.id, player])),
    book: bookOf(answersOf(runId)),
    sockets: new Set(),
    timer: null,
    countTimer: null,
    lastCountAt: 0,
    lobbyTimer: null,
    lastLobbyAt: 0,
    pingTimer: null,
    snapshot: null,
  }
  lives.set(runId, live)
  resume(live)
  return live
}

/**
 * After a load — at boot, or the first socket after one — the run's next
 * automatic step is scheduled again from what the table says: a reading
 * pause opens at its moment (or now, if that passed), an open question is
 * revealed at its deadline (or now, if that passed, or if everyone had
 * answered before the process went down).
 */
function resume(live: Live): void {
  const run = live.run
  if (run.endedAt !== null) return
  const now = clock.now()
  if (run.phase === 'reading') {
    scheduleAt(live, run.opensAt ?? now, () => openCurrent(live))
  } else if (run.phase === 'open') {
    if (everyoneAnswered(live)) reveal(live)
    else scheduleAt(live, (run.closesAt ?? now) + ANSWER_GRACE_MS, () => reveal(live))
  }
}

function scheduleAt(live: Live, at: number, fn: () => void): void {
  live.timer?.()
  live.timer = null
  if (at <= clock.now()) {
    fn()
    return
  }
  live.timer = clock.at(at, () => {
    live.timer = null
    fn()
  })
}

function cancelTimers(live: Live): void {
  live.timer?.()
  live.countTimer?.()
  live.lobbyTimer?.()
  live.timer = live.countTimer = live.lobbyTimer = null
}

function stopPing(live: Live): void {
  if (live.pingTimer) clearInterval(live.pingTimer)
  live.pingTimer = null
}

function unload(live: Live): void {
  cancelTimers(live)
  stopPing(live)
  if (lives.get(live.run.id) === live) lives.delete(live.run.id)
}

/* ---------------------------------------------------------------- players */

const activePlayers = (live: Live): StoredPlayer[] => [...live.players.values()].filter((player) => player.kickedAt === null)

function everyoneAnswered(live: Live): boolean {
  const active = activePlayers(live)
  if (active.length === 0) return false
  const at = live.book.get(live.run.current)
  return active.every((player) => at?.has(player.id))
}

export type JoinOutcome = QuizJoined | { refusal: QuizJoinRefusal }

/**
 * A player joins by name (routes/quizzes.ts · POST /api/q/:pin/join). Any
 * phase, until the host locks the run; a late player starts from 0. The
 * token is handed back once and kept only as its hash.
 *
 * `previous` is the token of an earlier seat in this run the phone kept: a
 * removed player's is refused (`removed`), so the host's «убрать» is not
 * undone by typing the name again. A seat still in play is no reason to
 * refuse — the phone rejoins through it anyway. Clearing the browser gets
 * round this; «Закрыть вход» is the real lock (docs/architecture/quizzes.md §3).
 */
export function joinRun(runId: string, rawName: unknown, address: string | null, previous: unknown = null): JoinOutcome {
  const live = liveOf(runId)
  if (!live) return { refusal: 'no_run' }
  if (live.run.endedAt !== null) return { refusal: 'ended' }
  if (typeof previous === 'string' && previous.length > 0 && previous.length <= 128) {
    const before = playerByToken(runId, previous)
    if (before && before.kickedAt !== null) return { refusal: 'removed' }
  }
  if (live.run.locked) return { refusal: 'locked' }
  const name = readPlayerName(rawName)
  const nameKey = name ? playerNameKey(name) : ''
  if (!name || !nameKey) return { refusal: 'name_bad' }
  const token = newPlayerToken()
  const added = addPlayer(runId, { name, nameKey, token, address }, clock.now())
  if (added === 'taken') return { refusal: 'name_taken' }
  if (added === 'full') return { refusal: 'full' }
  live.players.set(added.id, added)
  live.snapshot = null
  scheduleLobby(live)
  return { runId, playerId: added.id, token, name: added.name }
}

/* ----------------------------------------------------------------- moves */

/**
 * Write a move, then tell every socket. False — the run ended or vanished
 * under it (a sweep, a delete from another tab): the sockets are told what
 * is true instead.
 */
function move(live: Live, next: PhaseWrite): boolean {
  if (!writePhase(live.run.id, next)) {
    const fresh = getRun(live.run.id)
    if (!fresh) gone(live)
    else {
      live.run = fresh
      live.snapshot = null
      cancelTimers(live)
      broadcastViews(live)
    }
    return false
  }
  live.run = { ...live.run, ...next }
  // The step the old phase waited for is not this phase's; the caller schedules the new one.
  live.timer?.()
  live.countTimer?.()
  live.timer = live.countTimer = null
  live.snapshot = null
  broadcastViews(live)
  return true
}

function enterQuestion(live: Live, index: number): void {
  const question = live.run.questions[index]
  if (!question) return end(live)
  const now = clock.now()
  if (question.reading > 0) {
    const opensAt = now + question.reading * 1000
    const planned = { phase: 'reading' as const, current: index, phaseAt: now, opensAt, closesAt: opensAt + question.timeLimit * 1000 }
    if (move(live, planned)) scheduleAt(live, opensAt, () => openCurrent(live))
  } else {
    openAt(live, index, now)
  }
}

/** The reading pause is over: the options appear and the clock starts — now, not at the planned moment a late timer missed. */
function openCurrent(live: Live): void {
  if (live.run.phase !== 'reading' || live.run.endedAt !== null) return
  openAt(live, live.run.current, clock.now())
}

function openAt(live: Live, index: number, now: number): void {
  const question = live.run.questions[index]
  const closesAt = now + question.timeLimit * 1000
  if (move(live, { phase: 'open', current: index, phaseAt: now, opensAt: now, closesAt })) {
    scheduleAt(live, closesAt + ANSWER_GRACE_MS, () => reveal(live))
  }
}

/** Close the open question and show its answer: by time, by everyone having answered, or by the host. */
function reveal(live: Live): void {
  const run = live.run
  if (run.phase !== 'open' || run.endedAt !== null) return
  const now = clock.now()
  move(live, {
    phase: 'reveal',
    current: run.current,
    phaseAt: now,
    opensAt: run.opensAt,
    closesAt: Math.min(run.closesAt ?? now, now),
  })
}

/** The host's «next» (space on the projector): whatever comes after this phase. */
function next(live: Live): void {
  const run = live.run
  const now = clock.now()
  const last = run.current >= run.questions.length - 1
  switch (run.phase) {
    case 'lobby':
      return enterQuestion(live, 0)
    case 'reading':
      return openAt(live, run.current, now)
    case 'open':
      return reveal(live)
    case 'reveal':
      if (last || run.settings.board === 'every') {
        move(live, { phase: 'board', current: run.current, phaseAt: now, opensAt: null, closesAt: null })
        return
      }
      return enterQuestion(live, run.current + 1)
    case 'board':
      return last ? end(live) : enterQuestion(live, run.current + 1)
    case 'final':
      return
  }
}

/** End the run in whatever phase: the final view, the PIN released, the results kept. */
function end(live: Live): void {
  if (live.run.endedAt !== null) return
  const now = clock.now()
  cancelTimers(live)
  /*
   * Ended in a reading pause, the question on the screen was never open: the
   * last one asked is the one before, so the final's history, streaks and
   * facts do not count it as everyone's wrong answer.
   */
  const current = live.run.phase === 'reading' ? live.run.current - 1 : live.run.current
  if (!writeEnded(live.run.id, now, current)) {
    const fresh = getRun(live.run.id)
    if (!fresh) return gone(live)
    live.run = fresh
  } else {
    live.run = { ...live.run, phase: 'final', pin: null, current, phaseAt: now, endedAt: now, opensAt: null, closesAt: null }
  }
  live.snapshot = null
  broadcastViews(live)
  if (live.sockets.size === 0) unload(live)
}

function setLocked(live: Live, on: boolean): void {
  if (live.run.endedAt !== null || live.run.locked === on) return
  if (!writeLocked(live.run.id, on)) return
  live.run = { ...live.run, locked: on }
  // The host's button waits for this: no throttle.
  sendLobby(live)
}

/**
 * Remove a player: their answers stay in the results, their sockets are
 * told and closed, their token opens nothing again, and their name is free
 * for another device (store.ts · kickPlayer).
 */
function kick(live: Live, playerId: string): void {
  const player = live.players.get(playerId)
  if (!player || player.kickedAt !== null) return
  const now = clock.now()
  if (!kickPlayer(live.run.id, playerId, now)) return
  live.players.set(playerId, { ...player, kickedAt: now })
  live.snapshot = null
  for (const sock of [...live.sockets]) {
    if (sock.playerId !== playerId) continue
    send(sock, { t: 'kicked' })
    closeSocket(sock, QUIZ_CLOSE_KICKED)
    live.sockets.delete(sock)
  }
  scheduleLobby(live)
  // The one still missing may have been the removed player.
  if (live.run.phase === 'open' && everyoneAnswered(live)) return reveal(live)
  // A board or a reveal on the screens names the removed player until it is drawn again.
  if (live.run.phase === 'reveal' || live.run.phase === 'board' || live.run.phase === 'final') broadcastViews(live)
  if (live.run.phase === 'open') scheduleCount(live)
}

/* ---------------------------------------------------------------- answers */

function onAnswer(live: Live, sock: QuizSocket, frame: { question?: unknown; answer?: unknown }): void {
  const now = clock.now()
  const run = live.run
  const playerId = sock.playerId!
  const player = live.players.get(playerId)
  if (!player || player.kickedAt !== null) return refuse(sock, 'kicked')
  if (typeof frame.question !== 'number' || !Number.isInteger(frame.question)) return refuse(sock, 'bad_answer')
  if (frame.question !== run.current) return refuse(sock, frame.question < run.current ? 'late' : 'not_open')
  if (run.phase === 'reveal' || run.phase === 'board' || run.phase === 'final') return refuse(sock, 'late')
  if (run.phase !== 'open' || run.opensAt === null || run.closesAt === null || now < run.opensAt) return refuse(sock, 'not_open')
  // The timer may not have fired yet: the deadline is the clock's, not the timer's.
  if (now > run.closesAt + ANSWER_GRACE_MS) return refuse(sock, 'late')
  const question = run.questions[run.current]
  const answer = readAnswer(question, frame.answer)
  if (!answer) return refuse(sock, 'bad_answer')
  if (live.book.get(run.current)?.has(playerId)) return refuse(sock, 'twice')
  const limitMs = question.timeLimit * 1000
  const timeMs = Math.min(Math.max(now - run.opensAt, 0), limitMs)
  const score = scoreAnswer(question, answer, timeMs)
  const stored: StoredAnswer = {
    question: run.current,
    playerId,
    answer,
    correct: score.correct,
    share: score.share,
    points: score.points,
    timeMs,
    answeredAt: now,
  }
  if (!insertAnswer(run.id, stored)) return refuse(sock, 'twice')
  noteAnswer(live.book, stored)
  live.snapshot = null
  send(sock, { t: 'accepted', question: run.current })
  if (everyoneAnswered(live)) return reveal(live)
  scheduleCount(live)
}

/* ------------------------------------------------------------------ views */

function snapshotOf(live: Live): Snapshot {
  if (live.snapshot) return live.snapshot
  const run = live.run
  const active = activePlayers(live)
  const activeIds = new Set(active.map((player) => player.id))
  const at = live.book.get(run.current)
  let answered = 0
  if (at) for (const id of at.keys()) if (activeIds.has(id)) answered += 1
  const ranks = run.phase === 'reveal' || run.phase === 'board' || run.phase === 'final'
  const boards = run.phase === 'board' || run.phase === 'final'
  const question = run.questions[run.current]
  const snapshot: Snapshot = {
    active,
    activeIds,
    answered,
    standings: ranks ? standingsThrough(run.questions, active, live.book, run.current) : null,
    before: boards && run.current >= 1 ? standingsThrough(run.questions, active, live.book, run.current - 1) : null,
    distribution:
      run.phase === 'reveal' && question
        ? distributionOf(question, [...(at?.values() ?? [])].filter((answer) => activeIds.has(answer.playerId)), active.length)
        : null,
    facts:
      run.phase === 'final'
        ? factsOf(run.questions, live.book, (id) => activeIds.has(id), active.length, run.current, run.endedAt === null ? null : run.endedAt - run.startedAt)
        : null,
    fastest:
      run.phase === 'board' && run.current >= 0
        ? fastestOf(live.book, run.current, (id) => (activeIds.has(id) ? (live.players.get(id) ?? null) : null))
        : null,
  }
  live.snapshot = snapshot
  return snapshot
}

function viewerOf(sock: QuizSocket): Viewer {
  return sock.role === 'host' ? { host: true, playerId: null } : { host: false, playerId: sock.playerId! }
}

function viewFor(live: Live, snap: Snapshot, sock: QuizSocket): QuizView {
  const run = live.run
  const viewer = viewerOf(sock)
  const question = run.questions[run.current]
  const index = run.current
  switch (run.phase) {
    case 'lobby':
      return {
        phase: 'lobby',
        players: snap.active.length,
        names: viewer.host ? snap.active.map((player) => ({ id: player.id, name: player.name })) : null,
      }
    case 'reading':
      return { phase: 'reading', index, question: publicQuestion(question, viewer, run.settings, false), opensAt: run.opensAt ?? 0 }
    case 'open':
      return {
        phase: 'open',
        index,
        question: publicQuestion(question, viewer, run.settings),
        opensAt: run.opensAt ?? 0,
        closesAt: run.closesAt ?? 0,
        answered: snap.answered,
        players: snap.active.length,
        mine: viewer.host ? null : (live.book.get(index)?.get(viewer.playerId)?.answer ?? null),
      }
    case 'reveal':
      return {
        phase: 'reveal',
        index,
        question: publicQuestion(question, viewer, run.settings),
        key: keyOf(question),
        distribution: snap.distribution!,
        explanation: question.explanation,
        mine: viewer.host ? null : mineOf(run.questions, live.book, snap.standings!, viewer.playerId, index),
      }
    case 'board':
      return {
        phase: 'board',
        index,
        rows: boardRows(snap.standings!, snap.before, BOARD_ROWS),
        mine: viewer.host ? null : mineOf(run.questions, live.book, snap.standings!, viewer.playerId, index),
        fastest: snap.fastest,
      }
    case 'final': {
      const standings = snap.standings!
      const mine = viewer.host ? null : mineOf(run.questions, live.book, standings, viewer.playerId, index)
      const row = viewer.host ? undefined : standings.byId.get(viewer.playerId)
      return {
        phase: 'final',
        rows: boardRows(standings, snap.before, FINAL_ROWS),
        facts: snap.facts!,
        mine:
          mine && row
            ? {
                ...mine,
                right: row.right,
                answered: row.answered,
                averageMs: row.answered > 0 ? Math.round(row.answeredMs / row.answered) : null,
                scored: run.questions.slice(0, Math.min(index, run.questions.length - 1) + 1).filter((q) => q.kind !== 'poll').length,
              }
            : null,
        history: viewer.host ? null : historyOf(run.questions, live.book, viewer.playerId, index),
      }
    }
  }
}

function headerOf(live: Live): QuizRunHeader {
  const run = live.run
  return {
    runId: run.id,
    quizId: run.quizId,
    title: run.title,
    pin: run.pin,
    joinUrl: `${config.publicUrl.replace(/\/+$/, '')}/q`,
    total: run.questions.length,
    locked: run.locked,
    board: run.settings.board,
  }
}

/* ------------------------------------------------------------------ frames */

function send(sock: QuizSocket, frame: QuizServerFrame): void {
  const ws = sock.ws
  if (ws.readyState !== WebSocket.OPEN) return
  if (ws.bufferedAmount > MAX_BUFFERED) {
    ws.terminate()
    return
  }
  try {
    ws.send(JSON.stringify(frame))
  } catch {
    ws.terminate()
  }
}

function refuse(sock: QuizSocket, reason: QuizRefusal): void {
  send(sock, { t: 'refused', reason })
}

function closeSocket(sock: QuizSocket, code: number): void {
  try {
    sock.ws.close(code)
  } catch {
    sock.ws.terminate()
  }
}

function broadcastViews(live: Live): void {
  if (live.sockets.size === 0) return
  const snap = snapshotOf(live)
  const now = clock.now()
  for (const sock of live.sockets) send(sock, { t: 'view', now, view: viewFor(live, snap, sock) })
}

function sendCount(live: Live): void {
  live.lastCountAt = clock.now()
  if (live.run.phase !== 'open') return
  const snap = snapshotOf(live)
  const frame: QuizServerFrame = { t: 'count', answered: snap.answered, players: snap.active.length }
  for (const sock of live.sockets) send(sock, frame)
}

/** At most four `count` frames a second, the last one always sent: the counter ends on the true number. */
function scheduleCount(live: Live): void {
  if (live.countTimer) return
  const now = clock.now()
  const at = live.lastCountAt + FRAME_EVERY_MS
  if (at <= now) return sendCount(live)
  live.countTimer = clock.at(at, () => {
    live.countTimer = null
    sendCount(live)
  })
}

function sendLobby(live: Live): void {
  live.lobbyTimer?.()
  live.lobbyTimer = null
  live.lastLobbyAt = clock.now()
  const active = activePlayers(live)
  const names = active.map((player) => ({ id: player.id, name: player.name }))
  const forHost: QuizServerFrame = { t: 'lobby', players: active.length, names, locked: live.run.locked }
  const forPlayer: QuizServerFrame = { t: 'lobby', players: active.length, names: null, locked: live.run.locked }
  for (const sock of live.sockets) send(sock, sock.role === 'host' ? forHost : forPlayer)
}

/** A hall joining in the same ten seconds is a few `lobby` frames, not one per player. */
function scheduleLobby(live: Live): void {
  if (live.lobbyTimer) return
  const now = clock.now()
  const at = live.lastLobbyAt + FRAME_EVERY_MS
  if (at <= now) return sendLobby(live)
  live.lobbyTimer = clock.at(at, () => {
    live.lobbyTimer = null
    sendLobby(live)
  })
}

/* ---------------------------------------------------------------- sockets */

function startPing(live: Live): void {
  if (live.pingTimer) return
  live.pingTimer = setInterval(() => {
    for (const sock of [...live.sockets]) {
      if (sock.missed >= MAX_MISSED_PONGS) {
        sock.ws.terminate()
        continue
      }
      sock.missed += 1
      try {
        sock.ws.ping()
      } catch {
        sock.ws.terminate()
      }
    }
  }, PING_INTERVAL_MS)
  live.pingTimer.unref?.()
}

let caps: Record<QuizRole, number> = { host: HOST_SOCKETS, player: PLAYER_SOCKETS }

/** Tests: smaller caps than a real hall's, so a test can fill them; null — the real ones again. */
export function useQuizSocketCaps(next: Partial<Record<QuizRole, number>> | null): void {
  caps = { host: next?.host ?? HOST_SOCKETS, player: next?.player ?? PLAYER_SOCKETS }
}

/**
 * Whether one more socket of `role` fits in the run: asked by the door
 * before the upgrade (socket.ts). Hosts and players are counted apart, so a
 * hall that fills its share never keeps the projector out.
 */
export function socketRoom(runId: string, role: QuizRole): boolean {
  const live = lives.get(runId)
  if (!live) return true
  let held = 0
  for (const sock of live.sockets) if (sock.role === role) held += 1
  return held < caps[role]
}

/** The run in memory, if it is loaded: the doors read it rather than the frozen questions again (socket.ts, routes/quizzes.ts). */
export function loadedRun(runId: string): StoredRun | null {
  return lives.get(runId)?.run ?? null
}

function onFrame(live: Live, sock: QuizSocket, data: unknown, isBinary: boolean): void {
  if (isBinary) return
  const wall = Date.now()
  if (wall - sock.windowAt >= 1000) {
    sock.windowAt = wall
    sock.frames = 0
    sock.warned = false
  }
  sock.frames += 1
  if (sock.frames > FRAMES_PER_SECOND) {
    if (!sock.warned) refuse(sock, 'too_fast')
    sock.warned = true
    return
  }
  let frame: Partial<QuizClientFrame> & Record<string, unknown>
  try {
    frame = JSON.parse(String(data))
  } catch {
    return
  }
  if (typeof frame !== 'object' || frame === null || typeof frame.t !== 'string') return
  // The run may have been deleted and loaded anew since this socket came: act on the one in the map.
  const current = lives.get(live.run.id)
  if (current !== live) return
  switch (frame.t) {
    case 'ping':
      return send(sock, { t: 'pong', now: clock.now() })
    case 'answer':
      if (sock.role !== 'player') return refuse(sock, 'not_player')
      return onAnswer(live, sock, frame)
    case 'start':
    case 'next':
    case 'close':
    case 'end':
    case 'lock':
    case 'kick':
      if (sock.role !== 'host') return refuse(sock, 'not_host')
      return onHost(live, sock, frame)
    default:
      // An unknown frame is a newer client or noise: neither is answered.
      return
  }
}

/**
 * Whether the host's `next` was pressed on the screen the run still shows.
 * Its `from` names the phase and question it saw; the server may have moved
 * on meanwhile — everyone answered and the reveal came by itself — and a
 * `next` meant for the open question would then skip the reveal nobody saw.
 * A `next` without `from` is an older page's: taken as it was before.
 */
function nextIsFresh(live: Live, from: unknown): boolean {
  // No `from` is no proof of what the host saw: every projector page of this
  // release sends one, so a bare `next` is a stale or foreign frame.
  if (typeof from !== 'object' || from === null) return false
  const { phase, index } = from as { phase?: unknown; index?: unknown }
  const run = live.run
  const shown = run.phase === 'lobby' || run.phase === 'final' ? null : run.current
  return phase === run.phase && index === shown
}

function onHost(live: Live, sock: QuizSocket, frame: Record<string, unknown>): void {
  if (live.run.endedAt !== null) return
  switch (frame.t) {
    case 'start':
      if (live.run.phase === 'lobby') enterQuestion(live, 0)
      return
    case 'next':
      // A stale press does nothing; that screen gets the view it missed, the others have it already.
      if (!nextIsFresh(live, frame.from)) return send(sock, { t: 'view', now: clock.now(), view: viewFor(live, snapshotOf(live), sock) })
      return next(live)
    case 'close':
      if (live.run.phase === 'open') reveal(live)
      return
    case 'end':
      return end(live)
    case 'lock':
      if (typeof frame.on === 'boolean') setLocked(live, frame.on)
      return
    case 'kick':
      if (typeof frame.player === 'string') kick(live, frame.player)
      return
  }
}

function detach(live: Live, sock: QuizSocket): void {
  live.sockets.delete(sock)
  if (live.sockets.size > 0) return
  stopPing(live)
  // An ended run is memory for its last viewers only; a live one keeps its timer.
  if (live.run.endedAt !== null) unload(live)
}

/**
 * A socket the door let in (socket.ts): the host's, or a player's who is
 * not removed. The first frame is `hello`, the second its view.
 */
export function attachSocket(ws: WebSocket, runId: string, who: { role: 'host' } | { role: 'player'; playerId: string }): void {
  const live = liveOf(runId)
  if (!live) {
    ws.close(QUIZ_CLOSE_GONE)
    return
  }
  const playerId = who.role === 'player' ? who.playerId : null
  const player = playerId ? live.players.get(playerId) : null
  if (who.role === 'player' && (!player || player.kickedAt !== null)) {
    ws.send(JSON.stringify({ t: 'kicked' } satisfies QuizServerFrame))
    ws.close(QUIZ_CLOSE_KICKED)
    return
  }
  if (playerId) {
    const theirs = [...live.sockets].filter((sock) => sock.playerId === playerId)
    // The oldest goes: it is the one most likely dead already.
    while (theirs.length >= SOCKETS_PER_PLAYER) {
      const oldest = theirs.shift()!
      live.sockets.delete(oldest)
      oldest.ws.terminate()
    }
  }
  const sock: QuizSocket = { ws, role: who.role, playerId, missed: 0, windowAt: Date.now(), frames: 0, warned: false }
  live.sockets.add(sock)
  ws.on('message', (data, isBinary) => {
    try {
      onFrame(live, sock, data, isBinary)
    } catch (error) {
      console.error(`[quizzes] ${runId}: a frame failed —`, error instanceof Error ? (error.stack ?? error.message) : error)
    }
  })
  ws.on('pong', () => {
    sock.missed = 0
  })
  ws.on('close', () => detach(live, sock))
  ws.on('error', () => ws.terminate())
  const now = clock.now()
  send(sock, {
    t: 'hello',
    now,
    role: who.role,
    run: headerOf(live),
    me: player ? { playerId: player.id, name: player.name } : null,
  })
  send(sock, { t: 'view', now, view: viewFor(live, snapshotOf(live), sock) })
  startPing(live)
}

/* ------------------------------------------------------------- the doors */

/** The run as the admin list shows it while it lives: the phase and the hall. */
export function liveFigures(runId: string): { players: number; phase: StoredRun['phase']; current: number } | null {
  const live = liveOf(runId)
  if (!live) return null
  return { players: activePlayers(live).length, phase: live.run.phase, current: live.run.current }
}

/** End a run from outside its sockets (the sweep). */
export function endQuizRun(runId: string): void {
  const live = liveOf(runId)
  if (live) end(live)
}

export type QuizHostControlAction =
  | { kind: 'start' }
  | { kind: 'next' }
  | { kind: 'reveal' }
  | { kind: 'end' }
  | { kind: 'lock'; on: boolean }
  | { kind: 'kick'; playerId: string }

export interface LiveQuizControlView {
  runId: string
  quizId: string
  title: string
  pin: string | null
  phase: StoredRun['phase']
  locked: boolean
  current: number
  totalQuestions: number
  currentPrompt: string | null
  activePlayers: number
  answeredPlayers: number
  opensAt: number | null
  closesAt: number | null
  endedAt: number | null
  players: { id: string; name: string }[]
}

function buildControlView(live: Live): LiveQuizControlView {
  const snap = snapshotOf(live)
  const run = live.run
  const q = run.questions[run.current] ?? null
  return {
    runId: run.id,
    quizId: run.quizId,
    title: run.title,
    pin: run.pin,
    phase: run.phase,
    locked: run.locked,
    current: run.current,
    totalQuestions: run.questions.length,
    currentPrompt: q?.prompt ?? null,
    activePlayers: snap.active.length,
    answeredPlayers: snap.answered,
    opensAt: run.opensAt,
    closesAt: run.closesAt,
    endedAt: run.endedAt,
    players: snap.active.map((p) => ({ id: p.id, name: p.name })),
  }
}

/** Read current live run snapshot for teacher tools and MCP facilitation. */
export function liveQuizControlView(runId: string): LiveQuizControlView | null {
  const live = liveOf(runId)
  return live ? buildControlView(live) : null
}

/** Drive a live quiz run synchronously on behalf of an authorized teacher host. */
export function controlQuizRun(
  runId: string,
  action: QuizHostControlAction,
): LiveQuizControlView | null {
  const live = liveOf(runId)
  if (!live) return null
  switch (action.kind) {
    case 'start':
      if (live.run.phase === 'lobby' && live.run.endedAt === null) {
        enterQuestion(live, 0)
      }
      break
    case 'next':
      if (live.run.endedAt === null) next(live)
      break
    case 'reveal':
      if (live.run.endedAt === null) reveal(live)
      break
    case 'lock':
      setLocked(live, action.on)
      break
    case 'kick':
      kick(live, action.playerId)
      break
    case 'end':
      end(live)
      return buildControlView(live)
  }
  return buildControlView(live)
}

/** The sockets of a run about to be deleted are told it is gone (4404) and the memory dropped. */
function gone(live: Live): void {
  for (const sock of live.sockets) closeSocket(sock, QUIZ_CLOSE_GONE)
  live.sockets.clear()
  unload(live)
}

/** Before a run's rows go: its sockets hear 4404, its timer stops. */
export function forgetRun(runId: string): void {
  const live = lives.get(runId)
  if (live) gone(live)
}

/* ----------------------------------------------------------- the process */

/** Six hours in the lobby, or a day without a move in any phase: the minute sweep ends the run. */
export const LOBBY_IDLE_MS = 6 * 60 * 60 * 1000
export const RUN_IDLE_MS = 24 * 60 * 60 * 1000
const SWEEP_EVERY_MS = 60_000

/** End the runs left behind (docs/architecture/quizzes.md §3); how many it ended. */
export function sweepQuizRuns(now = clock.now()): number {
  let ended = 0
  for (const run of liveRuns()) {
    const idle = now - run.phaseAt
    if ((run.phase === 'lobby' && idle >= LOBBY_IDLE_MS) || idle >= RUN_IDLE_MS) {
      endQuizRun(run.id)
      ended += 1
    }
  }
  return ended
}

let sweepTimer: NodeJS.Timeout | null = null

/**
 * At boot: every run the previous process left live gets its timer back
 * (resume), and the minute sweep starts. Idempotent.
 */
export function startQuizzes(): void {
  for (const run of liveRuns()) {
    try {
      liveOf(run.id)
    } catch (error) {
      console.error(`[quizzes] could not resume run ${run.id}:`, error instanceof Error ? error.message : error)
    }
  }
  if (sweepTimer) return
  sweepTimer = setInterval(() => {
    try {
      const ended = sweepQuizRuns()
      if (ended > 0) console.log(`[quizzes] the sweep ended ${ended} idle run(s)`)
    } catch (error) {
      console.error('[quizzes] the sweep failed:', error instanceof Error ? error.message : error)
    }
  }, SWEEP_EVERY_MS)
  sweepTimer.unref?.()
}

/** At shutdown: the sweep stops, every socket hears «going away», the memory goes. The tables keep the runs. */
export function stopQuizzes(): void {
  if (sweepTimer) clearInterval(sweepTimer)
  sweepTimer = null
  for (const live of [...lives.values()]) {
    for (const sock of live.sockets) closeSocket(sock, 1001)
    live.sockets.clear()
    unload(live)
  }
}

/**
 * Tests: drop every run's memory and cut its sockets, as a crash would. The
 * next socket or join loads the run from the tables again.
 */
export function forgetLiveQuizzes(): void {
  for (const live of [...lives.values()]) {
    for (const sock of live.sockets) sock.ws.terminate()
    live.sockets.clear()
    unload(live)
  }
}
