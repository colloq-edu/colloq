/**
 * The phone's answer rules, as plain functions: what a tap or a drag does to
 * the draft, what a typed number means, which answer a draft becomes, and how
 * an outcome is put on the screen (Paper «22 · Квизы», S3–S7).
 *
 * Plain on purpose: these are the decisions a player can lose points over —
 * a decimal comma read as nothing, a drag that drops an item, a «Верно» over
 * a half-right answer — and each is tested without a browser
 * (tests/quizzes-live-player.test.mts).
 */
import type { Locale } from '@shared/i18n-types'
import type { QuizKey, QuizMine, QuizQuestionPublic } from '@shared/quiz-protocol'
import { optionLetter, QUIZ_LIMITS, type QuizAnswer, type QuizQuestionKind } from '@shared/quizzes'

/* ---------------------------------------------------------------- letters */

/**
 * An option's letter: the one the author gave it (`question.letters`), so that
 * with shuffling on «C» on the projector and «C» on every phone is the same
 * text. The position is only the fallback for a view without letters.
 */
export function letterOf(question: Pick<QuizQuestionPublic, 'letters'>, id: string, index: number): string {
  return question.letters?.[id] ?? optionLetter(index)
}

/* ----------------------------------------------------------------- drafts */

/** Tick or untick an option of a `multiple` question; the order of ticking is kept. */
export function toggleOption(picked: readonly string[], id: string): string[] {
  return picked.includes(id) ? picked.filter((one) => one !== id) : [...picked, id]
}

/** Move an item of an `order` question from one place to another (clamped). */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const out = [...items]
  if (from < 0 || from >= out.length) return out
  const target = Math.max(0, Math.min(out.length - 1, to))
  if (target === from) return out
  const [item] = out.splice(from, 1)
  out.splice(target, 0, item)
  return out
}

/**
 * A typed number, or null when it is not one.
 *
 * A Russian phone types `0,87`; a copied value may carry a thin or a
 * no-break space between thousands, and a typographic minus. All of them are
 * the same number, and none of them may cost a right answer.
 */
export function parseNumberAnswer(text: string): number | null {
  const clean = text
    .trim()
    .replace(/[\s   ]/g, '')
    .replace(/[−‒–]/g, '-')
    .replace(',', '.')
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(clean)) return null
  const value = Number(clean)
  return Number.isFinite(value) ? value : null
}

/** What the number field keeps of a keystroke: digits, one separator, a sign, spaces. */
export function numberInput(text: string): string {
  return text.replace(/[^\d,.\-−+eE\s]/g, '').slice(0, 32)
}

/** The draft the controls of one question hold. */
export interface Draft {
  /** multiple: the ticked option ids. */
  picked: string[]
  /** number: as typed. */
  number: string
  /** text: as typed. */
  text: string
  /** order: the item ids in the player's order. */
  order: string[]
}

export function freshDraft(question: QuizQuestionPublic): Draft {
  return { picked: [], number: '', text: '', order: question.options.map((option) => option.id) }
}

/**
 * The answer a submit button sends, or null — nothing to send yet.
 * (single, poll and truefalse answer on the tap itself; they never reach here.)
 */
export function draftAnswer(kind: QuizQuestionKind, draft: Draft): QuizAnswer | null {
  switch (kind) {
    case 'multiple':
      return draft.picked.length > 0 ? { kind: 'multiple', options: [...draft.picked] } : null
    case 'number': {
      const value = parseNumberAnswer(draft.number)
      return value === null ? null : { kind: 'number', value }
    }
    case 'text': {
      const value = draft.text.replace(/\s+/g, ' ').trim().slice(0, QUIZ_LIMITS.textAnswer)
      return value ? { kind: 'text', value } : null
    }
    case 'order':
      return draft.order.length > 0 ? { kind: 'order', items: [...draft.order] } : null
    default:
      return null
  }
}

/* ------------------------------------------------------------------- join */

/** The PIN form's lookup bookkeeping: the PIN asked about, and whether it is in flight. */
export interface PinLookup {
  asked: string
  checking: boolean
}

/**
 * A lookup whose answer came after the PIN in the field changed: the answer is
 * dropped, and — unless a newer lookup already took its place — so is the
 * memory of having asked. Kept, the same six digits typed again were «already
 * asked» and never looked up, under a spinner that never stopped.
 */
export function dropLookup(state: PinLookup, value: string): PinLookup {
  return state.asked === value ? { asked: '', checking: false } : state
}

/**
 * Another name to offer when one is taken: «Марфа» → «Марфа 2», «Марфа 2» →
 * «Марфа 3», always within the 24 characters a name may have.
 */
export function suggestName(name: string, max: number = QUIZ_LIMITS.name): string {
  const clean = name.replace(/\s+/g, ' ').trim()
  const numbered = /^(.*?)\s*(\d+)$/.exec(clean)
  const base = numbered && numbered[1] ? numbered[1] : clean
  const next = numbered && numbered[1] ? Number(numbered[2]) + 1 : 2
  const tail = ` ${next}`
  return [...base].slice(0, Math.max(1, max - tail.length)).join('').trimEnd() + tail
}

