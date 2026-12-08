/**
 * The «Квизы» tab's decisions, without a DOM (web/src/admin/quizzes.ts).
 *
 * The words and numbers a teacher acts on with a hall waiting (Paper «22 ·
 * Квизы», Q1–Q3, R1): which quiz is a draft and why, which question a launch
 * refusal points at, what a pasted table becomes, what the save line says —
 * and the autosave itself, whose one promise is that nothing typed is lost:
 * one request at a time, a keystroke during it sent by the next, a dropped
 * connection waited out, a stale revision stopped rather than overwritten.
 */
import { afterEach, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { setLocaleResolver } from '../shared/i18n.js'
import { newQuestion, type QuizQuestion } from '../shared/quizzes.js'
import type { QuizFull, QuizListRow, QuizSave } from '../shared/quizzes-api.js'
import { AdminApiError } from '../web/src/lib/adminApi.js'
import {
  QuizAutosaver,
  cellLook,
  chartFromRows,
  chartRows,
  chartSummary,
  clockWords,
  copyQuestion,
  difficultyBars,
  draftNote,
  firstProblem,
  groupQuizzes,
  hostPath,
  imageRefusal,
  isDraft,
  launchRun,
  liveByQuiz,
  liveProgress,
  mediaProblem,
  minutesWords,
  moveItem,
  nextQuestion,
  numberField,
  pastedChart,
  percent,
  problemLine,
  questionNote,
  questionNumber,
  quizMeta,
  quizPath,
  quizSeconds,
  readNumber,
  readQuizRoute,
  readStash,
  clearStash,
  quizBody,
  stashDecision,
  stashKey,
  writeStash,
  refusedQuestion,
  rightPerPlayer,
  runIsLive,
  runPath,
  saveFailure,
  saveWords,
  secondsWords,
  type SaveState,
} from '../web/src/admin/quizzes.js'

let locale: 'ru' | 'en' = 'ru'
beforeEach(() => {
  locale = 'ru'
  setLocaleResolver(() => locale)
})
afterEach(() => setLocaleResolver(() => 'ru'))

const row = (over: Partial<QuizListRow> & { title?: string; updatedAt?: number } = {}): QuizListRow => {
  const { title = 'Регрессия', updatedAt = 1000, ...rest } = over
  return {
    quiz: {
      id: title,
      title,
      description: '',
      courseId: null,
      createdBy: 't1',
      revision: 1,
      createdAt: 0,
      updatedAt,
    },
    questions: 10,
    invalid: 0,
    runs: 0,
    lastRunAt: null,
    accuracy: null,
    course: null,
    ...rest,
  }
}

const question = (over: Partial<QuizQuestion> = {}): QuizQuestion => {
  const made = newQuestion(over.kind ?? 'single')
  made.prompt = 'Что такое R²?'
  made.options = made.options.map((option, i) => ({ ...option, text: `вариант ${i + 1}` }))
  if (made.kind === 'single' || made.kind === 'multiple') made.correct = [made.options[0].id]
  return { ...made, ...over }
}

/* ------------------------------------------------------------------ routes */

test('the tab’s addresses read back to the screen that drew them', () => {
  assert.deepEqual(readQuizRoute('/admin/quizzes'), { screen: 'list' })
  assert.deepEqual(readQuizRoute('/admin/quizzes/'), { screen: 'list' })
  assert.deepEqual(readQuizRoute('/admin/quizzes/abc123'), { screen: 'editor', id: 'abc123' })
  assert.deepEqual(readQuizRoute(runPath('abc123', 'run_9')), { screen: 'results', id: 'abc123', runId: 'run_9' })
  // A tail the tab does not know opens the quiz: the id is the part people copy.
  assert.deepEqual(readQuizRoute('/admin/quizzes/abc123/runs'), { screen: 'editor', id: 'abc123' })
  assert.equal(readQuizRoute('/admin/contests'), null)
  assert.equal(quizPath('abc'), '/admin/quizzes/abc')
  assert.equal(quizPath('abc', { question: 'q1' }), '/admin/quizzes/abc?q=q1')
  assert.equal(quizPath('abc', { check: true }), '/admin/quizzes/abc?check=1')
  assert.equal(hostPath('r1'), '/q/host/r1')
})

/* -------------------------------------------------------------------- list */

test('a quiz with no questions or with one that cannot be played is a draft, and says why', () => {
  assert.equal(isDraft({ questions: 0, invalid: 0 }), true)
  assert.equal(isDraft({ questions: 5, invalid: 1 }), true)
  assert.equal(isDraft({ questions: 5, invalid: 0 }), false)
  assert.equal(draftNote({ questions: 0, invalid: 0 }), 'нет ни одного вопроса')
  assert.equal(draftNote({ questions: 5, invalid: 1 }), '1 вопрос не готов к запуску')
  assert.equal(draftNote({ questions: 5, invalid: 3 }), '3 вопроса не готовы к запуску')
  assert.equal(draftNote({ questions: 9, invalid: 5 }), '5 вопросов не готовы к запуску')
  locale = 'en'
  assert.equal(draftNote({ questions: 5, invalid: 2 }), '2 questions are not ready to run')
})

test('the list groups ready quizzes by their last run and drafts by their last edit, and searches', () => {
  const rows = [
    row({ title: 'Старый', lastRunAt: 10 }),
    row({ title: 'Свежий', lastRunAt: 50 }),
    row({ title: 'Ни разу', updatedAt: 99 }),
    row({ title: 'Черновик А', invalid: 2, updatedAt: 5 }),
    row({ title: 'Черновик Б', questions: 0, updatedAt: 7 }),
  ]
  const groups = groupQuizzes(rows)
  assert.deepEqual(
    groups.map((group) => [group.key, group.rows.map((one) => one.quiz.title)]),
    [
      ['ready', ['Свежий', 'Старый', 'Ни разу']],
      ['draft', ['Черновик Б', 'Черновик А']],
    ],
  )
  assert.deepEqual(
    groupQuizzes(rows, 'черн').map((group) => group.key),
    ['draft'],
    'an empty group is not drawn',
  )
  const withCourse = row({ title: 'X', course: { id: 'c', name: 'МЛ' } })
  assert.equal(groupQuizzes([withCourse], 'мл')[0].rows.length, 1, 'the course name is searched too')
})

test('a row’s line says what the quiz is about and whose course it belongs to', () => {
  assert.equal(quizMeta(row()), 'без курса')
  assert.equal(
    quizMeta({ ...row({ course: { id: 'c', name: 'МЛ | базовая' } }), quiz: { ...row().quiz, description: 'Разминка\nвторая строка' } }),
    'Разминка · курс «МЛ | базовая»',
  )
})

test('the live strip: the newest run of a quiz, and where it is', () => {
  const live = liveByQuiz([
    { runId: 'a', quizId: 'q', title: '', pin: '1', phase: 'open', index: 2, total: 12, players: 3, startedAt: 1 },
    { runId: 'b', quizId: 'q', title: '', pin: '2', phase: 'lobby', index: null, total: 12, players: 0, startedAt: 2 },
  ])
  assert.equal(live.get('q')?.runId, 'b')
  assert.deepEqual(liveProgress({ phase: 'open', index: 6, total: 12 }), { label: '7 / 12', share: 7 / 12 })
  assert.deepEqual(liveProgress({ phase: 'lobby', index: null, total: 12 }), { label: 'сбор', share: 0 })
  assert.deepEqual(liveProgress({ phase: 'final', index: null, total: 12 }), { label: 'финал', share: 1 })
  assert.equal(percent(0.684), '68\u00a0%', 'a no-break space: «68» and «%» never part on a narrow row')
  assert.equal(percent(null), '—')
})

/* ------------------------------------------------------------------ editor */

test('a question’s note in the left column', () => {
  assert.equal(questionNote(question()), 'один ответ')
  assert.equal(
    questionNote(question({ kind: 'number', number: { value: 3, tolerance: 0.5 }, points: 'double' })),
    'число ± 0,5 · двойные очки',
  )
  assert.equal(questionNote(question({ kind: 'poll', points: 'none' })), 'опрос · без очков')
  const charted = question({
    media: { kind: 'chart', chart: { type: 'scatter', x: 'x', y: 'y', points: [[1, 2]], bars: [], phones: true } },
  })
  assert.equal(questionNote(charted), 'один ответ · график')
  assert.equal(questionNumber(6), '07')
})

test('the time a quiz takes the hall', () => {
  const questions = [question({ timeLimit: 20, reading: 3 }), question({ timeLimit: 30, reading: 0 })]
  assert.equal(quizSeconds(questions), 53)
  assert.equal(clockWords(340), '5:40')
  assert.equal(clockWords(5), '0:05')
  assert.equal(minutesWords(questions), '~1 мин')
  assert.equal(minutesWords(Array.from({ length: 12 }, () => question({ timeLimit: 20, reading: 3 }))), '~8 мин')
})

test('the first question that cannot be played is named in the quiz’s order', () => {
  const fine = question()
  const unmarked = question({ correct: [] })
  const empty = question({ prompt: '' })
  assert.equal(firstProblem([fine]), null)
  assert.deepEqual(firstProblem([fine, unmarked, empty]), { index: 1, id: unmarked.id, problem: 'correct_none' })
  assert.equal(problemLine(3, 'correct_none'), 'Вопрос 4: не отмечен верный ответ')
})

test('a launch refusal points at the first refused question in the quiz’s order', () => {
  const qs = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
  assert.equal(refusedQuestion({ reason: 'invalid', problems: { c: ['prompt_empty'], b: ['correct_none'] } }, qs), 'b')
  assert.equal(refusedQuestion({ reason: 'invalid', problems: { c: [], b: ['x'] } }, qs), 'b', 'an empty list is no refusal')
  assert.equal(refusedQuestion({ problems: [{ questionId: 'c' }, { id: 'a' }] }, qs), 'a')
  assert.equal(refusedQuestion({ problems: { z: ['x'] } }, qs), 'z', 'one unknown to the screen is still named')
  assert.equal(refusedQuestion({ reason: 'invalid' }, qs), null)
  assert.equal(refusedQuestion(null), null)
})

test('moving, copying and adding questions', () => {
  assert.deepEqual(moveItem(['a', 'b', 'c', 'd'], 0, 2), ['b', 'c', 'a', 'd'])
  assert.deepEqual(moveItem(['a', 'b', 'c'], 2, 0), ['c', 'a', 'b'])
  assert.deepEqual(moveItem(['a', 'b'], 0, 5), ['a', 'b'], 'a move past the end goes nowhere')

  const original = question({ kind: 'multiple' })
  original.correct = [original.options[1].id, original.options[2].id]
  const copy = copyQuestion(original)
  assert.notEqual(copy.id, original.id)
  assert.equal(copy.prompt, original.prompt)
  assert.deepEqual(
    copy.options.map((option) => option.text),
    original.options.map((option) => option.text),
  )
  assert.ok(copy.options.every((option, i) => option.id !== original.options[i].id), 'the options get ids of their own')
  assert.deepEqual(copy.correct, [copy.options[1].id, copy.options[2].id], 'the marks follow their options')
  copy.accepted.push('x')
  assert.deepEqual(original.accepted, [], 'nothing is shared with the original')

  const after = nextQuestion(question({ kind: 'number', timeLimit: 60, reading: 5 }))
  assert.equal(after.kind, 'number')
  assert.equal(after.timeLimit, 60)
  assert.equal(after.reading, 5)
  assert.equal(nextQuestion(question({ kind: 'poll' })).kind, 'single', 'a poll is followed by a question with an answer')
  assert.equal(nextQuestion(null).kind, 'single')
})

/* --------------------------------------------------------------- launching */

test('a launch opens the projector page, or says what stood in its way', async () => {
  const opened: string[] = []
  const tab = { opener: {} } as unknown as Window
  const ok = await launchRun('q1', {
    start: async () => ({ runId: 'r1', pin: '482913' }),
    open: (url) => {
      opened.push(url)
      return tab
    },
  })
  assert.deepEqual(ok, { kind: 'opened', runId: 'r1', pin: '482913' })
  assert.deepEqual(opened, ['/q/host/r1'])
  assert.equal((tab as unknown as { opener: unknown }).opener, null, 'the projector tab gets no handle on the panel')

  const shut = await launchRun('q1', { start: async () => ({ runId: 'r2', pin: '1' }), open: () => null })
  assert.deepEqual(shut, { kind: 'blocked', runId: 'r2', pin: '1', url: '/q/host/r2' })

  const refuse = (status: number, body: unknown) => async () => {
    throw new AdminApiError('нет', status, 'conflict' as never, body)
  }
  assert.deepEqual(
    await launchRun('q1', {
      start: refuse(422, { reason: 'invalid', problems: { b: ['correct_none'], a: ['prompt_empty'] } }),
      questions: [{ id: 'a' }, { id: 'b' }],
      open: () => assert.fail('no tab for a refusal'),
    }),
    { kind: 'invalid', question: 'a' },
  )
  assert.deepEqual(await launchRun('q1', { start: refuse(422, { reason: 'empty' }) }), { kind: 'empty' })
  assert.deepEqual(await launchRun('q1', { start: refuse(401, null) }), { kind: 'failed', message: 'нет', signedOut: true })
  const offline = await launchRun('q1', {
    start: async () => {
      throw new TypeError('fetch failed')
    },
  })
  assert.equal(offline.kind, 'failed')
})

/* ----------------------------------------------------------- visualization */

test('numbers as people type them', () => {
  assert.equal(readNumber('1,5'), 1.5)
  assert.equal(readNumber('−2'), -2)
  assert.equal(readNumber('1 000'), 1000)
  assert.equal(readNumber('1e3'), 1000)
  assert.equal(readNumber('.5'), 0.5)
  assert.equal(readNumber(''), null)
  assert.equal(readNumber('1,'), 1)
  assert.equal(readNumber('abc'), null)
  assert.equal(readNumber('1.2.3'), null)
})

test('a number field shows what it reads back, in both languages', () => {
  // Russian: the decimal comma; a dot is read too (pasted data), but not both at once.
  assert.equal(numberField(1969, 'ru'), '1969')
  assert.equal(numberField(12345.5, 'ru'), '12345,5')
  assert.equal(numberField(-0.25, 'ru'), '-0,25')
  assert.equal(readNumber('12345,5', 'ru'), 12345.5)
  assert.equal(readNumber('1.5', 'ru'), 1.5)
  assert.equal(readNumber('12 345,5', 'ru'), 12345.5)
  assert.equal(readNumber('1,000.5', 'ru'), null)
  assert.equal(readNumber('1,2,3', 'ru'), null)
  // English: no grouping in the field; a comma groups thousands, only where grouping puts it.
  assert.equal(numberField(1969, 'en'), '1969')
  assert.equal(numberField(12345.5, 'en'), '12345.5')
  assert.equal(readNumber('1969', 'en'), 1969)
  assert.equal(readNumber('12345.5', 'en'), 12345.5)
  assert.equal(readNumber('1,969', 'en'), 1969, 'not 1.969')
  assert.equal(readNumber('12,345.5', 'en'), 12345.5)
  assert.equal(readNumber('1,5', 'en'), null, 'a decimal comma in English is refused, not guessed')
  assert.equal(readNumber('12,34', 'en'), null)
  assert.equal(readNumber('−2.5', 'en'), -2.5)
  // Every value round-trips through its field in either language.
  for (const locale of ['ru', 'en'] as const) {
    for (const value of [0, 1969, 12345.5, -0.001, 3.14159, 1e-7, 2.5e21]) {
      assert.equal(readNumber(numberField(value, locale), locale), value, `${locale} ${value}`)
    }
  }
  // Without a language given, the screen's.
  locale = 'en'
  assert.equal(numberField(0.5), '0.5')
  assert.equal(readNumber('1,5'), null)
  locale = 'ru'
  assert.equal(numberField(0.5), '0,5')
  assert.equal(readNumber('1,5'), 1.5)
})

test('the chart table skips blank rows and names the rows that do not read', () => {
  const base = { type: 'scatter' as const, x: 'x', y: 'y', phones: true }
  const built = chartFromRows(base, [
    { a: '1', b: '2' },
    { a: '', b: '' },
    { a: '2,5', b: 'abc' },
    { a: '3', b: '−1' },
  ])
  assert.deepEqual(built.chart.points, [
    [1, 2],
    [3, -1],
  ])
  assert.deepEqual(built.bad, [2])
  assert.equal(mediaProblem({ kind: 'chart', chart: built.chart }, built.bad.length), 'chart_rows')

  const bars = chartFromRows({ ...base, type: 'bar' }, [
    { a: 'Python', b: '12' },
    { a: 'R', b: '3' },
  ])
  assert.deepEqual(bars.chart.bars, [
    { label: 'Python', value: 12 },
    { label: 'R', value: 3 },
  ])
  assert.deepEqual(chartRows(bars.chart), [
    { a: 'Python', b: '12' },
    { a: 'R', b: '3' },
  ])
  assert.equal(chartSummary(bars.chart), '2 столбца · оси x, y')
  assert.equal(mediaProblem({ kind: 'chart', chart: chartFromRows(base, []).chart }), 'chart_empty')
})

test('a pasted df.to_csv() fills the table', () => {
  const csv = ',x,y\n0,0.5,1.3\n1,1.0,0.9\n2,1.5,2.1\n'
  const read = pastedChart(csv)
  assert.ok(read)
  assert.equal(read.bars, false)
  assert.deepEqual(read.rows, [
    { a: '0.5', b: '1.3' },
    { a: '1', b: '0.9' },
    { a: '1.5', b: '2.1' },
  ])
  assert.equal(read.x, 'x')
  const tsv = pastedChart('язык\tголоса\nPython\t12\nR\t3')
  assert.equal(tsv?.bars, true)
  assert.deepEqual(tsv?.rows[0], { a: 'Python', b: '12' })
  assert.equal(pastedChart('просто текст'), null)
})

test('a visualization is applied only when it is whole, a picture only with its words', () => {
  assert.equal(mediaProblem({ kind: 'code', language: 'python', text: '  ' }), 'code_empty')
  assert.equal(mediaProblem({ kind: 'formula', tex: 'x^2' }), null)
  assert.equal(mediaProblem({ kind: 'image', id: '', alt: 'a' }), 'image_missing')
  assert.equal(mediaProblem({ kind: 'image', id: 'f.png', alt: ' ' }), 'alt_missing')
  assert.equal(mediaProblem({ kind: 'image', id: 'f.png', alt: 'гистограмма' }), null)
  assert.equal(imageRefusal({ type: 'image/png', size: 1000 }), null)
  assert.match(imageRefusal({ type: 'image/svg+xml', size: 10 }) ?? '', /PNG/)
  assert.match(imageRefusal({ type: 'image/png', size: 3 * 1024 * 1024 }) ?? '', /2 МБ/)
})

/* ------------------------------------------------------------------ saving */

/** Timers the test moves by hand. */
function fakeTimers() {
  let now = 0
  let seq = 0
  const queue = new Map<number, { at: number; run: () => void }>()
  return {
    timers: {
      set: (run: () => void, ms: number) => {
        seq += 1
        queue.set(seq, { at: now + ms, run })
        return seq
      },
      clear: (handle: unknown) => void queue.delete(handle as number),
    },
    async advance(ms: number): Promise<void> {
      const until = now + ms
      for (;;) {
        const due = [...queue.entries()].filter(([, one]) => one.at <= until).sort((a, b) => a[1].at - b[1].at)[0]
        if (!due) break
        queue.delete(due[0])
        now = due[1].at
        due[1].run()
        await settle()
      }
      now = until
      await settle()
    },
    pending: () => queue.size,
  }
}

const settle = async (): Promise<void> => {
  for (let i = 0; i < 10; i += 1) await Promise.resolve()
}

const full = (revision: number): QuizFull =>
  ({ revision, updatedAt: 0, mayDelete: true }) as unknown as QuizFull

/** A server the test answers by hand: each PUT waits until resolved or rejected. */
function fakeServer() {
  const calls: { save: QuizSave; resolve: (value: QuizFull) => void; reject: (error: unknown) => void }[] = []
  return {
    calls,
    send: (save: QuizSave) =>
      new Promise<QuizFull>((resolve, reject) => {
        calls.push({ save, resolve, reject })
      }),
  }
}

function saverWith(text: { value: string }) {
  const clock = fakeTimers()
  const server = fakeServer()
  const states: SaveState[] = []
  const saver = new QuizAutosaver({
    revision: 1,
    read: () => ({ title: text.value, description: '', courseId: null, questions: [], settings: { board: 'every', shuffle: false } }),
    send: server.send,
    onstate: (state) => states.push(state),
    delay: 800,
    backoff: [1000, 5000],
    now: () => 42,
    timers: clock.timers,
  })
  return { saver, clock, server, states }
}

test('the draft goes a moment after the last keystroke, against its revision', async () => {
  const text = { value: 'a' }
  const { saver, clock, server, states } = saverWith(text)
  saver.touch()
  await clock.advance(500)
  text.value = 'ab'
  saver.touch()
  await clock.advance(500)
  assert.equal(server.calls.length, 0, 'the pause restarts with every keystroke')
  await clock.advance(300)
  assert.equal(server.calls.length, 1)
  assert.equal(server.calls[0].save.title, 'ab')
  assert.equal(server.calls[0].save.revision, 1)
  assert.equal(saver.pending, true)
  server.calls[0].resolve(full(2))
  await settle()
  assert.equal(saver.revision, 2)
  assert.equal(saver.pending, false)
  assert.deepEqual(states.at(-1), { kind: 'saved', at: 42 })
})

test('a keystroke during a save is sent by the next one, never two at once', async () => {
  const text = { value: 'a' }
  const { saver, clock, server } = saverWith(text)
  saver.touch()
  await clock.advance(800)
  assert.equal(server.calls.length, 1)
  text.value = 'abc'
  saver.touch()
  await clock.advance(5000)
  assert.equal(server.calls.length, 1, 'one PUT in flight at a time')
  server.calls[0].resolve(full(2))
  await settle()
  await clock.advance(800)
  assert.equal(server.calls.length, 2)
  assert.equal(server.calls[1].save.title, 'abc')
  assert.equal(server.calls[1].save.revision, 2, 'the next save goes against the answer’s revision')
})

test('a dropped connection keeps the draft and tries again with growing pauses', async () => {
  const text = { value: 'a' }
  const { saver, clock, server, states } = saverWith(text)
  saver.touch()
  await clock.advance(800)
  server.calls[0].reject(new AdminApiError('нет связи', 0, 'network' as never))
  await settle()
  assert.equal(states.at(-1)?.kind, 'retrying')
  assert.equal(saver.pending, true)
  text.value = 'ab'
  saver.touch()
  await clock.advance(999)
  assert.equal(server.calls.length, 1, 'a keystroke does not cut the pause short')
  await clock.advance(1)
  assert.equal(server.calls.length, 2)
  assert.equal(server.calls[1].save.title, 'ab', 'the retry carries what was typed meanwhile')
  server.calls[1].reject(new AdminApiError('502', 502, 'server' as never))
  await settle()
  await clock.advance(4999)
  assert.equal(server.calls.length, 2)
  await clock.advance(1)
  assert.equal(server.calls.length, 3)
  server.calls[2].resolve(full(2))
  await settle()
  assert.equal(states.at(-1)?.kind, 'saved')
})

test('a stale revision stops the saving until the teacher chooses', async () => {
  const text = { value: 'a' }
  const { saver, clock, server, states } = saverWith(text)
  saver.touch()
  await clock.advance(800)
  server.calls[0].reject(new AdminApiError('изменён', 409, 'conflict' as never, { reason: 'stale', revision: 7 }))
  await settle()
  assert.deepEqual(states.at(-1), { kind: 'stale', revision: 7 })
  text.value = 'ab'
  saver.touch()
  await clock.advance(60_000)
  assert.equal(server.calls.length, 1, 'nothing more goes over the other tab’s version')
  assert.equal(saver.pending, true, 'and the text is still to be saved')
  assert.equal(await saver.flush(), false)

  const kept = saver.overwrite(7)
  await settle()
  assert.equal(server.calls.length, 2)
  assert.equal(server.calls[1].save.revision, 7)
  assert.equal(server.calls[1].save.title, 'ab')
  server.calls[1].resolve(full(8))
  assert.equal(await kept, true)

  saver.rebase(20)
  assert.equal(saver.revision, 20)
  assert.equal(saver.pending, false)
  assert.deepEqual(states.at(-1), { kind: 'saved', at: null })
})

test('a refusal for good stops the saving and keeps the text', async () => {
  const text = { value: 'a' }
  const failures: unknown[] = []
  const clock = fakeTimers()
  const server = fakeServer()
  const saver = new QuizAutosaver({
    revision: 1,
    read: () => ({ title: text.value, description: '', courseId: null, questions: [], settings: { board: 'every', shuffle: false } }),
    send: server.send,
    onstate: () => {},
    onfailure: (failure) => failures.push(failure),
    timers: clock.timers,
  })
  saver.touch()
  await clock.advance(800)
  server.calls[0].reject(new AdminApiError('войдите', 401, 'unauthenticated' as never))
  await settle()
  assert.deepEqual(failures, [{ kind: 'fail', message: 'войдите', signedOut: true }])
  saver.touch()
  await clock.advance(10_000)
  assert.equal(server.calls.length, 1)
  const again = saver.retry()
  await settle()
  server.calls[1].resolve(full(2))
  assert.equal(await again, true)
})

test('flush sends at once and waits for the answer', async () => {
  const text = { value: 'a' }
  const { saver, server } = saverWith(text)
  assert.equal(await saver.flush(), true, 'nothing to send is done')
  saver.touch()
  const done = saver.flush()
  await settle()
  assert.equal(server.calls.length, 1)
  server.calls[0].resolve(full(2))
  assert.equal(await done, true)
  assert.equal(saver.pending, false)
})

test('how a failed save is met, and what the bar says', () => {
  assert.deepEqual(saveFailure(new AdminApiError('x', 409, 'conflict' as never, { reason: 'stale', revision: 3 })), {
    kind: 'stale',
    revision: 3,
  })
  assert.equal(saveFailure(new AdminApiError('x', 409, 'conflict' as never, { reason: 'live' })).kind, 'fail')
  for (const status of [0, 408, 429, 500, 503]) {
    assert.equal(saveFailure(new AdminApiError('x', status, 'server' as never)).kind, 'retry', String(status))
  }
  assert.equal(saveFailure(new AdminApiError('x', 413, 'too_big' as never)).kind, 'fail')
  assert.equal(saveFailure(new TypeError('fetch failed')).kind, 'retry')

  const at = new Date(2026, 11, 7, 14, 2).getTime()
  assert.deepEqual(saveWords({ kind: 'saved', at }), { text: 'Сохранено 14:02', tone: 'calm' })
  assert.equal(saveWords({ kind: 'saving' }).tone, 'busy')
  assert.equal(saveWords({ kind: 'retrying', message: '' }).tone, 'warning')
  assert.equal(saveWords({ kind: 'stale', revision: null }).tone, 'danger')
})

/* --------------------------------------------------------------- the stash */

/** sessionStorage as the browser has it, in a Map. */
function fakeStore() {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  }
}

