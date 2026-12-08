/**
 * A quiz's pictures on disk (docs/architecture/quizzes.md §1):
 *
 *   <DATA_DIR>/quizzes/<quizId>/media/<sha256>.<ext>
 *
 * CONTENT-ADDRESSED. A picture's name is the hash of its bytes, so the same
 * picture uploaded twice is one file, a name never means two pictures, and
 * a run's frozen copy of the questions can name the same files as the quiz
 * without copying them: nothing ever changes a file under its name. They go
 * only with the quiz (removeQuizMedia), and a duplicated quiz gets copies of
 * its own (copyQuizMedia), so deleting one never takes the other's pictures.
 *
 * WHAT A PICTURE IS: its first bytes, never the type a browser claims. PNG,
 * JPEG, WebP and GIF by their signatures; anything else is refused, so an
 * SVG with a script, or an HTML page named .png, is never written here, let
 * alone served. The answer carries `nosniff` as well (the doors).
 *
 * In DATA_DIR, never in WORKSPACE_DIR (the class's folders are mounted into
 * room containers), and through a file system anchored to the root, which
 * opens every segment with O_NOFOLLOW (secure-files.ts).
 */
import path from 'node:path'
import { createHash, randomBytes } from 'node:crypto'
import { dataDir } from '../data-dir.js'
import { createAnchoredFilesystem } from '../secure-files.js'
import { MEDIA_FILE, MEDIA_TYPES, QUIZ_LIMITS, type QuizQuestion } from '@shared/quizzes'
import { QUIZ_ID } from './store.js'

/** The root of everything quizzes keep on disk. */
export const quizzesDir = path.join(dataDir, 'quizzes')

const quizzesFs = createAnchoredFilesystem(quizzesDir)

function checkId(id: string): string {
  if (!QUIZ_ID.test(String(id ?? ''))) throw new Error('Quiz storage: bad identifier')
  return id
}

export function mediaDir(quizId: string): string {
  return path.join(quizzesDir, checkId(quizId), 'media')
}

function mediaPath(quizId: string, file: string): string {
  if (!MEDIA_FILE.test(file)) throw new Error('Quiz storage: bad media name')
  return path.join(mediaDir(quizId), file)
}

/* --------------------------------------------------------------- sniffing */

/** The extension a picture's first bytes name; null — not one of ours. */
export function sniffImage(bytes: Buffer): 'png' | 'jpg' | 'webp' | 'gif' | null {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png'
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg'
  if (bytes.length >= 12 && bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') return 'webp'
  if (bytes.length >= 6 && (bytes.toString('latin1', 0, 6) === 'GIF87a' || bytes.toString('latin1', 0, 6) === 'GIF89a')) return 'gif'
  return null
}

/* ----------------------------------------------------------------- writes */

export type MediaRefusal = 'too_big' | 'bad_image'

/**
 * Keep an uploaded picture; its name is its hash. Writing a picture that is
 * there already writes nothing (the name is the content).
 */
export function saveQuizMedia(quizId: string, bytes: Buffer): { id: string; mime: string; bytes: number } | MediaRefusal {
  if (bytes.length > QUIZ_LIMITS.imageBytes) return 'too_big'
  const ext = sniffImage(bytes)
  if (!ext) return 'bad_image'
  const id = `${createHash('sha256').update(bytes).digest('hex')}.${ext}`
  const dir = mediaDir(quizId)
  const target = path.join(dir, id)
  if (!quizzesFs.existsSync(target)) {
    quizzesFs.mkdirSync(dir, { recursive: true })
    /*
     * Written beside and moved in, so a reader never sees half a picture under
     * its final name. The temporary name is random: two tabs uploading the
     * same picture in the same millisecond must not meet on it ('wx').
     */
    const temporary = path.join(dir, `.${id}.${process.pid}.${randomBytes(8).toString('hex')}.part`)
    quizzesFs.writeFileSync(temporary, bytes, { flag: 'wx', mode: 0o644 })
    try {
      quizzesFs.renameSync(temporary, target)
    } catch (error) {
      try {
        quizzesFs.unlinkSync(temporary)
      } catch {
        /* already gone */
      }
      throw error
    }
  }
  return { id, mime: MEDIA_TYPES[ext], bytes: bytes.length }
}

export function hasQuizMedia(quizId: string, file: string): boolean {
  try {
    return quizzesFs.statSync(mediaPath(quizId, file)).isFile()
  } catch {
    return false
  }
}

/** A picture's bytes for sending (≤ 2 MB, read whole); null — not there. */
export function readQuizMedia(quizId: string, file: string): Buffer | null {
  try {
    return quizzesFs.readFileSync(mediaPath(quizId, file)) as Buffer
  } catch {
    return null
  }
}

/** The pictures the questions name, each once. */
export function mediaOf(questions: readonly QuizQuestion[]): string[] {
  const out = new Set<string>()
  for (const question of questions) if (question.media?.kind === 'image') out.add(question.media.id)
  return [...out]
}

/** A duplicated quiz's own copies of the pictures its questions name (a missing one is skipped). */
export function copyQuizMedia(fromQuizId: string, toQuizId: string, files: readonly string[]): void {
  if (files.length === 0) return
  const dir = mediaDir(toQuizId)
  quizzesFs.mkdirSync(dir, { recursive: true })
  for (const file of files) {
    const from = mediaPath(fromQuizId, file)
    const to = mediaPath(toQuizId, file)
    if (!hasQuizMedia(fromQuizId, file) || quizzesFs.existsSync(to)) continue
    try {
      // The bytes never change under a name, so one inode serves both quizzes until one goes.
      quizzesFs.linkSync(from, to)
    } catch {
      quizzesFs.writeFileSync(to, quizzesFs.readFileSync(from), { flag: 'wx', mode: 0o644 })
    }
  }
}

/** Everything a quiz kept on disk, gone with it. */
export function removeQuizMedia(quizId: string): void {
  const dir = path.join(quizzesDir, checkId(quizId))
  try {
    if (quizzesFs.existsSync(dir)) quizzesFs.rmSync(dir, { recursive: true, force: true })
  } catch (error) {
    console.error(`[quizzes] could not remove the files of ${quizId}:`, error instanceof Error ? error.message : error)
  }
}