/* -------------------------------------------------------------- outcome */

/** How a reveal looks on the phone (S4 right, S5 wrong, and the three quiet ones). */
export type RevealTone = 'right' | 'partial' | 'wrong' | 'poll' | 'missed'

export function revealTone(kind: QuizQuestionKind, mine: QuizMine | null): RevealTone {
  if (kind === 'poll') return mine?.answer ? 'poll' : 'missed'
  if (!mine?.answer) return 'missed'
  if (mine.correct === true) return 'right'
  // Partial credit (multiple, order): some points, not the whole answer.
  return mine.points > 0 ? 'partial' : 'wrong'
}

/** «Серия прервана»: there was a streak of two or more, and this answer ended it. */
export function streakBroke(before: number, mine: QuizMine | null): boolean {
  return before >= 2 && mine !== null && mine.correct !== true && mine.streak === 0
}

/** A place as words put it: «2-е» in Russian, «2nd» in English. */
export function placeOrdinal(place: number, locale: Locale): string {
  if (locale === 'ru') return `${place}-е`
  const tens = place % 100
  if (tens >= 11 && tens <= 13) return `${place}th`
  const last = place % 10
  return `${place}${last === 1 ? 'st' : last === 2 ? 'nd' : last === 3 ? 'rd' : 'th'}`
}

/**
 * A line of the final's history (S6): right, wrong, not answered — and a poll,
 * which was answered and has nothing to be right about.
 */
export type HistoryMark = 'right' | 'wrong' | 'none' | 'poll'

export function historyMark(item: { answered: boolean; correct: boolean | null }): HistoryMark {
  if (!item.answered) return 'none'
  return item.correct === true ? 'right' : item.correct === false ? 'wrong' : 'poll'
}

/** Points to the first place for a player who is not in it; null — leading, or no place yet. */
export function gapToLeader(mine: Pick<QuizMine, 'place' | 'score' | 'leader'> | null): number | null {
  if (!mine || mine.place <= 1) return null
  return Math.max(0, mine.leader - mine.score)
}

/* ---------------------------------------------------- answers as rows */

/** One line of an answer as the phone shows it: a letter (or a number) and a text. */
export interface AnswerLine {
  mark: string
  text: string
  /** Options are QuizText (with `$…$` and code); a typed answer is plain. */
  rich: boolean
}

/**
 * An answer as rows: the player's own (S4 «ВАШ ОТВЕТ») or, through `keyLines`,
 * the right one. Letters are this phone's own — the order it saw the options in.
 */
export function answerLines(
  question: QuizQuestionPublic,
  answer: QuizAnswer | null,
  words: { right: string; wrong: string; number: (value: number) => string },
): AnswerLine[] {
  if (!answer) return []
  const index = new Map(question.options.map((option, i) => [option.id, i]))
  const optionLine = (id: string): AnswerLine | null => {
    const at = index.get(id)
    return at === undefined ? null : { mark: letterOf(question, id, at), text: question.options[at].text, rich: true }
  }
  switch (answer.kind) {
    case 'single':
    case 'poll':
      return [optionLine(answer.option)].filter((line): line is AnswerLine => line !== null)
    case 'multiple':
      // In letter order, as the key on the projector reads: «A, C», not the order of taps.
      return answer.options
        .map(optionLine)
        .filter((line): line is AnswerLine => line !== null)
        .sort((a, b) => a.mark.localeCompare(b.mark))
    case 'truefalse':
      return [{ mark: answer.value ? '✓' : '✗', text: answer.value ? words.right : words.wrong, rich: false }]
    case 'number':
      return [{ mark: '#', text: words.number(answer.value), rich: false }]
    case 'text':
      return [{ mark: '“', text: answer.value, rich: false }]
    case 'order':
      return answer.items.flatMap((id, i) => {
        const line = optionLine(id)
        return line ? [{ ...line, mark: String(i + 1) }] : []
      })
  }
}

/** The right answer as rows (S5 «ВЕРНЫЙ»); empty for a poll. */
export function keyLines(
  question: QuizQuestionPublic,
  key: QuizKey,
  words: { right: string; wrong: string; number: (value: number) => string; tolerance: (value: number, tolerance: number) => string },
): AnswerLine[] {
  switch (key.kind) {
    case 'options':
      return answerLines(question, { kind: 'multiple', options: key.ids }, words)
    case 'order':
      return answerLines(question, { kind: 'order', items: key.ids }, words)
    case 'truefalse':
      return answerLines(question, { kind: 'truefalse', value: key.value }, words)
    case 'number':
      return [{ mark: '#', text: key.tolerance > 0 ? words.tolerance(key.value, key.tolerance) : words.number(key.value), rich: false }]
    case 'text':
      return key.accepted.map((text) => ({ mark: '“', text, rich: false }))
    case 'poll':
      return []
  }
}
