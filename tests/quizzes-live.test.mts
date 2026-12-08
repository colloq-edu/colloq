/**
 * The live quiz on the client: the address, the clock, the socket's verdicts,
 * the answer's life and the seat a phone keeps (web/src/lib/routes.ts,
 * lib/quiz-live.svelte.ts, lib/quiz-api.ts; docs/architecture/quizzes.md §7).
 *
 * Pure rules, tested as functions. The screens that use them are read in
 * quizzes-live-screens.test.mts.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { QUIZ_CLOSE_GONE, QUIZ_CLOSE_KICKED, type QuizQuestionPublic, type QuizView } from '../shared/quiz-protocol.js'
import { PIN_PATTERN, type QuizAnswer } from '../shared/quizzes.js'
import { quizPlayPath, QUIZ_PIN_RE, readQuizRoute } from '../web/src/lib/routes.js'
import {
  answerStep,
  betterSkew,
  clockSkew,
  closeVerdict,
  countdownSeconds,
  EMPTY_MEMORY,
  NO_ANSWER,
  QUIZ_CLOSE_UNAUTHORIZED,
  remainingMs,
  remember,
  timeLeftShare,
} from '../web/src/lib/quiz-live.svelte.js'
import {
  forgetQuizSession,
  lastQuizPin,
  loadQuizSession,
  patchQuizSession,
  previousQuizToken,
  pruneQuizSessions,
  QuizApiError,
  quizJoin,
  quizMediaUrl,
  quizSocketUrl,
  readQuizSession,
  refusalForStatus,
  resumable,
  resumeVerdict,
  saveQuizSession,
  SESSION_TTL_MS,
  storedQuizSession,
  type QuizStore,
} from '../web/src/lib/quiz-api.js'

/* ---------------------------------------------------------------- routes */

test('quiz addresses: the phone with and without a PIN, the projector by run', () => {
  assert.deepEqual(readQuizRoute('/q'), { view: 'play', pin: null })
  assert.deepEqual(readQuizRoute('/q/'), { view: 'play', pin: null })
  assert.deepEqual(readQuizRoute('/q/482913'), { view: 'play', pin: '482913' })
  assert.deepEqual(readQuizRoute('/q/482913/'), { view: 'play', pin: '482913' })
  assert.deepEqual(readQuizRoute('/q/host/run_Ab-9'), { view: 'host', runId: 'run_Ab-9' })
  // A PIN never starts with 0: such a path is the bare join page, not a lookup bound to fail.
  assert.deepEqual(readQuizRoute('/q/012345'), { view: 'play', pin: null })
  for (const other of ['/', '/quiz', '/q/12345', '/q/1234567', '/q/host', '/q/host/', '/q/abc', '/qq', '/admin/quizzes', '/q/host/a/b']) {
    assert.equal(readQuizRoute(other), null, other)
  }
  assert.equal(quizPlayPath('482913'), '/q/482913')
  assert.equal(quizPlayPath(null), '/q')
})

test('the route and the contract agree on what a PIN is', () => {
  assert.equal(QUIZ_PIN_RE.source, PIN_PATTERN.source)
})

/* ----------------------------------------------------------------- clock */

test('skew: the server stamp, half a round trip on, minus the local time', () => {
  assert.equal(clockSkew(10_000, 9_000), 1_000)
  assert.equal(clockSkew(10_000, 9_000, 200), 1_100)
  // A frame with no round trip of its own (a view) adds nothing for the trip.
  assert.equal(clockSkew(10_000, 9_000, Number.POSITIVE_INFINITY), 1_000)
})

test('the shorter round trip wins; of two blind estimates the fresher', () => {
  const good = { skew: 500, rtt: 40 }
  const bad = { skew: 1_900, rtt: 2_000 }
  assert.equal(betterSkew(null, bad), bad)
  assert.equal(betterSkew(good, bad), good)
  assert.equal(betterSkew(bad, good), good)
  const blindOld = { skew: 1, rtt: Number.POSITIVE_INFINITY }
  const blindNew = { skew: 2, rtt: Number.POSITIVE_INFINITY }
  assert.equal(betterSkew(blindOld, blindNew), blindNew)
  assert.equal(betterSkew(good, blindNew), good)
})

