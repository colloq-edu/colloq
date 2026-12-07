/**
 * The quizzes' REST doors end to end on the real app (server/src/app.ts):
 * the panel's (routes/admin-quizzes.ts) and the player's (routes/quizzes.ts).
 *
 * What is checked is what breaks quietly: a teacher of another course
 * reading a quiz by its id, a second tab's save written over the first's, a
 * run started from a question the hall cannot answer, a picture that is an
 * HTML page, a player's address reaching any file of the quiz's folder, a
 * download that is not what its name says, and a script joining a run a
 * thousand times.
 */
import './_env.mts'
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { call, staffMember, startApp, type Running } from './_scoping.mts'
import { addCourseTeacher } from '../server/src/admin/access.js'
import { createCourse } from '../server/src/publish/store.js'
import { endQuizRun, forgetLiveQuizzes } from '../server/src/quizzes/live.js'
import { newQuestion, type QuizQuestion } from '../shared/quizzes.js'
import type {
  QuizFull,
  QuizJoined,
  QuizList,
  QuizMediaUploaded,
  QuizRunEntry,
  QuizRunResults,
  QuizRunStarted,
  QuizRunsList,
} from '../shared/quizzes-api.js'

let app: Running
const owner = staffMember('Ольга Владелица', 'owner')
const teacher = staffMember('Тимур Учитель')
const coTeacher = staffMember('Вера Соведущая')
const stranger = staffMember('Сергей Чужой')
let courseId = ''
/** Joins from this file's one address, against the door's twenty a minute. */
let joins = 0

before(async () => {
  app = await startApp()
  courseId = createCourse('Квизы', null, teacher.teacher.name).id
  addCourseTeacher(courseId, teacher.teacher.id, null)
  addCourseTeacher(courseId, coTeacher.teacher.id, null)
})

after(() => {
  forgetLiveQuizzes()
  app?.close()
})

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('a tiny png body')])

function single(prompt: string): QuizQuestion {
  const q = newQuestion('single')
  q.prompt = prompt
  q.options = [{ id: 'a', text: 'Да' }, { id: 'b', text: 'Нет' }]
  q.correct = ['a']
  return q
}

async function json<T>(res: globalThis.Response, status: number): Promise<T> {
  const text = await res.text()
  assert.equal(res.status, status, text)
  return (text ? JSON.parse(text) : null) as T
}

async function newQuiz(cookie = teacher.cookie, body: Record<string, unknown> = { title: 'Квиз', courseId }): Promise<QuizFull> {
  return json<QuizFull>(await call(app.base, 'POST', '/api/admin/quizzes', { cookie, body }), 201)
}

async function save(quiz: QuizFull, patch: Partial<QuizFull>, cookie = teacher.cookie): Promise<globalThis.Response> {
  return call(app.base, 'PUT', `/api/admin/quizzes/${quiz.id}`, {
    cookie,
    body: {
      revision: quiz.revision,
      title: quiz.title,
      description: quiz.description,
      courseId: quiz.courseId,
      questions: quiz.questions,
      settings: quiz.settings,
      ...patch,
    },
  })
}

function upload(quizId: string, body: Buffer, cookie = teacher.cookie): Promise<globalThis.Response> {
  return fetch(`${app.base}/api/admin/quizzes/${quizId}/media`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'image/png' },
    body: new Uint8Array(body),
  })
}

