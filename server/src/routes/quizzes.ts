/**
 * The player's doors of a quiz (docs/architecture/quizzes.md §4): the PIN's
 * run, joining it by name, and the run's pictures. No cookie and no
 * account: a player is a name in one run, and what proves it afterwards is
 * the token handed back at the join, which the phone keeps and shows the
 * socket (quizzes/socket.ts).
 *
 * WHAT A STRANGER CAN DO HERE: look up a PIN and join with a name. Both are
 * counted per address (net/too-often.ts, as the competitions' and contests'
 * doors count theirs), so a script can neither walk the 900 000 PINs nor
 * fill a run with a thousand names; a campus NAT the operator named in
 * SHARED_ADDRESSES is not counted (net/inbound.ts · addressForLimits).
 */
import { Router, type Response } from 'express'
import { MEDIA_FILE, MEDIA_TYPES, PIN_PATTERN } from '@shared/quizzes'
import type { QuizJoinRefusal, QuizJoined, QuizRunEntry } from '@shared/quizzes-api'
import { addressForLimits } from '../net/inbound.js'
import { tooOften } from '../net/too-often.js'
import { activePlayerCount, getRun, runByPin } from '../quizzes/store.js'
import { joinRun, loadedRun } from '../quizzes/live.js'
import { mediaOf, readQuizMedia } from '../quizzes/media.js'
import { quizWord, type QuizWord } from '../quizzes/words.js'

const MINUTE = 60_000
/*
 * A lecture hall often reaches the server from ONE address: the university's
 * NAT, or a classroom Wi-Fi. Three hundred phones joining in the minute after
 * the PIN goes up must all get in, so the limits are a hall's worth, not a
 * person's. What they stop is a script: joining writes a row (300 a minute,
 * and a run holds 1000 players at most, with «Закрыть вход» and removal for
 * the host), and a PIN lookup loop would need days to walk the 900 000 PINs.
 */
const joins = new Map<string, number[]>()
const MAX_JOINS = 300
const lookups = new Map<string, number[]>()
const MAX_LOOKUPS = 600

const REFUSAL: Record<QuizJoinRefusal, { status: number; word: QuizWord }> = {
  no_run: { status: 404, word: 'noRun' },
  name_taken: { status: 409, word: 'nameTaken' },
  name_bad: { status: 400, word: 'nameBad' },
  locked: { status: 403, word: 'locked' },
  full: { status: 409, word: 'full' },
  ended: { status: 410, word: 'ended' },
  too_often: { status: 429, word: 'tooOften' },
  removed: { status: 409, word: 'removed' },
}

function refuse(res: Response, reason: QuizJoinRefusal): void {
  const { status, word } = REFUSAL[reason]
  res.status(status).json({ error: quizWord(word, { max: 1000 }), reason })
}

export function quizRoutes(): Router {
  const router = Router()

  /** The run a PIN names, while it lives: what the name form shows above itself. */
  router.get('/api/q/:pin', (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    if (tooOften(lookups, addressForLimits(req), MINUTE, MAX_LOOKUPS)) return refuse(res, 'too_often')
    const pin = String(req.params.pin ?? '')
    const run = PIN_PATTERN.test(pin) ? runByPin(pin) : null
    if (!run) return refuse(res, 'no_run')
    res.json({
      runId: run.id,
      title: run.title,
      phase: run.phase,
      locked: run.locked,
      players: activePlayerCount(run.id),
    } satisfies QuizRunEntry)
  })

  /** Join by name: 201 with the token the phone keeps; the name is unique in the run, case and ё aside. */
  router.post('/api/q/:pin/join', (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    const address = addressForLimits(req)
    if (tooOften(joins, address, MINUTE, MAX_JOINS)) return refuse(res, 'too_often')
    const pin = String(req.params.pin ?? '')
    const run = PIN_PATTERN.test(pin) ? runByPin(pin) : null
    if (!run) return refuse(res, 'no_run')
    const body = req.body as { name?: unknown; previous?: unknown } | undefined
    const outcome = joinRun(run.id, body?.name, address, body?.previous)
    if ('refusal' in outcome) return refuse(res, outcome.refusal)
    res.status(201).json(outcome satisfies QuizJoined)
  })

  /**
   * A picture of the run's questions. Only the files the run's frozen copy
   * names, so the address cannot reach the rest of a quiz's folder; the name
   * is the bytes' hash, so the answer is cached for good.
   */
  router.get('/api/q/runs/:runId/media/:file', (req, res) => {
    // A hall loads the same picture three hundred times: the run in memory, while it is played.
    const runId = String(req.params.runId ?? '')
    const run = loadedRun(runId) ?? getRun(runId)
    const file = String(req.params.file ?? '')
    const bytes = run && MEDIA_FILE.test(file) && mediaOf(run.questions).includes(file) ? readQuizMedia(run.quizId, file) : null
    if (!bytes) {
      res.status(404).json({ error: quizWord('noFile'), reason: 'not_found' })
      return
    }
    res.setHeader('Content-Type', MEDIA_TYPES[file.slice(file.lastIndexOf('.') + 1)])
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox")
    res.send(bytes)
  })

  return router
}