test('countdowns: whole seconds up, never below zero; the bar is the part left', () => {
  assert.equal(remainingMs(10_000, 12_000), 0)
  assert.equal(countdownSeconds(10_000, 9_800), 1)
  assert.equal(countdownSeconds(10_000, 10_000), 0)
  assert.equal(countdownSeconds(30_000, 0), 30)
  assert.equal(countdownSeconds(30_000, 1), 30)
  assert.equal(timeLeftShare(0, 20_000, 5_000), 0.75)
  assert.equal(timeLeftShare(0, 20_000, -1), 1)
  assert.equal(timeLeftShare(0, 20_000, 25_000), 0)
  assert.equal(timeLeftShare(5, 5, 5), 0)
})

/* --------------------------------------------------------------- closing */

test('a closed socket: gone and kicked stop, the host 4403 is a missing cookie, the rest retries', () => {
  assert.equal(closeVerdict(QUIZ_CLOSE_GONE, 'player'), 'gone')
  assert.equal(closeVerdict(QUIZ_CLOSE_GONE, 'host'), 'gone')
  assert.equal(closeVerdict(QUIZ_CLOSE_KICKED, 'player'), 'kicked')
  assert.equal(closeVerdict(QUIZ_CLOSE_KICKED, 'host'), 'forbidden')
  assert.equal(closeVerdict(QUIZ_CLOSE_UNAUTHORIZED, 'player'), 'forbidden')
  for (const code of [1000, 1001, 1006, 1011, 1012, 4000]) assert.equal(closeVerdict(code, 'player'), 'retry', String(code))
})

/* -------------------------------------------------------------- answering */

const question = (over: Partial<QuizQuestionPublic> = {}): QuizQuestionPublic => ({
  id: 'q1',
  kind: 'single',
  prompt: 'Что выведет print(0.1 + 0.2 == 0.3)?',
  media: null,
  options: [
    { id: 'a', text: 'True' },
    { id: 'b', text: 'False' },
  ],
  letters: { a: 'A', b: 'B' },
  tolerance: null,
  timeLimit: 20,
  reading: 3,
  points: 'standard',
  rightCount: null,
  ...over,
})

const open = (index: number, mine: QuizAnswer | null = null): QuizView => ({
  phase: 'open',
  index,
  question: question(),
  opensAt: 0,
  closesAt: 20_000,
  answered: 0,
  players: 10,
  mine,
})

test('an answer: sending, then taken by the server word', () => {
  let state = answerStep(NO_ANSWER, { t: 'view', view: open(0) })
  assert.deepEqual(state, { question: 0, status: 'idle', answer: null, problem: null })
  state = answerStep(state, { t: 'send', question: 0, answer: { kind: 'single', option: 'b' } })
  assert.equal(state.status, 'sending')
  // A view that left the server before the frame arrived does not undo it.
  state = answerStep(state, { t: 'view', view: open(0) })
  assert.equal(state.status, 'sending')
  state = answerStep(state, { t: 'accepted', question: 0 })
  assert.equal(state.status, 'taken')
  // An «accepted» for another question changes nothing.
  assert.equal(answerStep({ ...state, status: 'sending' }, { t: 'accepted', question: 3 }).status, 'sending')
})

test('refusals: twice is taken, late is late, the rest gives the controls back with a reason', () => {
  const sending = answerStep(NO_ANSWER, { t: 'send', question: 2, answer: { kind: 'single', option: 'a' } })
  assert.equal(answerStep(sending, { t: 'refused', reason: 'twice' }).status, 'taken')
  assert.deepEqual(answerStep(sending, { t: 'refused', reason: 'late' }), { ...sending, status: 'late', problem: 'late' })
  assert.equal(answerStep(sending, { t: 'refused', reason: 'not_open' }).status, 'late')
  assert.deepEqual(answerStep(sending, { t: 'refused', reason: 'bad_answer' }), { ...sending, status: 'idle', problem: 'bad_answer' })
  // A refusal with nothing in flight is not about the answer.
  const idle = answerStep(NO_ANSWER, { t: 'view', view: open(2) })
  assert.equal(answerStep(idle, { t: 'refused', reason: 'too_fast' }), idle)
})

