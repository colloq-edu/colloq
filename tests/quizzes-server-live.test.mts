/**
 * A quiz run over its real wire: the app on a port with the process's own
 * upgrade handler (server/src/upgrade.ts → quizzes/socket.ts → live.ts), a
 * host's socket on a teacher's cookie and players' sockets on their tokens.
 *
 * Time is a hand-moved clock (live.ts · useQuizClock): a reading pause and a
 * twenty-second question pass in a line, and «late» is a fact of the test,
 * not of how busy the machine running it was.
 *
 * What is checked is what a hall would notice: the key leaking into an open
 * question, the early close that never comes, a place that disagrees with
 * the projector, a late answer that counts, a removed player who keeps
 * playing, and a restart that loses the question everyone was answering.
 */
import './_env.mts'
import http from 'node:http'
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { WebSocket } from 'ws'
import { app } from '../server/src/app.js'
import { config } from '../server/src/config.js'
import { handleUpgrade } from '../server/src/upgrade.js'
import { call, staffMember } from './_scoping.mts'
import { addCourseTeacher } from '../server/src/admin/access.js'
import { createCourse } from '../server/src/publish/store.js'
import {
  forgetLiveQuizzes,
  sweepQuizRuns,
  useQuizClock,
  useQuizSocketCaps,
  ANSWER_GRACE_MS,
  LOBBY_IDLE_MS,
  type QuizClock,
} from '../server/src/quizzes/live.js'
import { getRun } from '../server/src/quizzes/store.js'
import { runTables } from '../server/src/quizzes/results.js'
import { resultSheets, resultsCsv } from '../server/src/quizzes/export.js'
import { quizWord } from '../server/src/quizzes/words.js'
import { newQuestion, type QuizQuestion } from '../shared/quizzes.js'
import { QUIZ_CLOSE_GONE, QUIZ_CLOSE_KICKED, type QuizServerFrame, type QuizView } from '../shared/quiz-protocol.js'
import type { QuizFull, QuizJoined, QuizList, QuizRunResults, QuizRunsList, QuizRunStarted } from '../shared/quizzes-api.js'

/* ------------------------------------------------------------- the clock */

class HandClock implements QuizClock {
  private timers: { at: number; fn: () => void; live: boolean }[] = []
  constructor(public time = 1_800_000_000_000) {}
  now = (): number => this.time
  at = (at: number, fn: () => void): (() => void) => {
    const timer = { at, fn, live: true }
    this.timers.push(timer)
    return () => {
      timer.live = false
    }
  }
  /** Move time on, firing every timer that falls due, in order. */
  advance(ms: number): void {
    const target = this.time + ms
    for (;;) {
      const due = this.timers.filter((t) => t.live && t.at <= target).sort((a, b) => a.at - b.at)[0]
      if (!due) break
      due.live = false
      this.time = Math.max(this.time, due.at)
      due.fn()
    }
    this.time = target
    this.timers = this.timers.filter((t) => t.live)
  }
}

/* ------------------------------------------------------------ the client */

class Client {
  readonly frames: QuizServerFrame[] = []
  private waiters: { test: (f: QuizServerFrame) => boolean; resolve: (f: QuizServerFrame) => void }[] = []
  private seen = 0
  closed: Promise<number>
  constructor(readonly ws: WebSocket) {
    ws.on('message', (data) => {
      const frame = JSON.parse(String(data)) as QuizServerFrame
      this.frames.push(frame)
      this.waiters = this.waiters.filter((w) => {
        if (!w.test(frame)) return true
        w.resolve(frame)
        return false
      })
    })
    this.closed = new Promise((resolve) => ws.on('close', (code) => resolve(code)))
  }
  /** The next frame after the last one taken that passes `test` (waits for it if it has not come). */
  next<T extends QuizServerFrame>(test: (f: QuizServerFrame) => boolean, ms = 3000): Promise<T> {
    for (let i = this.seen; i < this.frames.length; i++) {
      if (test(this.frames[i])) {
        this.seen = i + 1
        return Promise.resolve(this.frames[i] as T)
      }
    }
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`no such frame; got ${JSON.stringify(this.frames.slice(this.seen))}`)), ms)
      this.waiters.push({
        test,
        resolve: (f) => {
          clearTimeout(timer)
          this.seen = this.frames.length
          resolve(f as T)
        },
      })
    })
  }
  view<P extends QuizView['phase']>(phase: P): Promise<Extract<QuizView, { phase: P }>> {
    return this.next<Extract<QuizServerFrame, { t: 'view' }>>((f) => f.t === 'view' && f.view.phase === phase).then(
      (f) => f.view as Extract<QuizView, { phase: P }>,
    )
  }
  send(frame: unknown): void {
    this.ws.send(JSON.stringify(frame))
  }
  /** «Дальше» as the projector sends it: with the phase and question of the last view this screen got. */
  press(): void {
    const last = [...this.frames].reverse().find((f): f is Extract<QuizServerFrame, { t: 'view' }> => f.t === 'view')
    const view = last?.view
    const index = view && 'index' in view ? view.index : null
    this.send({ t: 'next', from: { phase: view?.phase ?? 'lobby', index } })
  }
  close(): void {
    this.ws.close()
  }
}

