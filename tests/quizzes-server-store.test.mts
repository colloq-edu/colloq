/**
 * The quizzes' rows and arithmetic (server/src/quizzes/store.ts, tally.ts,
 * results.ts, export.ts, xlsx.ts, media.ts), without a socket.
 *
 * What is checked is what breaks quietly: a removed player's name that stays
 * taken, a PIN two live runs share, a streak a poll breaks, a tie decided by
 * the alphabet instead of the clock, a CSV that runs a formula in Excel, a
 * workbook Excel «repairs». Each has its test here; the live wire has its own
 * file (quizzes-server-live.test.mts), the doors theirs
 * (quizzes-server-doors.test.mts).
 */
import './_env.mts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import { newQuestion, scoreAnswer, type QuizQuestion } from '../shared/quizzes.js'
import { db } from '../server/src/db.js'
import {
  addPlayer,
  answersOf,
  createQuiz,
  createRun,
  deleteQuizRows,
  getQuiz,
  getRun,
  insertAnswer,
  kickPlayer,
  liveRuns,
  playerByToken,
  playersOf,
  runByPin,
  runHead,
  runScores,
  saveQuiz,
  tokenHash,
  writeEnded,
  type StoredAnswer,
} from '../server/src/quizzes/store.js'
import { bookOf, distributionOf, factsOf, noteAnswer, publicQuestion, standingsThrough } from '../server/src/quizzes/tally.js'
import { runTables } from '../server/src/quizzes/results.js'
import { answerText, csvField, resultSheets, resultsCsv } from '../server/src/quizzes/export.js'
import { columnName, workbook } from '../server/src/quizzes/xlsx.js'
import { copyQuizMedia, mediaDir, readQuizMedia, removeQuizMedia, saveQuizMedia, sniffImage } from '../server/src/quizzes/media.js'

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('rest of a png')])

function single(prompt: string, texts: string[], right: number): QuizQuestion {
  const q = newQuestion('single')
  q.prompt = prompt
  q.options = texts.map((text, i) => ({ id: `o${i}`, text }))
  q.correct = [`o${right}`]
  q.reading = 0
  return q
}

function quizWith(questions: QuizQuestion[]) {
  return createQuiz({ title: 'Квиз', description: '', courseId: null, questions, settings: { board: 'every', shuffle: false }, createdBy: null })
}

function answer(question: QuizQuestion, index: number, playerId: string, value: StoredAnswer['answer'], timeMs: number): StoredAnswer {
  const score = scoreAnswer(question, value, timeMs)
  return { question: index, playerId, answer: value, correct: score.correct, share: score.share, points: score.points, timeMs, answeredAt: Date.now() }
}

test('a quiz saves whole against its revision, and a stale save is refused', () => {
  const quiz = quizWith([single('Столица Франции?', ['Берлин', 'Париж'], 1)])
  assert.equal(quiz.revision, 1)
  const fields = { title: 'Новое', description: 'd', courseId: null, questions: quiz.questions, settings: quiz.settings }
  const saved = saveQuiz(quiz.id, 1, fields)
  assert.ok(saved && saved !== 'stale')
  assert.equal(saved.revision, 2)
  assert.equal(saved.title, 'Новое')
  assert.equal(saveQuiz(quiz.id, 1, fields), 'stale', 'a second tab with revision 1 overwrote revision 2')
  assert.equal(saveQuiz('nope', 1, fields), null)
})

test('a run freezes the questions; its PIN is six digits, unique while it lives, released when it ends', () => {
  const quiz = quizWith([single('2 + 2?', ['3', '4'], 1)])
  const run = createRun(quiz, null)!
  assert.match(run.pin, /^[1-9]\d{5}$/)
  // The quiz changes after the start; the run keeps what was asked.
  saveQuiz(quiz.id, 1, { title: 'x', description: '', courseId: null, questions: [single('Другой', ['a', 'b'], 0)], settings: quiz.settings })
  assert.equal(getRun(run.runId)!.questions[0].prompt, '2 + 2?')
  // The PIN's door and the socket's read a few columns, not the frozen questions.
  assert.deepEqual(runByPin(run.pin), { id: run.runId, title: 'Квиз', phase: 'lobby', locked: false })
  assert.deepEqual(runHead(run.runId), { quizId: quiz.id, endedAt: null })
  assert.equal(runHead('nosuchrun'), null)
  // The partial unique index: a second live run cannot take the same PIN.
  const second = createRun(quiz, null)!
  assert.notEqual(second.pin, run.pin)
  assert.throws(() => db.prepare('UPDATE quiz_runs SET pin = ? WHERE id = ?').run(run.pin, second.runId), /UNIQUE/)
  assert.ok(writeEnded(second.runId))
  assert.ok(writeEnded(run.runId))
  const ended = getRun(run.runId)!
  assert.equal(ended.pin, null)
  assert.equal(ended.phase, 'final')
  assert.equal(runByPin(run.pin), null)
  assert.ok(!liveRuns().some((r) => r.id === run.runId))
  // Two ended runs hold no PIN, and the index lets them both be NULL.
  const other = createRun(quiz, null)!
  assert.ok(writeEnded(other.runId))
})