test('a new question starts clean; a reconnect view with mine is taken', () => {
  const taken = { question: 1, status: 'taken' as const, answer: { kind: 'single' as const, option: 'a' }, problem: null }
  assert.deepEqual(answerStep(taken, { t: 'view', view: open(2) }), { question: 2, status: 'idle', answer: null, problem: null })
  const mine = { kind: 'single' as const, option: 'b' }
  assert.deepEqual(answerStep(NO_ANSWER, { t: 'view', view: open(4, mine) }), { question: 4, status: 'taken', answer: mine, problem: null })
  const sending = answerStep(NO_ANSWER, { t: 'send', question: 4, answer: mine })
  assert.equal(answerStep(sending, { t: 'view', view: open(4, mine) }).status, 'taken')
  // Reveals, boards and the final leave the state alone.
  assert.equal(answerStep(taken, { t: 'view', view: { phase: 'lobby', players: 3, names: null } }), taken)
})

/* ---------------------------------------------------------------- memory */

const reveal = (index: number, score: number, streak: number, correct: boolean): QuizView => ({
  phase: 'reveal',
  index,
  question: question({ prompt: `Вопрос ${index}` }),
  key: { kind: 'options', ids: ['b'] },
  distribution: { options: {}, top: [], answered: 1, right: 1, players: 1, averageMs: 1_000 },
  explanation: '',
  mine: { answer: { kind: 'single', option: correct ? 'b' : 'a' }, correct, points: correct ? 900 : 0, score, place: 1, of: 1, streak, timeMs: 3_100, leader: score },
})

test('memory: the score and the streak carry between reveals, and a repeated reveal keeps the streak before', () => {
  let memory = remember(EMPTY_MEMORY, reveal(0, 900, 1, true))
  memory = remember(memory, reveal(1, 1_800, 2, true))
  memory = remember(memory, reveal(2, 1_800, 0, false))
  assert.equal(memory.score, 1_800)
  assert.equal(memory.streak, 0)
  assert.equal(memory.streakBefore, 2)
  // The same reveal again (a reconnect) must still compare to the streak of 2.
  memory = remember(memory, reveal(2, 1_800, 0, false))
  assert.equal(memory.streakBefore, 2)
  assert.deepEqual(memory.prompts, { 0: 'Вопрос 0', 1: 'Вопрос 1', 2: 'Вопрос 2' })
})

test('memory: prompts are kept from questions too, and the object stays when nothing changes', () => {
  const view = open(5)
  const first = remember(EMPTY_MEMORY, view)
  assert.equal(first.prompts[5], question().prompt)
  assert.equal(remember(first, view), first)
})

/* -------------------------------------------------------------------- api */

test('HTTP statuses without a reason map to the documented refusals', () => {
  assert.equal(refusalForStatus(404), 'no_run')
  assert.equal(refusalForStatus(409), 'name_taken')
  assert.equal(refusalForStatus(410), 'ended')
  assert.equal(refusalForStatus(423), 'locked')
  assert.equal(refusalForStatus(429), 'too_often')
  assert.equal(refusalForStatus(422), 'name_bad')
  assert.equal(refusalForStatus(500), 'failed')
})

test('the socket and media addresses', () => {
  assert.equal(quizSocketUrl('r1', { token: 'a b' }, { protocol: 'https:', host: 'colloq.ru' }), 'wss://colloq.ru/quiz/r1?token=a%20b')
  assert.equal(quizSocketUrl('r1', { host: true }, { protocol: 'http:', host: 'localhost:5173' }), 'ws://localhost:5173/quiz/r1?host=1')
  assert.equal(quizMediaUrl('r1', 'chart 1.png'), '/api/q/runs/r1/media/chart%201.png')
})

