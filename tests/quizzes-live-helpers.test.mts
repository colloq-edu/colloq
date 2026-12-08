/**
 * The quiz screens' small rules: what a phone's controls send, how a reveal
 * reads, how the projector maps keys and fits the wall
 * (web/src/components/quizzes/player/answer.ts, host/host.ts).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { QuizBoardRow, QuizMine, QuizQuestionPublic, QuizView } from '../shared/quiz-protocol.js'
import {
  answerLines,
  draftAnswer,
  dropLookup,
  freshDraft,
  gapToLeader,
  historyMark,
  keyLines,
  letterOf,
  moveItem,
  numberInput,
  parseNumberAnswer,
  placeOrdinal,
  revealTone,
  streakBroke,
  suggestName,
  toggleOption,
} from '../web/src/components/quizzes/player/answer.js'
import {
  afterReveal,
  barWidth,
  durationWords,
  forwardFrame,
  hostKeyAction,
  lobbyChips,
  percent,
  podiumOrder,
  promptSize,
  qrTarget,
  questionNumber,
  shortUrl,
  stageFit,
  timerUrgent,
} from '../web/src/components/quizzes/host/host.js'

const question = (over: Partial<QuizQuestionPublic> = {}): QuizQuestionPublic => ({
  id: 'q1',
  kind: 'single',
  prompt: '?',
  media: null,
  options: [
    { id: 'a', text: 'Первый' },
    { id: 'b', text: 'Второй' },
    { id: 'c', text: 'Третий' },
  ],
  letters: { a: 'A', b: 'B', c: 'C' },
  tolerance: null,
  timeLimit: 20,
  reading: 0,
  points: 'standard',
  rightCount: null,
  ...over,
})

const mine = (over: Partial<QuizMine> = {}): QuizMine => ({
  answer: { kind: 'single', option: 'a' },
  correct: true,
  points: 900,
  score: 900,
  place: 1,
  of: 10,
  streak: 1,
  timeMs: 3_100,
  leader: 900,
  ...over,
})

/* ------------------------------------------------------------- the phone */

test('multiple: ticking keeps the order of taps, ticking again unticks', () => {
  assert.deepEqual(toggleOption([], 'b'), ['b'])
  assert.deepEqual(toggleOption(['b'], 'a'), ['b', 'a'])
  assert.deepEqual(toggleOption(['b', 'a'], 'b'), ['a'])
})