test('a name is unique in a run case and ё aside; a removed player frees it, and only for a new token', () => {
  const quiz = quizWith([single('q', ['a', 'b'], 0)])
  const { runId } = createRun(quiz, null)!
  const first = addPlayer(runId, { name: 'Алёна', nameKey: 'алена', token: 't1', address: null }, 1)
  assert.ok(typeof first === 'object')
  assert.equal(addPlayer(runId, { name: 'АЛЕНА', nameKey: 'алена', token: 't2', address: null }, 2), 'taken')
  assert.ok(kickPlayer(runId, first.id))
  assert.equal(kickPlayer(runId, first.id), false, 'a player is removed once')
  const again = addPlayer(runId, { name: 'Алена', nameKey: 'алена', token: 't3', address: null }, 3)
  assert.ok(typeof again === 'object', 'the removed player kept the name taken')
  assert.equal(playerByToken(runId, 't1')!.kickedAt !== null, true)
  assert.equal(playerByToken(runId, 't3')!.id, again.id)
  // Only the hash of a token is kept.
  const stored = db.prepare('SELECT token_hash FROM quiz_players WHERE run_id = ? AND id = ?').get(runId, again.id) as { token_hash: string }
  assert.equal(stored.token_hash, tokenHash('t3'))
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM quiz_players WHERE run_id = ?').all(runId)).includes('"t3"'))
  assert.equal(playersOf(runId).length, 2)
})

test('an answer is taken once per question per player', () => {
  const q = single('q', ['a', 'b'], 0)
  const quiz = quizWith([q])
  const { runId } = createRun(quiz, null)!
  const a = answer(q, 0, 'p1', { kind: 'single', option: 'o0' }, 500)
  assert.equal(insertAnswer(runId, a), true)
  assert.equal(insertAnswer(runId, { ...a, answer: { kind: 'single', option: 'o1' } }), false)
  assert.deepEqual(answersOf(runId).map((row) => row.answer), [{ kind: 'single', option: 'o0' }])
})

test('places are distinct, a tie goes to the faster total, and a poll neither breaks nor extends a streak', () => {
  const q0 = single('q0', ['a', 'b'], 0)
  const poll = newQuestion('poll')
  poll.prompt = 'опрос'
  poll.options = [{ id: 'p0', text: 'да' }, { id: 'p1', text: 'нет' }]
  const q2 = single('q2', ['a', 'b'], 1)
  const questions = [q0, poll, q2]
  const players = [{ id: 'ann', name: 'Аня' }, { id: 'bob', name: 'Боря' }, { id: 'cat', name: 'Вера' }]
  const book = bookOf([
    answer(q0, 0, 'ann', { kind: 'single', option: 'o0' }, 2000),
    answer(q0, 0, 'bob', { kind: 'single', option: 'o0' }, 2000),
    answer(poll, 1, 'ann', { kind: 'poll', option: 'p0' }, 100),
    answer(q2, 2, 'ann', { kind: 'single', option: 'o1' }, 4000),
    answer(q2, 2, 'bob', { kind: 'single', option: 'o1' }, 4000),
  ])
  const standings = standingsThrough(questions, players, book, 2)
  /*
   * Ann and Bob both got 2 right at the same times: same points. Ann answered
   * the poll in 100 ms, Bob let it pass — and a question asked and left
   * unanswered costs its whole limit in the tie-break, so skipping never
   * beats answering.
   */
  const [first, second, third] = standings.ranked
  assert.equal(first.score, second.score)
  assert.equal(first.playerId, 'ann', 'skipping the poll beat answering it')
  assert.equal(second.playerId, 'bob')
  assert.deepEqual([first.place, second.place, third.place], [1, 2, 3])
  assert.equal(standings.byId.get('bob')!.timeMs, 2000 + poll.timeLimit * 1000 + 4000)
  assert.equal(standings.byId.get('bob')!.answeredMs, 6000)
  assert.equal(standings.byId.get('cat')!.timeMs, (q0.timeLimit + poll.timeLimit + q2.timeLimit) * 1000)
  // Both answering everything, the faster total wins, whatever the alphabet says.
  noteAnswer(book, answer(poll, 1, 'bob', { kind: 'poll', option: 'p1' }, 50))
  assert.equal(standingsThrough(questions, players, book, 2).ranked[0].playerId, 'bob', 'the tie went to the alphabet, not to the faster total')
  book.get(1)!.delete('bob')
  assert.equal(standings.byId.get('ann')!.streak, 2, 'the poll between two right answers broke the streak')
  assert.equal(standings.byId.get('bob')!.streak, 2, 'a poll left unanswered broke the streak')
  assert.equal(standings.byId.get('cat')!.streak, 0)
  // Through question 0 only.
  assert.equal(standingsThrough(questions, players, book, 0).byId.get('ann')!.gained, q0.points === 'standard' ? book.get(0)!.get('ann')!.points : 0)
  const facts = factsOf(questions, book, () => true, 3, 2, 90_000)
  assert.equal(facts.players, 3)
  assert.equal(facts.durationMs, 90_000)
  // Both scored questions went 2 of 3: nothing is easier or harder, so the
  // screen gets the average alone instead of «№1 — easiest and hardest».
  assert.equal(facts.easiest, null)
  assert.equal(facts.hardest, null)
  assert.ok(Math.abs(facts.averageShare! - 2 / 3) < 1e-9)
})