let base = ''
let wsBase = ''
let server: http.Server
const clock = new HandClock()
const owner = staffMember('Ольга Владелица', 'owner')
const teacher = staffMember('Тимур Учитель')
const stranger = staffMember('Сергей Чужой')
let courseId = ''

before(async () => {
  useQuizClock(clock)
  server = http.createServer(app)
  server.on('upgrade', handleUpgrade)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const port = (server.address() as { port: number }).port
  base = `http://127.0.0.1:${port}`
  wsBase = `ws://127.0.0.1:${port}`
  courseId = createCourse('Квизы', null, teacher.teacher.name).id
  addCourseTeacher(courseId, teacher.teacher.id, null)
})

after(() => {
  forgetLiveQuizzes()
  useQuizClock(null)
  server?.close()
})

async function open(path: string, headers: Record<string, string> = {}): Promise<Client> {
  const ws = new WebSocket(`${wsBase}${path}`, { headers })
  const client = new Client(ws)
  await new Promise<void>((resolve, reject) => {
    ws.once('open', () => resolve())
    ws.once('error', reject)
  })
  return client
}

const host = (runId: string, cookie = teacher.cookie): Promise<Client> => open(`/quiz/${runId}?host=1`, { cookie })
const player = (runId: string, token: string): Promise<Client> => open(`/quiz/${runId}?token=${encodeURIComponent(token)}`)

function q(kind: QuizQuestion['kind'], setup: (q: QuizQuestion) => void): QuizQuestion {
  const question = newQuestion(kind)
  question.prompt = `Вопрос ${kind}`
  setup(question)
  return question
}

async function quizOf(questions: QuizQuestion[], settings = { board: 'every', shuffle: false }): Promise<QuizFull> {
  const created = (await (await call(base, 'POST', '/api/admin/quizzes', { cookie: teacher.cookie, body: { title: 'Живой квиз', courseId } })).json()) as QuizFull
  const res = await call(base, 'PUT', `/api/admin/quizzes/${created.id}`, {
    cookie: teacher.cookie,
    body: { revision: created.revision, title: 'Живой квиз', description: '', courseId, questions, settings },
  })
  assert.equal(res.status, 200, await res.clone().text())
  return (await res.json()) as QuizFull
}

async function startRun(quiz: QuizFull): Promise<QuizRunStarted> {
  const res = await call(base, 'POST', `/api/admin/quizzes/${quiz.id}/runs`, { cookie: teacher.cookie })
  assert.equal(res.status, 201, await res.clone().text())
  return (await res.json()) as QuizRunStarted
}

async function join(pin: string, name: string): Promise<QuizJoined> {
  const res = await call(base, 'POST', `/api/q/${pin}/join`, { body: { name } })
  assert.equal(res.status, 201, await res.clone().text())
  return (await res.json()) as QuizJoined
}

/* ------------------------------------------------------------------ tests */

