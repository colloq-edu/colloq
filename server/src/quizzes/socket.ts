/**
 * The door of `/quiz/<runId>` (docs/architecture/quizzes.md §5): who a
 * socket is, decided once at the upgrade, then handed to the live engine
 * (live.ts · attachSocket).
 *
 *  - The host: `?host=1` and the staff cookie — the one the sign-in proxy
 *    has had its say on (sso/identity.ts · socketCookieHeader), as at the
 *    room's doors — of someone who may open the run's quiz (scope.ts ·
 *    canSeeQuiz).
 *  - A player: `?token=` (or `Authorization: Bearer`), checked against the
 *    stored hash. A removed player's token opens nothing again.
 *
 * A refusal is said INSIDE the socket, not as an HTTP status before it: a
 * browser shows a page nothing of a refused upgrade, so a phone would retry
 * a removed player's socket forever. The socket opens, hears why
 * (`refused` / `kicked`) and is closed with the code the page acts on:
 * 4404 — the run is gone; 4403 — removed, or not let in. Only the run's cap
 * on sockets is an HTTP answer: that one is a load the server sheds, and
 * the page's ordinary reconnect is the right reaction to it.
 *
 * A server of its own, not upgrade.ts's: a quiz client sends a few dozen
 * bytes at a time, so a frame over QUIZ_FRAME_BYTES is a mistake or an
 * attack and is cut by `ws` itself, and the notebooks' 16 MB ceiling and
 * their compression settings have nothing to do here.
 */
import type { IncomingMessage } from 'node:http'
import type { Duplex } from 'node:stream'
import { WebSocketServer, type WebSocket } from 'ws'
import { QUIZ_CLOSE_GONE, QUIZ_CLOSE_KICKED, type QuizServerFrame } from '@shared/quiz-protocol'
import { staffFromCookieHeader } from '../admin/auth.js'
import { socketCookieHeader } from '../sso/identity.js'
import { canSeeQuiz } from './scope.js'
import { getQuizScope, playerByToken, runHead } from './store.js'
import { attachSocket, loadedRun, socketRoom } from './live.js'

/** The largest frame a quiz client may send: an answer is a few hundred bytes at most. */
export const QUIZ_FRAME_BYTES = 8 * 1024

export const QUIZ_PATH = /^\/quiz\/([A-Za-z0-9_-]{1,64})\/?$/

export const quizWss = new WebSocketServer({
  noServer: true,
  maxPayload: QUIZ_FRAME_BYTES,
  // Views are a few kilobytes and change a handful of times a question: not worth a zlib context per phone.
  perMessageDeflate: false,
})

function refuseHttp(socket: Duplex, status: string): void {
  socket.write(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
  socket.destroy()
}

function closeWith(ws: WebSocket, code: number, frame?: QuizServerFrame): void {
  try {
    if (frame) ws.send(JSON.stringify(frame))
    ws.close(code)
  } catch {
    ws.terminate()
  }
}

function bearerOf(header: string | undefined): string | null {
  const match = /^Bearer\s+(\S+)$/i.exec(header ?? '')
  return match ? match[1] : null
}

/** The upgrade of a `/quiz/<runId>` address (upgrade.ts routes it here, after its Origin rule). */
export function handleQuizUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer, url: URL, runId: string): void {
  const asHost = url.searchParams.get('host') === '1'
  const token = url.searchParams.get('token') ?? bearerOf(req.headers.authorization)
  // The cap of the role asked for: a full hall leaves the host's share free, and a forged `host=1` still meets the cookie.
  if (!socketRoom(runId, asHost ? 'host' : 'player')) return refuseHttp(socket, '503 Service Unavailable')

  /** Whose the run is, from memory while it is played, else from two columns — never its frozen questions. */
  const quizOfRun = (): string | null => loadedRun(runId)?.quizId ?? runHead(runId)?.quizId ?? null

  const upgrade = (decide: (ws: WebSocket) => void): void => {
    if (socket.destroyed) return
    quizWss.handleUpgrade(req, socket, head, (ws) => {
      /*
       * Under try for the same reason as upgrade.ts's callback: `ws` catches
       * nothing here, and a throw would take the process, every room with it.
       */
      try {
        decide(ws)
      } catch (error) {
        console.error(`[quizzes] ${runId}: the socket did not open —`, error instanceof Error ? (error.stack ?? error.message) : error)
        try {
          ws.close(1011)
        } catch {
          ws.terminate()
        }
      }
    })
  }

  if (asHost) {
    void socketCookieHeader(req.headers)
      .catch(() => req.headers.cookie)
      .then((cookieHeader) => {
        upgrade((ws) => {
          const quizId = quizOfRun()
          if (!quizId) return closeWith(ws, QUIZ_CLOSE_GONE)
          if (!canSeeQuiz(staffFromCookieHeader(cookieHeader), getQuizScope(quizId))) {
            return closeWith(ws, QUIZ_CLOSE_KICKED, { t: 'refused', reason: 'not_host' })
          }
          attachSocket(ws, runId, { role: 'host' })
        })
      })
      .catch((error: unknown) => {
        console.error('[quizzes] upgrade failed —', error instanceof Error ? (error.stack ?? error.message) : error)
        socket.destroy()
      })
    return
  }

  upgrade((ws) => {
    if (!quizOfRun()) return closeWith(ws, QUIZ_CLOSE_GONE)
    const player = token ? playerByToken(runId, token) : null
    if (!player) return closeWith(ws, QUIZ_CLOSE_KICKED, { t: 'refused', reason: 'not_player' })
    if (player.kickedAt !== null) return closeWith(ws, QUIZ_CLOSE_KICKED, { t: 'kicked' })
    attachSocket(ws, runId, { role: 'player', playerId: player.id })
  })
}
