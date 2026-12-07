/**
 * The «Квизы» screens of the panel, read from their source (Paper «22 ·
 * Квизы», Q1–Q3, R1).
 *
 * The decisions are functions in web/src/admin/quizzes.ts and are tested as
 * such (quizzes-admin.test.mts); this file holds the screens to them and to
 * the panel around them: the tab sits in the rail after «Контесты» with its
 * count, the editor takes the whole window outside the shell, a launch goes
 * through the one launch function, the save line is announced, the sheet is
 * a modal that Esc closes, the downloads are plain links — and every word a
 * screen asks the catalog for exists in both languages, and every word in
 * the catalog is asked for.
 */
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quizAdminMessages } from '../shared/locales/quizzes-admin.js'
import { adminMessages } from '../shared/locales/admin.js'
import { QUIZ_CODE_LANGUAGES } from '../shared/quizzes.js'
import { KIND_ORDER } from '../web/src/admin/quizzes.js'

function read(rel: string): string {
  return fs.readFileSync(path.resolve(import.meta.dirname, '..', rel), 'utf8')
}

/** Code without comments: an explanation is not a promise. */
function code(source: string): string {
  return source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

const flat = (source: string): string => source.replace(/\s+/g, ' ')

const SUBS = fs
  .readdirSync(path.resolve(import.meta.dirname, '..', 'web/src/admin/quizzes'))
  .filter((name) => name.endsWith('.svelte'))
  .map((name) => `web/src/admin/quizzes/${name}`)

const FILES = [
  'web/src/admin/quizzes.ts',
  'web/src/admin/screens/Quizzes.svelte',
  'web/src/admin/screens/QuizEditor.svelte',
  'web/src/admin/screens/QuizResults.svelte',
  'web/src/admin/AdminShell.svelte',
  ...SUBS,
]

/** The members of a string union in a source file: `export type X = 'a' | 'b'`. */
function union(rel: string, name: string): string[] {
  const source = read(rel)
  const start = source.indexOf(`export type ${name} =`)
  assert.ok(start >= 0, `${name} in ${rel}`)
  const tail = source.slice(start + `export type ${name} =`.length)
  const body = tail.slice(0, tail.search(/\n\s*\n|\n(?:export|\/\*\*|const|function|interface)/))
  return [...body.matchAll(/'([a-z_]+)'/g)].map((match) => match[1])
}

/**
 * The keys built from a value (`tr(\`admin.quizzes.kind.${kind}\`)`) and the
 * values they are built from. A new built key fails the test until it is
 * listed here, so its words cannot be missing for one value.
 */
const BUILT: Record<string, readonly string[]> = {
  'admin.quizzes.kind.': KIND_ORDER,
  'admin.quizzes.note.': KIND_ORDER,
  'admin.quizzes.problem.': union('shared/quizzes.ts', 'QuizProblem'),
  'admin.quizzes.phase.': union('shared/quiz-protocol.ts', 'QuizPhase'),
  'admin.quizzes.media.': ['chart', 'code', 'formula', 'image'],
  'admin.quizzes.mediaWord.': ['chart', 'code', 'formula', 'image'],
  'admin.quizzes.chart.': ['scatter', 'line', 'bar'],
  'admin.quizzes.sheet.chartType.': ['scatter', 'line', 'bar'],
  'admin.quizzes.language.': QUIZ_CODE_LANGUAGES,
  'admin.quizzes.group.': ['ready', 'draft'],
  'admin.quizzes.settings.points.': ['standard', 'double', 'none'],
  'admin.quizzes.results.cell.': ['right', 'wrong', 'none', 'poll'],
  'admin.quizzes.answer.hint.': ['single', 'multiple', 'poll', 'order'],
  'admin.quizzes.sheet.problem.': union('web/src/admin/quizzes.ts', 'MediaProblem'),
}

function usedKeys(): { plain: Set<string>; built: Set<string> } {
  const plain = new Set<string>()
  const built = new Set<string>()
  for (const rel of FILES) {
    const source = code(read(rel))
    for (const match of source.matchAll(/tr\(\s*'(admin\.[A-Za-z0-9_.]+)'/g)) plain.add(match[1])
    for (const match of source.matchAll(/tr\(\s*`(admin\.quizzes\.[A-Za-z0-9_.]*?)\$\{[^}]+\}`/g)) built.add(match[1])
  }
  return { plain, built }
}

test('every word the quiz screens ask for exists in both languages', () => {
  const { plain, built } = usedKeys()
  assert.ok(plain.size > 100, 'the scan found the screens’ words')
  for (const key of plain) {
    const pair = key.startsWith('admin.quizzes.') ? quizAdminMessages[key] : adminMessages[key]
    assert.ok(pair, `${key} is in the catalog`)
    assert.ok(pair.ru && pair.en, `${key} has ru and en`)
  }
  for (const prefix of built) {
    const values = BUILT[prefix]
    assert.ok(values, `${prefix}\${…} — list its values in BUILT`)
    for (const value of values) {
      const pair = quizAdminMessages[`${prefix}${value}`]
      assert.ok(pair?.ru && pair?.en, `${prefix}${value} has ru and en`)
    }
  }
})

test('every word in the quiz catalog is used, so none goes stale unseen', () => {
  const { plain, built } = usedKeys()
  const reachable = new Set(plain)
  for (const prefix of built) for (const value of BUILT[prefix] ?? []) reachable.add(`${prefix}${value}`)
  const unused = Object.keys(quizAdminMessages).filter((key) => !reachable.has(key))
  assert.deepEqual(unused, [])
})

test('the quiz catalog speaks of quizzes and classes, never of seminars', () => {
  for (const [key, pair] of Object.entries(quizAdminMessages)) {
    const text = JSON.stringify(pair).toLowerCase()
    assert.doesNotMatch(text, /семинар|seminar/, key)
  }
})

/* --------------------------------------------------------------- the panel */

test('«Квизы» sits in the rail right after «Контесты», with its count', () => {
  const shell = flat(code(read('web/src/admin/AdminShell.svelte')))
  assert.match(shell, /\| 'contests' \| 'quizzes'/, 'a tab of the shell')
  assert.match(shell, /quizzes = \$state<number \| null>\(null\)/)
  assert.match(shell, /ask\('quizzes', this\.quizzes, \(\) => quizzesApi\.list\(\)\.then\(\(r\) => r\.quizzes\.length\)\)/)
  const contests = shell.indexOf("id: 'contests'")
  const quizzes = shell.indexOf("id: 'quizzes'")
  const environments = shell.indexOf("id: 'environments'")
  assert.ok(contests >= 0 && contests < quizzes && quizzes < environments, 'between contests and environments')
  assert.match(shell.slice(quizzes, environments), /href: '\/admin\/quizzes', count: navCounts\.quizzes/)
})

test('the editor takes the whole window; the list and the results stay in the shell', () => {
  const screen = flat(code(read('web/src/screens/AdminScreen.svelte')))
  assert.match(screen, /path\.startsWith\('\/admin\/quizzes'\) \? 'quizzes'/)
  assert.match(screen, /const quizRoute = \$derived\(readQuizRoute\(path\)\)/)
  const editor = screen.indexOf('{:else if quizEditing}')
  const shell = screen.indexOf('<AdminShell {tab} {listShown} {navigate}>')
  assert.ok(editor >= 0 && editor < shell, 'the editor branch comes before the shell')
  assert.match(screen, /<QuizEditor id=\{quizEditing\} question=\{query\.get\('q'\)\} check=\{query\.has\('check'\)\} \{navigate\} \/>/)
  assert.match(screen, /\{:else if tab === 'quizzes'\}/)
  assert.match(screen, /<QuizResults quizId=\{quizRoute\.id\} runId=\{quizRoute\.runId\} \{navigate\} \/>/)
  // Outside the shell the editor brings the panel's scale with it.
  assert.match(flat(code(read('web/src/admin/screens/QuizEditor.svelte'))), /class="competition-ui admin-ui /)
})

/* -------------------------------------------------------------------- Q1 */

test('the list launches through the one launch function and opens the console in a new tab', () => {
  const list = flat(code(read('web/src/admin/screens/Quizzes.svelte')))
  assert.match(list, /await launchRun\(row\.quiz\.id\)/)
  assert.match(list, /outcome\.kind === 'invalid'/, 'a refusal opens the editor')
  assert.match(list, /navigate\(quizPath\(row\.quiz\.id, outcome\.question \? \{ question: outcome\.question \} : \{ check: true \}\)\)/)
  // «Открыть пульт» on a live run: a link to a new tab, cut off from this one.
  assert.match(list, /href=\{hostPath\(run\.runId\)\} target="_blank" rel="noopener"/)
  // A blocked tab gets its address as a link rather than nothing.
  assert.match(list, /href=\{blocked\.url\} target="_blank" rel="noopener"/)
  // Deleting is offered only to whom the server allows, and asks first.
  assert.match(list, /\{#if mayDelete\(row\)\}/)
  const confirm = list.slice(list.indexOf('<ConfirmDialog'), list.indexOf('/>', list.indexOf('<ConfirmDialog')))
  assert.ok(/\bdanger\b/.test(confirm), 'the delete confirmation is the red one')
  assert.match(list, /navCounts\.quizzes = list\.quizzes\.length/, 'the rail’s figure comes from the open list')
})

/* -------------------------------------------------------------------- Q2 */

test('the editor saves through the autosaver and says so where a screen reader hears it', () => {
  const editor = flat(code(read('web/src/admin/screens/QuizEditor.svelte')))
  assert.match(editor, /new QuizAutosaver\(\{/)
  assert.match(editor, /send: \(save\) => quizzesApi\.save\(id, save\)/)
  assert.match(editor, /role="status" aria-live="polite" > \{words\.text\}/)
  // Another tab saved first: the banner, and the way to take its version.
  assert.match(editor, /\{#if saveState\.kind === 'stale'\}/)
  assert.match(editor, /tr\('admin\.quizzes\.stale\.reload'\)/)
  assert.match(editor, /onclick=\{\(\) => void reload\(\)\}/)
  // Leaving with something unsent is asked about.
  assert.match(editor, /addEventListener\('beforeunload', leaving\)/)
  // A run freezes the questions: what is typed goes before the launch.
  const launch = editor.slice(editor.indexOf('async function launch()'), editor.indexOf('async function back()'))
  assert.ok(launch.indexOf('saver.flush()') >= 0 && launch.indexOf('saver.flush()') < launch.indexOf('launchRun('))
  assert.match(launch, /firstProblem\(draft\.questions\)/, 'a question that cannot be played is named before the server is asked')
})

test('unsent edits survive a sign-out, «back» and a reload in the tab’s storage', () => {
  const editor = flat(code(read('web/src/admin/screens/QuizEditor.svelte')))
  // Written on every change, removed only once the server has it all.
  const effect = editor.slice(editor.indexOf('$effect(() => { if (!draft) return'), editor.indexOf('let offered'))
  assert.match(effect, /saver\?\.touch\(\) keep\(\)/)
  assert.match(editor, /if \(state\.kind === 'saved'\) clearStash\(store, id\)/)
  // Read before the server's copy is adopted (adopting clears a stale one), then put back or offered.
  const load = editor.slice(editor.indexOf('async function load()'), editor.indexOf('$effect('))
  assert.ok(load.indexOf('readStash(store, id)') < load.indexOf('adopt(full)'))
  assert.match(load, /decision === 'restore'\) \{ .*putBack\(kept\)/)
  assert.match(load, /decision === 'offer'\) \{ offered = kept/)
  assert.match(editor, /\{#if offered\}/)
})

test('every way out of the editor with unsent edits goes through the same guard', () => {
  const editor = flat(code(read('web/src/admin/screens/QuizEditor.svelte')))
  assert.match(editor, /onclick=\{\(\) => void leave\(QUIZZES_PATH\)\}/)
  assert.match(editor, /<RunsMenu quizId=\{id\} navigate=\{\(to\) => void leave\(to\)\} \/>/)
  // The browser's «back»: heard before the panel's own listener, undone, and taken through leave().
  assert.match(editor, /addEventListener\('popstate', popping, \{ capture: true \}\)/)
  const pop = editor.slice(editor.indexOf('const popping'), editor.indexOf("addEventListener('beforeunload'"))
  assert.match(pop, /event\.stopImmediatePropagation\(\)/)
  assert.match(pop, /history\.pushState\(\{\}, '', here\)/)
  assert.match(pop, /void leave\(target\)/)
  assert.match(editor, /addEventListener\('beforeunload', leaving\)/)
})

test('fields that keep their own text are seeded again when the draft is replaced', () => {
  const editor = flat(code(read('web/src/admin/screens/QuizEditor.svelte')))
  assert.match(editor, /\{#key `\$\{loads\}:\$\{current\.id\}:\$\{current\.kind\}`\} <AnswerEditor/)
  assert.match(editor, /\{#key `\$\{loads\}:\$\{current\.id\}`\} <QuestionSettings/)
  const adopt = editor.slice(editor.indexOf('function adopt('), editor.indexOf('async function load()'))
  assert.match(adopt, /loads \+= 1/)
  assert.match(editor.slice(editor.indexOf('function putBack(')), /^function putBack\(kept: QuizStash\): void \{ draft = kept\.body loads \+= 1/)
  // The number fields start from text that reads back in the screen's language.
  const answer = code(read('web/src/admin/quizzes/AnswerEditor.svelte'))
  assert.match(answer, /numberField\(question\.number\.value\)/)
  assert.match(answer, /numberField\(question\.number\.tolerance\)/)
})

test('the editor’s question list moves rows by drag and by Alt+↑/↓', () => {
  const list = flat(code(read('web/src/admin/quizzes/QuestionList.svelte')))
  assert.match(list, /draggable="true"/)
  assert.match(list, /if \(event\.altKey\) \{ onmove\(index, to\)/)
  assert.match(list, /aria-keyshortcuts="Alt\+ArrowUp Alt\+ArrowDown"/)
  assert.match(list, /aria-live="polite"/, 'a move is announced')
})

test('the kind switch goes through the shared changeKind', () => {
  const editor = flat(code(read('web/src/admin/screens/QuizEditor.svelte')))
  assert.match(editor, /draft\.questions\[index\] = changeKind\(base, kind\)/)
  assert.match(editor, /\{#each KIND_ORDER as kind \(kind\)\}/)
})

/* -------------------------------------------------------------------- Q3 */

test('the visualization sheet is a modal: focus kept inside, Esc and «Отмена» leave the question as it was', () => {
  const sheet = flat(code(read('web/src/admin/quizzes/MediaSheet.svelte')))
  assert.match(sheet, /<dialog bind:this=\{dialog\}/)
  assert.match(sheet, /dialog\.showModal\(\)/)
  assert.match(sheet, /oncancel=\{\(event\) => \{ event\.preventDefault\(\) oncancel\(\) \}\}/)
  assert.match(sheet, /disabled=\{problem !== null \|\| uploading\} onclick=\{apply\}/, '«Готово» waits for a whole visualization')
  assert.match(sheet, /upload\(file\)/)
  assert.match(sheet, /pastedChart\(text\)/, 'a paste goes through the shared reader')
  const preview = flat(code(read('web/src/admin/quizzes/PreviewDialog.svelte')))
  assert.match(preview, /dialog\.showModal\(\)/)
})

test('the upload sends the file as the body with its own type', () => {
  const client = flat(code(read('web/src/admin/quizzes.ts')))
  assert.match(client, /body: file, headers: \{ 'content-type': file\.type \|\| 'application\/octet-stream' \}/)
})

/* -------------------------------------------------------------------- R1 */

test('the results download as plain links and show everyone on request', () => {
  const results = flat(code(read('web/src/admin/screens/QuizResults.svelte')))
  assert.match(results, /href=\{quizzesApi\.csvUrl\(runId\)\} download/)
  assert.match(results, /href=\{quizzesApi\.xlsxUrl\(runId\)\} download/)
  assert.match(results, /tr\('admin\.quizzes\.results\.showAll', \{ count: results\.players\.length \}\)/)
  assert.match(results, /href=\{hostPath\(runId\)\} target="_blank" rel="noopener"/, 'a live run offers its console')
})
