/**
 * The projector's rules, as plain functions (Paper «22 · Квизы», P1–P5): which
 * key does what in which phase, how the hall's answers become percentages, the
 * podium's order and the stage's size.
 *
 * Tested without a browser (tests/quizzes-live-host.test.mts): a key that
 * starts the next question while the teacher meant to close this one is a
 * lost question for thirty people.
 */
import type { QuizBoardRow, QuizClientFrame, QuizPhase, QuizView } from '@shared/quiz-protocol'

/* ------------------------------------------------------------------- keys */

/**
 * The frame «дальше» sends from the view on the screen, or null — nothing is
 * next (the final, no view yet).
 *
 * The lobby starts the game; an open question is closed (its reveal is what
 * comes next); anything else is `next` stamped with the phase and question
 * the host was looking at. The server drops a stamped `next` that is not for
 * what it shows now: a press that crossed the timer's own step on the wire
 * would otherwise skip the reveal the hall has not seen.
 */
export function forwardFrame(view: QuizView | null): QuizClientFrame | null {
  if (view === null) return null
  switch (view.phase) {
    case 'lobby':
      return { t: 'start' }
    case 'open':
      return { t: 'close' }
    case 'final':
      return null
    default:
      return { t: 'next', from: { phase: view.phase, index: view.index } }
  }
}

export type HostAction = 'next' | 'close' | 'fullscreen'

/**
 * What a key press means on the projector.
 *
 * Space, → and PageDown move on (a presentation clicker sends PageDown, and a
 * teacher with one in hand should not need the laptop). While a question is
 * open, moving on IS closing it — the same as the button, which says «Закрыть
 * вопрос» then — and Enter closes it too. F toggles full screen. Modifier
 * chords are the browser's, and nothing is taken while a confirmation asks its
 * question.
 */
export function hostKeyAction(
  event: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean },
  phase: QuizPhase | null,
  asking: boolean,
): HostAction | null {
  if (asking || event.ctrlKey || event.metaKey || event.altKey) return null
  switch (event.key) {
    case ' ':
    case 'Spacebar':
    case 'ArrowRight':
    case 'PageDown':
      if (phase === 'open') return 'close'
      return phase === 'final' || phase === null ? null : 'next'
    case 'Enter':
      return phase === 'open' ? 'close' : null
    case 'f':
    case 'F':
    case 'а':
    case 'А':
      // The same physical key on a Russian layout: the teacher should not have
      // to switch the keyboard in front of the hall.
      return 'fullscreen'
    default:
      return null
  }
}

/* ------------------------------------------------------------ the numbers */

/** A share as a whole percent, never NaN: 0 of 0 is 0 %. */
export function percent(count: number, of: number): number {
  return of > 0 ? Math.round((count / of) * 100) : 0
}

/** A bar's width, 0–100, with a sliver for any non-zero count so it never reads as none. */
export function barWidth(count: number, of: number): number {
  if (!(of > 0) || count <= 0) return 0
  return Math.max(1.5, Math.min(100, (count / of) * 100))
}

/** The podium's columns left to right: 2 — 1 — 3, with only the places that exist. */
export function podiumOrder(rows: readonly QuizBoardRow[]): QuizBoardRow[] {
  const at = (place: number) => rows.find((row) => row.place === place)
  return [at(2), at(1), at(3)].filter((row): row is QuizBoardRow => row !== undefined)
}

/** «https://colloq.ru/q» → «colloq.ru/q»: the projector shows what people type. */
export function shortUrl(url: string): string {
  return url.replace(/^[a-z]+:\/\//i, '').replace(/\/+$/, '')
}

/** The address the QR code carries: the join page with the PIN already in. */
export function qrTarget(joinUrl: string, pin: string): string {
  return `${joinUrl.replace(/\/+$/, '')}/${pin}`
}

/** The ring's colour turns amber for the last five seconds. */
export function timerUrgent(secondsLeft: number): boolean {
  return secondsLeft > 0 && secondsLeft <= 5
}

/** «07 / 12»: the question number zero-padded to the width of the total. */
export function questionNumber(index: number, total: number): string {
  const width = String(Math.max(1, total)).length
  return `${String(index + 1).padStart(Math.max(2, width), '0')} / ${String(total).padStart(Math.max(2, width), '0')}`
}

/**
 * The lobby's name chips, the newest first, and how many did not fit.
 *
 * Names arrive in the order people joined; the newest is the one the hall
 * looks for («я появился?»), so it leads and is the one highlighted.
 */
export function lobbyChips<T>(names: readonly T[], limit: number): { shown: T[]; more: number } {
  const newestFirst = [...names].reverse()
  return { shown: newestFirst.slice(0, limit), more: Math.max(0, newestFirst.length - limit) }
}

/* -------------------------------------------------------------- the stage */

/** The mockups' frame: every projector screen is drawn for this and scaled to fit. */
export const STAGE = { width: 1600, height: 900 } as const

/**
 * The stage for a window: the scale and the design size that fill it.
 *
 * The design is 1600×900. A wider window keeps the height and gains width; a
 * taller one (a 4:3 projector, 16:10 laptop) keeps the width and gains height —
 * so the layout fills the wall with no bars, and every size in the mockups is
 * what the back row reads, at whatever resolution the projector runs.
 */
export function stageFit(windowWidth: number, windowHeight: number): { scale: number; width: number; height: number } {
  const w = Math.max(1, windowWidth)
  const h = Math.max(1, windowHeight)
  const byWidth = w / STAGE.width
  const byHeight = h / STAGE.height
  if (byWidth <= byHeight) return { scale: byWidth, width: STAGE.width, height: h / byWidth }
  return { scale: byHeight, width: w / byHeight, height: STAGE.height }
}

/**
 * The prompt's size by its length: the mockup's 56 px holds two lines of a
 * typical question; a 500-character prompt at that size would push the
 * options off the wall.
 */
export function promptSize(text: string, hasMedia: boolean): { size: number; leading: number } {
  const length = text.length
  if (length <= (hasMedia ? 70 : 90)) return { size: 56, leading: 60 }
  if (length <= (hasMedia ? 140 : 180)) return { size: 44, leading: 50 }
  if (length <= 280) return { size: 36, leading: 42 }
  return { size: 30, leading: 36 }
}

/* -------------------------------------------------------- what comes next */

/**
 * Where «next» goes from a reveal: to the board after every question when the
 * quiz says so, and always after the last one (§4: the last reveal → board →
 * final); otherwise straight to the next question.
 */
export function afterReveal(index: number, total: number, board: 'every' | 'end'): 'board' | 'question' {
  return board === 'every' || index + 1 >= total ? 'board' : 'question'
}

/** A run's length as P5's header says it: «40 с», «9 мин 40 с», «1 ч 5 мин». */
export function durationWords(ms: number): { key: 'quiz.host.durationSec' | 'quiz.host.durationMin' | 'quiz.host.durationHours'; params: Record<string, number> } {
  const total = Math.max(0, Math.round(ms / 1000))
  if (total < 60) return { key: 'quiz.host.durationSec', params: { s: total } }
  const minutes = Math.floor(total / 60)
  if (minutes < 60) return { key: 'quiz.host.durationMin', params: { m: minutes, s: total % 60 } }
  return { key: 'quiz.host.durationHours', params: { h: Math.floor(minutes / 60), m: minutes % 60 } }
}
