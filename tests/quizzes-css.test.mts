/**
 * The quiz screens' utilities live in a sheet of their own (web/src/quizzes.css,
 * built by web/tailwind.quizzes.config.js), not in index.css: the global sheet
 * is part of every cold room's transfer budget (tests/browser/room-loading.spec.ts).
 * These checks keep the two halves of that split in step.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const WEB = path.resolve(import.meta.dirname, '..', 'web')
const read = (rel: string): string => fs.readFileSync(path.join(WEB, rel), 'utf8')

const { default: base, quizSources } = (await import(path.join(WEB, 'tailwind.config.js'))) as {
  default: { content: string[] }
  quizSources: string[]
}
const { default: quizzes } = (await import(path.join(WEB, 'tailwind.quizzes.config.js'))) as {
  default: { content: string[]; corePlugins?: { preflight?: boolean } }
}

/** Every file under web/src, relative to web/ with a leading `./`. */
function sources(dir = 'src'): string[] {
  return fs.readdirSync(path.join(WEB, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = `${dir}/${entry.name}`
    return entry.isDirectory() ? sources(rel) : [`./${rel}`]
  })
}

test('the global sheet skips exactly the quiz sources, and the quiz sheet reads only them', () => {
  for (const source of quizSources) assert.ok(base.content.includes(`!${source}`), `index.css still scans ${source}`)
  assert.deepEqual(quizzes.content, quizSources)
  assert.equal(quizzes.corePlugins?.preflight, false, 'preflight is index.css’s; a second copy would reset the page')
})

test('every quiz file is in the quiz sheet’s sources, and nothing else is', () => {
  const quizFiles = sources().filter((file) => /quiz/i.test(file) && /\.(ts|svelte)$/.test(file) && !file.includes('/lib/'))
  for (const file of quizFiles) {
    assert.ok(quizSources.some((glob) => path.matchesGlob(file, glob)), `${file} draws with classes nobody generates`)
  }
  const swept = sources().filter((file) => quizSources.some((glob) => path.matchesGlob(file, glob)))
  for (const file of swept) assert.match(file, /quiz/i, `${file} lost its classes to the quiz sheet`)
})

test('each screen that opens the quiz world loads the quiz sheet', () => {
  for (const screen of [
    'src/screens/QuizScreen.svelte',
    'src/screens/QuizHostScreen.svelte',
    'src/admin/screens/Quizzes.svelte',
    'src/admin/screens/QuizEditor.svelte',
    'src/admin/screens/QuizResults.svelte',
  ]) {
    assert.match(read(screen), /import '@\/quizzes\.css'/, screen)
  }
  assert.match(read('src/quizzes.css'), /@config "\.\.\/tailwind\.quizzes\.config\.js";\s*@tailwind utilities;/)
  assert.doesNotMatch(read('src/quizzes.css'), /@tailwind base/)
})

test('the room does not reach the quiz sheet, nor the lecture’s end question', () => {
  const room = read('src/screens/SessionScreen.svelte')
  assert.doesNotMatch(room, /quizzes\.css/)
  assert.match(room, /import\('@\/components\/lecture\/EndLectureAsk\.svelte'\)/, 'the end question is a chunk of its own')
  assert.doesNotMatch(room, /role="alertdialog"[\s\S]{0,400}end-lecture-title/, 'its plate is not drawn by the room itself')
})