test('order: moving an item, clamped at both ends', () => {
  assert.deepEqual(moveItem(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a'])
  assert.deepEqual(moveItem(['a', 'b', 'c'], 2, 0), ['c', 'a', 'b'])
  assert.deepEqual(moveItem(['a', 'b', 'c'], 1, -5), ['b', 'a', 'c'])
  assert.deepEqual(moveItem(['a', 'b', 'c'], 1, 99), ['a', 'c', 'b'])
  assert.deepEqual(moveItem(['a', 'b', 'c'], 7, 0), ['a', 'b', 'c'])
})

test('numbers: a decimal comma, spaces, a typographic minus are all one number', () => {
  assert.equal(parseNumberAnswer('0,87'), 0.87)
  assert.equal(parseNumberAnswer(' 0.87 '), 0.87)
  assert.equal(parseNumberAnswer('1 000 000'), 1_000_000)
  assert.equal(parseNumberAnswer('1 000'), 1000)
  assert.equal(parseNumberAnswer('1 000,5'), 1000.5)
  assert.equal(parseNumberAnswer('−3,5'), -3.5)
  assert.equal(parseNumberAnswer('1e3'), 1000)
  assert.equal(parseNumberAnswer(',5'), 0.5)
  for (const bad of ['', '-', 'abc', '1,2,3', '1.2.3', '12a', 'Infinity', '1e999']) assert.equal(parseNumberAnswer(bad), null, bad)
  assert.equal(numberInput('12abc,5'), '12,5')
  assert.equal(numberInput('9'.repeat(40)).length, 32)
})

test('the submit button sends only a complete draft', () => {
  const draft = freshDraft(question({ kind: 'order' }))
  assert.deepEqual(draft.order, ['a', 'b', 'c'])
  assert.deepEqual(draftAnswer('order', draft), { kind: 'order', items: ['a', 'b', 'c'] })
  assert.equal(draftAnswer('multiple', draft), null)
  assert.deepEqual(draftAnswer('multiple', { ...draft, picked: ['c', 'a'] }), { kind: 'multiple', options: ['c', 'a'] })
  assert.equal(draftAnswer('number', { ...draft, number: 'x' }), null)
  assert.deepEqual(draftAnswer('number', { ...draft, number: '0,5' }), { kind: 'number', value: 0.5 })
  assert.equal(draftAnswer('text', { ...draft, text: '   ' }), null)
  assert.deepEqual(draftAnswer('text', { ...draft, text: '  big   O  ' }), { kind: 'text', value: 'big O' })
  assert.equal((draftAnswer('text', { ...draft, text: 'я'.repeat(200) }) as { value: string }).value.length, 80)
  // Tap kinds answer on the tap and never come through the button.
  assert.equal(draftAnswer('single', draft), null)
})

test('a taken name gets a numbered one, within 24 characters', () => {
  assert.equal(suggestName('Марфа'), 'Марфа 2')
  assert.equal(suggestName('Марфа 2'), 'Марфа 3')
  assert.equal(suggestName('  Марфа   9 '), 'Марфа 10')
  assert.equal(suggestName('42'), '42 2')
  const long = suggestName('А'.repeat(24))
  assert.equal([...long].length, 24)
  assert.ok(long.endsWith(' 2'))
})

test('the reveal tone: right, partial, wrong, poll, missed', () => {
  assert.equal(revealTone('single', mine()), 'right')
  assert.equal(revealTone('multiple', mine({ correct: false, points: 300 })), 'partial')
  assert.equal(revealTone('single', mine({ correct: false, points: 0 })), 'wrong')
  assert.equal(revealTone('single', mine({ answer: null, correct: null, points: 0 })), 'missed')
  assert.equal(revealTone('single', null), 'missed')
  assert.equal(revealTone('poll', mine({ correct: null })), 'poll')
  assert.equal(revealTone('poll', null), 'missed')
})

test('«Серия прервана» only when a streak of two or more ended now', () => {
  assert.equal(streakBroke(3, mine({ correct: false, streak: 0 })), true)
  assert.equal(streakBroke(1, mine({ correct: false, streak: 0 })), false)
  assert.equal(streakBroke(3, mine({ correct: true, streak: 4 })), false)
  assert.equal(streakBroke(3, null), false)
})

test('places in words', () => {
  assert.equal(placeOrdinal(2, 'ru'), '2-е')
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 111].map((n) => placeOrdinal(n, 'en')), [
    '1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '111th',
  ])
})

test('the gap to the leader comes from the player’s own result', () => {
  assert.equal(gapToLeader(mine({ place: 4, score: 3_000, leader: 5_000 })), 2_000)
  assert.equal(gapToLeader(mine({ place: 1, score: 5_000, leader: 5_000 })), null)
  // A tie on points with distinct places: second, and nothing to make up.
  assert.equal(gapToLeader(mine({ place: 2, score: 5_000, leader: 5_000 })), 0)
  assert.equal(gapToLeader(mine({ place: 0 })), null)
  assert.equal(gapToLeader(null), null)
})

test('letters are the author’s, so a shuffled phone and the projector agree', () => {
  const shuffled = question({
    options: [
      { id: 'c', text: 'Третий' },
      { id: 'a', text: 'Первый' },
      { id: 'b', text: 'Второй' },
    ],
  })
  assert.deepEqual(shuffled.options.map((o, i) => letterOf(shuffled, o.id, i)), ['C', 'A', 'B'])
  // A view without letters (an order question) falls back to the position.
  const bare = question({ letters: {} })
  assert.deepEqual(bare.options.map((o, i) => letterOf(bare, o.id, i)), ['A', 'B', 'C'])
  const words = { right: '+', wrong: '-', number: String }
  assert.deepEqual(answerLines(shuffled, { kind: 'single', option: 'c' }, words).map((l) => l.mark), ['C'])
  // Multiple answers read in letter order, not in the order of taps or of the phone's list.
  assert.deepEqual(answerLines(shuffled, { kind: 'multiple', options: ['c', 'a'] }, words).map((l) => l.mark), ['A', 'C'])
})

test('the final’s history tells «no answer» from a poll', () => {
  assert.equal(historyMark({ answered: true, correct: true }), 'right')
  assert.equal(historyMark({ answered: true, correct: false }), 'wrong')
  assert.equal(historyMark({ answered: true, correct: null }), 'poll')
  assert.equal(historyMark({ answered: false, correct: null }), 'none')
  assert.equal(historyMark({ answered: false, correct: false }), 'none')
})