function memoryStore(): QuizStore & { map: Map<string, string> } {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, String(value)),
    removeItem: (key) => void map.delete(key),
    key: (i) => [...map.keys()][i] ?? null,
    get length() {
      return map.size
    },
  }
}

const joined = { runId: 'r1', playerId: 'p1', token: 't1', name: 'Марфа', pin: '482913' }

test('a seat is kept per run with the last PIN, and comes back after a reload', () => {
  const store = memoryStore()
  saveQuizSession({ ...joined, prompts: { 0: 'Первый' } }, 1_000, store)
  assert.deepEqual(lastQuizPin(store), { pin: '482913', runId: 'r1' })
  assert.deepEqual(loadQuizSession('r1', store, 2_000), { ...joined, savedAt: 1_000, prompts: { 0: 'Первый' } })
  assert.equal(loadQuizSession('r2', store, 2_000), null)
  forgetQuizSession('r1', store)
  assert.equal(loadQuizSession('r1', store), null)
  assert.equal(lastQuizPin(store), null)
})

test('a stored seat is checked, not trusted', () => {
  assert.equal(readQuizSession(null, 'r1'), null)
  assert.equal(readQuizSession({ ...joined, runId: 'other' }, 'r1'), null)
  assert.equal(readQuizSession({ ...joined, token: '' }, 'r1'), null)
  assert.equal(readQuizSession({ ...joined, name: 5 }, 'r1'), null)
  const read = readQuizSession({ ...joined, savedAt: 'x', prompts: { 0: 'a', x: 'b', 1: 7 } }, 'r1')
  assert.deepEqual(read, { ...joined, savedAt: 0, prompts: { 0: 'a' } })
  const store = memoryStore()
  store.setItem('colloq.quiz.player.v1:r1', '{not json')
  assert.equal(loadQuizSession('r1', store), null)
})

test('old seats are forgotten on the next save; other keys are not touched', () => {
  const store = memoryStore()
  saveQuizSession({ ...joined, runId: 'old' }, 0, store)
  store.setItem('colloq.theme', 'dark')
  saveQuizSession(joined, SESSION_TTL_MS + 1, store)
  assert.equal(storedQuizSession('old', store), null)
  assert.notEqual(loadQuizSession('r1', store, SESSION_TTL_MS + 1), null)
  assert.equal(store.getItem('colloq.theme'), 'dark')
  pruneQuizSessions(SESSION_TTL_MS * 3, store)
  assert.equal(storedQuizSession('r1', store), null)
})

test('no storage (private mode) is not an error', () => {
  assert.doesNotThrow(() => saveQuizSession(joined, 0, null))
  assert.equal(loadQuizSession('r1', null), null)
  assert.equal(lastQuizPin(null), null)
})

test('a removed seat is kept for its token but never resumed; a new join replaces it', () => {
  const store = memoryStore()
  saveQuizSession(joined, 1_000, store)
  patchQuizSession('r1', { removed: true }, 2_000, store)
  assert.equal(loadQuizSession('r1', store, 2_000), null)
  assert.equal(storedQuizSession('r1', store)?.removed, true)
  // The next join to this run from this phone names the removed seat.
  assert.equal(previousQuizToken('r1', store), 't1')
  assert.equal(previousQuizToken('r2', store), null)
  // A join the server let through is a live seat again.
  saveQuizSession({ ...joined, token: 't2' }, 3_000, store)
  assert.equal(loadQuizSession('r1', store, 3_000)?.token, 't2')
})

