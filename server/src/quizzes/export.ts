/**
 * A run's results as downloads (docs/architecture/quizzes.md §6): the CSV
 * table, one row per player, and the rows of the workbook's three sheets
 * (xlsx.ts writes the package).
 *
 * The CSV follows the contests' manners (contests/standings.ts ·
 * standingsCsv): UTF-8 with a byte order mark (Excel reads Cyrillic only
 * so), every field quoted, CRLF line ends, and a field a spreadsheet would
 * take for a formula led by an apostrophe. A player's name is whatever a
 * phone typed, and a table opened in Excel must not run it.
 */
import { optionLetter, type QuizAnswer, type QuizQuestion } from '@shared/quizzes'
import type { QuizPlayerResult, QuizRunResults } from '@shared/quizzes-api'
import type { StoredRun } from './store.js'
import type { RunTables } from './results.js'
import type { Cell, Sheet } from './xlsx.js'
import { kindWord, quizWord } from './words.js'

/** One CSV field: quoted, a doubled quote inside, and a formula's first letter defused (OWASP's CSV injection rule). */
export function csvField(value: string | number): string {
  let text = String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

const seconds = (ms: number | null): string => (ms === null ? '' : (ms / 1000).toFixed(1))

function nameOf(player: QuizPlayerResult): string {
  return player.removed ? `${player.name} (${quizWord('csv.removed')})` : player.name
}

function summaryHeader(results: QuizRunResults): string[] {
  return [
    quizWord('csv.place'),
    quizWord('csv.name'),
    quizWord('csv.score'),
    quizWord('csv.right'),
    quizWord('csv.answered'),
    quizWord('csv.average'),
    ...results.questions.map((question) => quizWord('csv.question', { n: question.index + 1 })),
  ]
}

/** The results table: place, name, score, right, answered, average time (s), then each question's points. */
export function resultsCsv(results: QuizRunResults): string {
  const lines = [summaryHeader(results).map(csvField).join(',')]
  for (const player of results.players) {
    lines.push(
      [
        player.place,
        nameOf(player),
        player.score,
        player.right,
        player.answered,
        seconds(player.averageMs),
        ...player.cells.map((cell) => (cell.correct === 'none' ? '' : cell.points)),
      ]
        .map(csvField)
        .join(','),
    )
  }
  return `﻿${lines.join('\r\n')}\r\n`
}

/* ------------------------------------------------------------- workbook */

function optionText(question: QuizQuestion, id: string): string {
  const index = question.options.findIndex((option) => option.id === id)
  return index === -1 ? '?' : `${optionLetter(index)} · ${question.options[index].text}`
}

/** An answer as words: «B · Париж», «A · …; C · …», «Верно», «42», the text typed. */
export function answerText(question: QuizQuestion, answer: QuizAnswer): string {
  switch (answer.kind) {
    case 'single':
    case 'poll':
      return optionText(question, answer.option)
    case 'multiple':
      return answer.options.map((id) => optionText(question, id)).join('; ')
    case 'order':
      return answer.items.map((id) => optionText(question, id)).join(' → ')
    case 'truefalse':
      return quizWord(answer.value ? 'true' : 'false')
    case 'number':
      return String(answer.value)
    case 'text':
      return answer.value
  }
}

/** The right answer as words, for the «Вопросы» sheet. */
function keyText(question: QuizQuestion): string {
  switch (question.kind) {
    case 'single':
    case 'multiple':
      return question.correct.map((id) => optionText(question, id)).join('; ')
    case 'order':
      return question.options.map((option, i) => `${optionLetter(i)} · ${option.text}`).join(' → ')
    case 'truefalse':
      return quizWord(question.truth ? 'true' : 'false')
    case 'number':
      return question.number.tolerance > 0 ? `${question.number.value} ± ${question.number.tolerance}` : String(question.number.value)
    case 'text':
      return question.accepted.map((text) => text.trim()).filter(Boolean).join('; ')
    case 'poll':
      return '—'
  }
}

const secondsCell = (ms: number | null): Cell => (ms === null ? '' : Math.round(ms / 100) / 10)

/** The workbook's three sheets: «Итоги» (the CSV's table), «Вопросы», «Ответы». */
export function resultSheets(run: StoredRun, tables: RunTables): Sheet[] {
  const { results } = tables
  const summary: Sheet = {
    name: quizWord('sheet.summary'),
    widths: [8, 28, 10, 10, 10, 16, ...results.questions.map(() => 8)],
    rows: [
      summaryHeader(results),
      ...results.players.map((player) => [
        player.place,
        nameOf(player),
        player.score,
        player.right,
        player.answered,
        secondsCell(player.averageMs),
        ...player.cells.map((cell): Cell => (cell.correct === 'none' ? '' : cell.points)),
      ]),
    ],
  }
  const questions: Sheet = {
    name: quizWord('sheet.questions'),
    widths: [6, 18, 60, 11, 9, 12, 16, 40],
    rows: [
      [
        quizWord('col.number'),
        quizWord('col.kind'),
        quizWord('col.prompt'),
        quizWord('col.answered'),
        quizWord('col.right'),
        quizWord('col.share'),
        quizWord('col.average'),
        quizWord('col.key'),
      ],
      // A question the run never got to has no figures: blank, not a zero nobody earned.
      ...results.questions.map((stats): Cell[] => [
        stats.index + 1,
        kindWord(stats.kind),
        stats.prompt,
        stats.asked ? stats.answered : '',
        stats.asked && stats.kind !== 'poll' ? stats.right : '',
        stats.share === null ? '' : Math.round(stats.share * 1000) / 1000,
        secondsCell(stats.averageMs),
        keyText(run.questions[stats.index]),
      ]),
    ],
  }
  const place = new Map(results.players.map((player) => [player.playerId, player.place]))
  const sorted = [...tables.answers].sort(
    (a, b) => a.question - b.question || (place.get(a.playerId) ?? 0) - (place.get(b.playerId) ?? 0),
  )
  const answers: Sheet = {
    name: quizWord('sheet.answers'),
    widths: [28, 6, 50, 10, 9, 10],
    rows: [
      [quizWord('col.player'), quizWord('col.number'), quizWord('col.answer'), quizWord('col.correct'), quizWord('col.points'), quizWord('col.time')],
      ...sorted.map((answer): Cell[] => {
        const question = run.questions[answer.question]
        return [
          answer.name,
          answer.question + 1,
          question ? answerText(question, answer.answer) : '',
          answer.correct === null
            ? quizWord('poll')
            : answer.correct
              ? quizWord('yes')
              : answer.share > 0
                ? quizWord('partly')
                : quizWord('no'),
          answer.points,
          secondsCell(answer.timeMs),
        ]
      }),
    ],
  }
  return [summary, questions, answers]
}