test('the scope rule: the creator and the course\'s teachers see a quiz; another teacher hears «not found»', async () => {
  const quiz = await newQuiz()
  assert.equal(quiz.title, 'Квиз')
  assert.equal(quiz.revision, 1)
  assert.equal(quiz.createdBy, teacher.teacher.id)
  assert.deepEqual(quiz.questions, [])
  assert.equal(quiz.mayDelete, true)

  assert.equal((await call(app.base, 'GET', `/api/admin/quizzes/${quiz.id}`)).status, 401)
  assert.equal((await call(app.base, 'GET', `/api/admin/quizzes/${quiz.id}`, { cookie: stranger.cookie })).status, 404)
  const co = await json<QuizFull>(await call(app.base, 'GET', `/api/admin/quizzes/${quiz.id}`, { cookie: coTeacher.cookie }), 200)
  assert.equal(co.mayDelete, false, 'a course\'s other teacher may delete the author\'s quiz')
  assert.equal((await call(app.base, 'GET', `/api/admin/quizzes/${quiz.id}`, { cookie: owner.cookie })).status, 200)

  const list = await json<QuizList>(await call(app.base, 'GET', '/api/admin/quizzes', { cookie: stranger.cookie }), 200)
  assert.ok(!list.quizzes.some((row) => row.quiz.id === quiz.id))
  const mine = await json<QuizList>(await call(app.base, 'GET', '/api/admin/quizzes', { cookie: teacher.cookie }), 200)
  const row = mine.quizzes.find((r) => r.quiz.id === quiz.id)!
  assert.deepEqual(row.course, { id: courseId, name: 'Квизы' })
  assert.equal(row.runs, 0)
  assert.equal(row.accuracy, null)

  // A course the creator does not teach is refused, as is a stranger's write.
  assert.equal((await call(app.base, 'POST', '/api/admin/quizzes', { cookie: stranger.cookie, body: { title: 'x', courseId } })).status, 404)
  assert.equal((await save(quiz, { title: 'Взлом' }, stranger.cookie)).status, 404)
  // A move that would take the quiz out of its mover's sight.
  const other = createCourse('Чужой курс', null, stranger.teacher.name).id
  addCourseTeacher(other, stranger.teacher.id, null)
  assert.equal((await save(co, { courseId: other }, coTeacher.cookie)).status, 404)
})

test('the editor saves against its revision; a stale save hears 409 with the current one; drafts keep their problems', async () => {
  const quiz = await newQuiz()
  const blank = newQuestion('single')
  const saved = await json<QuizFull>(await save(quiz, { questions: [blank, single('Готов?')], title: '  Новое   имя ' }), 200)
  assert.equal(saved.revision, 2)
  assert.equal(saved.title, 'Новое имя')
  assert.deepEqual(Object.keys(saved.problems), [blank.id])
  assert.ok(saved.problems[blank.id].includes('prompt_empty'))

  const stale = await json<{ reason: string; revision: number }>(await save(quiz, { title: 'Старая вкладка' }), 409)
  assert.deepEqual(stale, { ...stale, reason: 'stale', revision: 2 })

  // Shape, not trust: a field of the wrong type is its default, a duplicate id gets a new one.
  const odd = await json<QuizFull>(await save(saved, { questions: [{ id: 'same', kind: 'nope', prompt: 7 }, { id: 'same', kind: 'poll' }] as never }), 200)
  assert.equal(odd.questions[0].kind, 'single')
  assert.equal(odd.questions[0].prompt, '')
  assert.notEqual(odd.questions[1].id, odd.questions[0].id)
  assert.equal((await save(odd, { questions: 'x' as never })).status, 400)
  const tooMany = Array.from({ length: 101 }, (_, i) => single(`q${i}`))
  assert.equal((await save(odd, { questions: tooMany })).status, 400)

  // A hundred questions at their limits outgrow the megabyte every other body lives within; this door takes them.
  const heavy = Array.from({ length: 100 }, (_, i) => {
    const q = single(`Вопрос ${i}`)
    q.media = { kind: 'chart', chart: { type: 'scatter', x: 'x', y: 'y', points: Array.from({ length: 500 }, (_, k) => [k + 0.123456789, k * 1.987654321] as [number, number]), bars: [], phones: true } }
    return q
  })
  const big = await save(odd, { questions: heavy })
  assert.ok(JSON.stringify(heavy).length > 1024 * 1024)
  assert.equal(big.status, 200, await big.clone().text())
  assert.equal(((await big.json()) as QuizFull).questions.length, 100)
})