test('a whole run: lobby, reading, open, early close, reveal, board, removal, the deadline, final', async () => {
  const quiz = await quizOf([
    q('single', (x) => {
      x.options = [{ id: 'a', text: 'Берлин' }, { id: 'b', text: 'Париж' }, { id: 'c', text: 'Рим' }]
      x.correct = ['b']
      x.reading = 3
      x.timeLimit = 20
      x.explanation = 'Париж — столица Франции'
    }),
    q('number', (x) => {
      x.number = { value: 42, tolerance: 0 }
      x.reading = 0
      x.timeLimit = 10
    }),
    q('poll', (x) => {
      x.options = [{ id: 'y', text: 'Да' }, { id: 'n', text: 'Нет' }]
      x.reading = 0
      x.timeLimit = 10
    }),
  ])
  const { runId, pin } = await startRun(quiz)

  const alice = await join(pin, 'Алиса')
  const bob = await join(pin, 'Боб')
  const taken = await call(base, 'POST', `/api/q/${pin}/join`, { body: { name: '  АЛИСА ' } })
  assert.equal(taken.status, 409)
  assert.equal(((await taken.json()) as { reason: string }).reason, 'name_taken')

  const h = await host(runId)
  const hello = await h.next<Extract<QuizServerFrame, { t: 'hello' }>>(() => true)
  assert.equal(hello.t, 'hello', 'the first frame is not hello')
  assert.equal(hello.role, 'host')
  assert.equal(hello.run.pin, pin)
  assert.equal(hello.run.quizId, quiz.id)
  assert.equal(hello.run.joinUrl, `${config.publicUrl.replace(/\/+$/, '')}/q`)
  assert.equal(hello.run.total, 3)
  assert.equal(hello.run.board, 'every')
  assert.equal(hello.now, clock.time)
  const lobby = await h.view('lobby')
  assert.deepEqual(lobby.names!.map((n) => n.name), ['Алиса', 'Боб'])

  const a = await player(runId, alice.token)
  const b = await player(runId, bob.token)
  const aHello = await a.next<Extract<QuizServerFrame, { t: 'hello' }>>(() => true)
  assert.equal(aHello.t, 'hello')
  assert.deepEqual(aHello.me, { playerId: alice.playerId, name: 'Алиса' })
  assert.equal((await a.view('lobby')).names, null, 'a player got the names')
  await b.view('lobby')

  // A player's frame meant for the host is refused.
  a.send({ t: 'start' })
  assert.equal((await a.next<Extract<QuizServerFrame, { t: 'refused' }>>((f) => f.t === 'refused')).reason, 'not_host')

  h.send({ t: 'start' })
  const reading = await a.view('reading')
  assert.equal(reading.index, 0)
  assert.deepEqual(reading.question.options, [], 'the reading pause showed the options')
  assert.equal(reading.opensAt, clock.time + 3000)
  await h.view('reading')
  await b.view('reading')

  a.send({ t: 'answer', question: 0, answer: { kind: 'single', option: 'b' } })
  assert.equal((await a.next<Extract<QuizServerFrame, { t: 'refused' }>>((f) => f.t === 'refused')).reason, 'not_open')

  clock.advance(3000)
  const opened = await a.view('open')
  assert.equal(opened.opensAt, clock.time)
  assert.equal(opened.closesAt, clock.time + 20_000)
  assert.equal(opened.players, 2)
  assert.equal(opened.mine, null)
  const text = JSON.stringify(opened)
  assert.ok(!text.includes('"correct"') && !text.includes('Париж — столица'), `the open question carries its key: ${text}`)
  assert.deepEqual(opened.question.options.map((o) => o.text), ['Берлин', 'Париж', 'Рим'])
  assert.deepEqual(opened.question.letters, { a: 'A', b: 'B', c: 'C' })
  assert.equal(opened.question.tolerance, null)
  assert.deepEqual(reading.question.letters, { a: 'A', b: 'B', c: 'C' }, 'the reading pause lost the letters')
  await h.view('open')
  await b.view('open')

  clock.advance(1000)
  a.send({ t: 'answer', question: 0, answer: { kind: 'single', option: 'b' } })
  assert.deepEqual(await a.next((f) => f.t === 'accepted'), { t: 'accepted', question: 0 })
  const count = await h.next<Extract<QuizServerFrame, { t: 'count' }>>((f) => f.t === 'count')
  assert.deepEqual(count, { t: 'count', answered: 1, players: 2 })
  a.send({ t: 'answer', question: 0, answer: { kind: 'single', option: 'a' } })
  assert.equal((await a.next<Extract<QuizServerFrame, { t: 'refused' }>>((f) => f.t === 'refused')).reason, 'twice')
  b.send({ t: 'answer', question: 0, answer: { kind: 'single', option: 'zzz' } })
  assert.equal((await b.next<Extract<QuizServerFrame, { t: 'refused' }>>((f) => f.t === 'refused')).reason, 'bad_answer')

  clock.advance(4000)
  b.send({ t: 'answer', question: 0, answer: { kind: 'single', option: 'a' } })
  // Everyone answered: the question closes without waiting for its time.
  const revealA = await a.view('reveal')
  const revealB = await b.view('reveal')
  const revealH = await h.view('reveal')
  assert.deepEqual(revealH.key, { kind: 'options', ids: ['b'] })
  assert.deepEqual(revealH.distribution.options, { a: 1, b: 1, c: 0 })
  assert.equal(revealH.distribution.answered, 2)
  assert.equal(revealH.distribution.right, 1)
  assert.equal(revealH.explanation, 'Париж — столица Франции')
  assert.equal(revealH.mine, null)
  assert.equal(revealA.mine!.correct, true)
  assert.equal(revealA.mine!.points, Math.round(1000 * (1 - 1000 / 40_000)))
  assert.equal(revealA.mine!.place, 1)
  assert.equal(revealA.mine!.of, 2)
  assert.equal(revealA.mine!.streak, 1)
  assert.equal(revealA.mine!.timeMs, 1000)
  assert.equal(revealA.mine!.leader, revealA.mine!.score)
  assert.equal(revealB.mine!.timeMs, 5000)
  assert.equal(revealB.mine!.leader, revealA.mine!.score, 'the leader\'s score is not the first place\'s')
  assert.equal(revealB.mine!.correct, false)
  assert.equal(revealB.mine!.points, 0)
  assert.equal(revealB.mine!.place, 2)
  assert.deepEqual(revealB.mine!.answer, { kind: 'single', option: 'a' })
  // A late answer to the question just closed.
  b.send({ t: 'answer', question: 0, answer: { kind: 'single', option: 'b' } })
  assert.equal((await b.next<Extract<QuizServerFrame, { t: 'refused' }>>((f) => f.t === 'refused')).reason, 'late')

  // The host pressed «next» on the open question as the last answer closed it: that press must not skip the reveal.
  h.send({ t: 'next', from: { phase: 'open', index: 0 } })
  assert.equal((await h.view('reveal')).index, 0, 'a stale next was not answered with the current view')
  h.send({ t: 'next', from: { phase: 'reveal', index: 1 } })
  h.send({ t: 'next', from: 'reveal' })
  await h.view('reveal')
  await h.view('reveal')
  assert.equal(getRun(runId)!.phase, 'reveal', 'a stale next moved the run')
  assert.ok(!a.frames.some((f) => f.t === 'view' && f.view.phase === 'board'), 'a stale next reached the players')

  h.send({ t: 'next', from: { phase: 'reveal', index: 0 } })
  const board = await h.view('board')
  assert.deepEqual(board.rows.map((r) => [r.place, r.name]), [[1, 'Алиса'], [2, 'Боб']])
  assert.equal(board.rows[0].gained, revealA.mine!.points)
  assert.equal(board.mine, null)
  assert.deepEqual(board.fastest, { name: 'Алиса', timeMs: 1000 })
  assert.equal((await a.view('board')).mine!.place, 1)
  await b.view('board')

  // The next question has no reading pause: it opens at once.
  h.send({ t: 'next', from: { phase: 'board', index: 0 } })
  const open1 = await a.view('open')
  assert.equal(open1.index, 1)
  assert.equal(open1.question.tolerance, 0)
  assert.deepEqual(open1.question.letters, {}, 'a number question got option letters')
  await b.view('open')
  await h.view('open')

  // The host removes Bob: he is told and closed with 4403; his name is free again.
  h.send({ t: 'kick', player: bob.playerId })
  assert.equal((await b.next((f) => f.t === 'kicked')).t, 'kicked')
  assert.equal(await b.closed, QUIZ_CLOSE_KICKED)
  const lobbyFrame = await h.next<Extract<QuizServerFrame, { t: 'lobby' }>>((f) => f.t === 'lobby')
  assert.equal(lobbyFrame.players, 1)
  assert.deepEqual(lobbyFrame.names!.map((n) => n.name), ['Алиса'])
  const back = await player(runId, bob.token)
  assert.equal((await back.next((f) => f.t === 'kicked')).t, 'kicked', 'a removed player\'s token opened the run again')
  assert.equal(await back.closed, QUIZ_CLOSE_KICKED)

  // Alice is now everyone: her answer closes the question.
  a.send({ t: 'answer', question: 1, answer: { kind: 'number', value: 42 } })
  const reveal1 = await a.view('reveal')
  assert.equal(reveal1.mine!.correct, true)
  assert.equal(reveal1.mine!.streak, 2)
  assert.equal(reveal1.mine!.of, 1, 'the removed player is still ranked')
  await h.view('reveal')

  h.press()
  await h.view('board')
  await a.view('board')
  h.press()
  const poll = await a.view('open')
  assert.equal(poll.index, 2)
  await h.view('open')

  // Nobody answers the poll: the deadline closes it, ANSWER_GRACE_MS after closesAt.
  clock.advance(10_000 + ANSWER_GRACE_MS - 100)
  a.send({ t: 'answer', question: 2, answer: { kind: 'poll', option: 'y' } })
  assert.deepEqual(await a.next((f) => f.t === 'accepted'), { t: 'accepted', question: 2 }, 'an answer within the grace was refused')
  // That was everyone, so it revealed; the next poll's deadline is checked in the restart test.
  await a.view('reveal')
  const pollReveal = await h.view('reveal')
  assert.deepEqual(pollReveal.key, { kind: 'poll' })
  assert.equal(pollReveal.distribution.options.y, 1)

  // The last reveal goes to the board, then the final, which ends the run.
  h.press()
  assert.equal((await h.view('board')).fastest, null, 'a poll had a fastest right answer')
  await a.view('board')
  h.press()
  const final = await a.view('final')
  const finalH = await h.view('final')
  assert.equal(final.rows[0].name, 'Алиса')
  assert.equal(final.mine!.right, 2)
  assert.equal(final.mine!.answered, 3)
  assert.equal(final.mine!.scored, 2, 'the phone counts right answers out of the questions that have one, the poll aside')
  assert.equal(final.mine!.streak, 2, 'the poll broke or extended the streak')
  assert.deepEqual(final.history!.map((h) => h.correct), [true, true, null])
  assert.deepEqual(final.history!.map((h) => h.answered), [true, true, true], 'a poll answer counted as no answer')
  assert.equal(finalH.mine, null)
  assert.equal(finalH.history, null)
  // Every scored question went the same way: no easiest and hardest, only the average.
  assert.equal(finalH.facts.easiest, null)
  assert.equal(finalH.facts.averageShare, 1)

  const ended = getRun(runId)!
  assert.equal(finalH.facts.players, 1, 'the removed player counted in the hall')
  assert.equal(finalH.facts.durationMs, ended.endedAt! - ended.startedAt)
  assert.ok(finalH.facts.durationMs! > 0)
  assert.equal(ended.phase, 'final')
  assert.equal(ended.pin, null, 'the PIN outlived the run')
  assert.equal((await call(base, 'GET', `/api/q/${pin}`)).status, 404)

  // The results agree with the projector, a removed player included and placed last.
  const results = (await (await call(base, 'GET', `/api/admin/quiz-runs/${runId}`, { cookie: teacher.cookie })).json()) as QuizRunResults
  assert.deepEqual(results.players.map((p) => [p.place, p.name, p.removed]), [[1, 'Алиса', false], [2, 'Боб', true]])
  assert.equal(results.players[0].score, final.mine!.score)
  assert.equal(results.run.phase, 'final')

  // An ended run still answers a socket with the final view.
  const again = await player(runId, alice.token)
  await again.next((f) => f.t === 'hello')
  assert.equal((await again.view('final')).mine!.score, final.mine!.score)
  for (const c of [a, h, again]) c.close()
})