/** One question for every copy of the server's quiz: its option ids are random per question made. */
const stored = question({ id: 'q1' })

const server = (revision: number, title = 'Регрессия'): QuizFull =>
  ({
    id: 'qz',
    revision,
    title,
    description: '',
    courseId: null,
    questions: [stored],
    settings: { board: 'every', shuffle: false },
  }) as unknown as QuizFull

test('unsent edits are kept in the tab and read back whole', () => {
  const store = fakeStore()
  const body = { ...quizBody(server(3)), title: 'Регрессия, черновик' }
  writeStash(store, { id: 'qz', revision: 3, at: 1234, body: JSON.stringify(body) })
  assert.ok(store.map.has(stashKey('qz')))
  assert.deepEqual(readStash(store, 'qz'), { id: 'qz', revision: 3, at: 1234, body: JSON.parse(JSON.stringify(body)) })
  assert.equal(readStash(store, 'other'), null)
  // A broken or foreign entry is no draft.
  store.map.set(stashKey('qz'), '{"id":"qz","revision":3,"at":1,"body":{"title":5}}')
  assert.equal(readStash(store, 'qz'), null)
  store.map.set(stashKey('qz'), 'not json')
  assert.equal(readStash(store, 'qz'), null)
  clearStash(store, 'qz')
  assert.equal(store.map.size, 0)
  // No storage at all (a sandboxed frame): nothing breaks.
  writeStash(null, { id: 'qz', revision: 1, at: 1, body: '{}' })
  assert.equal(readStash(null, 'qz'), null)
  const overQuota = {
    ...fakeStore(),
    setItem: () => {
      throw new Error('QuotaExceededError')
    },
  }
  assert.doesNotThrow(() => writeStash(overQuota, { id: 'qz', revision: 1, at: 1, body: '{}' }), 'the draft stays on screen')
})