test('answers as rows: letters by this phone’s order, typed answers plain', () => {
  const words = { right: 'Верно', wrong: 'Неверно', number: (v: number) => String(v).replace('.', ','), tolerance: (v: number, t: number) => `${v} ± ${t}` }
  const q = question()
  assert.deepEqual(answerLines(q, { kind: 'multiple', options: ['c', 'a'] }, words).map((l) => l.mark), ['A', 'C'])
  assert.deepEqual(answerLines(q, { kind: 'order', items: ['c', 'a', 'b'] }, words).map((l) => `${l.mark}${l.text}`), [
    '1Третий', '2Первый', '3Второй',
  ])
  assert.deepEqual(answerLines(q, { kind: 'number', value: 0.5 }, words), [{ mark: '#', text: '0,5', rich: false }])
  assert.deepEqual(answerLines(q, { kind: 'truefalse', value: false }, words), [{ mark: '✗', text: 'Неверно', rich: false }])
  assert.deepEqual(answerLines(q, null, words), [])
  // An id the phone does not know (a stale view) is dropped, not drawn as «undefined».
  assert.deepEqual(answerLines(q, { kind: 'single', option: 'zzz' }, words), [])
  assert.deepEqual(keyLines(q, { kind: 'number', value: 3, tolerance: 0.5 }, words), [{ mark: '#', text: '3 ± 0.5', rich: false }])
  assert.deepEqual(keyLines(q, { kind: 'text', accepted: ['O(n)', 'линейная'] }, words).map((l) => l.text), ['O(n)', 'линейная'])
  assert.deepEqual(keyLines(q, { kind: 'poll' }, words), [])
})

/* --------------------------------------------------------- the projector */

test('keys: Space, → and a clicker move on — closing an open question; Enter closes only an open one; F in both layouts', () => {
  for (const key of [' ', 'Spacebar', 'ArrowRight', 'PageDown']) {
    assert.equal(hostKeyAction({ key }, 'lobby', false), 'next', key)
    assert.equal(hostKeyAction({ key }, 'reading', false), 'next', key)
    assert.equal(hostKeyAction({ key }, 'reveal', false), 'next', key)
    assert.equal(hostKeyAction({ key }, 'board', false), 'next', key)
    // While answers come in, moving on is closing — never skipping the reveal.
    assert.equal(hostKeyAction({ key }, 'open', false), 'close', key)
    assert.equal(hostKeyAction({ key }, 'final', false), null, key)
    assert.equal(hostKeyAction({ key }, null, false), null, key)
  }
  assert.equal(hostKeyAction({ key: 'Enter' }, 'open', false), 'close')
  assert.equal(hostKeyAction({ key: 'Enter' }, 'reveal', false), null)
  assert.equal(hostKeyAction({ key: 'f' }, 'open', false), 'fullscreen')
  assert.equal(hostKeyAction({ key: 'а' }, 'lobby', false), 'fullscreen')
  // The browser's chords and an open confirmation take nothing from us.
  assert.equal(hostKeyAction({ key: 'f', metaKey: true }, 'open', false), null)
  assert.equal(hostKeyAction({ key: ' ' }, 'open', true), null)
  assert.equal(hostKeyAction({ key: 'x' }, 'open', false), null)
})

test('«дальше» says what the host was looking at; an open question closes; the final has no next', () => {
  const question = { id: 'q', kind: 'single', prompt: 'p', options: [], media: null, timeSec: 20, points: 'standard', letters: {}, tolerance: null } as unknown as QuizQuestionPublic
  const views: QuizView[] = [
    { phase: 'lobby', players: 3, names: null },
    { phase: 'reading', index: 2, question, opensAt: 0 },
    { phase: 'open', index: 2, question, opensAt: 0, closesAt: 1, answered: 0, players: 3, mine: null } as unknown as QuizView,
    { phase: 'reveal', index: 2 } as unknown as QuizView,
    { phase: 'board', index: 4 } as unknown as QuizView,
    { phase: 'final' } as unknown as QuizView,
  ]
  assert.deepEqual(
    views.map((view) => forwardFrame(view)),
    [
      { t: 'start' },
      { t: 'next', from: { phase: 'reading', index: 2 } },
      { t: 'close' },
      { t: 'next', from: { phase: 'reveal', index: 2 } },
      { t: 'next', from: { phase: 'board', index: 4 } },
      null,
    ],
  )
  assert.equal(forwardFrame(null), null)
})

test('a PIN lookup answered after the digits changed is forgotten, so the same PIN is asked again', () => {
  // 482913 asked, then a digit deleted: its answer comes to a changed field.
  assert.deepEqual(dropLookup({ asked: '482913', checking: true }, '482913'), { asked: '', checking: false })
  // A newer lookup already took its place: that one is left alone.
  const newer = { asked: '482914', checking: true }
  assert.equal(dropLookup(newer, '482913'), newer)
})