test('a late answer is refused by the clock, and a restart finds the question where the hall left it', async () => {
  const quiz = await quizOf([
    q('truefalse', (x) => {
      x.truth = false
      x.reading = 0
      x.timeLimit = 30
    }),
    q('truefalse', (x) => {
      x.truth = true
      x.reading = 2
      x.timeLimit = 10
    }),
  ], { board: 'end', shuffle: false })
  const { runId, pin } = await startRun(quiz)
  const ann = await join(pin, 'Аня')
  const ben = await join(pin, 'Беня')
  const h = await host(runId)
  await h.view('lobby')
  h.send({ t: 'start' })
  const opened = await h.view('open')

  // The process goes down mid-question, and comes back with time left.
  forgetLiveQuizzes()
  clock.advance(5000)
  const p = await player(runId, ann.token)
  assert.equal((await p.next<Extract<QuizServerFrame, { t: 'hello' }>>((f) => f.t === 'hello')).run.board, 'end')
  const resumed = await p.view('open')
  assert.equal(resumed.index, 0)
  assert.equal(resumed.closesAt, opened.closesAt, 'the restart moved the deadline')
  p.send({ t: 'answer', question: 0, answer: { kind: 'truefalse', value: false } })
  await p.next((f) => f.t === 'accepted')

  // Down again; this time the deadline passes while nobody is up.
  forgetLiveQuizzes()
  clock.advance(30_000)
  const p2 = await player(runId, ben.token)
  await p2.next((f) => f.t === 'hello')
  const revealed = await p2.view('reveal')
  assert.equal(revealed.index, 0, 'an open question whose time ran out during the restart was not revealed')
  p2.send({ t: 'answer', question: 0, answer: { kind: 'truefalse', value: false } })
  assert.equal((await p2.next<Extract<QuizServerFrame, { t: 'refused' }>>((f) => f.t === 'refused')).reason, 'late')
  assert.equal(revealed.mine!.correct, false)

  // board: 'end' — the reveal goes straight to the next question, through its reading pause.
  const h2 = await host(runId)
  await h2.view('reveal')
  h2.press()
  const reading = await p2.view('reading')
  assert.equal(reading.index, 1)
  forgetLiveQuizzes()
  clock.advance(2500)
  const p3 = await player(runId, ben.token)
  const afterPause = await p3.view('open')
  assert.equal(afterPause.index, 1, 'a reading pause that ran out during the restart did not open the question')
  // Past the deadline and its grace, before the timer has fired: the clock decides, not the timer.
  clock.time += 10_000 + ANSWER_GRACE_MS + 1
  p3.send({ t: 'answer', question: 1, answer: { kind: 'truefalse', value: true } })
  assert.equal((await p3.next<Extract<QuizServerFrame, { t: 'refused' }>>((f) => f.t === 'refused')).reason, 'late')
  // And the timer, firing with nobody's frame, reveals the question.
  clock.advance(0)
  await p3.view('reveal')
  for (const c of [p, p2, p3, h, h2]) c.close()
})