test('a kept draft is put back when nobody saved since, offered when somebody did', () => {
  const store = fakeStore()
  const mine = { ...quizBody(server(3)), title: 'Моё' }
  writeStash(store, { id: 'qz', revision: 3, at: 1, body: JSON.stringify(mine) })
  const kept = readStash(store, 'qz')
  assert.equal(stashDecision(null, server(3)), 'none')
  assert.equal(stashDecision(kept, server(3)), 'restore', 'same revision: my edits go on top')
  assert.equal(stashDecision(kept, server(5)), 'offer', 'the server moved on: the teacher chooses')
  assert.equal(stashDecision(kept, server(5, 'Моё')), 'drop', 'the server already has exactly this')
  // The same draft with its keys in another order is still the same draft.
  const reordered = JSON.parse(JSON.stringify(mine), (_, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).reverse())
      : value,
  )
  writeStash(store, { id: 'qz', revision: 2, at: 1, body: JSON.stringify(reordered) })
  assert.equal(stashDecision(readStash(store, 'qz'), server(9, 'Моё')), 'drop')
})

/* ----------------------------------------------------------------- results */

test('results: live runs, times, the easiest and hardest questions, the cells', () => {
  assert.equal(runIsLive({ endedAt: null, phase: 'open' }), true)
  assert.equal(runIsLive({ endedAt: 5, phase: 'final' }), false)
  assert.equal(secondsWords(6800), '6,8 с')
  assert.equal(secondsWords(14_200), '14 с')
  assert.equal(secondsWords(null), '—')

  const bars = difficultyBars([
    { index: 0, id: 'a', share: 0.9 },
    { index: 1, id: 'b', share: 0.4 },
    { index: 2, id: 'c', share: null },
    { index: 3, id: 'd', share: 0.6 },
  ])
  assert.deepEqual(
    bars.map((bar) => bar.tone),
    ['easiest', 'hardest', 'poll', 'plain'],
  )
  assert.deepEqual(
    difficultyBars([
      { index: 0, id: 'a', share: 0.5 },
      { index: 1, id: 'b', share: 0.5 },
    ]).map((bar) => bar.tone),
    ['plain', 'plain'],
    'equal questions are neither',
  )

  assert.equal(
    rightPerPlayer([{ right: 8 }, { right: 9 }], [{ kind: 'single' }, { kind: 'poll' }, { kind: 'number' }]),
    '8,5 верных из 2 на человека',
  )
  assert.equal(rightPerPlayer([], []), null)
  assert.deepEqual(cellLook({ correct: true, points: 900, timeMs: 1 }), { mark: '✓', tone: 'right' })
  assert.deepEqual(cellLook({ correct: false, points: 0, timeMs: 1 }), { mark: '✗', tone: 'wrong' })
  assert.deepEqual(cellLook({ correct: 'none', points: 0, timeMs: null }), { mark: '—', tone: 'none' })
  assert.deepEqual(cellLook({ correct: null, points: 0, timeMs: 1 }), { mark: '•', tone: 'poll' })
})
