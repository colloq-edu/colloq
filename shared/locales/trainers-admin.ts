import type { MessageCatalog } from '../i18n-types.js'

/**
 * Staff panel words for Trainers & Tests (`/admin/trainers`),
 * Paper «23 · Тесты и тренажёры» (`A1`–`A3`).
 */
export const trainerAdminMessages: MessageCatalog = {
  'admin.nav.trainers': { ru: 'Тренажёры', en: 'Trainers' },
  'admin.trainers.title': { ru: 'Тесты и тренажёры', en: 'Tests and trainers' },
  'admin.trainers.subtitle': {
    ru: 'Проверочные после занятия и практикумы по Python с автопроверкой, баллами, попытками и лидербордом.',
    en: 'Post-class checks and Python coding drills with auto-grading, points, attempt rules and live leaderboards.',
  },
  'admin.trainers.search': { ru: 'Поиск…', en: 'Search…' },
  'admin.trainers.importIpynb': { ru: 'Импорт .ipynb', en: 'Import .ipynb' },
  'admin.trainers.create': { ru: '+ СОЗДАТЬ', en: '+ CREATE' },
  'admin.trainers.deployPack': { ru: 'развернуть →', en: 'deploy →' },
  'admin.trainers.runnerStrip': { ru: 'ПРОВЕРКА КОДА', en: 'CODE RUNNER' },
  'admin.trainers.runnerStats': {
    ru: 'выполняет {running} · {queued} ждут',
    en: 'running {running} · {queued} queued',
  },
  'admin.trainers.runnerMeta': {
    ru: 'до {slots} одновременно · без сети · сегодня {today} запусков',
    en: 'up to {slots} concurrent · no network · {today} runs today',
  },
  'admin.trainers.runnerMedian': {
    ru: ' · медиана {sec} с',
    en: ' · median {sec}s',
  },

  'admin.trainers.col.name': { ru: 'ТЕСТ / ТРЕНАЖЁР', en: 'TEST / TRAINER' },
  'admin.trainers.col.mode': { ru: 'РЕЖИМ', en: 'MODE' },
  'admin.trainers.col.window': { ru: 'СРОК · ТАЙМЕР', en: 'WINDOW · TIMER' },
  'admin.trainers.col.items': { ru: 'ЗАДАНИЯ', en: 'ITEMS' },
  'admin.trainers.col.entrants': { ru: 'УЧАСТНИКИ', en: 'ENTRANTS' },
  'admin.trainers.col.median': { ru: 'СРЕДНИЙ БАЛЛ', en: 'MEDIAN SCORE' },
  'admin.trainers.col.gradebook': { ru: 'ВЕДОМОСТЬ', en: 'GRADEBOOK' },

  'admin.trainers.row.unchecked': { ru: 'не проверено: {list}', en: 'unchecked: {list}' },
  'admin.trainers.row.wrongPenalty': { ru: '−{pct}% ош.', en: '−{pct}% err' },
  'admin.trainers.row.personalTimer': { ru: 'личный {min} мин', en: 'personal {min} min' },
  'admin.trainers.row.noTimer': { ru: 'без таймера', en: 'untimed' },
  'admin.trainers.row.liveCounts': {
    ru: '{active} пишут · {done} сдали',
    en: '{active} active · {done} done',
  },
  'admin.trainers.row.closedDraft': { ru: 'доступ закрыт', en: 'access closed' },
  'admin.trainers.row.openIntake': { ru: 'приём открыт', en: 'open for submissions' },
  'admin.trainers.row.itemMix': {
    ru: '{questions} вопр. · {code} код',
    en: '{questions} q · {code} code',
  },
  'admin.trainers.row.pointsOf': { ru: '{pts} из {max}', en: '{pts} of {max}' },
  'admin.trainers.row.medianPct': { ru: 'медиана {pct}%', en: 'median {pct}%' },

  'admin.trainers.ledeMeta': {
    ru: '{items} · {points} б. · {env}',
    en: '{items} · {points} pts · {env}',
  },
  'admin.trainers.readinessPrefix': {
    ru: 'Перед открытием доступа:',
    en: 'Before opening access:',
  },

  'admin.trainers.group.live': { ru: 'ИДУТ СЕЙЧАС', en: 'LIVE NOW' },
  'admin.trainers.group.soon': { ru: 'СКОРО', en: 'UPCOMING' },
  'admin.trainers.group.draft': { ru: 'ЧЕРНОВИКИ', en: 'DRAFTS' },
  'admin.trainers.group.over': { ru: 'ЗАВЕРШЁННЫЕ', en: 'FINISHED' },

  'admin.trainers.action.builder': { ru: 'Конструктор', en: 'Builder' },
  'admin.trainers.action.gradebook': { ru: 'Ведомость →', en: 'Gradebook →' },
  'admin.trainers.action.open': { ru: 'ОТКРЫТЬ ДОСТУП', en: 'OPEN ACCESS' },
  'admin.trainers.action.finish': { ru: 'Завершить', en: 'Finish' },
  'admin.trainers.action.reopen': { ru: 'Открыть снова', en: 'Reopen' },
  'admin.trainers.action.verifyAll': { ru: 'Проверить эталоны', en: 'Verify references' },
  'admin.trainers.action.verifyOne': { ru: 'Перепроверить эталон', en: 'Verify reference' },
  'admin.trainers.action.exportJson': { ru: 'Экспорт JSON', en: 'Export JSON' },
  'admin.trainers.action.exportCsv': { ru: 'CSV', en: 'CSV' },
  'admin.trainers.action.exportXlsx': {
    ru: 'СКАЧАТЬ XLSX · 3 ЛИСТА',
    en: 'DOWNLOAD XLSX · 3 SHEETS',
  },
  'admin.trainers.action.addMinutes': { ru: '+5 мин', en: '+5 min' },
  'admin.trainers.action.resetTimer': { ru: 'Сброс таймера', en: 'Reset timer' },
  'admin.trainers.action.cancel': { ru: 'Отмена', en: 'Cancel' },

  'admin.trainers.builder.chapters': { ru: 'ГЛАВЫ И ЗАДАНИЯ', en: 'CHAPTERS & ITEMS' },
  'admin.trainers.builder.addCode': { ru: '+ ЗАДАЧА PYTHON', en: '+ PYTHON TASK' },
  'admin.trainers.builder.addExpr': { ru: '+ ВЫРАЖЕНИЕ PYTHON', en: '+ PYTHON EXPR' },
  'admin.trainers.builder.addQuestion': { ru: '+ ТЕСТОВЫЙ ВОПРОС', en: '+ TEST QUESTION' },
  'admin.trainers.builder.addChapter': { ru: '+ Глава', en: '+ Chapter' },
  'admin.trainers.builder.itemHeader': { ru: 'ЗАДАНИЕ #{ord}', en: 'ITEM #{ord}' },
  'admin.trainers.builder.itemTitle': { ru: 'НАЗВАНИЕ ЗАДАНИЯ', en: 'ITEM TITLE' },
  'admin.trainers.builder.chapterLabel': { ru: 'ГЛАВА', en: 'CHAPTER' },
  'admin.trainers.builder.promptLabel': {
    ru: 'УСЛОВИЕ (MARKDOWN + ФОРМУЛЫ KATEX)',
    en: 'PROMPT (MARKDOWN + KATEX)',
  },
  'admin.trainers.builder.astRules': { ru: 'ПРАВИЛА AST:', en: 'AST RULES:' },
  'admin.trainers.builder.noLoops': { ru: 'Без for / while', en: 'No for / while' },
  'admin.trainers.builder.noComp': { ru: 'Без comprehension', en: 'No comprehensions' },
  'admin.trainers.builder.fnName': { ru: 'Функция:', en: 'Function:' },
  'admin.trainers.builder.banImports': { ru: 'Запрет import:', en: 'Ban imports:' },
  'admin.trainers.builder.starterCode': {
    ru: 'СТАРТОВЫЙ КОД УЧАСТНИКА',
    en: 'PARTICIPANT STARTER CODE',
  },
  'admin.trainers.builder.openExamples': {
    ru: 'ОТКРЫТЫЕ ПРИМЕРЫ · «ЗАПУСТИТЬ»',
    en: 'OPEN EXAMPLES · “RUN”',
  },
  'admin.trainers.builder.addExample': { ru: '+ пример', en: '+ example' },
  'admin.trainers.builder.remove': { ru: 'удалить', en: 'delete' },
  'admin.trainers.builder.setupFixture': {
    ru: 'ВХОДНАЯ ФИКСТУРА · setup_code (ВИДНА УЧАСТНИКУ)',
    en: 'INPUT FIXTURE · setup_code (SHOWN TO PARTICIPANT)',
  },
  'admin.trainers.builder.starterExpr': {
    ru: 'СТАРТОВОЕ ВЫРАЖЕНИЕ (ЗАГОТОВКА)',
    en: 'STARTER EXPRESSION',
  },
  'admin.trainers.builder.refExprLabel': {
    ru: 'ЭТАЛОННОЕ ВЫРАЖЕНИЕ · reference_expr',
    en: 'REFERENCE EXPRESSION · reference_expr',
  },
  'admin.trainers.builder.hiddenFixturesLabel': {
    ru: 'ДОП. СКРЫТЫЕ ФИКСТУРЫ (ЧЕРЕЗ # ---)',
    en: 'HIDDEN FIXTURES (SEPARATED BY # ---)',
  },
  'admin.trainers.builder.hiddenAndRef': {
    ru: 'СКРЫТЫЕ UNIT-ПРОВЕРКИ И ЭТАЛОН ПРЕПОДАВАТЕЛЯ',
    en: 'HIDDEN UNIT CHECKS & TEACHER REFERENCE',
  },
  'admin.trainers.builder.rootOnlyNote': {
    ru: 'не видны участникам · изолированы в Zygote-процессе',
    en: 'hidden from participants · isolated in Zygote host process',
  },
  'admin.trainers.builder.refFileLabel': {
    ru: 'ЭТАЛОННОЕ РЕШЕНИЕ · reference.py',
    en: 'TEACHER REFERENCE · reference.py',
  },
  'admin.trainers.builder.hiddenFileLabel': {
    ru: 'СКРЫТЫЕ ПРОВЕРКИ · hidden_checks.py',
    en: 'HIDDEN CHECKS · hidden_checks.py',
  },
  'admin.trainers.builder.refPassed': { ru: 'ЭТАЛОН ПРОШЁЛ', en: 'REFERENCE PASSED' },
  'admin.trainers.builder.refFailed': { ru: 'ЭТАЛОН НЕ ПРОШЁЛ', en: 'REFERENCE FAILED' },
  'admin.trainers.builder.refUnchecked': { ru: 'ЭТАЛОН НЕ ПРОВЕРЕН', en: 'REFERENCE UNCHECKED' },
  'admin.trainers.builder.refStats': {
    ru: '{passed} из {total} проверок · AST чист',
    en: '{passed} of {total} checks · AST clean',
  },
  'admin.trainers.builder.orderStepsLabel': {
    ru: 'ШАГИ В ВЕРНОМ ПОРЯДКЕ (УЧАСТНИК ПОЛУЧИТ ПЕРЕМЕШАННЫМИ)',
    en: 'STEPS IN CORRECT ORDER (SHUFFLED FOR PARTICIPANTS)',
  },
  'admin.trainers.builder.optionsLabel': { ru: 'ВАРИАНТЫ ОТВЕТА', en: 'ANSWER OPTIONS' },
  'admin.trainers.builder.addOption': { ru: '+ добавить вариант', en: '+ add option' },
  'admin.trainers.builder.partialCredit': {
    ru: 'Начислять частичные баллы за частично верный ответ',
    en: 'Award partial credit for partially correct answers',
  },
  'admin.trainers.builder.correctNumber': { ru: 'ВЕРНОЕ ЧИСЛО', en: 'CORRECT NUMBER' },
  'admin.trainers.builder.tolerance': { ru: 'ДОПУСК (±)', en: 'TOLERANCE (±)' },
  'admin.trainers.builder.acceptedVariants': {
    ru: 'ПРИНИМАЕМЫЕ ВАРИАНТЫ ЧЕРЕЗ «|»',
    en: 'ACCEPTED ANSWERS SEPARATED BY “|”',
  },
  'admin.trainers.builder.hintLabel': {
    ru: 'ПОДСКАЗКА (ПЛАТНАЯ / ОПЦИОНАЛЬНО)',
    en: 'HINT (PAID / OPTIONAL)',
  },
  'admin.trainers.builder.explanationLabel': {
    ru: 'РАЗБОР ПОСЛЕ РЕШЕНИЯ',
    en: 'POST-SOLVE EXPLANATION',
  },
  'admin.trainers.builder.deleteItem': { ru: 'Удалить задание', en: 'Delete item' },
  'admin.trainers.builder.saveItem': { ru: 'Сохранить задание', en: 'Save item' },
  'admin.trainers.builder.confirmLiveDelete': {
    ru: 'По этому заданию уже есть попытки участников ({count}). Удалить задание и пересчитать баллы?',
    en: 'This item already has participant attempts ({count}). Delete it and recompute scores?',
  },

  'admin.trainers.settings.modeAndSlug': { ru: 'РЕЖИМ И АДРЕС', en: 'MODE & URL' },
  'admin.trainers.settings.presetCheck': { ru: 'Тест занятия', en: 'Class test' },
  'admin.trainers.settings.presetTrainer': { ru: 'Тренажёр', en: 'Trainer' },
  'admin.trainers.settings.titleLabel': { ru: 'НАЗВАНИЕ', en: 'TITLE' },
  'admin.trainers.settings.slugLabel': { ru: 'АДРЕС /t/…', en: 'ADDRESS /t/…' },
  'admin.trainers.settings.envLabel': { ru: 'ОКРУЖЕНИЕ PYTHON', en: 'PYTHON ENVIRONMENT' },
  'admin.trainers.settings.itemPoints': { ru: 'БАЛЛЫ ЗА #{ord}', en: 'POINTS FOR #{ord}' },
  'admin.trainers.settings.scoringHeader': {
    ru: 'ФОРМУЛА ОЧКОВ И ТАЙМЕРА',
    en: 'SCORING & TIMER RULES',
  },
  'admin.trainers.settings.wrongPenalty': {
    ru: 'Штраф за неверную отправку, %',
    en: 'Wrong submit penalty, %',
  },
  'admin.trainers.settings.maxSubmits': {
    ru: 'Лимит попыток (пусто = авто)',
    en: 'Attempt limit (blank = auto)',
  },
  'admin.trainers.settings.freeRuns': {
    ru: 'Бесплатных «Запустить»',
    en: 'Free preliminary runs',
  },
  'admin.trainers.settings.extraRunPenalty': {
    ru: 'Штраф за доп. запуск, %',
    en: 'Extra run penalty, %',
  },
  'admin.trainers.settings.hintCost': {
    ru: 'Стоимость подсказки, %',
    en: 'Hint cost, %',
  },
  'admin.trainers.settings.floorPct': {
    ru: 'Несгораемый порог, %',
    en: 'Minimum floor, %',
  },
  'admin.trainers.settings.durationMin': {
    ru: 'Личный таймер, мин',
    en: 'Personal timer, min',
  },
  'admin.trainers.settings.offPlaceholder': { ru: 'выкл', en: 'off' },
  'admin.trainers.settings.speedBonus': {
    ru: 'Бонус за скорость, %',
    en: 'Speed bonus, %',
  },
  'admin.trainers.settings.previewTitle': {
    ru: 'РАСЧЁТ ПЕРЕД ОТПРАВКОЙ',
    en: 'PRE-SUBMIT PREVIEW',
  },
  'admin.trainers.settings.previewDesc': {
    ru: '1 ошибка + 1 сверхлимитный запуск → участник видит над кнопкой:',
    en: '1 wrong submit + 1 extra run → participant sees above button:',
  },
  'admin.trainers.settings.saveSettings': {
    ru: 'Сохранить формулу и настройки',
    en: 'Save rules & settings',
  },
  'admin.trainers.settings.deleteTrainer': {
    ru: 'Удалить тренажёр',
    en: 'Delete trainer',
  },

  'admin.trainers.tab.gradebook': { ru: 'Ведомость и лидерборд', en: 'Gradebook & leaderboard' },
  'admin.trainers.tab.stats': { ru: 'Статистика по заданиям', en: 'Item statistics' },
  'admin.trainers.tab.attempts': { ru: 'Лента запусков и попыток', en: 'Runs & attempts feed' },
  'admin.trainers.tab.builder': { ru: 'Конструктор и формула', en: 'Builder & scoring' },

  'admin.trainers.gradebook.doneWriting': {
    ru: '{done} сдали · {writing} пишут сейчас',
    en: '{done} finished · {writing} active now',
  },
  'admin.trainers.gradebook.noResults': { ru: 'нет результатов', en: 'no results yet' },
  'admin.trainers.gradebook.leaderPts': { ru: ' · лидер {pts} б.', en: ' · leader {pts} pts' },
  'admin.trainers.gradebook.avgTime': { ru: 'СРЕДНЕЕ ВРЕМЯ', en: 'AVERAGE TIME' },
  'admin.trainers.gradebook.ofPersonalTimer': {
    ru: 'из {min}:00 личного таймера',
    en: 'of {min}:00 personal timer',
  },
  'admin.trainers.gradebook.activeSolveSum': {
    ru: 'сумма времени активных решений',
    en: 'sum of active solve times',
  },
  'admin.trainers.gradebook.hardest': {
    ru: 'ТРУДНОЕ ЗАДАНИЕ · РАЗОБРАТЬ',
    en: 'HARDEST ITEM · REVIEW',
  },
  'admin.trainers.gradebook.hardestMeta': {
    ru: 'в ср. {err} ош. · {runs} зап.',
    en: 'avg {err} err · {runs} runs',
  },
  'admin.trainers.gradebook.noAttemptsYet': { ru: 'пока нет попыток', en: 'no attempts yet' },
  'admin.trainers.gradebook.solveRate': { ru: 'РЕШАЕМОСТЬ:', en: 'SOLVE RATE:' },
  'admin.trainers.gradebook.kindCodeShort': { ru: 'к', en: 'c' },
  'admin.trainers.gradebook.kindExprShort': { ru: 'в', en: 'e' },
  'admin.trainers.gradebook.kindQuestionShort': { ru: 'т', en: 'q' },
  'admin.trainers.gradebook.emptyTitle': { ru: 'Пока нет участников', en: 'No participants yet' },
  'admin.trainers.gradebook.emptyHint': {
    ru: 'Отправьте участникам ссылку /t/{slug} — результаты и таймеры появятся здесь в реальном времени.',
    en: 'Share /t/{slug} with participants — scores and timers appear here in real time.',
  },
  'admin.trainers.gradebook.colStudent': { ru: 'УЧАСТНИК', en: 'PARTICIPANT' },
  'admin.trainers.gradebook.colTimer': { ru: 'ТАЙМЕР · ВРЕМЯ', en: 'TIMER · TIME' },
  'admin.trainers.gradebook.colErrRuns': { ru: 'ОШ. · ЗАП.', en: 'ERR · RUNS' },
  'admin.trainers.gradebook.colTotal': { ru: 'ИТОГ', en: 'TOTAL' },
  'admin.trainers.gradebook.colAction': { ru: 'ДЕЙСТВИЕ', en: 'ACTION' },
  'admin.trainers.gradebook.solvingItem': {
    ru: 'решает задание {ord}',
    en: 'solving item {ord}',
  },
  'admin.trainers.gradebook.statusDone': { ru: 'сдал · {time}', en: 'done · {time}' },
  'admin.trainers.gradebook.statusLeft': { ru: '■ ост. {time}', en: '■ left {time}' },
  'admin.trainers.gradebook.statusExpired': { ru: 'время вышло', en: 'time expired' },
  'admin.trainers.gradebook.viewLabel': { ru: 'ОТОБРАЖЕНИЕ КОЛОНОК', en: 'COLUMN VIEW' },
  'admin.trainers.gradebook.chapterSummaryOpt': {
    ru: 'Сводка по главам ({count})',
    en: 'Chapter summary ({count})',
  },
  'admin.trainers.gradebook.allTasksOpt': {
    ru: 'Все задания ({count})',
    en: 'All items ({count})',
  },
  'admin.trainers.gradebook.chapterOpt': {
    ru: 'Глава: {title}',
    en: 'Chapter: {title}',
  },
  'admin.trainers.gradebook.xlsxNote': {
    ru: 'XLSX включает 3 листа: «Ведомость» (имя, балл, %, время) · «По заданиям» (матрица баллов, ошибки, запуски) · «Ответы и код».',
    en: 'XLSX includes 3 sheets: “Gradebook” (name, score, %, time) · “By Item” (score matrix, errors, runs) · “Answers & Code”.',
  },

  'admin.trainers.attempts.emptyHint': {
    ru: 'Запусков и отправок пока не было.',
    en: 'No runs or submissions yet.',
  },
  'admin.trainers.attempts.teacherRef': {
    ru: 'Эталон преподавателя',
    en: 'Teacher reference',
  },
  'admin.trainers.attempts.hideCode': { ru: 'Скрыть код', en: 'Hide code' },
  'admin.trainers.attempts.showCode': { ru: 'Код / ответ', en: 'Code / answer' },

  'admin.trainers.default.checkTitle': { ru: 'Тест после занятия', en: 'Post-class test' },
  'admin.trainers.default.trainerTitle': { ru: 'Новый тренажёр', en: 'New trainer' },
  'admin.trainers.default.chapterTitle': { ru: '{num} · Новая глава', en: '{num} · New chapter' },
  'admin.trainers.default.exampleLabel': { ru: 'Пример {num}', en: 'Example {num}' },
  'admin.trainers.default.optionText': { ru: 'Вариант {num}', en: 'Option {num}' },
  'admin.trainers.default.importFallback': { ru: 'Импорт из тетради', en: 'Imported notebook' },

  'admin.trainers.note.settingsSaved': { ru: 'Настройки сохранены', en: 'Settings saved' },
  'admin.trainers.note.itemSaved': { ru: 'Задание сохранено', en: 'Item saved' },
  'admin.trainers.note.verifyQueued': {
    ru: 'Проверка эталона запущена…',
    en: 'Reference verification queued…',
  },
  'admin.trainers.note.verifyAllQueued': {
    ru: 'Запущена проверка всех эталонов…',
    en: 'All reference checks queued…',
  },
  'admin.trainers.note.finished': { ru: 'Приём завершён', en: 'Submissions closed' },
  'admin.trainers.note.opened': {
    ru: 'Доступ открыт участникам',
    en: 'Access opened to participants',
  },

  'admin.trainers.err.unknownPack': {
    ru: 'Неизвестный шаблон тренажёра',
    en: 'Unknown trainer pack',
  },
  'admin.trainers.err.emptyFile': { ru: 'Файл пуст', en: 'File is empty' },
  'admin.trainers.err.importFailed': { ru: 'Ошибка импорта файла', en: 'Failed to import file' },
  'admin.trainers.err.invalidSlug': {
    ru: 'Адрес может содержать только строчные латинские буквы, цифры и дефис.',
    en: 'Slug may only contain lowercase Latin letters, digits, and hyphens.',
  },
  'admin.trainers.err.slugTaken': {
    ru: 'Такой адрес /t/… уже занят другим тренажёром.',
    en: 'This /t/… address is already used by another trainer.',
  },
  'admin.trainers.err.deleteForbidden': {
    ru: 'Удалить тренажёр может только владелец или его автор.',
    en: 'Only the owner or creator can delete this trainer.',
  },
  'admin.trainers.err.runningCheck': {
    ru: 'Дождитесь завершения активного запуска проверки.',
    en: 'Wait for the running verification check to finish.',
  },
  'admin.trainers.err.notReady': {
    ru: 'Тренажёр не готов к открытию',
    en: 'Trainer is not ready to open',
  },
  'admin.trainers.err.itemLimit': {
    ru: 'Достигнут лимит числа заданий в одном тренажёре.',
    en: 'Maximum number of items reached for this trainer.',
  },
  'admin.trainers.err.hasAttempts': {
    ru: 'По заданию уже есть попытки участников ({count}). Подтвердите удаление.',
    en: 'This item already has participant attempts ({count}). Confirm deletion.',
  },
  'admin.trainers.err.badOrderIds': {
    ru: 'Передан неполный список идентификаторов заданий.',
    en: 'Incomplete list of item IDs provided.',
  },
  'admin.trainers.err.emptyReference': {
    ru: 'Сначала заполните эталонное решение.',
    en: 'Fill in the reference solution first.',
  },
  'admin.trainers.err.verifyQueueFailed': {
    ru: 'Не удалось поставить проверку эталона в очередь.',
    en: 'Could not enqueue reference verification.',
  },
  'admin.trainers.err.entrantRunning': {
    ru: 'Участник сейчас выполняет запуск кода — подождите завершения.',
    en: 'Participant currently has a running check — wait for it to finish.',
  },
}