test('shares and bars never read NaN, and a single answer is still visible', () => {
  assert.equal(percent(19, 31), 61)
  assert.equal(percent(0, 0), 0)
  assert.equal(barWidth(0, 31), 0)
  assert.equal(barWidth(1, 1_000), 1.5)
  assert.equal(barWidth(31, 31), 100)
  assert.equal(barWidth(5, 0), 0)
})

test('the podium stands 2 — 1 — 3 with the places that exist', () => {
  const row = (place: number): QuizBoardRow => ({ place, playerId: `p${place}`, name: `P${place}`, score: 0, gained: 0, move: 0, streak: 0 })
  assert.deepEqual(podiumOrder([row(1), row(2), row(3), row(4)]).map((r) => r.place), [2, 1, 3])
  assert.deepEqual(podiumOrder([row(1)]).map((r) => r.place), [1])
  assert.deepEqual(podiumOrder([row(1), row(2)]).map((r) => r.place), [2, 1])
  assert.deepEqual(podiumOrder([]), [])
})

test('addresses on the wall and in the QR code', () => {
  assert.equal(shortUrl('https://colloq.ru/q'), 'colloq.ru/q')
  assert.equal(shortUrl('http://localhost:5173/q/'), 'localhost:5173/q')
  assert.equal(qrTarget('https://colloq.ru/q', '482913'), 'https://colloq.ru/q/482913')
  assert.equal(qrTarget('https://colloq.ru/q/', '482913'), 'https://colloq.ru/q/482913')
})

test('«next» after a reveal: the board after every question, or always after the last', () => {
  assert.equal(afterReveal(3, 12, 'every'), 'board')
  assert.equal(afterReveal(3, 12, 'end'), 'question')
  assert.equal(afterReveal(11, 12, 'end'), 'board')
  assert.equal(afterReveal(11, 12, 'every'), 'board')
})

test('the run’s length in P5’s words', () => {
  assert.deepEqual(durationWords(40_400), { key: 'quiz.host.durationSec', params: { s: 40 } })
  assert.deepEqual(durationWords(580_000), { key: 'quiz.host.durationMin', params: { m: 9, s: 40 } })
  assert.deepEqual(durationWords(3_900_000), { key: 'quiz.host.durationHours', params: { h: 1, m: 5 } })
  assert.deepEqual(durationWords(-5), { key: 'quiz.host.durationSec', params: { s: 0 } })
})

test('the timer turns amber for the last five seconds only', () => {
  assert.deepEqual([0, 1, 5, 6, 30].map(timerUrgent), [false, true, true, false, false])
})

test('question numbers are padded to the total', () => {
  assert.equal(questionNumber(6, 12), '07 / 12')
  assert.equal(questionNumber(0, 5), '01 / 05')
  assert.equal(questionNumber(9, 120), '010 / 120')
})

test('lobby chips: the newest first, and how many more', () => {
  assert.deepEqual(lobbyChips(['a', 'b', 'c', 'd'], 2), { shown: ['d', 'c'], more: 2 })
  assert.deepEqual(lobbyChips(['a'], 10), { shown: ['a'], more: 0 })
})

test('the stage fills any window at the design proportions', () => {
  assert.deepEqual(stageFit(1600, 900), { scale: 1, width: 1600, height: 900 })
  assert.deepEqual(stageFit(1920, 1080), { scale: 1.2, width: 1600, height: 900 })
  // A 4:3 projector keeps the width and gains height.
  const fourThree = stageFit(1024, 768)
  assert.equal(fourThree.scale, 0.64)
  assert.equal(fourThree.width, 1600)
  assert.equal(fourThree.height, 1200)
  // An ultrawide keeps the height and gains width.
  const wide = stageFit(2560, 1080)
  assert.equal(wide.height, 900)
  assert.equal(Math.round(wide.width), 2133)
  assert.ok(Number.isFinite(stageFit(0, 0).scale))
})

test('a long prompt gets a smaller size', () => {
  assert.deepEqual(promptSize('Короткий вопрос?', false), { size: 56, leading: 60 })
  assert.equal(promptSize('x'.repeat(120), false).size, 44)
  assert.equal(promptSize('x'.repeat(80), true).size, 44)
  assert.equal(promptSize('x'.repeat(250), false).size, 36)
  assert.equal(promptSize('x'.repeat(600), false).size, 30)
})
