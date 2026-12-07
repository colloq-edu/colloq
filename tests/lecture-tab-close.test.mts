/**
 * The cross on a running lecture's tab.
 *
 * It used to do nothing visible for the presenter: the tab stayed pinned,
 * and closing it took "End" in the lecture bar plus a second press of the
 * cross. Now the room asks "End the lecture?", and "yes" ends the lecture
 * and removes the document in one answer.
 *
 * The rule is a function (lib/tabs.svelte · closeAct) and is tested as one;
 * the screen is checked by reading its source, like the other lecture UI
 * tests, so the press and the title keep going by that one rule.
 */
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { closeAct, type CloseFacts } from '../web/src/lib/tabs.svelte.js'
import { roomMessages } from '../shared/locales/room.js'

function read(rel: string): string {
  return fs.readFileSync(path.resolve(import.meta.dirname, '..', rel), 'utf8')
}

/** Code without comments: an explanation is not a promise. */
function code(source: string): string {
  return source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
}

const DECK = 'лекция.pdf'
const lecturing = (over: Partial<CloseFacts> = {}): CloseFacts => ({
  board: DECK,
  lecture: { file: DECK, by: 'p_ada' },
  me: 'p_ada',
  host: true,
  mayBoard: true,
  ...over,
})

test('the presenter closing the lecture tab is asked to end it', () => {
  assert.equal(closeAct(DECK, lecturing()), 'lecture')
})

test('a student presenting in an open room is asked too: the server lets them end their own', () => {
  assert.equal(closeAct(DECK, lecturing({ host: false })), 'lecture')
})

test('another teacher may end it, as the server allows a host', () => {
  assert.equal(closeAct(DECK, lecturing({ me: 'p_boris' })), 'lecture')
})

test('a student watching only moves away: the lecture is not theirs to end', () => {
  assert.equal(closeAct(DECK, lecturing({ me: 'p_student', host: false, mayBoard: false })), 'local')
  // Even where the board rule is open to everyone: ending SOMEONE ELSE's lecture is a host's act.
  assert.equal(closeAct(DECK, lecturing({ me: 'p_student', host: false })), 'local')
})

test('after the bell a student presenter loses the board right and with it the question', () => {
  assert.equal(closeAct(DECK, lecturing({ host: false, mayBoard: false })), 'local')
})

test('other tabs close as before while a lecture runs', () => {
  assert.equal(closeAct('a.py', lecturing()), 'local')
})

test('without a lecture the shared document goes for the room, without asking', () => {
  const facts = lecturing({ lecture: null })
  assert.equal(closeAct(DECK, facts), 'board')
  assert.equal(closeAct(DECK, { ...facts, mayBoard: false }), 'local')
  assert.equal(closeAct('a.py', facts), 'local')
})

const ROOM = code(read('web/src/screens/SessionScreen.svelte'))
const STRIP = code(read('web/src/components/reader/TabStrip.svelte'))

test('the room ends the lecture first, then removes the document, never offline', () => {
  const body = /function endAndClose\(\): void \{([\s\S]*?)\n  \}/.exec(ROOM)?.[1]
  assert.ok(body, 'endAndClose exists')
  assert.match(body, /!session\.connected\) return/)
  const stop = body.indexOf("t: 'lecture:stop'")
  const close = body.indexOf("t: 'board:close'")
  assert.ok(stop > -1 && close > stop, 'lecture:stop goes before board:close')
})

test('the cross asks rather than acts, and the strip titles it by the same rule', () => {
  const body = /function closeTab\(path: string\): void \{([\s\S]*?)\n  \}/.exec(ROOM)?.[1]
  assert.ok(body)
  assert.match(body, /crossOf\(path\)/)
  assert.match(body, /act === 'lecture'\) \{\s*endAsk = path/)
  assert.doesNotMatch(body, /lecture:stop/, 'the cross alone never ends a lecture')
  assert.match(ROOM, /actOf=\{crossOf\}/)
  assert.match(STRIP, /actOf\(path\)/)
  assert.doesNotMatch(STRIP, /mayBoard/)
})

test('the question has words in both languages', () => {
  for (const key of ['tab', 'title', 'text', 'other', 'offline', 'yes', 'no']) {
    const entry = roomMessages[`room.lecture.closeAsk.${key}`] as { ru?: string; en?: string } | undefined
    assert.ok(entry?.ru && entry?.en, key)
  }
  assert.match(String((roomMessages['room.lecture.closeAsk.other'] as { ru: string }).ru), /\{name\}/)
})