test('lock closes the door to new names; end works from any phase and releases the PIN', async () => {
  const quiz = await quizOf([q('single', (x) => {
    x.options = [{ id: 'a', text: '1' }, { id: 'b', text: '2' }]
    x.correct = ['a']
  })])
  const { runId, pin } = await startRun(quiz)
  const h = await host(runId)
  await h.view('lobby')
  h.send({ t: 'lock', on: true })
  const locked = await h.next<Extract<QuizServerFrame, { t: 'lobby' }>>((f) => f.t === 'lobby')
  assert.equal(locked.locked, true)
  const refused = await call(base, 'POST', `/api/q/${pin}/join`, { body: { name: 'Поздний' } })
  assert.equal(refused.status, 403)
  assert.equal(((await refused.json()) as { reason: string }).reason, 'locked')
  const entry = (await (await call(base, 'GET', `/api/q/${pin}`)).json()) as { locked: boolean; phase: string }
  assert.equal(entry.locked, true)
  h.send({ t: 'lock', on: false })
  assert.equal((await h.next<Extract<QuizServerFrame, { t: 'lobby' }>>((f) => f.t === 'lobby')).locked, false)
  const late = await join(pin, 'Поздний')
  assert.equal(late.name, 'Поздний')

  h.send({ t: 'end' })
  const final = await h.view('final')
  assert.equal(final.rows.length, 1)
  assert.equal(getRun(runId)!.pin, null)
  const gone = await call(base, 'POST', `/api/q/${pin}/join`, { body: { name: 'Ещё' } })
  assert.equal(gone.status, 404)
  h.close()
})

