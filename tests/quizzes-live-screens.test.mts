/**
 * The live quiz's screens, read as source: the phone (`/q`, `/q/<PIN>`) and
 * the projector (`/q/host/<runId>`), how App.svelte reaches them, the dev
 * proxy for their socket, and their words.
 *
 * The rules behind the screens are functions with tests of their own
 * (quizzes-live.test.mts, quizzes-live-helpers.test.mts); this file makes
 * sure the screens keep using them, and that every word they say exists in
 * both languages.
 */
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { MessageText } from '../shared/i18n-types.js'
import { commonMessages } from '../shared/locales/common.js'
import { quizzesMessages } from '../shared/locales/quizzes.js'
import { QUIZ_KINDS } from '../shared/quizzes.js'

const ROOT = path.resolve(import.meta.dirname, '..')

function read(rel: string): string {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8')
}

/** Code without comments: an explanation is not a promise. */
function code(source: string): string {
  return source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

function filesUnder(rel: string): string[] {
  return fs
    .readdirSync(path.join(ROOT, rel), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(svelte|ts)$/.test(entry.name))
    .map((entry) => path.relative(ROOT, path.join(entry.parentPath, entry.name)))
}

const PLAYER = filesUnder('web/src/components/quizzes/player')
const HOST = filesUnder('web/src/components/quizzes/host')
const SCREEN = 'web/src/screens/QuizScreen.svelte'
const HOST_SCREEN = 'web/src/screens/QuizHostScreen.svelte'
const LIVE = 'web/src/lib/quiz-live.svelte.ts'
const API = 'web/src/lib/quiz-api.ts'
const OURS = [...PLAYER, ...HOST, SCREEN, HOST_SCREEN, LIVE, API]

/* ------------------------------------------------------------- the words */

/** The keys a template-literal `tr` can reach, by family: each must exist. */
const FAMILIES: Record<string, readonly string[]> = {
  'quiz.kind.': QUIZ_KINDS,
  'quiz.hint.': QUIZ_KINDS,
  // The join door's refusals (shared/quizzes-api.ts) and the client's own «failed».
  'quiz.refusal.': ['no_run', 'name_taken', 'name_bad', 'locked', 'full', 'ended', 'too_often', 'removed', 'failed'],
  // player/answer.ts · RevealTone
  'quiz.reveal.': ['right', 'partial', 'wrong', 'poll', 'missed'],
  'quiz.answer.problem.': ['bad_answer', 'too_fast'],
}

/**
 * The keys a source names: the first argument of every `tr('…')`, and every
 * quoted quiz key anywhere (a ternary inside `tr(…)` picks between two).
 */
function literalKeys(source: string): string[] {
  const called = [...source.matchAll(/\btr\(\s*'([^']+)'/g)].map((m) => m[1])
  const quoted = [...source.matchAll(/'(quiz\.[A-Za-z0-9_.]+)'/g)].map((m) => m[1])
  return [...new Set([...called, ...quoted])]
}

function dynamicFamilies(source: string): string[] {
  return [...source.matchAll(/\btr\(\s*`([^`$]+)\$\{/g)].map((m) => m[1])
}

function placeholders(text: MessageText): string[] {
  const all = typeof text === 'string' ? [text] : Object.values(text).filter((v): v is string => typeof v === 'string')
  return [...new Set(all.flatMap((one) => [...one.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1])))].sort()
}

test('every word the quiz screens say exists in Russian and in English', () => {
  const missing: string[] = []
  for (const file of OURS) {
    const source = code(read(file))
    for (const key of literalKeys(source)) {
      const catalog = key.startsWith('quiz.') ? quizzesMessages : key.startsWith('common.') ? commonMessages : null
      if (!catalog) {
        missing.push(`${file}: ${key} is from a catalog the quiz pages do not load`)
        continue
      }
      const entry = catalog[key]
      if (!entry || !entry.ru || !entry.en) missing.push(`${file}: ${key}`)
    }
    for (const family of dynamicFamilies(source)) {
      const members = FAMILIES[family]
      if (!members) {
        missing.push(`${file}: tr(\`${family}…\`) is a family this test does not know — list its members in FAMILIES`)
        continue
      }
      for (const member of members) if (!quizzesMessages[family + member]) missing.push(`${file}: ${family}${member}`)
    }
  }
  assert.deepEqual(missing, [])
})

test('the quiz catalog has no word nobody says, and both languages take the same values', () => {
  const sources = OURS.map((file) => code(read(file))).join('\n')
  const used = new Set(literalKeys(sources))
  for (const family of dynamicFamilies(sources)) for (const member of FAMILIES[family] ?? []) used.add(family + member)
  const unused = Object.keys(quizzesMessages).filter((key) => !used.has(key))
  assert.deepEqual(unused, [], 'unused quiz words')
  const uneven = Object.entries(quizzesMessages)
    .filter(([, entry]) => placeholders(entry.ru).join() !== placeholders(entry.en).join())
    .map(([key]) => key)
  assert.deepEqual(uneven, [], 'ru and en take different values')
})

test('the quiz pages load their own dictionary', () => {
  for (const language of ['ru', 'en']) {
    const file = code(read(`web/src/lib/messages/quizzes-${language}.ts`))
    assert.match(file, /quizzesMessages/)
    assert.match(file, /commonMessages/)
  }
})

test('the build knows every catalog a screen dictionary names', () => {
  // vite.config.ts · screenLanguage rebuilds lib/messages/<area>-<lang>.ts from
  // its own table of catalogs; a catalog missing there is an error page in dev
  // and a failed build — the quiz pages met exactly that.
  const vite = code(read('web/vite.config.ts'))
  const table = /const catalogs: Record<string, MessageCatalog> = \{([\s\S]*?)\}/.exec(vite)?.[1] ?? ''
  const known = new Set([...table.matchAll(/^\s*([a-z]+):/gm)].map((m) => m[1]))
  const folder = 'web/src/lib/messages'
  const unknown: string[] = []
  for (const file of fs.readdirSync(path.join(ROOT, folder)).filter((name) => /-(ru|en)\.ts$/.test(name))) {
    for (const match of read(`${folder}/${file}`).matchAll(/@shared\/locales\/([a-z]+)/g)) {
      if (!known.has(match[1])) unknown.push(`${file}: ${match[1]}`)
    }
  }
  assert.ok(known.has('quizzes'))
  assert.deepEqual(unknown, [])
})

/* ------------------------------------------------------- the router, proxy */

test('App reaches both quiz screens through one wait, before the panel', () => {
  const app = code(read('web/src/App.svelte'))
  assert.match(app, /readQuizRoute/)
  assert.match(app, /const quiz = \$derived\(readQuizRoute\(path\)\)/)
  assert.match(app, /import\('@\/screens\/QuizScreen\.svelte'\)/)
  assert.match(app, /import\('@\/screens\/QuizHostScreen\.svelte'\)/)
  assert.equal(app.match(/'quizzes',/g)?.length, 2, 'both chunks load the quizzes dictionary')
  const branch = app.indexOf('{:else if quiz}')
  assert.ok(branch > 0, 'no quiz branch')
  assert.ok(branch > app.indexOf('{:else if contest}'), 'the quiz branch comes after contests')
  assert.ok(branch < app.indexOf('{:else if isAdmin}'), 'the quiz branch comes before the panel')
  const block = app.slice(branch, app.indexOf('{:else if isAdmin}'))
  // The wait reads a boolean, not the route: `{#await}` runs again on any change
  // of what it reads, and `/q` → `/q/<PIN>` would rebuild the game and its socket.
  assert.match(app, /const quizHost = \$derived\(quiz\?\.view === 'host'\)/)
  assert.match(block, /\{#await quizScreen\(quizHost\)\}\s*<Splash \/>/)
  assert.match(block, /<QuizPage route=\{quiz\} onreplace=\{\(next\) => replace\(next\)\} \/>/)
})

test('the dev server proxies the quiz socket', () => {
  const vite = code(read('web/vite.config.ts'))
  assert.match(vite, /'\/quiz': \{ target: API_TARGET, ws: true \}/)
})

/* -------------------------------------------------------------- the phone */

test('the phone keeps its seat and comes back to it, and forgets it when the game is over for it', () => {
  const screen = code(read(SCREEN))
  assert.match(screen, /loadQuizSession\(/)
  assert.match(screen, /lastQuizPin\(\)/)
  assert.match(screen, /saveQuizSession\(/)
  assert.match(screen, /forgetQuizSession\(seat\.runId\)/)
  // Removed: kept and marked for the next join's `previous`, not forgotten.
  assert.match(screen, /if \(stopped === 'kicked'\) \{\s*(?:\/\/[^\n]*\s*)*patchQuizSession\(seat\.runId, \{ removed: true \}\)/)
  // The final marks the seat finished; the prompts save keeps the marks.
  assert.match(screen, /patchQuizSession\(session\.runId, \{ ended: true \}\)/)
  assert.match(screen, /patchQuizSession\(session\.runId, \{ prompts \}\)/)
  assert.match(screen, /new QuizLive\(\{/)
  assert.match(screen, /\.dispose\(\)/)
  // The address names the game: `/q` becomes `/q/<PIN>` without a new history
  // entry — after the flush, or App's await builds the game twice.
  assert.match(screen, /queueMicrotask\(\(\) => \{\s*if \(current\) onreplace\(path\)/)
  assert.match(screen, /firstScreenReady\(\)/)
})

test('a kept seat is resumed only after its PIN still names its run, never by the PIN alone', () => {
  const screen = code(read(SCREEN))
  // Nothing is resumed before the lookup: the held seat waits for it.
  assert.match(screen, /let session = \$state\.raw<QuizSession \| null>\(null\)/)
  assert.match(screen, /quizEntry\(seat\.pin\)/)
  assert.match(screen, /resumeVerdict\(seat, found\) === 'resume'/)
  // And the form's lookup resumes by the run the PIN names now.
  assert.match(screen, /loadQuizSession\(entry\.runId\)/)
  assert.match(screen, /resumeVerdict\(seat, \{ entry \}\) === 'stale'/)
  // The final offers a new game; it drops the seat and goes back to a bare `/q`.
  assert.match(screen, /<Final [^>]*onagain=\{again\}/)
  assert.match(screen, /function again\(\): void \{[\s\S]*?session = null[\s\S]*?onreplace\('\/q'\)/)
  const final = code(read('web/src/components/quizzes/player/Final.svelte'))
  assert.match(final, /tr\('quiz\.final\.again'\)/)
})

test('the join names the removed seat, and a lookup dropped by a changed PIN is asked again', () => {
  const form = code(read('web/src/components/quizzes/player/PinForm.svelte'))
  assert.match(form, /quizJoin\(pin, clean, previousQuizToken\(entry\.runId\)\)/)
  assert.match(form, /if \(pin !== value\) \{[\s\S]*?dropLookup\(\{ asked, checking \}, value\)/)
})

test('the phone stays awake through the game and replaces a dead socket fast', () => {
  const screen = code(read(SCREEN))
  assert.match(screen, /const awake = \$derived\(session !== null && !ended && view\?\.phase !== 'final'\)/)
  assert.match(screen, /if \(awake\) return keepAwake\(/)
  const live = code(read('web/src/lib/quiz-live.svelte.ts'))
  // Back to the tab: a short wait for the pong.
  assert.match(live, /this\.#ping\(WAKE_PONG_WAIT_MS\)/)
  assert.match(live, /export const WAKE_PONG_WAIT_MS = 2_500/)
  // An answer with no receipt in three seconds drops the socket; `hello` sends it again.
  assert.match(live, /export const ANSWER_WAIT_MS = 3_000/)
  assert.match(live, /this\.answer\.status !== 'sending' \|\| this\.answer\.question !== question/)
  assert.match(live, /this\.#sendAnswer\(this\.answer\.question, this\.answer\.answer\)/)
  // A reconnect keeps the old clock until the new connection's first sample.
  assert.doesNotMatch(live, /this\.#skew = null/)
  assert.match(live, /this\.#freshSkew = true/)
})

test('the number field shows what the answer can be', () => {
  const question = code(read('web/src/components/quizzes/player/Question.svelte'))
  assert.match(question, /oninput=\{onNumberInput\}/)
  assert.match(question, /const next = numberInput\(field\.value\)\s*if \(field\.value !== next\) field\.value = next\s*draft\.number = next/)
})

test('a dropped connection is a line over the last view, never an empty screen', () => {
  const screen = code(read(SCREEN))
  assert.match(screen, /\{#if !live\.connected\}[\s\S]*?tr\('quiz\.reconnecting'\)/)
  // The game's markup stays under the line: the view is drawn from the last frame, not from `connected`.
  const game = screen.slice(screen.indexOf("{#if !live.connected}"))
  assert.match(game, /view\.phase === 'lobby'/)
  assert.doesNotMatch(game, /\{#if live\.connected\}/)
})

test('every phase and every refusal has its screen on the phone', () => {
  const screen = code(read(SCREEN))
  for (const phase of ['lobby', 'reading', 'open', 'reveal', 'board', 'final']) {
    assert.match(screen, new RegExp(`view\\.phase === '${phase}'`), phase)
  }
  assert.match(screen, /<Notice kind=\{ended\}/)
  const form = code(read('web/src/components/quizzes/player/PinForm.svelte'))
  assert.match(form, /inputmode="numeric"/)
  assert.match(form, /suggestName\(/)
  assert.match(form, /quizEntry\(/)
  assert.match(form, /quizJoin\(/)
})

test('timers on the phone and the wall run on the server clock', () => {
  for (const file of [SCREEN, HOST_SCREEN]) assert.match(code(read(file)), /serverClock\(/, file)
  const strip = code(read('web/src/components/quizzes/player/TopStrip.svelte'))
  assert.match(strip, /timeLeftShare\(|countdownSeconds\(/)
  for (const file of [...PLAYER, ...HOST]) {
    assert.doesNotMatch(code(read(file)), /Date\.now\(\)/, `${file} counts on the local clock`)
  }
})

test('every tap target on the phone is at least 56 px tall', () => {
  const small: string[] = []
  for (const file of PLAYER.filter((one) => one.endsWith('.svelte'))) {
    const source = code(read(file))
    for (const match of source.matchAll(/<(button|input)\b[^>]*?class="([^"]*)"/g)) {
      const classes = match[2]
      const tooSmall =
        /(?:^|\s)(?:min-)?h-(?:[1-9]|1[0-3])(?:\s|$)/.test(classes) ||
        [...classes.matchAll(/(?:^|\s)(?:min-)?h-\[(\d+)px\]/g)].some((m) => Number(m[1]) < 56)
      if (tooSmall) small.push(`${file}: <${match[1]} class="${classes}">`)
    }
  }
  assert.deepEqual(small, [])
})

test('the phone has no hover-only affordance', () => {
  for (const file of PLAYER.filter((one) => one.endsWith('.svelte'))) {
    const source = code(read(file))
    assert.doesNotMatch(source, /(?:^|\s)(?:invisible|opacity-0)\b[^"]*group-hover:/, file)
    assert.doesNotMatch(source, /hidden[^"]*group-hover:(?:block|flex)/, file)
  }
})

test('the options are the author’s letters, never coloured shapes', () => {
  const question = code(read('web/src/components/quizzes/player/Question.svelte'))
  assert.match(question, /<OptionLetter letter=\{letterOf\(question, option\.id, i\)\}/)
  const host = code(read('web/src/components/quizzes/host/Question.svelte'))
  assert.match(host, /<OptionLetter letter=\{letterOf\(question, option\.id, i\)\}/)
  assert.match(code(read('web/src/components/quizzes/host/Reveal.svelte')), /letterOf\(question, option\.id, i\)/)
  // No screen numbers the options by its own position any more.
  for (const file of [...PLAYER, ...HOST].filter((one) => one.endsWith('.svelte'))) {
    assert.doesNotMatch(code(read(file)), /\boptionLetter\(/, file)
  }
  for (const file of [...PLAYER, ...HOST]) {
    assert.doesNotMatch(code(read(file)), /triangle|diamond|polygon/i, file)
  }
})

test('the chart opens over the whole phone and closes by button, Esc and «back»', () => {
  const question = code(read('web/src/components/quizzes/player/Question.svelte'))
  assert.match(question, /onclick=\{\(\) => \(expanded = true\)\}/)
  assert.match(question, /tr\('quiz\.media\.expand'\)/)
  assert.match(question, /<MediaSheet media=\{question\.media\}/)
  const sheet = code(read('web/src/components/quizzes/player/MediaSheet.svelte'))
  assert.match(sheet, /history\.pushState\(/)
  assert.match(sheet, /addEventListener\('popstate'/)
  assert.match(sheet, /event\.key === 'Escape'/)
  // The entry is taken back out when the sheet closes any other way.
  assert.match(sheet, /if \(!left\) \{\s*left = true\s*history\.back\(\)/)
  assert.match(sheet, /surface="projector"/)
})

test('the phone shows the tolerance, the answer time and the gap to the first', () => {
  const question = code(read('web/src/components/quizzes/player/Question.svelte'))
  assert.match(question, /question\.tolerance/)
  assert.match(question, /tr\('quiz\.answer\.tolerance'/)
  const reveal = code(read('web/src/components/quizzes/player/Reveal.svelte'))
  assert.match(reveal, /mine\?\.timeMs/)
  assert.match(reveal, /gapToLeader\(mine\)/)
  assert.match(code(read('web/src/components/quizzes/player/Final.svelte')), /historyMark\(item\)/)
})

/* ---------------------------------------------------------- the projector */

test('the projector reads the board setting, the fastest answer and the run’s facts', () => {
  const screen = code(read(HOST_SCREEN))
  assert.match(screen, /board=\{header\?\.board/)
  assert.match(screen, /fastest=\{view\.fastest\}/)
  assert.match(code(read('web/src/components/quizzes/host/Controls.svelte')), /afterReveal\(index, total, board\)/)
  const final = code(read('web/src/components/quizzes/host/Final.svelte'))
  assert.match(final, /facts\.players/)
  assert.match(final, /durationWords\(facts\.durationMs\)/)
})

test('the projector borrows the night theme, keeps the screen awake and takes the keyboard', () => {
  const screen = code(read(HOST_SCREEN))
  assert.match(screen, /\$effect\(\(\) => untrack\(\(\) => borrowTheme\('dark'\)\)\)/)
  assert.match(screen, /keepAwake\(/)
  assert.match(screen, /<svelte:window \{onkeydown\} \/>/)
  assert.match(screen, /hostKeyAction\(event, phase, asking !== null\)/)
  assert.match(screen, /event\.preventDefault\(\)/)
  // «Дальше» is stamped with the view (host.ts · forwardFrame); Enter closes; F toggles full screen.
  assert.match(screen, /const frame = forwardFrame\(view\)/)
  assert.doesNotMatch(screen, /\{ t: 'next' \}/)
  assert.match(screen, /send\(\{ t: 'close' \}\)/)
  assert.match(screen, /goFullscreen\(document\.documentElement\)/)
  assert.match(screen, /firstScreenReady\(\)/)
  assert.match(screen, /live\.dispose\(\)/)
})

test('kicking a player and ending the quiz ask first', () => {
  const screen = code(read(HOST_SCREEN))
  assert.match(screen, /asking = \{ kind: 'kick'/)
  assert.match(screen, /asking = \{ kind: 'end' \}/)
  assert.match(screen, /send\(\{ t: 'kick', player: question\.id \}\)/)
  assert.match(screen, /send\(\{ t: 'end' \}\)/)
  // Only from the confirmation: no path sends `end` or `kick` straight from a key or a button.
  assert.equal(screen.match(/t: 'end'/g)?.length, 1)
  assert.equal(screen.match(/t: 'kick'/g)?.length, 1)
  const confirm = code(read('web/src/components/quizzes/host/Confirm.svelte'))
  assert.match(confirm, /cancelButton\?\.focus\(\)/)
  assert.match(confirm, /event\.key === 'Escape'/)
  // Inside the dialog the keys stop there — so Escape is answered there too.
  assert.match(confirm, /function onDialogKeydown\(event: KeyboardEvent\): void \{\s*onkeydown\(event\)\s*event\.stopPropagation\(\)/)
  assert.match(confirm, /onkeydown=\{onDialogKeydown\}/)
})

test('the projector draws at the mockup frame and scales it; buttons give the focus back', () => {
  const stage = code(read('web/src/components/quizzes/host/Stage.svelte'))
  assert.match(stage, /stageFit\(window\.innerWidth, window\.innerHeight\)/)
  assert.match(stage, /style:transform="scale\(\{fit\.scale\}\)"/)
  const controls = code(read('web/src/components/quizzes/host/Controls.svelte'))
  assert.match(controls, /\.blur\(\)/)
  const lobby = code(read('web/src/components/quizzes/host/Lobby.svelte'))
  assert.match(lobby, /const link = \$derived\(pin \? qrTarget\(joinUrl, pin\) : ''\)/)
  assert.match(lobby, /<QrCode text=\{link\}/)
  assert.match(lobby, /pinSpaced\(pin\)/)
  // A click on the code copies the very link it encodes, and gives the focus back.
  assert.match(lobby, /async function copyLink\(event: MouseEvent\): Promise<void> \{\s*;\(event\.currentTarget as HTMLElement\)\.blur\(\)/)
  assert.match(lobby, /await copyText\(link\)/)
  assert.match(lobby, /onclick=\{\(event\) => void copyLink\(event\)\}/)
})

test('the final links to the results in the panel', () => {
  const screen = code(read(HOST_SCREEN))
  assert.match(screen, /`\/admin\/quizzes\/\$\{encodeURIComponent\(header\.quizId\)\}\/runs\/\$\{encodeURIComponent\(runId\)\}`/)
  assert.match(code(read('web/src/components/quizzes/host/Final.svelte')), /href=\{resultsHref\}/)
})