test('a run starts only from a playable quiz, freezes it, and lists among the live ones', async () => {
  const quiz = await newQuiz()
  const empty = await json<{ reason: string }>(await call(app.base, 'POST', `/api/admin/quizzes/${quiz.id}/runs`, { cookie: teacher.cookie }), 409)
  assert.equal(empty.reason, 'empty')

  const blank = newQuestion('multiple')
  const withBlank = await json<QuizFull>(await save(quiz, { questions: [single('Ок?'), blank] }), 200)
  const invalid = await json<{ reason: string; problems: Record<string, string[]> }>(
    await call(app.base, 'POST', `/api/admin/quizzes/${quiz.id}/runs`, { cookie: teacher.cookie }),
    409,
  )
  assert.equal(invalid.reason, 'invalid')
  assert.deepEqual(Object.keys(invalid.problems), [blank.id])

  // A picture the question names but the quiz does not have is a problem at the start, not a broken image later.
  const pictured = single('Что на картинке?')
  pictured.media = { kind: 'image', id: `${'a'.repeat(64)}.png`, alt: '' }
  const withPicture = await json<QuizFull>(await save(withBlank, { questions: [pictured] }), 200)
  const missing = await json<{ problems: Record<string, string[]> }>(
    await call(app.base, 'POST', `/api/admin/quizzes/${quiz.id}/runs`, { cookie: teacher.cookie }),
    409,
  )
  assert.deepEqual(missing.problems[pictured.id], ['media_bad'])

  const ready = await json<QuizFull>(await save(withPicture, { questions: [single('Ок?')] }), 200)
  const run = await json<QuizRunStarted>(await call(app.base, 'POST', `/api/admin/quizzes/${quiz.id}/runs`, { cookie: teacher.cookie }), 201)
  assert.match(run.pin, /^[1-9]\d{5}$/)
  assert.equal((await call(app.base, 'POST', `/api/admin/quizzes/${quiz.id}/runs`, { cookie: stranger.cookie })).status, 404)

  // Edited after the start: the run keeps what was asked.
  await json<QuizFull>(await save(ready, { questions: [single('Другой вопрос')] }), 200)

  const entry = await json<QuizRunEntry>(await call(app.base, 'GET', `/api/q/${run.pin}`), 200)
  assert.deepEqual(entry, { runId: run.runId, title: 'Квиз', phase: 'lobby', locked: false, players: 0 })
  assert.equal((await call(app.base, 'GET', '/api/q/000000')).status, 404)
  assert.equal((await call(app.base, 'GET', '/api/q/abc')).status, 404)

  const list = await json<QuizList>(await call(app.base, 'GET', '/api/admin/quizzes', { cookie: coTeacher.cookie }), 200)
  const live = list.live.find((r) => r.runId === run.runId)!
  assert.deepEqual(live, { ...live, quizId: quiz.id, pin: run.pin, phase: 'lobby', index: null, total: 1, players: 0 })
  const strangers = await json<QuizList>(await call(app.base, 'GET', '/api/admin/quizzes', { cookie: stranger.cookie }), 200)
  assert.ok(!strangers.live.some((r) => r.runId === run.runId), 'a stranger sees another course\'s live run')

  const runs = await json<QuizRunsList>(await call(app.base, 'GET', `/api/admin/quizzes/${quiz.id}/runs`, { cookie: teacher.cookie }), 200)
  assert.equal(runs.runs[0].runId, run.runId)
  assert.equal(runs.runs[0].pin, run.pin)

  const results = await json<QuizRunResults>(await call(app.base, 'GET', `/api/admin/quiz-runs/${run.runId}`, { cookie: teacher.cookie }), 200)
  assert.equal(results.questions[0].prompt, 'Ок?', 'the run did not freeze its questions')
  assert.equal((await call(app.base, 'GET', `/api/admin/quiz-runs/${run.runId}`, { cookie: stranger.cookie })).status, 404)

  // The quiz is not deleted while it is being played.
  assert.equal((await call(app.base, 'DELETE', `/api/admin/quizzes/${quiz.id}`, { cookie: coTeacher.cookie })).status, 403)
  const busy = await json<{ reason: string }>(await call(app.base, 'DELETE', `/api/admin/quizzes/${quiz.id}`, { cookie: teacher.cookie }), 409)
  assert.equal(busy.reason, 'live')
  endQuizRun(run.runId)
  assert.equal((await call(app.base, 'DELETE', `/api/admin/quizzes/${quiz.id}`, { cookie: teacher.cookie })).status, 204)
  assert.equal((await call(app.base, 'GET', `/api/admin/quiz-runs/${run.runId}`, { cookie: teacher.cookie })).status, 404)
})