test('the door: a host needs a cookie that may open the quiz; a player needs a token of the run', async () => {
  const quiz = await quizOf([q('truefalse', () => {})])
  const { runId, pin } = await startRun(quiz)
  const me = await join(pin, 'Игрок')

  const anonymous = await open(`/quiz/${runId}?host=1`)
  assert.deepEqual(await anonymous.next(() => true), { t: 'refused', reason: 'not_host' })
  assert.equal(await anonymous.closed, QUIZ_CLOSE_KICKED)

  const outsider = await host(runId, stranger.cookie)
  assert.deepEqual(await outsider.next(() => true), { t: 'refused', reason: 'not_host' })
  assert.equal(await outsider.closed, QUIZ_CLOSE_KICKED)

  const boss = await host(runId, owner.cookie)
  assert.equal((await boss.next(() => true)).t, 'hello')
  boss.close()

  const forged = await player(runId, 'not-a-token')
  assert.deepEqual(await forged.next(() => true), { t: 'refused', reason: 'not_player' })
  assert.equal(await forged.closed, QUIZ_CLOSE_KICKED)

  // A player's token is no host's.
  const sneaky = await open(`/quiz/${runId}?host=1&token=${me.token}`)
  assert.deepEqual(await sneaky.next(() => true), { t: 'refused', reason: 'not_host' })

  const ghost = await open('/quiz/nosuchrun?token=x')
  assert.equal(await ghost.closed, QUIZ_CLOSE_GONE)

  // A page from another origin opens no socket at all.
  await assert.rejects(
    open(`/quiz/${runId}?token=${me.token}`, { origin: 'https://evil.example' }),
    /403/,
  )

  // A player's frames: a ping is answered, nonsense and unknown frames are not, an oversized one cuts the socket.
  const p = await player(runId, me.token)
  await p.next((f) => f.t === 'hello')
  p.ws.send('not json')
  p.send({ t: 'dance' })
  p.send({ t: 'ping' })
  assert.deepEqual(await p.next((f) => f.t === 'pong'), { t: 'pong', now: clock.time })
  p.ws.send('x'.repeat(16 * 1024))
  assert.equal(await p.closed, 1009)

  // Deleting a live run closes its sockets with 4404.
  const q2 = await player(runId, me.token)
  await q2.next((f) => f.t === 'hello')
  assert.equal((await call(base, 'DELETE', `/api/admin/quiz-runs/${runId}`, { cookie: teacher.cookie })).status, 204)
  assert.equal(await q2.closed, QUIZ_CLOSE_GONE)
})

test('under shuffle the letters stay the author\'s; the board\'s fastest skips removed players; history tells no answer from a wrong one', async () => {
  const quiz = await quizOf([
    q('single', (x) => {
      x.options = [{ id: 'a', text: 'α' }, { id: 'b', text: 'β' }, { id: 'c', text: 'γ' }, { id: 'd', text: 'δ' }, { id: 'e', text: 'ε' }, { id: 'f', text: 'ζ' }]
      x.correct = ['c']
      x.reading = 0
    }),
    q('number', (x) => {
      x.number = { value: 3.14, tolerance: 0.01 }
      x.reading = 0
    }),
  ], { board: 'every', shuffle: true })
  const { runId, pin } = await startRun(quiz)
  const people = await Promise.all(['Аня', 'Боря', 'Вика'].map((name) => join(pin, name)))
  const h = await host(runId)
  await h.view('lobby')
  const [ann, bor, vik] = await Promise.all(people.map((p) => player(runId, p.token)))
  for (const c of [ann, bor, vik]) await c.view('lobby')
  h.send({ t: 'start' })
  const author = { a: 'A', b: 'B', c: 'C', d: 'D', e: 'E', f: 'F' }
  const hostOpen = await h.view('open')
  assert.deepEqual(hostOpen.question.letters, author)
  assert.deepEqual(hostOpen.question.options.map((o) => o.id), ['a', 'b', 'c', 'd', 'e', 'f'])
  const orders: string[] = []
  for (const c of [ann, bor, vik]) {
    const view = await c.view('open')
    assert.deepEqual(view.question.letters, author, 'a shuffled phone got letters of its own order')
    assert.deepEqual([...view.question.options.map((o) => o.id)].sort(), ['a', 'b', 'c', 'd', 'e', 'f'])
    orders.push(view.question.options.map((o) => o.id).join(''))
  }
  assert.ok(orders.some((order) => order !== 'abcdef'), `nobody's options were shuffled: ${orders}`)

  clock.advance(500)
  ann.send({ t: 'answer', question: 0, answer: { kind: 'single', option: 'c' } })
  await ann.next((f) => f.t === 'accepted')
  clock.advance(1000)
  bor.send({ t: 'answer', question: 0, answer: { kind: 'single', option: 'c' } })
  await bor.next((f) => f.t === 'accepted')
  vik.send({ t: 'answer', question: 0, answer: { kind: 'single', option: 'a' } })
  const annReveal = await ann.view('reveal')
  const vikReveal = await vik.view('reveal')
  assert.equal(annReveal.mine!.timeMs, 500)
  assert.equal(vikReveal.mine!.leader, annReveal.mine!.score)
  await bor.view('reveal')
  await h.view('reveal')

  // The fastest right answer was Аня's; removed, she is not the board's fastest any more.
  h.send({ t: 'kick', player: people[0].playerId })
  await ann.closed
  h.press()
  const board = await h.view('board')
  assert.deepEqual(board.fastest, { name: 'Боря', timeMs: 1500 })
  assert.ok(!board.rows.some((row) => row.name === 'Аня'))
  assert.equal((await vik.view('board')).mine!.leader, board.rows[0].score)

  // Вика leaves the number unanswered; Боря's is within the tolerance.
  h.press()
  const numberOpen = await vik.view('open')
  assert.equal(numberOpen.question.tolerance, 0.01)
  assert.deepEqual(numberOpen.question.letters, {})
  await bor.view('open')
  bor.send({ t: 'answer', question: 1, answer: { kind: 'number', value: 3.145 } })
  await bor.next((f) => f.t === 'accepted')
  clock.advance(20_000 + ANSWER_GRACE_MS + 1)
  assert.equal((await vik.view('reveal')).mine!.timeMs, null)
  h.press()
  await h.view('board')
  h.press()
  const final = await vik.view('final')
  assert.deepEqual(final.history, [
    { index: 0, answered: true, correct: false, points: 0 },
    { index: 1, answered: false, correct: false, points: 0 },
  ])
  assert.equal(final.facts.players, 2)
  for (const c of [h, bor, vik]) c.close()
})

