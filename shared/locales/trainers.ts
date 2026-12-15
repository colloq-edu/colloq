import type { MessageCatalog } from '../i18n-types.js'

/**
 * Participant words for Trainers & Tests («Тесты и тренажёры», `/t/<slug>`),
 * Paper «23 · Тесты и тренажёры» (`T1`–`T4`), plus the `/k` hub section.
 */
export const trainerMessages: MessageCatalog = {
  'trainers.hub.section': { ru: 'ТЕСТЫ И ТРЕНАЖЁРЫ', en: 'TESTS AND TRAINERS' },
  'trainers.hub.empty': {
    ru: 'Активных тестов и тренажёров пока нет.',
    en: 'No active tests or trainers yet.',
  },
  'trainers.hub.notStarted': { ru: 'не начато', en: 'not started' },
  'trainers.hub.place': { ru: '{points} · место {place}', en: '{points} · place {place}' },
  'trainers.hub.open': { ru: 'Открыть', en: 'Open' },

  'trainers.preset.check': { ru: 'ТЕСТ', en: 'TEST' },
  'trainers.preset.checkLive': { ru: 'ТЕСТ · ИДЁТ', en: 'TEST · LIVE' },
  'trainers.preset.trainer': { ru: 'ТРЕНАЖЁР', en: 'TRAINER' },
  'trainers.phase.draft': { ru: 'ЧЕРНОВИК', en: 'DRAFT' },
  'trainers.phase.soon': { ru: 'СКОРО', en: 'SOON' },
  'trainers.phase.open': { ru: 'ИДЁТ', en: 'LIVE' },
  'trainers.phase.over': { ru: 'ЗАВЕРШЕНО', en: 'FINISHED' },
  'trainers.upsolving': { ru: 'дорешивание открыто', en: 'upsolving open' },

  'trainers.unit.ptsShort': { ru: 'б.', en: 'pts' },
  'trainers.unit.ms': { ru: '{ms} мс', en: '{ms} ms' },
  'trainers.unit.mb': { ru: '{mb} МБ', en: '{mb} MB' },
  'trainers.unit.minShort': { ru: '{min} мин', en: '{min} min' },
  'trainers.itemsCount': {
    ru: {
      one: '{count} задание',
      few: '{count} задания',
      many: '{count} заданий',
      other: '{count} задания',
    },
    en: {
      one: '{count} item',
      other: '{count} items',
    },
  },
  'trainers.itemsAndPoints': {
    ru: '{items} ({points} б.)',
    en: '{items} ({points} pts)',
  },

  'trainers.nav.tasks': { ru: 'Задания', en: 'Exercises' },
  'trainers.nav.leaderboard': { ru: 'Лидерборд', en: 'Leaderboard' },
  'trainers.nav.screen': { ru: 'Экран /screen', en: 'Projector /screen' },
  'trainers.nav.backToHub': {
    ru: '← Все соревнования и тренажёры',
    en: '← All competitions and trainers',
  },

  'trainers.screen.participants': { ru: 'УЧАСТНИКОВ', en: 'PARTICIPANTS' },
  'trainers.screen.exit': { ru: '← Выйти с экрана', en: '← Exit projector' },

  'trainers.keyBanner.text': {
    ru: 'Сохраните ваш ключ участника для входа с других устройств:',
    en: 'Save your participant key to sign in from other devices:',
  },
  'trainers.keyBanner.dismiss': { ru: 'Сохранил, скрыть', en: 'Saved, hide' },

  'trainers.header.yourPoints': { ru: 'ВАШИ ОЧКИ', en: 'YOUR POINTS' },
  'trainers.header.yourPlace': { ru: 'ВАШЕ МЕСТО', en: 'YOUR PLACE' },
  'trainers.header.timer': { ru: 'ЛИЧНЫЙ ТАЙМЕР', en: 'PERSONAL TIMER' },
  'trainers.header.solvedOf': {
    ru: 'решено {solved} из {total}',
    en: 'solved {solved} of {total}',
  },
  'trainers.header.pointsOf': {
    ru: '{earned} из {max} б.',
    en: '{earned} of {max} pts',
  },
  'trainers.header.entrants': {
    ru: {
      one: '{count} участник',
      few: '{count} участника',
      many: '{count} участников',
      other: '{count} участника',
    },
    en: {
      one: '{count} participant',
      other: '{count} participants',
    },
  },

  'trainers.join.title': { ru: 'Представьтесь для участия', en: 'Enter your name to start' },
  'trainers.join.hint': {
    ru: 'Используется единый ключ участника соревнований, контестов и тренажёров.',
    en: 'Uses the same participant key across competitions, contests and trainers.',
  },
  'trainers.join.placeholder': { ru: '@telegram или почта', en: '@telegram or email' },
  'trainers.join.submit': { ru: 'ПРИСОЕДИНИТЬСЯ', en: 'JOIN' },
  'trainers.start.title': {
    ru: 'Личный тест на {minutes} мин',
    en: 'Personal {minutes}-minute test',
  },
  'trainers.start.note': {
    ru: 'Отсчёт времени начнётся сразу после нажатия «Начать тест». До старта задания скрыты.',
    en: 'Your countdown begins as soon as you press “Start test”. Exercises stay hidden until then.',
  },
  'trainers.start.button': { ru: 'НАЧАТЬ ТЕСТ', en: 'START TEST' },
  'trainers.finish.button': { ru: 'Завершить досрочно', en: 'Finish early' },
  'trainers.finish.done': { ru: 'Попытка завершена', en: 'Attempt finished' },

  'trainers.kind.code': { ru: 'Код Python', en: 'Python code' },
  'trainers.kind.expr': { ru: 'Выражение Python', en: 'Python expression' },
  'trainers.kind.single': { ru: 'Один ответ', en: 'Single choice' },
  'trainers.kind.multiple': { ru: 'Несколько ответов', en: 'Multiple choice' },
  'trainers.kind.number': { ru: 'Число', en: 'Number' },
  'trainers.kind.text': { ru: 'Краткий ответ', en: 'Short text' },
  'trainers.kind.order': { ru: 'Порядок шагов', en: 'Step order' },

  'trainers.ast.noLoops': { ru: 'БЕЗ ЦИКЛОВ FOR / WHILE', en: 'NO FOR / WHILE LOOPS' },
  'trainers.ast.noComp': { ru: 'БЕЗ COMPREHENSION', en: 'NO COMPREHENSIONS' },
  'trainers.ast.bannedImports': { ru: 'Запрет import: {list}', en: 'Forbidden imports: {list}' },
  'trainers.ast.starterPasses': {
    ru: 'ШАБЛОН НЕ ДОЛЖЕН ПРОХОДИТЬ',
    en: 'STARTER MUST NOT PASS',
  },

  'trainers.fluency.mapTitle': { ru: 'КАРТА ТЕМ И СКОРОСТЬ', en: 'TOPIC MASTERY & SPEED' },
  'trainers.fluency.randomBtn': { ru: '⇄ Случайное', en: '⇄ Random' },
  'trainers.fluency.reviewFilter': {
    ru: 'Ошибки и медл. ({count})',
    en: 'Mistakes & slow ({count})',
  },
  'trainers.fluency.allFilter': { ru: 'Все ({count})', en: 'All ({count})' },
  'trainers.fluency.emptyReview': {
    ru: 'Нет заданий с ошибками или медленным решением — выберите фильтр «Все».',
    en: 'No items with mistakes or slow solves — switch to “All”.',
  },
  'trainers.fluency.solveSpeed': { ru: 'время: {sec} с', en: 'time: {sec}s' },
  'trainers.fluency.bestSpeed': { ru: 'лучшее: {sec} с', en: 'best: {sec}s' },
  'trainers.fluency.improved': {
    ru: 'Быстрее: было {prev} с → сейчас {curr} с!',
    en: 'Faster: {prev}s → {curr}s!',
  },
  'trainers.fluency.practicedAgain': {
    ru: 'Повторено за {curr} с (лучшее {best} с · повторов: {count})',
    en: 'Practiced in {curr}s (best {best}s · reps: {count})',
  },
  'trainers.fluency.repracticeBtn': {
    ru: 'ПОВТОРИТЬ НА СКОРОСТЬ',
    en: 'PRACTICE FOR SPEED',
  },
  'trainers.fluency.chapterAvgSec': { ru: 'ср. {sec} с', en: 'avg {sec}s' },
  'trainers.fluency.firstTryPct': { ru: '{pct}% с 1-й поп.', en: '{pct}% 1st try' },

  'trainers.expr.fixtureLabel': {
    ru: 'ВХОДНЫЕ ДАННЫЕ (ДОСТУПНЫ В ВЫРАЖЕНИИ)',
    en: 'INPUT FIXTURE (AVAILABLE IN EXPRESSION)',
  },
  'trainers.expr.inputLabel': {
    ru: 'ОДНОСТРОЧНОЕ ВЫРАЖЕНИЕ PYTHON · ENTER — ЗАПУСТИТЬ, CTRL+ENTER — ОТПРАВИТЬ',
    en: 'ONE-LINE PYTHON EXPRESSION · ENTER TO RUN, CTRL+ENTER TO SUBMIT',
  },
  'trainers.expr.placeholder': {
    ru: 'Например: df.groupby("city")["sales"].sum()',
    en: 'Example: df.groupby("city")["sales"].sum()',
  },

  'trainers.points.potential': {
    ru: 'Сейчас решение даст {points} из {base} б.',
    en: 'Solving now yields {points} of {base} pts',
  },
  'trainers.points.locked': {
    ru: 'Задание решено: начислено {points} из {base} б.',
    en: 'Solved: {points} of {base} pts earned',
  },
  'trainers.points.freeRunsLeft': {
    ru: 'запусков бесплатно: {left} из {free}',
    en: 'free runs left: {left} of {free}',
  },
  'trainers.points.freeRunsUnlimited': {
    ru: 'предварительные запуски бесплатны',
    en: 'preliminary runs are free',
  },
  'trainers.points.submitsLeft': {
    ru: 'осталось попыток: {left}',
    en: 'submits left: {left}',
  },
  'trainers.points.hintButton': {
    ru: 'Открыть подсказку (−{pct} %)',
    en: 'Reveal hint (−{pct}%)',
  },
  'trainers.points.hintFree': { ru: 'Открыть подсказку', en: 'Reveal hint' },
  'trainers.points.hintTitle': { ru: 'ПОДСКАЗКА', en: 'HINT' },
  'trainers.points.explanationTitle': { ru: 'РАЗБОР РЕШЕНИЯ', en: 'EXPLANATION' },

  'trainers.action.run': { ru: '► ЗАПУСТИТЬ', en: '► RUN EXAMPLES' },
  'trainers.action.running': { ru: 'ЗАПУСК…', en: 'RUNNING…' },
  'trainers.action.submit': { ru: 'ОТПРАВИТЬ', en: 'SUBMIT' },
  'trainers.action.submitting': { ru: 'ПРОВЕРКА…', en: 'CHECKING…' },
  'trainers.action.resetStarter': { ru: 'Сбросить к шаблону', en: 'Reset to starter' },

  'trainers.output.title': { ru: 'РЕЗУЛЬТАТ ЗАПУСКА И ПРЕВЬЮ', en: 'RUN OUTPUT & PREVIEW' },
  'trainers.output.submitNumber': { ru: 'ОТПРАВКА #{num}', en: 'SUBMISSION #{num}' },
  'trainers.output.queued': { ru: 'В ОЧЕРЕДИ', en: 'QUEUED' },
  'trainers.output.runningState': { ru: 'ВЫПОЛНЯЕТСЯ…', en: 'RUNNING…' },
  'trainers.output.checksCount': {
    ru: 'проверки: {passed} из {total}',
    en: 'checks: {passed} of {total}',
  },
  'trainers.output.pointsDelta': { ru: '+{pts} б.', en: '+{pts} pts' },
  'trainers.output.runningHint': {
    ru: 'Выполняется в изолированной песочнице Python…',
    en: 'Running in isolated Python sandbox…',
  },
  'trainers.output.astFreeNote': {
    ru: 'Проверка стиля AST и синтаксиса не списывает попытки и не уменьшает баллы за задание.',
    en: 'AST style and syntax checks do not consume attempts or reduce item points.',
  },
  'trainers.output.caseOk': { ru: 'OK', en: 'OK' },
  'trainers.output.caseFail': { ru: 'ОШИБКА', en: 'FAIL' },
  'trainers.output.inputPreview': { ru: 'ВХОД (ФИКСТУРА)', en: 'INPUT FIXTURE' },
  'trainers.output.actualPreview': { ru: 'ВАШ РЕЗУЛЬТАТ', en: 'YOUR OUTPUT' },
  'trainers.output.expectedPreview': { ru: 'ОЖИДАЛОСЬ', en: 'EXPECTED' },
  'trainers.output.arrayTruncated': {
    ru: 'показан фрагмент массива',
    en: 'showing array slice',
  },
  'trainers.output.dfTruncated': { ru: 'первые строки', en: 'first rows' },
  'trainers.output.stdout': { ru: 'STDOUT', en: 'STDOUT' },
  'trainers.output.openExamples': { ru: 'ОТКРЫТЫЕ ПРИМЕРЫ', en: 'OPEN EXAMPLES' },
  'trainers.output.attemptsHistory': { ru: 'ЖУРНАЛ ПОПЫТОК', en: 'ATTEMPT HISTORY' },

  'trainers.question.textPlaceholder': {
    ru: 'Введите краткий ответ…',
    en: 'Type a short answer…',
  },
  'trainers.question.emptyError': {
    ru: 'Выберите или введите ответ корректного формата.',
    en: 'Select or enter an answer in the expected format.',
  },
  'trainers.attempt.runWord': { ru: 'запуск', en: 'run' },
  'trainers.attempt.submitWord': { ru: 'отправка', en: 'submit' },

  'trainers.verdict.OK': { ru: 'ВЕРНО', en: 'SOLVED' },
  'trainers.verdict.PARTIAL': { ru: 'ЧАСТИЧНО', en: 'PARTIAL' },
  'trainers.verdict.WA': { ru: 'НЕВЕРНЫЙ ОТВЕТ', en: 'WRONG ANSWER' },
  'trainers.verdict.STYLE': { ru: 'НАРУШЕНИЕ AST · 0 ШТРАФА', en: 'AST RULE · NO PENALTY' },
  'trainers.verdict.CE': { ru: 'СИНТАКСИС · 0 ШТРАФА', en: 'SYNTAX · NO PENALTY' },
  'trainers.verdict.RE': { ru: 'ОШИБКА ВЫПОЛНЕНИЯ', en: 'RUNTIME ERROR' },
  'trainers.verdict.TL': { ru: 'ЛИМИТ ВРЕМЕНИ', en: 'TIME LIMIT' },
  'trainers.verdict.ML': { ru: 'ЛИМИТ ПАМЯТИ', en: 'MEMORY LIMIT' },
  'trainers.verdict.SE': { ru: 'СБОЙ ПРОВЕРКИ', en: 'SYSTEM ERROR' },

  'trainers.rules.cardTitle': { ru: 'ФОРМУЛА ОЧКОВ', en: 'SCORING RULES' },
  'trainers.rules.wrongPenalty': { ru: 'Неверная отправка', en: 'Wrong submit' },
  'trainers.rules.freeRuns': { ru: 'Кнопка «Запустить»', en: 'Preliminary run' },
  'trainers.rules.freeUnlimited': { ru: '∞ беспл.', en: '∞ free' },
  'trainers.rules.freeWithPenalty': {
    ru: '{free} беспл. · −{pct}%',
    en: '{free} free · −{pct}%',
  },
  'trainers.rules.hintCost': { ru: 'Подсказка', en: 'Hint' },
  'trainers.rules.floor': { ru: 'Несгораемый порог', en: 'Minimum floor' },
  'trainers.rules.tieBreak': {
    ru: 'При равенстве баллов выше тот, у кого меньше суммарное время и число ошибок.',
    en: 'Ties in points are broken by shorter elapsed time and fewer penalties.',
  },

  'trainers.board.place': { ru: 'МЕСТО', en: 'PLACE' },
  'trainers.board.participant': { ru: 'УЧАСТНИК', en: 'PARTICIPANT' },
  'trainers.board.solved': { ru: 'РЕШЕНО', en: 'SOLVED' },
  'trainers.board.time': { ru: 'ВРЕМЯ', en: 'TIME' },
  'trainers.board.attempts': { ru: 'ОШ. · ЗАП.', en: 'ERR · RUNS' },
  'trainers.board.points': { ru: 'ОЧКИ', en: 'POINTS' },
  'trainers.board.you': { ru: 'ВЫ', en: 'YOU' },
  'trainers.board.allCount': { ru: 'все {count} →', en: 'all {count} →' },
  'trainers.board.errRunsCell': { ru: '{err} ош · {runs} зап', en: '{err} err · {runs} runs' },
  'trainers.board.hintShort': { ru: 'подск', en: 'hint' },
  'trainers.board.extraRunsShort': { ru: '+{count}з', en: '+{count}r' },
  'trainers.board.viewLabel': { ru: 'ОТОБРАЖЕНИЕ КОЛОНОК', en: 'COLUMN VIEW' },
  'trainers.board.allChaptersOption': {
    ru: 'Сводка по главам ({count})',
    en: 'Chapter summary ({count})',
  },
  'trainers.board.allTasksOption': {
    ru: 'Все задания ({count})',
    en: 'All items ({count})',
  },
  'trainers.board.chapterTasksOption': {
    ru: 'Глава: {title}',
    en: 'Chapter: {title}',
  },
  'trainers.board.empty': {
    ru: 'Пока никто не приступил к заданиям.',
    en: 'Nobody has started yet.',
  },

  'trainers.refusal.not_open': {
    ru: 'Доступ к тесту ещё не открыт.',
    en: 'This test is not open yet.',
  },
  'trainers.refusal.closed': {
    ru: 'Приём ответов завершён.',
    en: 'Submissions are closed.',
  },
  'trainers.refusal.not_joined': {
    ru: 'Сначала присоединитесь к тесту.',
    en: 'Join the test first.',
  },
  'trainers.refusal.not_started': {
    ru: 'Нажмите «Начать тест», чтобы запустить личный таймер.',
    en: 'Press “Start test” to begin your personal timer.',
  },
  'trainers.refusal.timer_expired': {
    ru: 'Время вашей попытки истекло.',
    en: 'Your personal timer has expired.',
  },
  'trainers.refusal.attempts': {
    ru: 'Исчерпан лимит попыток по этому заданию.',
    en: 'No attempts remaining for this item.',
  },
  'trainers.refusal.in_flight': {
    ru: 'Дождитесь завершения предыдущего запуска.',
    en: 'Wait for your running check to finish.',
  },
  'trainers.refusal.board_closed': {
    ru: 'Лидерборд скрыт настройками преподавателя.',
    en: 'The leaderboard is hidden by the instructor.',
  },
  'trainers.refusal.unavailable': {
    ru: 'Песочница проверки Python недоступна на этом сервере.',
    en: 'The Python verification sandbox is unavailable on this server.',
  },
  'trainers.refusal.too_often_join': {
    ru: 'Слишком много попыток входа — подождите минуту.',
    en: 'Too many sign-in attempts — please wait a minute.',
  },
  'trainers.refusal.invalid_name': {
    ru: 'Укажите Telegram (@username) или электронную почту.',
    en: 'Enter a Telegram handle (@username) or email address.',
  },
  'trainers.refusal.name_taken': {
    ru: 'Это имя уже используется в данном тесте.',
    en: 'This name is already used in this test.',
  },
  'trainers.refusal.too_big': {
    ru: 'Код превышает допустимый размер.',
    en: 'Code exceeds the maximum allowed size.',
  },
  'trainers.refusal.too_often_run': {
    ru: 'Слишком частые запуски — подождите несколько секунд.',
    en: 'Too many runs — wait a few seconds.',
  },
  'trainers.refusal.too_often_submit': {
    ru: 'Слишком частые отправки — подождите несколько секунд.',
    en: 'Too many submissions — wait a few seconds.',
  },
  'trainers.refusal.empty_code': {
    ru: 'Введите код или выражение перед проверкой.',
    en: 'Enter code or an expression before checking.',
  },
  'trainers.error.actionFailed': {
    ru: 'Не удалось выполнить действие.',
    en: 'Action failed.',
  },
  'trainers.error.invalidKey': {
    ru: 'Неверный ключ участника.',
    en: 'Invalid participant key.',
  },
}