test('a finished seat is not resumed, and the marks survive a prompts save', () => {
  const store = memoryStore()
  saveQuizSession(joined, 1_000, store)
  patchQuizSession('r1', { ended: true }, 2_000, store)
  patchQuizSession('r1', { prompts: { 0: 'Первый' } }, 3_000, store)
  const kept = storedQuizSession('r1', store)
  assert.equal(kept?.ended, true)
  assert.deepEqual(kept?.prompts, { 0: 'Первый' })
  assert.equal(loadQuizSession('r1', store, 3_000), null)
  // Patching a seat that is not there writes nothing.
  patchQuizSession('nope', { ended: true }, 3_000, store)
  assert.equal(storedQuizSession('nope', store), null)
  // A plain seat reads back without the marks.
  assert.deepEqual(Object.keys(readQuizSession({ ...joined, removed: 'yes', ended: 1 }, 'r1') ?? {}).sort(), [
    'name',
    'pin',
    'playerId',
    'prompts',
    'runId',
    'savedAt',
    'token',
  ])
})

test('a seat older than the TTL is not resumed, even before anything prunes it', () => {
  const store = memoryStore()
  saveQuizSession(joined, 1_000, store)
  assert.notEqual(loadQuizSession('r1', store, 1_000 + SESSION_TTL_MS), null)
  assert.equal(loadQuizSession('r1', store, 1_000 + SESSION_TTL_MS + 1), null)
  const seat = { ...joined, savedAt: 0 }
  assert.equal(resumable(seat, SESSION_TTL_MS), true)
  assert.equal(resumable(seat, SESSION_TTL_MS + 1), false)
  assert.equal(resumable({ ...seat, removed: true }, 0), false)
  assert.equal(resumable({ ...seat, ended: true }, 0), false)
  assert.equal(resumable(null, 0), false)
})

test('a kept seat goes back in only while its PIN still names its run, unfinished', () => {
  const seat = { runId: 'r1' }
  const entry = (runId: string, phase: QuizView['phase']) => ({ entry: { runId, title: 'Квиз', phase, locked: false, players: 3 } })
  assert.equal(resumeVerdict(seat, entry('r1', 'open')), 'resume')
  assert.equal(resumeVerdict(seat, entry('r1', 'lobby')), 'resume')
  // The PIN was given out again to another run: never the old seat.
  assert.equal(resumeVerdict(seat, entry('r2', 'lobby')), 'stale')
  // Finished: a bare `/q` is the PIN form, not the old final.
  assert.equal(resumeVerdict(seat, entry('r1', 'final')), 'stale')
  assert.equal(resumeVerdict(seat, { failure: 'no_run' }), 'stale')
  assert.equal(resumeVerdict(seat, { failure: 'ended' }), 'stale')
  // No network says nothing: the socket will tell.
  assert.equal(resumeVerdict(seat, { failure: 'network' }), 'resume')
  assert.equal(resumeVerdict(seat, { failure: 'failed' }), 'resume')
})

test('a new connection replaces the clock estimate with its first sample, whatever its round trip', () => {
  const old = { skew: 500, rtt: 20 }
  const blind = { skew: -300, rtt: Number.POSITIVE_INFINITY }
  // Same connection: a blind stamp does not beat a measured one.
  assert.equal(betterSkew(old, blind), old)
  // A new connection: its first word replaces the old network's estimate —
  // and until it comes, the old one stays (nothing is nulled).
  assert.equal(betterSkew(old, blind, true), blind)
  const pong = { skew: -310, rtt: 40 }
  assert.equal(betterSkew(blind, pong), pong)
})

test('a join carries the earlier seat of the run, and «removed» comes back as itself', async () => {
  const original = globalThis.fetch
  const bodies: unknown[] = []
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init?.body)))
    return new Response(JSON.stringify({ error: 'removed', reason: 'removed' }), { status: 409 })
  }) as typeof fetch
  try {
    const removed = (cause: unknown) => cause instanceof QuizApiError && cause.reason === 'removed'
    await assert.rejects(quizJoin('482913', 'Марфа', 't1'), removed)
    await assert.rejects(quizJoin('482913', 'Марфа'), removed)
  } finally {
    globalThis.fetch = original
  }
  // No earlier seat, no `previous` key at all.
  assert.deepEqual(bodies, [{ name: 'Марфа', previous: 't1' }, { name: 'Марфа' }])
  // A 409 without a reason is still a taken name.
  assert.equal(refusalForStatus(409), 'name_taken')
})