test('one denominator everywhere; a skipped question costs its whole limit in a tie; a removed seat is not taken back', async () => {
  const quiz = await quizOf(
    [0, 1, 2].map((i) =>
      q('single', (x) => {
        x.options = [{ id: 'a', text: `A${i}` }, { id: 'b', text: `B${i}` }]
        x.correct = ['b']
        x.reading = 0
        x.timeLimit = 20
        x.speed = false
      }),
    ),
    { board: 'end', shuffle: false },
  )
  const { runId, pin } = await startRun(quiz)
  const [anya, borya, vika, gena] = await Promise.all(['Аня', 'Боря', 'Вика', 'Гена'].map((name) => join(pin, name)))
  // A seat still in play is no reason to refuse a join: Дима's phone carries Аня's token and gets in.
  const dima = await call(base, 'POST', `/api/q/${pin}/join`, { body: { name: 'Дима', previous: anya.token } })
  assert.equal(dima.status, 201, await dima.clone().text())

  const h = await host(runId)
  await h.view('lobby')
  const [a, b, g] = await Promise.all([anya, borya, gena].map((p) => player(runId, p.token)))
  for (const c of [a, b, g]) await c.view('lobby')
  h.send({ t: 'start' })
  for (const c of [h, a, b, g]) await c.view('open')

  // Q1: Гена right at 1 s, Аня right at 2 s, Боря wrong at 15 s, Вика and Дима silent.
  clock.advance(1000)
  g.send({ t: 'answer', question: 0, answer: { kind: 'single', option: 'b' } })
  await g.next((f) => f.t === 'accepted')
  clock.advance(1000)
  a.send({ t: 'answer', question: 0, answer: { kind: 'single', option: 'b' } })
  await a.next((f) => f.t === 'accepted')
  clock.advance(13_000)
  b.send({ t: 'answer', question: 0, answer: { kind: 'single', option: 'a' } })
  await b.next((f) => f.t === 'accepted')
  clock.advance(5000 + ANSWER_GRACE_MS + 1)
  await h.view('reveal')

  // Гена is removed: his right answer stays in his row and counts nowhere else.
  h.send({ t: 'kick', player: gena.playerId })
  assert.equal(await g.closed, QUIZ_CLOSE_KICKED)
  const again = await call(base, 'POST', `/api/q/${pin}/join`, { body: { name: 'Гена', previous: gena.token } })
  assert.equal(again.status, 409)
  assert.deepEqual(await again.json(), { error: quizWord('removed'), reason: 'removed' })
  // Another name from the same phone is the same person: still refused.
  const disguised = await call(base, 'POST', `/api/q/${pin}/join`, { body: { name: 'Геннадий', previous: gena.token } })
  assert.equal(((await disguised.json()) as { reason: string }).reason, 'removed')

  // Q2: Аня right at 1 s; everyone else silent. Боря's 15 s and a skip beat Вика's two skips.
  h.send({ t: 'next', from: { phase: 'reveal', index: 0 } })
  await a.view('open')
  clock.advance(1000)
  a.send({ t: 'answer', question: 1, answer: { kind: 'single', option: 'b' } })
  await a.next((f) => f.t === 'accepted')
  clock.advance(19_000 + ANSWER_GRACE_MS + 1)
  await h.view('reveal')
  // The run ends before Q3: it was never asked.
  h.send({ t: 'end' })
  const final = await h.view('final')
  assert.deepEqual(
    final.rows.map((r) => [r.place, r.name, r.score]),
    [[1, 'Аня', 2000], [2, 'Боря', 0], [3, 'Вика', 0], [4, 'Дима', 0]],
    'skipping beat answering in the tie-break',
  )
  assert.equal(final.facts.players, 4)
  assert.equal(final.facts.averageShare, 0.25)

  const results = (await (await call(base, 'GET', `/api/admin/quiz-runs/${runId}`, { cookie: teacher.cookie })).json()) as QuizRunResults
  assert.deepEqual(
    results.players.map((p) => [p.place, p.name, p.score, p.removed]),
    [[1, 'Аня', 2000, false], [2, 'Боря', 0, false], [3, 'Вика', 0, false], [4, 'Дима', 0, false], [5, 'Гена', 1000, true]],
    'the results disagree with the projector',
  )
  assert.deepEqual(results.players[4].cells.map((c) => c.correct), [true, 'none', 'none'])
  assert.equal(results.players[1].averageMs, 15_000, 'a skipped question entered the mean answer time')
  assert.deepEqual(
    results.questions.map((x) => [x.asked, x.answered, x.right, x.share]),
    [[true, 2, 1, 0.25], [true, 1, 1, 0.25], [false, 0, 0, null]],
  )
  assert.equal(results.questions[0].averageMs, 8500, 'a removed player\'s answer counted in the question')
  assert.equal(results.run.players, 4)
  assert.equal(results.run.accuracy, final.facts.averageShare, 'R1 and the projector disagree')
  assert.equal(results.medianMs, 2000)
  assert.equal(results.finished, 0, 'the question never asked was finished by somebody')
  const runs = (await (await call(base, 'GET', `/api/admin/quizzes/${quiz.id}/runs`, { cookie: teacher.cookie })).json()) as QuizRunsList
  assert.deepEqual(runs.runs.map((r) => [r.players, r.accuracy]), [[4, 0.25]], 'the runs list has another denominator')
  const list = (await (await call(base, 'GET', '/api/admin/quizzes', { cookie: teacher.cookie })).json()) as QuizList
  assert.equal(list.quizzes.find((row) => row.quiz.id === quiz.id)!.accuracy, 0.25, 'the list has another denominator')

  // The downloads: the same order, and the question never asked left blank in «Вопросы».
  const tables = runTables(getRun(runId)!)
  const csvNames = resultsCsv(tables.results).split('\r\n').slice(1, 6).map((line) => line.split(',')[1])
  assert.deepEqual(csvNames, ['"Аня"', '"Боря"', '"Вика"', '"Дима"', `"Гена (${quizWord('csv.removed')})"`])
  const [, questions] = resultSheets(getRun(runId)!, tables)
  assert.deepEqual(questions.rows[1].slice(3, 7), [2, 1, 0.25, 8.5])
  assert.deepEqual(questions.rows[3].slice(3, 7), ['', '', '', ''], 'a question never asked has figures')
  for (const c of [h, a, b]) c.close()
})

