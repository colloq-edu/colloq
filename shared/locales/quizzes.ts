import type { MessageCatalog } from '../i18n-types.js'

/**
 * The quiz pages' words: the player's phone (`/q`, `/q/<PIN>`) and the
 * projector (`/q/host/<runId>`), Paper «22 · Квизы», S1–S7 and P1–P5.
 * Loaded as an area of its own (web/src/lib/messages/quizzes-*.ts): the phone
 * of a player carries neither the room nor the panel.
 *
 * The panel's words for quizzes are in quizzes-admin.ts.
 */
export const quizzesMessages: MessageCatalog = {
  'quiz.title': { ru: 'Квиз', en: 'Quiz' },

  /* ------------------------------------------------- S1 · the PIN and name */
  'quiz.join.guide': {
    ru: 'Введите PIN с экрана преподавателя и укажите своё имя. Вопросы появятся здесь, когда начнётся игра.',
    en: 'Enter the PIN on the classroom screen and your name. Questions will appear here when the game starts.',
  },
  'quiz.join.kicker': { ru: 'Войти в игру', en: 'Join a game' },
  'quiz.join.pin': { ru: 'PIN игры', en: 'Game PIN' },
  'quiz.join.pinLabel': { ru: 'PIN игры: шесть цифр с экрана', en: 'Game PIN: the six digits on the screen' },
  'quiz.join.name': { ru: 'Как вас подписать', en: 'Your name' },
  'quiz.join.namePlaceholder': { ru: 'Имя', en: 'Name' },
  'quiz.join.nameHint': { ru: 'Имя увидят все в зале — на экране и в таблице.', en: 'Everyone in the room will see it — on the screen and in the standings.' },
  'quiz.join.submit': { ru: 'Войти', en: 'Join' },
  'quiz.join.joining': { ru: 'Входим…', en: 'Joining…' },
  'quiz.join.checking': { ru: 'Ищем игру…', en: 'Looking for the game…' },
  'quiz.join.fromQr': { ru: 'PIN уже в ссылке — вводить не нужно', en: 'The PIN came with the link — nothing to type' },
  'quiz.join.found': {
    ru: '{title} · {count} в игре',
    en: { one: '{title} · {count} player', other: '{title} · {count} players' },
  },
  'quiz.join.rejoining': { ru: 'Возвращаем вас в игру…', en: 'Taking you back into the game…' },

  'quiz.refusal.no_run': { ru: 'Игры с таким PIN нет — сверьте цифры с экраном.', en: 'There is no game with this PIN — check the digits on the screen.' },
  'quiz.refusal.name_taken': { ru: 'Имя «{name}» уже занято.', en: 'The name “{name}” is taken.' },
  'quiz.refusal.suggest': { ru: 'Взять «{name}»', en: 'Use “{name}”' },
  'quiz.refusal.name_bad': { ru: 'Такое имя не подойдёт — напишите другое.', en: 'That name won’t do — try another one.' },
  'quiz.refusal.locked': { ru: 'Вход закрыт: преподаватель больше не принимает игроков.', en: 'Joining is closed: the teacher takes no more players.' },
  'quiz.refusal.full': { ru: 'В игре уже столько игроков, сколько можно.', en: 'The game is full.' },
  'quiz.refusal.ended': { ru: 'Эта игра уже закончилась.', en: 'This game has already ended.' },
  'quiz.refusal.too_often': { ru: 'Слишком много попыток с этой сети — подождите минуту.', en: 'Too many attempts from this network — wait a minute.' },
  'quiz.refusal.failed': { ru: 'Не получилось войти — попробуйте ещё раз.', en: 'Could not join — try again.' },
  'quiz.refusal.removed': { ru: 'Преподаватель убрал вас из этой игры.', en: 'The teacher removed you from this game.' },

  /* -------------------------------------------------------- S2 · the lobby */
  'quiz.lobby.inGame': { ru: 'Вы в игре', en: 'You’re in' },
  'quiz.lobby.wait': {
    ru: 'Когда преподаватель начнёт игру, здесь появятся вопрос и варианты ответа.',
    en: 'Questions and answers will appear here when the teacher starts the game.',
  },
  'quiz.lobby.soon': { ru: 'Ждём начала игры', en: 'The teacher is about to start' },
  'quiz.lobby.playing': { ru: 'в игре', en: 'playing' },

  /* ------------------------------------------------- S3, S7 · a question */
  'quiz.seconds': { ru: '{value} с', en: '{value} s' },
  'quiz.chartLabel': { ru: 'График к вопросу', en: 'The question’s chart' },
  'quiz.media.expand': { ru: 'развернуть', en: 'expand' },
  'quiz.media.close': { ru: 'Закрыть', en: 'Close' },
  'quiz.reading.options': { ru: 'Варианты через {count} с', en: 'Options in {count} s' },
  'quiz.reading.soon': { ru: 'Варианты сейчас появятся', en: 'The options are coming' },

  'quiz.kind.single': { ru: 'Один ответ', en: 'One answer' },
  'quiz.kind.multiple': { ru: 'Несколько ответов', en: 'Several answers' },
  'quiz.kind.truefalse': { ru: 'Верно или неверно', en: 'True or false' },
  'quiz.kind.number': { ru: 'Ответ числом', en: 'A number' },
  'quiz.kind.text': { ru: 'Ответ словом', en: 'A word' },
  'quiz.kind.order': { ru: 'По порядку', en: 'In order' },
  'quiz.kind.poll': { ru: 'Опрос', en: 'Poll' },

  'quiz.points': {
    ru: { one: '{count} очко', few: '{count} очка', many: '{count} очков', other: '{count} очка' },
    en: { one: '{count} point', other: '{count} points' },
  },
  'quiz.points.double': { ru: 'Двойные', en: 'Double' },
  'quiz.points.none': { ru: 'Без очков', en: 'No points' },
  'quiz.rights': {
    ru: { one: '{count} верный', few: '{count} верных', many: '{count} верных', other: '{count} верного' },
    en: { one: '{count} right', other: '{count} right' },
  },

  'quiz.hint.single': { ru: 'Выберите один вариант. Ответ отправится сразу.', en: 'One answer · it counts the moment you tap' },
  'quiz.hint.multiple': { ru: 'Отметьте все верные и нажмите «Ответить»', en: 'Mark every right one, then tap “Answer”' },
  'quiz.hint.poll': { ru: 'Опрос · верного ответа нет, очков тоже', en: 'A poll · no right answer and no points' },
  'quiz.hint.truefalse': { ru: 'Ответ отправится сразу после выбора.', en: 'It counts the moment you tap' },
  'quiz.hint.number': { ru: 'Можно с запятой: 0,87', en: 'A decimal point is fine: 0.87' },
  'quiz.hint.text': { ru: 'Коротко, до {max} символов', en: 'Short, up to {max} characters' },
  'quiz.hint.order': { ru: 'Меняйте порядок стрелками или перетаскивайте строки за значок справа.', en: 'Drag by the handle on the right · or use the arrows' },

  'quiz.answer.submit': { ru: 'Ответить', en: 'Answer' },
  'quiz.answer.done': { ru: 'Готово', en: 'Done' },
  'quiz.answer.true': { ru: 'Верно', en: 'True' },
  'quiz.answer.false': { ru: 'Неверно', en: 'False' },
  'quiz.answer.numberLabel': { ru: 'Ваш ответ числом', en: 'Your answer as a number' },
  'quiz.answer.numberBad': { ru: 'Введите число, например 0,87', en: 'That is not a number — e.g. 0.87' },
  'quiz.answer.tolerance': { ru: 'допуск ±{value}', en: 'tolerance ±{value}' },
  'quiz.answer.textLabel': { ru: 'Ваш ответ', en: 'Your answer' },
  'quiz.answer.textPlaceholder': { ru: 'Ответ', en: 'Answer' },
  'quiz.answer.moveUp': { ru: 'Поднять: {text}', en: 'Move up: {text}' },
  'quiz.answer.moveDown': { ru: 'Опустить: {text}', en: 'Move down: {text}' },
  'quiz.answer.drag': { ru: 'Перетащить: {text}', en: 'Drag: {text}' },
  'quiz.answer.sending': { ru: 'Отправляем…', en: 'Sending…' },
  'quiz.answer.taken': { ru: 'Ответ принят', en: 'Answer received' },
  'quiz.answer.yours': { ru: 'Ваш ответ', en: 'Your answer' },
  'quiz.answer.waiting': { ru: 'Ждём остальных · ответили {answered} из {players}', en: 'Waiting for the others · {answered} of {players} answered' },
  'quiz.answer.late': { ru: 'Время вышло. Ответ не засчитан.', en: 'Time ran out before the answer arrived' },
  'quiz.answer.problem.bad_answer': { ru: 'Сервер не принял ответ — попробуйте ещё раз', en: 'The server did not take that answer — try again' },
  'quiz.answer.problem.too_fast': { ru: 'Слишком быстро — нажмите ещё раз', en: 'Too fast — tap again' },
  'quiz.answer.problem.other': { ru: 'Ответ не принят — попробуйте ещё раз', en: 'The answer was not taken — try again' },

  /* ---------------------------------------------------- S4, S5 · reveal */
  'quiz.reveal.right': { ru: 'Верно', en: 'Right' },
  'quiz.reveal.partial': { ru: 'Почти', en: 'Partly right' },
  'quiz.reveal.wrong': { ru: 'Неверно', en: 'Wrong' },
  'quiz.reveal.poll': { ru: 'Спасибо за ответ', en: 'Thanks for answering' },
  'quiz.reveal.pollNote': { ru: 'В опросе нет верного ответа — что выбрал зал, видно на экране.', en: 'A poll has no right answer — what the room chose is on the screen.' },
  'quiz.reveal.missed': { ru: 'Не успели', en: 'Too late' },
  'quiz.reveal.missedNote': { ru: 'Ответа нет — и очков за этот вопрос тоже.', en: 'No answer, so no points for this one.' },
  'quiz.reveal.streak': { ru: '{count} подряд', en: '{count} in a row' },
  'quiz.reveal.streakBroke': { ru: 'Серия прервана', en: 'Streak broken' },
  'quiz.reveal.time': { ru: 'ответ за {time}', en: 'answered in {time}' },
  'quiz.reveal.yours': { ru: 'Ваш ответ', en: 'Your answer' },
  'quiz.reveal.key': { ru: 'Верный', en: 'Right answer' },
  'quiz.reveal.why': { ru: 'Почему', en: 'Why' },
  'quiz.reveal.next': { ru: 'Следующий вопрос придёт сам', en: 'The next question will come by itself' },
  'quiz.tolerance': { ru: '{value} ± {tolerance}', en: '{value} ± {tolerance}' },

  'quiz.place': { ru: '{place} место', en: '{place} place' },
  'quiz.of': { ru: 'из {count}', en: 'of {count}' },
  'quiz.toLeader': {
    ru: { one: 'до первого {points} очко', few: 'до первого {points} очка', many: 'до первого {points} очков', other: 'до первого {points} очка' },
    en: { one: '{points} point behind first', other: '{points} points behind first' },
  },
  'quiz.leading': { ru: 'вы впереди всех', en: 'you are ahead of everyone' },

  /* ------------------------------------------------------- board, S6 final */
  'quiz.board.title': { ru: 'Таблица', en: 'Standings' },
  'quiz.board.you': { ru: 'вы', en: 'you' },
  'quiz.final.kicker': { ru: '{title} · итог', en: '{title} · final' },
  'quiz.final.points': {
    ru: { one: 'очко', few: 'очка', many: 'очков', other: 'очка' },
    en: { one: 'point', other: 'points' },
  },
  'quiz.final.right': { ru: 'верно', en: 'right' },
  'quiz.final.average': { ru: 'в среднем', en: 'on average' },
  'quiz.final.history': { ru: 'Мои ответы', en: 'My answers' },
  'quiz.final.question': { ru: 'Вопрос {n}', en: 'Question {n}' },
  'quiz.final.more': { ru: 'Показать ещё {count}', en: 'Show {count} more' },
  'quiz.final.saved': { ru: 'Итоги сохранены у преподавателя', en: 'The results are saved with your teacher' },
  'quiz.final.again': { ru: 'Новая игра', en: 'New game' },
  'quiz.final.top': { ru: 'Лучшие', en: 'Top' },
  'quiz.mark.right': { ru: 'верно', en: 'right' },
  'quiz.mark.wrong': { ru: 'неверно', en: 'wrong' },
  'quiz.mark.none': { ru: 'без ответа', en: 'no answer' },
  'quiz.mark.poll': { ru: 'опрос', en: 'poll' },

  /* ----------------------------------------------------------- the line */
  'quiz.connecting': { ru: 'Подключаемся к игре…', en: 'Connecting to the game…' },
  'quiz.reconnecting': { ru: 'Переподключаемся…', en: 'Reconnecting…' },
  'quiz.kicked.title': { ru: 'Преподаватель убрал вас из игры', en: 'The teacher removed you from the game' },
  'quiz.kicked.note': {
    ru: 'Так бывает, когда имя не подошло для зала. Если это ошибка — подойдите к преподавателю.',
    en: 'It happens when a name does not suit the room. If it is a mistake, talk to your teacher.',
  },
  'quiz.gone.title': { ru: 'Этой игры больше нет', en: 'This game is gone' },
  'quiz.gone.note': { ru: 'Преподаватель закончил её и удалил. Новый квиз — с новым PIN.', en: 'The teacher ended and deleted it. A new quiz comes with a new PIN.' },
  'quiz.gone.again': { ru: 'Ввести другой PIN', en: 'Enter another PIN' },

  /* ---------------------------------------------------- P1 · the lobby */
  'quiz.host.waiting': { ru: 'ждём игроков', en: 'waiting for players' },
  'quiz.host.closedJoin': { ru: 'вход закрыт', en: 'joining is closed' },
  'quiz.host.open': { ru: 'Откройте', en: 'Open' },
  'quiz.host.enter': { ru: 'и введите', en: 'and enter' },
  'quiz.host.camera': { ru: 'или наведите камеру', en: 'or point a camera' },
  'quiz.host.qrLabel': { ru: 'QR-код: {url}', en: 'QR code: {url}' },
  'quiz.host.copyLink': { ru: 'Скопировать ссылку с PIN', en: 'Copy the link with the PIN' },
  'quiz.host.copyLinkLabel': { ru: 'Скопировать ссылку на игру: {url}', en: 'Copy the link to the game: {url}' },
  'quiz.host.linkCopied': { ru: 'ссылка скопирована', en: 'link copied' },
  'quiz.host.copyByHand': { ru: 'не скопировалось, вот ссылка: {url}', en: 'could not copy, here is the link: {url}' },
  'quiz.host.playing': { ru: 'в игре', en: 'playing' },
  'quiz.host.lobbyHint': { ru: 'новые появляются здесь · убрать имя — щелчком по нему', en: 'newcomers appear here · click a name to remove it' },
  'quiz.host.more': { ru: 'и ещё {count}', en: 'and {count} more' },
  'quiz.host.nobody': { ru: 'Пока никого — PIN и QR-код выше', en: 'Nobody yet — the PIN and the QR code are above' },
  'quiz.host.namesNote': { ru: 'Имена видит весь зал · преподаватель может убрать имя', en: 'The whole room sees the names · the teacher can remove one' },
  'quiz.host.questions': {
    ru: { one: '{count} вопрос', few: '{count} вопроса', many: '{count} вопросов', other: '{count} вопроса' },
    en: { one: '{count} question', other: '{count} questions' },
  },
  'quiz.host.players': {
    ru: { one: '{count} участник', few: '{count} участника', many: '{count} участников', other: '{count} участника' },
    en: { one: '{count} player', other: '{count} players' },
  },
  'quiz.host.kickAsk': { ru: 'Убрать «{name}» из игры?', en: 'Remove “{name}” from the game?' },
  'quiz.host.kickNote': {
    ru: 'Ответы останутся в итогах, а вернуться с этого телефона уже не получится.',
    en: 'Their answers stay in the results, and that phone cannot come back.',
  },
  'quiz.host.kick': { ru: 'Убрать', en: 'Remove' },
  'quiz.host.kickName': { ru: 'Убрать игрока: {name}', en: 'Remove player: {name}' },
  'quiz.host.cancel': { ru: 'Отмена', en: 'Cancel' },
  'quiz.host.endAsk': { ru: 'Завершить квиз сейчас?', en: 'End the quiz now?' },
  'quiz.host.endNote': {
    ru: 'Игроки сразу увидят итог; оставшиеся вопросы не прозвучат.',
    en: 'The players see the final at once; the remaining questions are skipped.',
  },

  /* ------------------------------------------------- P2 · the question */
  'quiz.host.seconds': { ru: 'секунд', en: 'seconds' },
  'quiz.host.answered': { ru: 'Ответили', en: 'Answered' },
  'quiz.host.typeNumber': { ru: 'Ответ — число: его вводят на телефонах', en: 'The answer is a number, typed on the phones' },
  'quiz.host.typeText': { ru: 'Ответ — слово: его вводят на телефонах', en: 'The answer is a word, typed on the phones' },

  /* --------------------------------------------------- P3 · the reveal */
  'quiz.host.closed': { ru: 'Время вышло', en: 'Time’s up' },
  'quiz.host.allAnswered': { ru: 'Ответили все', en: 'Everyone answered' },
  'quiz.host.right': { ru: 'верно', en: 'right' },
  'quiz.host.answers': {
    ru: { one: 'ответ', few: 'ответа', many: 'ответов', other: 'ответа' },
    en: { one: 'answer', other: 'answers' },
  },
  'quiz.host.explanation': { ru: 'Объяснение', en: 'Explanation' },
  'quiz.host.revealLine': {
    ru: 'Верно {right} из {players} · в среднем {time} · не ответили {missing}',
    en: '{right} of {players} right · {time} on average · {missing} did not answer',
  },
  'quiz.host.revealLinePoll': {
    ru: 'Ответили {answered} из {players} · в среднем {time}',
    en: '{answered} of {players} answered · {time} on average',
  },
  'quiz.host.keyLabel': { ru: 'Верный ответ', en: 'Right answer' },
  'quiz.host.rightOrder': { ru: 'Верный порядок', en: 'The right order' },
  'quiz.host.accepted': { ru: 'Принимается', en: 'Accepted' },
  'quiz.host.topAnswers': { ru: 'Что ответил зал', en: 'What the room answered' },
  'quiz.host.noAnswers': { ru: 'Никто не ответил', en: 'Nobody answered' },

  /* ---------------------------------------------------- P4 · the board */
  'quiz.host.boardAfter': {
    ru: { one: 'После {count} вопроса из {total}', few: 'После {count} вопросов из {total}', many: 'После {count} вопросов из {total}', other: 'После {count} вопроса из {total}' },
    en: { one: 'After {count} of {total} questions', other: 'After {count} of {total} questions' },
  },
  'quiz.host.boardHint': { ru: 'свой счёт и место — на телефоне у каждого', en: 'everyone’s own score and place are on their phone' },
  'quiz.host.fastest': { ru: 'Быстрее всех: {name} — {time}', en: 'Fastest: {name} — {time}' },
  'quiz.host.colPlace': { ru: 'Место', en: 'Place' },
  'quiz.host.colMove': { ru: 'Сдвиг', en: 'Move' },
  'quiz.host.colPlayer': { ru: 'Игрок', en: 'Player' },
  'quiz.host.colGained': { ru: 'За вопрос', en: 'This question' },
  'quiz.host.colScore': { ru: 'Очки', en: 'Score' },
  'quiz.host.emptyBoard': { ru: 'В таблице пока никого', en: 'Nobody on the board yet' },

  /* ---------------------------------------------------- P5 · the final */
  'quiz.host.finalKicker': { ru: 'Итог', en: 'Final' },
  'quiz.host.podium': { ru: 'Лучшие трое', en: 'The top three' },
  'quiz.host.facts': {
    ru: 'Легче всего: {easy} — {easyShare} верно · Труднее всего: {hard} — {hardShare}',
    en: 'Easiest: {easy} — {easyShare} right · Hardest: {hard} — {hardShare}',
  },
  'quiz.host.factsAverage': { ru: 'В среднем верно: {share}', en: 'Right on average: {share}' },
  'quiz.host.durationSec': { ru: '{s} с', en: '{s} s' },
  'quiz.host.durationMin': { ru: '{m} мин {s} с', en: '{m} min {s} s' },
  'quiz.host.durationHours': { ru: '{h} ч {m} мин', en: '{h} h {m} min' },
  'quiz.host.questionNo': { ru: '№{n}', en: 'Q{n}' },
  'quiz.host.results': { ru: 'Итоги и выгрузка', en: 'Results and export' },
  'quiz.host.nobodyPlayed': { ru: 'Никто не играл', en: 'Nobody played' },

  /* ------------------------------------------------ the control strip */
  'quiz.host.controls': { ru: 'Управление квизом', en: 'Quiz controls' },
  'quiz.host.keySpace': { ru: 'Пробел', en: 'Space' },
  'quiz.host.keyEnter': { ru: 'Enter', en: 'Enter' },
  'quiz.host.keyF': { ru: 'F', en: 'F' },
  'quiz.host.start': { ru: 'начать квиз', en: 'start the quiz' },
  'quiz.host.nextQuestion': { ru: 'дальше — вопрос {n}', en: 'next: question {n}' },
  'quiz.host.showOptions': { ru: 'показать варианты', en: 'show the options' },
  'quiz.host.toBoard': { ru: 'дальше — таблица', en: 'next: standings' },
  'quiz.host.toQuestion': { ru: 'вопрос {n}', en: 'question {n}' },
  'quiz.host.toFinal': { ru: 'итог', en: 'final' },
  'quiz.host.close': { ru: 'закрыть вопрос', en: 'close the question' },
  'quiz.host.fullscreen': { ru: 'во весь экран', en: 'full screen' },
  'quiz.host.lock': { ru: 'закрыть вход', en: 'close joining' },
  'quiz.host.unlock': { ru: 'открыть вход', en: 'open joining' },
  'quiz.host.end': { ru: 'Завершить', en: 'End' },

  /* ------------------------------------------------ the host's refusals */
  'quiz.host.forbidden': { ru: 'Экран квиза открывает только преподаватель', en: 'Only a teacher can open the quiz screen' },
  'quiz.host.signIn': { ru: 'Войти в панель', en: 'Sign in to the panel' },
  'quiz.host.gone': { ru: 'Этого запуска нет: он закончился и удалён', en: 'This run is gone: it ended and was deleted' },
  'quiz.host.toQuizzes': { ru: 'К квизам', en: 'To the quizzes' },
}