test('the distribution counts options, truefalse, order places and top answers', () => {
  const multi = newQuestion('multiple')
  multi.options = [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }]
  multi.correct = ['a', 'b']
  const d1 = distributionOf(multi, [
    answer(multi, 0, 'p1', { kind: 'multiple', options: ['a', 'b'] }, 1000),
    answer(multi, 0, 'p2', { kind: 'multiple', options: ['a', 'c'] }, 3000),
  ], 3)
  assert.deepEqual(d1.options, { a: 2, b: 1, c: 1 })
  assert.equal(d1.right, 1)
  assert.equal(d1.answered, 2)
  assert.equal(d1.players, 3)
  assert.equal(d1.averageMs, 2000)

  const text = newQuestion('text')
  text.accepted = ['Ёж']
  const d2 = distributionOf(text, [
    answer(text, 0, 'p1', { kind: 'text', value: 'еж' }, 1),
    answer(text, 0, 'p2', { kind: 'text', value: 'ЕЖ.' }, 1),
    answer(text, 0, 'p3', { kind: 'text', value: 'кот' }, 1),
  ], 3)
  assert.equal(d2.top[0].count, 2)
  assert.equal(d2.top[0].correct, true)
  assert.equal(d2.top[1].value, 'кот')

  const tf = newQuestion('truefalse')
  const d3 = distributionOf(tf, [answer(tf, 0, 'p1', { kind: 'truefalse', value: false }, 1)], 1)
  assert.deepEqual(d3.options, { true: 0, false: 1 })

  const order = newQuestion('order')
  order.options = [{ id: 'x', text: '1' }, { id: 'y', text: '2' }, { id: 'z', text: '3' }]
  const d4 = distributionOf(order, [answer(order, 0, 'p1', { kind: 'order', items: ['x', 'z', 'y'] }, 1)], 1)
  assert.deepEqual(d4.options, { x: 1, y: 0, z: 0 })
})

test('a question being asked carries no key, a player\'s own shuffle, and no projector-only chart', () => {
  const q = single('q', ['a', 'b', 'c', 'd', 'e', 'f'], 2)
  q.kind = 'multiple'
  q.correct = ['o2', 'o3']
  q.media = { kind: 'chart', chart: { type: 'bar', x: '', y: '', points: [], bars: [{ label: 'a', value: 1 }], phones: false } }
  const settings = { board: 'every' as const, shuffle: true }
  const host = publicQuestion(q, { host: true, playerId: null }, settings)
  const phone = publicQuestion(q, { host: false, playerId: 'p1' }, settings)
  for (const view of [host, phone]) {
    assert.ok(!('correct' in view) && !('accepted' in view) && !('truth' in view) && !('number' in view) && !('explanation' in view))
  }
  assert.deepEqual(host.options.map((o) => o.id), q.options.map((o) => o.id), 'the projector shows the author\'s order')
  assert.deepEqual(new Set(phone.options.map((o) => o.id)), new Set(q.options.map((o) => o.id)))
  assert.equal(host.rightCount, 2)
  assert.equal(phone.rightCount, null)
  assert.notEqual(host.media, null)
  assert.equal(phone.media, null, 'a chart kept for the projector reached a phone')
  assert.deepEqual(publicQuestion(q, { host: false, playerId: 'p1' }, settings, false).options, [], 'the reading pause showed the options')
})