test('a full hall never keeps the host out: sockets are capped per role', async () => {
  const quiz = await quizOf([q('truefalse', () => {})])
  const { runId, pin } = await startRun(quiz)
  const people = await Promise.all(['Один', 'Два', 'Три'].map((name) => join(pin, name)))
  useQuizSocketCaps({ player: 2, host: 2 })
  try {
    const first = await host(runId)
    await first.view('lobby')
    const seats = await Promise.all(people.slice(0, 2).map((p) => player(runId, p.token)))
    for (const c of seats) await c.view('lobby')
    await assert.rejects(player(runId, people[2].token), /503/, 'the players\' cap let one more in')
    const second = await host(runId)
    assert.equal((await second.next(() => true)).t, 'hello', 'a full hall kept the host out')
    await second.view('lobby')
    await assert.rejects(host(runId), /503/, 'the host\'s cap let one more in')
    // A seat freed is a seat taken.
    seats[0].close()
    await seats[0].closed
    await new Promise((resolve) => setTimeout(resolve, 50))
    const third = await player(runId, people[2].token)
    await third.view('lobby')
    for (const c of [first, second, seats[1], third]) c.close()
  } finally {
    useQuizSocketCaps(null)
  }
})

test('a run ended in a reading pause does not count the question nobody saw', async () => {
  const quiz = await quizOf([q('truefalse', (x) => {
    x.reading = 5
  })])
  const { runId, pin } = await startRun(quiz)
  const me = await join(pin, 'Читатель')
  const h = await host(runId)
  await h.view('lobby')
  const p = await player(runId, me.token)
  await p.view('lobby')
  h.send({ t: 'start' })
  await p.view('reading')
  h.send({ t: 'end' })
  const final = await p.view('final')
  assert.deepEqual(final.history, [])
  assert.deepEqual(final.facts, { easiest: null, hardest: null, averageShare: null, players: 1, durationMs: getRun(runId)!.endedAt! - getRun(runId)!.startedAt })
  assert.equal(getRun(runId)!.current, -1)
  const results = runTables(getRun(runId)!).results
  assert.deepEqual(results.questions.map((x) => [x.asked, x.share]), [[false, null]])
  assert.equal(results.run.accuracy, null)
  for (const c of [h, p]) c.close()
})

test('the sweep ends a run left in the lobby for six hours', async () => {
  const quiz = await quizOf([q('truefalse', () => {})])
  const { runId, pin } = await startRun(quiz)
  const h = await host(runId)
  await h.view('lobby')
  assert.equal(sweepQuizRuns(clock.time + LOBBY_IDLE_MS - 1), 0)
  assert.ok(sweepQuizRuns(clock.time + LOBBY_IDLE_MS) >= 1)
  await h.view('final')
  assert.equal(getRun(runId)!.endedAt !== null, true)
  assert.equal((await call(base, 'GET', `/api/q/${pin}`)).status, 404)
  h.close()
})
