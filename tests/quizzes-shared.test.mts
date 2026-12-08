/**
 * The quiz rules both sides apply (shared/quizzes.ts) and the QR encoder
 * (shared/qr.ts): scoring with speed and partial credit, reading untrusted
 * answers, what makes a question playable, the inline markup, pasted chart
 * data, distinct places, PINs and names.
 *
 * The QR test renders codes with resvg and reads them back with zbarimg when
 * the machine has it (a Mac with Homebrew's zbar does; CI may not).
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  answerShare,
  changeKind,
  chartFromText,
  maxScore,
  newQuestion,
  niceTicks,
  normalizeAnswerText,
  optionsFor,
  pinSpaced,
  playerNameKey,
  questionProblems,
  quizTextParts,
  rankStandings,
  readAnswer,
  readPin,
  readPlayerName,
  readQuestion,
  scoreAnswer,
  seededShuffle,
  type QuizQuestion,
} from '../shared/quizzes.js'
import { qrMatrix, qrPath } from '../shared/qr.js'

function single(): QuizQuestion {
  const q = newQuestion('single')
  q.prompt = 'Какая модель?'
  q.options = q.options.map((o, i) => ({ ...o, text: ['Прямая', 'Парабола', 'Экспонента', 'Константа'][i] }))
  q.correct = [q.options[2].id]
  return q
}

test('a right answer earns the whole base at once and half of it at the last moment', () => {
  const q = single()
  const right = { kind: 'single', option: q.options[2].id } as const
  assert.deepEqual(scoreAnswer(q, right, 0), { correct: true, share: 1, points: 1000 })
  assert.equal(scoreAnswer(q, right, 10_000).points, 750)
  assert.equal(scoreAnswer(q, right, 20_000).points, 500)
  // A late clock never takes it below half, an early one never above the base.
  assert.equal(scoreAnswer(q, right, 99_000).points, 500)
  assert.equal(scoreAnswer(q, right, -5).points, 1000)
  assert.deepEqual(scoreAnswer(q, { kind: 'single', option: q.options[0].id }, 0), {
    correct: false,
    share: 0,
    points: 0,
  })
  q.speed = false
  assert.equal(scoreAnswer(q, right, 19_000).points, 1000)
  q.points = 'double'
  assert.equal(scoreAnswer(q, right, 19_000).points, 2000)
  q.points = 'none'
  assert.equal(scoreAnswer(q, right, 0).points, 0)
})

test('multiple and order give partial credit; a wrong pick costs a right one', () => {
  const q = newQuestion('multiple')
  q.options = q.options.map((o, i) => ({ ...o, text: `o${i}` }))
  const [a, b, c, d] = q.options.map((o) => o.id)
  q.correct = [a, b]
  q.speed = false
  assert.equal(answerShare(q, { kind: 'multiple', options: [a, b] }), 1)
  assert.equal(answerShare(q, { kind: 'multiple', options: [a] }), 0.5)
  assert.equal(answerShare(q, { kind: 'multiple', options: [a, c] }), 0)
  assert.equal(answerShare(q, { kind: 'multiple', options: [a, b, c, d] }), 0)
  assert.deepEqual(scoreAnswer(q, { kind: 'multiple', options: [a] }, 0), { correct: false, share: 0.5, points: 500 })

  const o = newQuestion('order')
  const ids = o.options.map((x) => x.id)
  assert.equal(answerShare(o, { kind: 'order', items: ids }), 1)
  assert.equal(answerShare(o, { kind: 'order', items: [ids[0], ids[2], ids[1]] }), 1 / 3)
})

test('number takes the tolerance, text forgives case, ё, spaces and a final period', () => {
  const n = newQuestion('number')
  n.number = { value: 0.87, tolerance: 0.02 }
  assert.equal(answerShare(n, { kind: 'number', value: 0.89 }), 1)
  assert.equal(answerShare(n, { kind: 'number', value: 0.85 }), 1)
  assert.equal(answerShare(n, { kind: 'number', value: 0.9 }), 0)

  const t = newQuestion('text')
  t.accepted = ['Ёлка', 'gradient descent']
  assert.equal(answerShare(t, { kind: 'text', value: '  елка. ' }), 1)
  assert.equal(answerShare(t, { kind: 'text', value: 'Gradient   Descent' }), 1)
  assert.equal(answerShare(t, { kind: 'text', value: 'sgd' }), 0)
  assert.equal(normalizeAnswerText(' Ёж  Ёжик. '), 'еж ежик')
})

test('a poll is never right or wrong and scores nothing', () => {
  const p = newQuestion('poll')
  assert.equal(p.points, 'none')
  assert.equal(p.speed, false)
  assert.deepEqual(scoreAnswer(p, { kind: 'poll', option: p.options[0].id }, 0), {
    correct: null,
    share: 0,
    points: 0,
  })
  assert.equal(maxScore([single(), p, { ...single(), points: 'double' }]), 3000)
})

test('an answer that does not fit its question is refused, not scored', () => {
  const q = single()
  assert.equal(readAnswer(q, { kind: 'single', option: 'nope' }), null)
  assert.equal(readAnswer(q, { kind: 'multiple', options: [q.options[0].id] }), null)
  assert.equal(readAnswer(q, null), null)
  assert.deepEqual(readAnswer(q, { kind: 'single', option: q.options[1].id, extra: 1 }), {
    kind: 'single',
    option: q.options[1].id,
  })
  const o = newQuestion('order')
  const ids = o.options.map((x) => x.id)
  assert.equal(readAnswer(o, { kind: 'order', items: [ids[0], ids[0], ids[1]] }), null)
  assert.equal(readAnswer(o, { kind: 'order', items: ids.slice(0, 2) }), null)
  const n = newQuestion('number')
  assert.equal(readAnswer(n, { kind: 'number', value: Number.NaN }), null)
  assert.equal(readAnswer(n, { kind: 'number', value: '3' }), null)
  const t = newQuestion('text')
  assert.equal(readAnswer(t, { kind: 'text', value: '   ' }), null)
  assert.equal((readAnswer(t, { kind: 'text', value: 'x'.repeat(500) }) as { value: string }).value.length, 80)
})

test('a fresh question needs words before it can be played; a finished one has no problems', () => {
  assert.deepEqual(questionProblems(newQuestion('single')).sort(), ['option_empty', 'prompt_empty'])
  assert.deepEqual(questionProblems(single()), [])
  const q = single()
  q.correct = []
  assert.deepEqual(questionProblems(q), ['correct_none'])
  q.correct = [q.options[0].id, q.options[1].id]
  assert.deepEqual(questionProblems(q), ['correct_one'])
  q.correct = [q.options[0].id]
  q.options[1].text = 'прямая'
  assert.deepEqual(questionProblems(q), ['options_same'])
  const t = newQuestion('text')
  t.prompt = 'Как называется метод?'
  assert.deepEqual(questionProblems(t), ['accepted_none'])
  q.options[1].text = 'Парабола'
  q.timeLimit = 3
  assert.deepEqual(questionProblems(q), ['time_bad'])
})

test('changing the kind keeps the prompt, the options and the timing', () => {
  const q = single()
  q.timeLimit = 45
  const m = changeKind(q, 'multiple')
  assert.equal(m.prompt, q.prompt)
  assert.deepEqual(m.options, q.options)
  assert.deepEqual(m.correct, q.correct)
  assert.equal(m.timeLimit, 45)
  const p = changeKind(m, 'poll')
  assert.deepEqual(p.correct, [])
  assert.equal(p.points, 'none')
  const back = changeKind(p, 'single')
  assert.equal(back.points, 'standard')
  assert.equal(back.speed, true, 'a look at «Опрос» left speed scoring off')
  assert.equal(back.correct.length, 1)
  assert.deepEqual(changeKind(q, 'number').options, [])
})

test('a question read from untrusted JSON comes out in shape', () => {
  const q = readQuestion({
    kind: 'single',
    prompt: 'x'.repeat(900),
    options: [{ id: 'a', text: 1 }, { id: '<script>', text: 'b' }],
    correct: ['a', 'zzz', 'a'],
    timeLimit: 10_000,
    reading: -4,
    points: 'triple',
    media: { kind: 'image', id: '../../etc/passwd', alt: '' },
  })
  assert.equal(q.prompt.length, 500)
  assert.equal(q.options[0].text, '')
  assert.notEqual(q.options[1].id, '<script>')
  assert.deepEqual(q.correct, ['a'])
  assert.equal(q.timeLimit, 300)
  assert.equal(q.reading, 0)
  assert.equal(q.points, 'standard')
  assert.equal(q.media, null)
  assert.equal(readQuestion('nonsense').kind, 'single')
})

test('options sharing an id are told apart: the first keeps it, and the key with it', () => {
  const q = readQuestion({
    kind: 'multiple',
    options: [
      { id: 'a', text: 'первый' },
      { id: 'a', text: 'второй' },
      { id: 'b', text: 'третий' },
      { id: 'a', text: 'четвёртый' },
    ],
    correct: ['a', 'b'],
  })
  const ids = q.options.map((option) => option.id)
  assert.equal(new Set(ids).size, 4, `ids still collide: ${ids}`)
  assert.equal(ids[0], 'a')
  assert.equal(ids[2], 'b')
  assert.deepEqual(q.options.map((option) => option.text), ['первый', 'второй', 'третий', 'четвёртый'])
  // «a» in the key is the first option's, not the later namesakes'.
  assert.deepEqual(q.correct, ['a', 'b'])
  assert.deepEqual(scoreAnswer(q, { kind: 'multiple', options: ['a', 'b'] }, 0).correct, true)
  assert.deepEqual(scoreAnswer(q, { kind: 'multiple', options: [ids[1], 'b'] }, 0).correct, false)
})

test('the order question never reaches a player already in the right order', () => {
  const o = newQuestion('order')
  for (let i = 0; i < 50; i += 1) {
    const seen = optionsFor(o, `player-${i}`, false).map((x) => x.id)
    assert.notDeepEqual(seen, o.options.map((x) => x.id))
  }
  // Shuffled per player, but the same player always sees the same order.
  const q = single()
  assert.deepEqual(optionsFor(q, 'p1', true), optionsFor(q, 'p1', true))
  assert.deepEqual(optionsFor(q, 'p1', false), q.options)
  assert.deepEqual(optionsFor(q, null, true), q.options)
  assert.deepEqual(seededShuffle([1, 2, 3, 4, 5], 's').sort(), [1, 2, 3, 4, 5])
})

test('formulas and code are the only markup; an unclosed dollar is a dollar', () => {
  assert.deepEqual(quizTextParts('Чему равен $R^2$ у `model.fit()`?'), [
    { kind: 'text', value: 'Чему равен ' },
    { kind: 'math', value: 'R^2' },
    { kind: 'text', value: ' у ' },
    { kind: 'code', value: 'model.fit()' },
    { kind: 'text', value: '?' },
  ])
  assert.deepEqual(quizTextParts('стоит $5'), [{ kind: 'text', value: 'стоит $5' }])
  assert.deepEqual(quizTextParts('от \\$5 до \\$7'), [{ kind: 'text', value: 'от $5 до $7' }])
  assert.deepEqual(quizTextParts('<b>жирный</b>'), [{ kind: 'text', value: '<b>жирный</b>' }])
})

test('pasted CSV, TSV and df.to_csv() become points or bars', () => {
  const pandas = ',x,y\n0,0.5,1.3\n1,1.0,0.9\n2,1.5,1.9\n'
  assert.deepEqual(chartFromText(pandas), {
    kind: 'points',
    points: [[0.5, 1.3], [1, 0.9], [1.5, 1.9]],
    x: 'x',
    y: 'y',
  })
  assert.deepEqual(chartFromText('1\t2\n3\t4'), { kind: 'points', points: [[1, 2], [3, 4]], x: '', y: '' })
  assert.deepEqual(chartFromText('модель;точность\nlogreg;0,81\ntree;0,77'), {
    kind: 'bars',
    bars: [
      { label: 'logreg', value: 0.81 },
      { label: 'tree', value: 0.77 },
    ],
    x: 'модель',
    y: 'точность',
  })
  assert.equal(chartFromText(''), null)
  assert.equal(chartFromText('a,b\nc,d'), null)
})

test('axis ticks are round and cover the data', () => {
  assert.deepEqual(niceTicks(0, 10), [0, 2, 4, 6, 8, 10])
  assert.deepEqual(niceTicks(0.5, 4.2, 5), [0, 1, 2, 3, 4, 5])
  const t = niceTicks(-0.013, 0.021)
  assert.ok(t[0] <= -0.013 && t.at(-1)! >= 0.021)
  assert.ok(niceTicks(5, 5).length >= 2)
})

test('places are distinct: a tie goes to the faster total time', () => {
  const rows = rankStandings([
    { playerId: 'a', name: 'Анна', score: 900, timeMs: 9000 },
    { playerId: 'b', name: 'Борис', score: 900, timeMs: 7000 },
    { playerId: 'c', name: 'Вера', score: 1200, timeMs: 20000 },
  ])
  assert.deepEqual(
    rows.map((r) => [r.playerId, r.place]),
    [
      ['c', 1],
      ['b', 2],
      ['a', 3],
    ],
  )
})

test('PINs and names are read the way people type them', () => {
  assert.equal(readPin('482 913'), '482913')
  assert.equal(readPin('48-29-13-77'), '482913')
  assert.equal(pinSpaced('482913'), '482 913')
  assert.equal(readPlayerName('  Марфа   Соколова  '), 'Марфа Соколова')
  assert.equal(readPlayerName('​‮  '), null)
  assert.equal(readPlayerName('x'.repeat(40))!.length, 24)
  assert.equal(readPlayerName(42), null)
  assert.equal(playerNameKey('Ёжик  Ли'), playerNameKey('ежик ли'))
})

test('the QR encoder writes codes a reader reads back', (t) => {
  let zbar: string | null = null
  for (const candidate of ['/opt/homebrew/bin/zbarimg', '/usr/local/bin/zbarimg', '/usr/bin/zbarimg']) {
    if (fs.existsSync(candidate)) zbar = candidate
  }
  // Structure holds everywhere: size by version, finder patterns in three corners.
  const m = qrMatrix('https://colloq.ru/q/482913')
  assert.equal((m.length - 17) % 4, 0)
  for (const [x, y] of [
    [0, 0],
    [m.length - 7, 0],
    [0, m.length - 7],
  ]) {
    assert.ok(m[y][x] && m[y + 6][x + 6] && !m[y + 1][x + 1] && m[y + 3][x + 3])
  }
  assert.throws(() => qrMatrix('x'.repeat(3000)))
  if (!zbar) {
    t.diagnostic('zbarimg not found: skipped decoding')
    return
  }
  const require = createRequire(path.resolve(import.meta.dirname, '../server/package.json'))
  const { Resvg } = require('@resvg/resvg-js') as typeof import('@resvg/resvg-js')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qr-'))
  try {
    for (const text of [
      'https://colloq.ru/q/482913',
      'http://localhost:5173/q/123456',
      'Квиз · ' + 'a'.repeat(70),
      'https://example.org/' + 'b'.repeat(300),
    ]) {
      const { d, size } = qrPath(qrMatrix(text))
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size * 6}" height="${size * 6}"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`
      const file = path.join(dir, 'code.png')
      fs.writeFileSync(file, new Resvg(svg).render().asPng())
      const read: string = execFileSync(zbar, ['--raw', '-q', file], { encoding: 'utf8' }).replace(/\n$/, '')
      assert.equal(read, text)
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
