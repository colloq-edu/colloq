/**
 * What the quiz doors and downloads say in words: refusals, the headers of
 * the CSV, the sheets of the workbook.
 *
 * In the instance language (@shared/i18n · getLocale), like every server
 * text, but kept here rather than in the shared catalogues: the panel's and
 * the phone's words for quizzes are the pages' own (shared/locales/quizzes*),
 * and the server says only these few. The screens never show a refusal's
 * `error` when they know its `reason`; the words are for whoever reads the
 * answer without a screen (curl, a log, a proxy).
 */
import { getLocale } from '@shared/i18n'
import type { QuizQuestionKind } from '@shared/quizzes'

const WORDS = {
  notFound: { ru: 'Квиз не найден', en: 'Quiz not found' },
  runNotFound: { ru: 'Игра не найдена', en: 'Run not found' },
  courseNotFound: { ru: 'Курс не найден', en: 'Course not found' },
  courseWouldHide: { ru: 'После переноса в этот курс квиз пропадёт из вашего списка', en: 'Moving the quiz to this course would hide it from you' },
  stale: { ru: 'Квиз изменили в другой вкладке — обновите страницу', en: 'The quiz was changed elsewhere — reload the page' },
  invalid: { ru: 'Не все вопросы готовы к игре', en: 'Some questions cannot be played yet' },
  badBody: { ru: 'Неверный запрос', en: 'Bad request' },
  empty: { ru: 'В квизе нет вопросов', en: 'The quiz has no questions' },
  tooMany: { ru: 'Не больше {max} вопросов', en: 'At most {max} questions' },
  deleteForbidden: { ru: 'Удалить квиз может его автор или владелец', en: 'Only its author or an owner may delete a quiz' },
  live: { ru: 'Квиз сейчас идёт — сначала завершите игру', en: 'The quiz is being played — end the run first' },
  tooBig: { ru: 'Картинка больше 2 МБ', en: 'The picture is larger than 2 MB' },
  badImage: { ru: 'Нужна картинка PNG, JPEG, WebP или GIF', en: 'A PNG, JPEG, WebP or GIF picture is expected' },
  noFile: { ru: 'Файл не найден', en: 'File not found' },
  noRun: { ru: 'Игры с таким PIN нет', en: 'No game with this PIN' },
  nameTaken: { ru: 'Это имя уже занято', en: 'This name is taken' },
  nameBad: { ru: 'Введите имя', en: 'Enter a name' },
  locked: { ru: 'Вход в игру закрыт', en: 'The game is closed to new players' },
  full: { ru: 'В игре уже {max} игроков', en: 'The game already has {max} players' },
  ended: { ru: 'Игра закончилась', en: 'The game has ended' },
  tooOften: { ru: 'Слишком часто — попробуйте через минуту', en: 'Too often — try again in a minute' },
  removed: { ru: 'Вас убрали из этой игры', en: 'You were removed from this game' },
  busy: { ru: 'Не удалось выдать PIN — попробуйте ещё раз', en: 'Could not issue a PIN — try again' },
  untitled: { ru: 'Новый квиз', en: 'New quiz' },
  copy: { ru: '{title} (копия)', en: '{title} (copy)' },

  'csv.place': { ru: 'Место', en: 'Place' },
  'csv.name': { ru: 'Имя', en: 'Name' },
  'csv.score': { ru: 'Очки', en: 'Score' },
  'csv.right': { ru: 'Верно', en: 'Right' },
  'csv.answered': { ru: 'Ответов', en: 'Answered' },
  'csv.average': { ru: 'Среднее время, с', en: 'Average time, s' },
  'csv.question': { ru: 'В{n}', en: 'Q{n}' },
  'csv.removed': { ru: 'Удалён', en: 'Removed' },

  'sheet.summary': { ru: 'Итоги', en: 'Summary' },
  'sheet.questions': { ru: 'Вопросы', en: 'Questions' },
  'sheet.answers': { ru: 'Ответы', en: 'Answers' },

  'col.number': { ru: '№', en: '#' },
  'col.kind': { ru: 'Тип', en: 'Kind' },
  'col.prompt': { ru: 'Вопрос', en: 'Question' },
  'col.answered': { ru: 'Ответили', en: 'Answered' },
  'col.right': { ru: 'Верно', en: 'Right' },
  'col.share': { ru: 'Доля верных', en: 'Share right' },
  'col.average': { ru: 'Среднее время, с', en: 'Average time, s' },
  'col.key': { ru: 'Правильный ответ', en: 'Right answer' },
  'col.player': { ru: 'Игрок', en: 'Player' },
  'col.answer': { ru: 'Ответ', en: 'Answer' },
  'col.correct': { ru: 'Верно', en: 'Right' },
  'col.points': { ru: 'Очки', en: 'Points' },
  'col.time': { ru: 'Время, с', en: 'Time, s' },

  yes: { ru: 'да', en: 'yes' },
  no: { ru: 'нет', en: 'no' },
  partly: { ru: 'частично', en: 'partly' },
  true: { ru: 'Верно', en: 'True' },
  false: { ru: 'Неверно', en: 'False' },
  poll: { ru: 'опрос', en: 'poll' },

  'kind.single': { ru: 'Один ответ', en: 'Single choice' },
  'kind.multiple': { ru: 'Несколько ответов', en: 'Multiple choice' },
  'kind.truefalse': { ru: 'Верно / неверно', en: 'True / false' },
  'kind.number': { ru: 'Число', en: 'Number' },
  'kind.text': { ru: 'Текст', en: 'Text' },
  'kind.order': { ru: 'Порядок', en: 'Order' },
  'kind.poll': { ru: 'Опрос', en: 'Poll' },
} as const

export type QuizWord = keyof typeof WORDS

/** A word in the instance language, `{name}` filled from `params`. */
export function quizWord(key: QuizWord, params: Record<string, string | number> = {}): string {
  const text: string = WORDS[key][getLocale()] ?? WORDS[key].ru
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in params ? String(params[name]) : whole))
}

export function kindWord(kind: QuizQuestionKind): string {
  return quizWord(`kind.${kind}` as QuizWord)
}
