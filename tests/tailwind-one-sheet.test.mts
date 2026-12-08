/**
 * One Tailwind sheet for the whole web app.
 *
 * 0.32.0 built the quiz screens' utilities into a second sheet, loaded with
 * those screens, to keep its bytes out of a cold room. A second sheet repeats
 * ordinary classes (`hidden`, `w-14`) AFTER index.css. At equal specificity
 * the later rule wins, so they beat other screens' responsive variants
 * (`hidden md:block`, `w-14 md:w-[236px]`). The admin menu collapsed and lost
 * its logo on every page opened after a quiz, because a loaded sheet stays
 * for the life of the tab. Tailwind only orders a class against its variants
 * within one sheet.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const WEB = path.resolve(import.meta.dirname, '..', 'web')

function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === 'node_modules' || entry.name === 'dist' ? [] : files(full)
    return [full]
  })
}

test('only index.css generates utilities, from one config that scans every source', () => {
  const sheets = files(path.join(WEB, 'src')).filter((file) => /\.(css|svelte)$/.test(file))
  const generating = sheets.filter((file) => /@tailwind\s+utilities|@config\s/.test(fs.readFileSync(file, 'utf8')))
  assert.deepEqual(generating.map((file) => path.relative(WEB, file)), ['src/index.css'])
  const configs = fs.readdirSync(WEB).filter((name) => /^tailwind\..*config\.(c|m)?(js|ts)$/.test(name))
  assert.deepEqual(configs, ['tailwind.config.js'])
  const config = fs.readFileSync(path.join(WEB, 'tailwind.config.js'), 'utf8')
  assert.match(config, /content: \['\.\/index\.html', '\.\/src\/\*\*\/\*\.\{ts,svelte\}'\]/)
  assert.doesNotMatch(config, /'!\.\//, 'no source is left out of the one sheet')
})