test('results, the CSV and the workbook agree on places; the CSV defuses formulas', async () => {
  const q0 = single('Что выведет `print(1)`?', ['1', '=2+2'], 0)
  const q1 = newQuestion('number')
  q1.prompt = 'Сколько?'
  q1.number = { value: 42, tolerance: 0 }
  q1.reading = 0
  const quiz = quizWith([q0, q1])
  const { runId } = createRun(quiz, null)!
  const players = ['=HYPERLINK("http://x")', 'Боря', 'Удалённый'].map((name, i) =>
    addPlayer(runId, { name, nameKey: name.toLowerCase(), token: `tok-${i}`, address: null }, i) as { id: string },
  )
  insertAnswer(runId, answer(q0, 0, players[0].id, { kind: 'single', option: 'o0' }, 1000))
  insertAnswer(runId, answer(q0, 0, players[1].id, { kind: 'single', option: 'o1' }, 2000))
  insertAnswer(runId, answer(q1, 1, players[0].id, { kind: 'number', value: 42 }, 3000))
  insertAnswer(runId, answer(q0, 0, players[2].id, { kind: 'single', option: 'o0' }, 500))
  kickPlayer(runId, players[2].id)
  db.prepare('UPDATE quiz_runs SET current = 1 WHERE id = ?').run(runId)
  writeEnded(runId)

  const run = getRun(runId)!
  const tables = runTables(run)
  const results = tables.results
  assert.equal(results.run.players, 2)
  assert.deepEqual(results.players.map((p) => [p.place, p.removed]), [[1, false], [2, false], [3, true]], 'a removed player ranked among those still in')
  assert.equal(results.players[0].name, '=HYPERLINK("http://x")')
  assert.deepEqual(results.players[1].cells.map((c) => c.correct), [false, 'none'])
  assert.deepEqual(results.players[2].cells.map((c) => c.correct), [true, 'none'], 'the removed player\'s answers left their row')
  // The removed player's answer counts in their own row only: one denominator, the players still in.
  assert.deepEqual(
    results.questions.map((x) => [x.asked, x.answered, x.right, x.share]),
    [[true, 2, 1, 0.5], [true, 1, 1, 0.5]],
  )
  assert.equal(results.questions[0].rows[0].count, 1)
  assert.equal(results.run.accuracy, 0.5)
  assert.equal(runScores(quiz.id).get(runId)!.accuracy, 0.5, 'SQL and the results disagree on accuracy')
  assert.equal(runScores(quiz.id).get(runId)!.players, 2)
  assert.equal(results.questions[0].rows[0].label, 'A')
  assert.equal(results.finished, 1)
  assert.equal(results.medianMs, 2000)

  const csv = resultsCsv(results)
  assert.ok(csv.startsWith('﻿'), 'no byte order mark: Excel garbles the Cyrillic headers')
  assert.ok(csv.includes(`"'=HYPERLINK(""http://x"")"`), 'a formula in a name reached the CSV live')
  assert.ok(csv.endsWith('\r\n'))
  assert.equal(csvField('-1'), `"'-1"`)
  assert.equal(csvField(12), '"12"')
  const lines = csv.slice(1).trimEnd().split('\r\n')
  assert.equal(lines.length, 4)
  assert.match(lines[0], /^"Место","Имя","Очки","Верно","Ответов","Среднее время, с","В1","В2"$/)

  assert.equal(answerText(q0, { kind: 'single', option: 'o1' }), 'B · =2+2')
  assert.equal(columnName(0), 'A')
  assert.equal(columnName(25), 'Z')
  assert.equal(columnName(26), 'AA')
  assert.equal(columnName(105), 'DB')

  const bytes = await workbook(resultSheets(run, tables))
  assert.equal(bytes.readUInt32LE(0), 0x04034b50)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quiz-xlsx-'))
  try {
    const file = path.join(dir, 'results.xlsx')
    fs.writeFileSync(file, bytes)
    // An archive every unzip reads, with the parts Excel looks for.
    const listing = execFileSync('unzip', ['-l', file], { encoding: 'utf8' })
    for (const part of ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/styles.xml', 'xl/worksheets/sheet3.xml']) {
      assert.ok(listing.includes(part), `${part} is missing:\n${listing}`)
    }
    const cells = readWorkbook(file)
    assert.deepEqual(cells.sheets, ['Итоги', 'Вопросы', 'Ответы'])
    assert.equal(cells.values.Итоги.A1, 'Место')
    assert.equal(cells.values.Итоги.B2, '=HYPERLINK("http://x")', 'a name became something other than text')
    assert.equal(cells.values.Итоги.C2, String(results.players[0].score))
    assert.equal(cells.values.Итоги.B4, 'Удалённый (Удалён)')
    assert.equal(cells.values.Вопросы.C2, 'Что выведет `print(1)`?')
    assert.equal(cells.values.Ответы.A1, 'Игрок')
    assert.equal(cells.bold, true, 'the header row is not bold')
    if (cells.openpyxl) assert.equal(cells.openpyxl, 'Место')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

/**
 * The workbook read back by a reader that is not ours: Python's zipfile and
 * ElementTree, every part parsed as XML; openpyxl too when it is installed.
 */
function readWorkbook(file: string): { sheets: string[]; values: Record<string, Record<string, string>>; bold: boolean; openpyxl: string | null } {
  const script = String.raw`
import json, sys, zipfile, xml.etree.ElementTree as ET
ns = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
z = zipfile.ZipFile(sys.argv[1])
assert z.testzip() is None
for name in z.namelist():
    ET.fromstring(z.read(name))
wb = ET.fromstring(z.read('xl/workbook.xml'))
sheets = [s.get('name') for s in wb.find('m:sheets', ns)]
values = {}
for i, name in enumerate(sheets):
    root = ET.fromstring(z.read('xl/worksheets/sheet%d.xml' % (i + 1)))
    cells = {}
    for c in root.iter('{%s}c' % ns['m']):
        t = c.find('m:is/m:t', ns)
        v = c.find('m:v', ns)
        cells[c.get('r')] = t.text if t is not None else (v.text if v is not None else '')
    values[name] = cells
styles = ET.fromstring(z.read('xl/styles.xml'))
fonts = styles.find('m:fonts', ns)
first = ET.fromstring(z.read('xl/worksheets/sheet1.xml')).find('.//m:c', ns)
xf = styles.find('m:cellXfs', ns)[int(first.get('s', '0'))]
bold = fonts[int(xf.get('fontId'))].find('m:b', ns) is not None
try:
    import openpyxl
    book = openpyxl.load_workbook(sys.argv[1])
    loaded = book[sheets[0]]['A1'].value
except ImportError:
    loaded = None
print(json.dumps({'sheets': sheets, 'values': values, 'bold': bold, 'openpyxl': loaded}))
`
  const out = spawnSync('python3', ['-I', '-c', script, file], { encoding: 'utf8' })
  assert.equal(out.status, 0, out.stderr)
  return JSON.parse(out.stdout)
}

test('a picture is kept by its bytes\' hash and type; anything else is refused', () => {
  const quiz = quizWith([])
  assert.equal(sniffImage(PNG), 'png')
  assert.equal(sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'jpg')
  assert.equal(sniffImage(Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1')), 'webp')
  assert.equal(sniffImage(Buffer.from('GIF89a......')), 'gif')
  assert.equal(sniffImage(Buffer.from('<svg onload="alert(1)"/>')), null)
  const saved = saveQuizMedia(quiz.id, PNG)
  assert.ok(typeof saved === 'object')
  assert.match(saved.id, /^[a-f0-9]{64}\.png$/)
  assert.equal(saved.mime, 'image/png')
  assert.deepEqual(saveQuizMedia(quiz.id, PNG), saved, 'the same picture twice is one file')
  assert.equal(saveQuizMedia(quiz.id, Buffer.from('<html>')), 'bad_image')
  assert.equal(saveQuizMedia(quiz.id, Buffer.alloc(2 * 1024 * 1024 + 1, 0x89)), 'too_big')
  assert.ok(readQuizMedia(quiz.id, saved.id)!.equals(PNG))
  assert.ok(mediaDir(quiz.id).startsWith(path.join(process.env.DATA_DIR!, 'quizzes')))
  assert.equal(readQuizMedia(quiz.id, '../../colloq.db'), null)

  const copy = quizWith([])
  copyQuizMedia(quiz.id, copy.id, [saved.id])
  removeQuizMedia(quiz.id)
  assert.equal(readQuizMedia(quiz.id, saved.id), null)
  assert.ok(readQuizMedia(copy.id, saved.id)!.equals(PNG), 'deleting the original took the copy\'s picture')
})

test('a quiz is not deleted while a run of it lives', () => {
  const quiz = quizWith([single('q', ['a', 'b'], 0)])
  const { runId } = createRun(quiz, null)!
  assert.equal(deleteQuizRows(quiz.id), 'live')
  assert.ok(getQuiz(quiz.id))
  writeEnded(runId)
  assert.equal(deleteQuizRows(quiz.id), true)
  assert.equal(getQuiz(quiz.id), null)
  assert.equal(getRun(runId), null)
})