test('pictures: read by their bytes, named by their hash, served with nosniff, a player only the run\'s own', async () => {
  const quiz = await newQuiz()
  const uploaded = await json<QuizMediaUploaded>(await upload(quiz.id, PNG), 201)
  assert.match(uploaded.id, /^[a-f0-9]{64}\.png$/)
  assert.deepEqual(uploaded, { id: uploaded.id, mime: 'image/png', bytes: PNG.length })

  const html = await json<{ reason: string }>(await upload(quiz.id, Buffer.from('<html><script>alert(1)</script>')), 415)
  assert.equal(html.reason, 'bad_image')
  const big = await json<{ reason: string }>(await upload(quiz.id, Buffer.alloc(2 * 1024 * 1024 + 10, 0x89)), 413)
  assert.equal(big.reason, 'too_big')
  assert.equal((await upload(quiz.id, PNG, stranger.cookie)).status, 404)

  const got = await fetch(`${app.base}/api/admin/quizzes/${quiz.id}/media/${uploaded.id}`, { headers: { cookie: teacher.cookie } })
  assert.equal(got.status, 200)
  assert.equal(got.headers.get('content-type'), 'image/png')
  assert.equal(got.headers.get('x-content-type-options'), 'nosniff')
  assert.ok(Buffer.from(await got.arrayBuffer()).equals(PNG))
  assert.equal((await fetch(`${app.base}/api/admin/quizzes/${quiz.id}/media/${uploaded.id}`)).status, 401)
  assert.equal((await fetch(`${app.base}/api/admin/quizzes/${quiz.id}/media/..%2F..%2Fcolloq.db`, { headers: { cookie: teacher.cookie } })).status, 404)

  const pictured = single('Что это?')
  pictured.media = { kind: 'image', id: uploaded.id, alt: 'картинка' }
  const saved = await json<QuizFull>(await save(quiz, { questions: [pictured] }), 200)
  assert.deepEqual(saved.problems, {})
  const run = await json<QuizRunStarted>(await call(app.base, 'POST', `/api/admin/quizzes/${quiz.id}/runs`, { cookie: teacher.cookie }), 201)
  const forPlayer = await fetch(`${app.base}/api/q/runs/${run.runId}/media/${uploaded.id}`)
  assert.equal(forPlayer.status, 200)
  assert.equal(forPlayer.headers.get('x-content-type-options'), 'nosniff')
  assert.match(forPlayer.headers.get('cache-control') ?? '', /immutable/)

  // A picture of the quiz the run's questions do not name is not the player's to fetch.
  const other = await json<QuizMediaUploaded>(await upload(quiz.id, Buffer.concat([PNG, Buffer.from('another')])), 201)
  assert.equal((await fetch(`${app.base}/api/q/runs/${run.runId}/media/${other.id}`)).status, 404)

  // A copy has its own pictures: deleting the original takes none of them.
  const copy = await json<QuizFull>(await call(app.base, 'POST', `/api/admin/quizzes/${quiz.id}/duplicate`, { cookie: coTeacher.cookie }), 201)
  assert.notEqual(copy.id, quiz.id)
  assert.equal(copy.title, 'Квиз (копия)')
  assert.equal(copy.createdBy, coTeacher.teacher.id)
  assert.deepEqual(copy.questions, saved.questions)
  endQuizRun(run.runId)
  assert.equal((await call(app.base, 'DELETE', `/api/admin/quizzes/${quiz.id}`, { cookie: teacher.cookie })).status, 204)
  assert.equal((await fetch(`${app.base}/api/admin/quizzes/${copy.id}/media/${uploaded.id}`, { headers: { cookie: coTeacher.cookie } })).status, 200)
})

test('the downloads are what their names say: a CSV with a BOM and an xlsx package', async () => {
  const quiz = await newQuiz()
  await json<QuizFull>(await save(quiz, { questions: [single('Один?')] }), 200)
  const run = await json<QuizRunStarted>(await call(app.base, 'POST', `/api/admin/quizzes/${quiz.id}/runs`, { cookie: teacher.cookie }), 201)
  joins += 1
  await json<QuizJoined>(await call(app.base, 'POST', `/api/q/${run.pin}/join`, { body: { name: '=cmd|calc' } }), 201)

  const csv = await fetch(`${app.base}/api/admin/quiz-runs/${run.runId}/results.csv`, { headers: { cookie: teacher.cookie } })
  assert.equal(csv.status, 200)
  assert.match(csv.headers.get('content-type') ?? '', /^text\/csv/)
  assert.match(csv.headers.get('content-disposition') ?? '', /attachment; filename=.*\.csv/)
  assert.equal(csv.headers.get('cache-control'), 'private, no-store')
  const bytes = Buffer.from(await csv.arrayBuffer())
  assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf], 'no byte order mark')
  assert.ok(bytes.toString('utf8').includes(`"'=cmd|calc"`), 'a formula reached the CSV live')

  const xlsx = await fetch(`${app.base}/api/admin/quiz-runs/${run.runId}/results.xlsx`, { headers: { cookie: teacher.cookie } })
  assert.equal(xlsx.status, 200)
  assert.equal(xlsx.headers.get('content-type'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  assert.match(xlsx.headers.get('content-disposition') ?? '', /\.xlsx/)
  const book = Buffer.from(await xlsx.arrayBuffer())
  assert.equal(book.readUInt32LE(0), 0x04034b50)
  assert.ok(book.includes(Buffer.from('xl/worksheets/sheet3.xml')))
  assert.equal((await fetch(`${app.base}/api/admin/quiz-runs/${run.runId}/results.xlsx`, { headers: { cookie: stranger.cookie } })).status, 404)

  // The results stay downloadable once the run ended; deleting the run takes them.
  endQuizRun(run.runId)
  assert.equal((await fetch(`${app.base}/api/admin/quiz-runs/${run.runId}/results.csv`, { headers: { cookie: teacher.cookie } })).status, 200)
  assert.equal((await call(app.base, 'DELETE', `/api/admin/quiz-runs/${run.runId}`, { cookie: stranger.cookie })).status, 404)
  assert.equal((await call(app.base, 'DELETE', `/api/admin/quiz-runs/${run.runId}`, { cookie: teacher.cookie })).status, 204)
  assert.equal((await fetch(`${app.base}/api/admin/quiz-runs/${run.runId}/results.csv`, { headers: { cookie: teacher.cookie } })).status, 404)
})

test('joining: a name is required and unique; three hundred joins a minute from one address, then 429', async () => {
  const quiz = await newQuiz()
  await json<QuizFull>(await save(quiz, { questions: [single('Один?')] }), 200)
  const run = await json<QuizRunStarted>(await call(app.base, 'POST', `/api/admin/quizzes/${quiz.id}/runs`, { cookie: teacher.cookie }), 201)
  const joinAs = (name: unknown) => {
    joins += 1
    return call(app.base, 'POST', `/api/q/${run.pin}/join`, { body: { name } })
  }
  const bad = await json<{ reason: string }>(await joinAs('  ​ '), 400)
  assert.equal(bad.reason, 'name_bad')
  const first = await json<QuizJoined>(await joinAs('Ёжик   в тумане'), 201)
  assert.equal(first.name, 'Ёжик в тумане')
  assert.equal(first.runId, run.runId)
  assert.match(first.token, /^[A-Za-z0-9_-]{43}$/)
  const twin = await json<{ reason: string }>(await joinAs('ежик в тумане.'), 409)
  assert.equal(twin.reason, 'name_taken')
  const long = await json<QuizJoined>(await joinAs('x'.repeat(40)), 201)
  assert.equal(long.name.length, 24)

  // A whole hall behind one NAT gets in: three hundred joins a minute from one address.
  let refused = 0
  while (joins < 300) assert.equal((await joinAs(`Игрок ${joins}`)).status, 201)
  const over = await joinAs('Триста первый')
  if (over.status === 429) refused += 1
  assert.equal(refused, 1, 'the 301st join of a minute from one address was let in')
  assert.equal(((await over.json()) as { reason: string }).reason, 'too_often')
  endQuizRun(run.runId)
})

test('the audit log records a quiz made, copied, run and deleted — and not every autosave', async () => {
  const { listAdminEvents } = await import('../server/src/admin/audit-log.js')
  const quiz = await newQuiz()
  await json<QuizFull>(await save(quiz, { questions: [single('Записано?')] }), 200)
  const run = await json<QuizRunStarted>(await call(app.base, 'POST', `/api/admin/quizzes/${quiz.id}/runs`, { cookie: teacher.cookie }), 201)
  endQuizRun(run.runId)
  const copy = await json<QuizFull>(await call(app.base, 'POST', `/api/admin/quizzes/${quiz.id}/duplicate`, { cookie: teacher.cookie }), 201)
  assert.equal((await call(app.base, 'DELETE', `/api/admin/quiz-runs/${run.runId}`, { cookie: teacher.cookie })).status, 204)
  assert.equal((await call(app.base, 'DELETE', `/api/admin/quizzes/${copy.id}`, { cookie: teacher.cookie })).status, 204)

  const mine = listAdminEvents({ limit: 200 }).events.filter(
    (event) => event.target?.type === 'quiz' && (event.target.id === quiz.id || event.target.id === copy.id),
  )
  const seen = mine.map((event) => `${event.action}:${event.target?.id === quiz.id ? 'quiz' : 'copy'}`).sort()
  assert.deepEqual(seen, [
    'quiz.created:copy',
    'quiz.created:quiz',
    'quiz.deleted:copy',
    'quiz.run.deleted:quiz',
    'quiz.run.started:quiz',
  ])
  const started = mine.find((event) => event.action === 'quiz.run.started')!
  assert.equal(started.detail?.pin, run.pin)
  assert.equal(mine.find((event) => event.action === 'quiz.created' && event.target?.id === copy.id)!.detail?.from, quiz.id)
})
