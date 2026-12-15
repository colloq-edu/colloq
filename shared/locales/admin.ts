import type {MessageCatalog} from '../i18n-types.js'
import { contestAdminMessages } from './contests-admin.js'
import { quizAdminMessages } from './quizzes-admin.js'
import { trainerAdminMessages } from './trainers-admin.js'

export const adminMessages: MessageCatalog = {
  ...contestAdminMessages,
  ...quizAdminMessages,
  ...trainerAdminMessages,
  "admin.resources.cpuLabel": {
    "ru": "Процессор, ядер",
    "en": "Processor, cores"
  },
  "admin.resources.cores": {
    "ru": "ядер",
    "en": "cores"
  },
  "admin.resources.useDefaultCpu": {
    "ru": "вернуть умолчание инстанса",
    "en": "back to the instance default"
  },
  "admin.resources.cpuHint": {
    "ru": "На машине {p0} ядер; по умолчанию {p1}. Новое число действует сразу, без перезапуска ядра. Но numpy и torch держат число потоков, с которым запустился контейнер комнаты, даже после перезапуска ядра; новое они получат, когда комната запустится заново после простоя.",
    "en": "The machine has {p0} cores; the default is {p1}. The new count applies immediately, without restarting the kernel. numpy and torch, however, keep the thread count the room's container started with, even after a kernel restart; they get the new one when the room starts again after standing idle."
  },
  "admin.resources.cpuHintDocker": {
    "ru": "В Docker {p0} ядер; по умолчанию {p1}. Новое число действует сразу, без перезапуска ядра. Но numpy и torch держат число потоков, с которым запустился контейнер комнаты, даже после перезапуска ядра; новое они получат, когда комната запустится заново после простоя.",
    "en": "Docker has {p0} cores; the default is {p1}. The new count applies immediately, without restarting the kernel. numpy and torch, however, keep the thread count the room's container started with, even after a kernel restart; they get the new one when the room starts again after standing idle."
  },
  "admin.seminar.settingsMenu": {
    "ru": "Настройки",
    "en": "Settings"
  },
  "admin.seminar.settingsSubtitle": {
    "ru": "права участников, окружение и ресурсы",
    "en": "participant permissions, environment and resources"
  },
  "admin.resources.notSaved": {
    "ru": "Память не сохранилась.",
    "en": "The memory limit was not saved."
  },
  "admin.resources.notApplied": {
    "ru": "Занятие создано, но память осталась умолчанием окружения: изменить её можно в настройках занятия.",
    "en": "The class was created, but its memory stayed at the environment default: change it in the class settings."
  },
  "admin.resources.title": {
    "ru": "Ресурсы",
    "en": "Resources"
  },
  "admin.resources.description": {
    "ru": "Сколько машины достаётся ядру этой комнаты. Память и ядра можно менять и во время занятия — ядро при этом не перезапускается.",
    "en": "How much of the machine this room's kernel gets. Memory and cores can be changed mid-class; the kernel is not restarted."
  },
  "admin.resources.memoryLabel": {
    "ru": "Память ядра комнаты, ГБ",
    "en": "Memory for the room's kernel, GB"
  },
  "admin.resources.gb": {
    "ru": "ГБ",
    "en": "GB"
  },
  "admin.resources.useDefault": {
    "ru": "вернуть умолчание окружения",
    "en": "back to the environment default"
  },
  "admin.resources.hint": {
    "ru": "На машине {p0} ГБ, свободно {p1} ГБ; по умолчанию для окружения {p2} — {p3} ГБ.",
    "en": "The machine has {p0} GB, {p1} GB free; the default for environment {p2} is {p3} GB."
  },
  "admin.resources.hintDocker": {
    "ru": "Комнаты живут в Docker: там {p0} ГБ, свободно {p1} ГБ; по умолчанию для окружения {p2} — {p3} ГБ.",
    "en": "Rooms live in Docker: it has {p0} GB, {p1} GB free; the default for environment {p2} is {p3} GB."
  },
  "admin.resources.ownHint": {
    "ru": "Личным тетрадям студентов память выдаётся отдельно — по умолчанию столько же. Сколько именно, выбирается в правилах занятия, строка «Личные тетради студентов».",
    "en": "Students\u2019 personal notebooks get memory of their own — the same amount by default. How much exactly is chosen in the class rules, the \u201cStudents\u2019 personal notebooks\u201d row."
  },
  "admin.resources.ownRow": {
    "ru": "Контейнеры занятия:",
    "en": "The class\u2019s containers:"
  },
  "admin.resources.ownRoom": {
    "ru": "комната {p0} ГБ · {p1} ядр.",
    "en": "room {p0} GB \u00b7 {p1} cores"
  },
  "admin.resources.ownBooks": {
    "ru": "личные тетради {p0} ГБ · {p1} ядр. (без GPU)",
    "en": "personal notebooks {p0} GB \u00b7 {p1} cores (no GPU)"
  },
  "admin.resources.hintNoFree": {
    "ru": "На машине {p0} ГБ; по умолчанию для окружения {p1} — {p2} ГБ.",
    "en": "The machine has {p0} GB; the default for environment {p1} is {p2} GB."
  },
  "admin.resources.thisEnvironment": {
    "ru": "этого окружения",
    "en": "this environment"
  },
  "admin.resources.overFree": {
    "ru": "Это больше, чем свободно прямо сейчас. Ядро может не подняться — или поднимется, когда освободится соседняя комната.",
    "en": "That is more than is free right now. The kernel may not start — or it will once a neighbouring room closes."
  },
  "admin.resources.envUsesGpu": {
    "ru": "выбранное окружение берёт карту",
    "en": "the chosen environment takes the card"
  },
  "admin.resources.envNoGpu": {
    "ru": "выбранное окружение карту не берёт",
    "en": "the chosen environment does not take the card"
  },
  "admin.resources.vramShared": {
    "ru": "Видеопамять делят все комнаты на карте, и она не ограничивается: задать её комнате нечем.",
    "en": "Video memory is shared by every room on the card and is not limited: there is nothing to set here."
  },
  "admin.resources.moreCards": {
    "ru": " и ещё {p0}",
    "en": " and {p0} more"
  },
  "admin.resources.reading": {
    "ru": "Читаем ресурсы машины",
    "en": "Reading the machine's resources"
  },
  "admin.resources.unreadable": {
    "ru": "Не удалось прочитать ресурсы машины.",
    "en": "Could not read the machine's resources."
  },
  "admin.resources.asDefault": {
    "ru": "по умолчанию",
    "en": "default"
  },
  "admin.teaching": {
    "ru": "Преподавание",
    "en": "Teaching"
  },
  "admin.instance": {
    "ru": "Инстанс",
    "en": "Instance"
  },
  "admin.sign.out": {
    "ru": "Выйти",
    "en": "Sign out"
  },
  "admin.seminars": {
    "ru": "Занятия",
    "en": "Classes"
  },
  /*
   * The classes tab's line under its title. Every tab carries one, so the
   * header is the same height whichever tab is open (admin-scale.test.mts).
   */
  "admin.seminars.lede": {
    "ru": "Комнаты ваших курсов и занятия без курса: ссылка для входа, правила и страница после занятия.",
    "en": "Rooms of your courses and classes outside them: the join link, the rules and the page after class."
  },
  /*
   * A class's environment in its row and in its settings window, and a class
   * outside courses put into one from its row (Seminars.svelte). The audit
   * label of the move lives here too, beside the words it is made with.
   */
  "admin.audit.action.room.environment_changed": {
    "ru": "Сменено окружение занятия",
    "en": "Class environment changed"
  },
  "admin.seminars.list.row.environment": {
    "ru": "Окружение занятия: нажмите, чтобы сменить",
    "en": "The class's environment: press to change it"
  },
  "admin.seminars.list.seat.action": {
    "ru": "Добавить в курс…",
    "en": "Add to a course…"
  },
  "admin.seminars.list.seat.title": {
    "ru": "В какой курс",
    "en": "Into which course"
  },
  "admin.seminars.list.seat.back": {
    "ru": "← Назад",
    "en": "← Back"
  },
  "admin.seminars.list.seat.none": {
    "ru": "Вы пока не ведёте ни одного курса.",
    "en": "You do not teach any course yet."
  },
  "admin.seminars.list.seat.noneOwner": {
    "ru": "У вас нет своих курсов. Все курсы инстанса — во «Все».",
    "en": "You have no courses of your own. Every course of the instance is under «All»."
  },
  "admin.seminars.list.seat.failed": {
    "ru": "Не добавлено в курс: {reason}",
    "en": "Not added to the course: {reason}"
  },
  "admin.seminars.env.hint": {
    "ru": "Окружение Python этого занятия. Сменить его можно, пока ядро занятия не запущено: следующий запуск поднимет ядро уже на новом.",
    "en": "The Python environment of this class. It can be changed while the class's kernel is not running: the next start brings the kernel up on the new one."
  },
  "admin.seminars.env.running": {
    "ru": "Ядро занятия сейчас работает, и под ним окружение не сменить: пропали бы все переменные занятия. Сменить можно, когда ядро остановится — после простоя занятия или после остановки во вкладке «Ресурсы».",
    "en": "The class's kernel is running now, and the environment cannot change under it: every variable of the class would be lost. It can be changed once the kernel stops — after the class stands idle, or after a stop on the Resources tab."
  },
  "admin.seminars.env.runningAsk": {
    "ru": "Ядро занятия сейчас работает, и под ним окружение не сменить: пропали бы все переменные занятия. Сменить можно, когда ядро остановится — после простоя занятия или когда владелец остановит его во вкладке «Ресурсы».",
    "en": "The class's kernel is running now, and the environment cannot change under it: every variable of the class would be lost. It can be changed once the kernel stops — after the class stands idle, or when the owner stops it on the Resources tab."
  },
  "admin.seminars.env.runningTitle": {
    "ru": "Ядро занятия работает: окружение можно сменить, когда оно остановится",
    "en": "The class's kernel is running: the environment can be changed once it stops"
  },
  "admin.seminars.env.openResources": {
    "ru": "Открыть «Ресурсы»",
    "en": "Open Resources"
  },
  "admin.seminars.env.noGpu": {
    "ru": "нет GPU",
    "en": "no GPU"
  },
  "admin.seminars.env.noGpuTitle": {
    "ru": "Окружению {p0} нужен GPU, а занятиям на этой машине видеокарта не выделена",
    "en": "{p0} needs a GPU, and this machine gives classes none"
  },
  "admin.seminars.env.gpuToSubmissionsTitle": {
    "ru": "Окружению {p0} нужен GPU, а все видеокарты машины отданы посылкам соревнований",
    "en": "{p0} needs a GPU, and every card on this machine is given to competition submissions"
  },
  "admin.seminars.env.chosenNoGpu": {
    "ru": "Окружению нужен GPU, а занятиям на этой машине видеокарта не выделена: ядро не запустится. Выберите окружение без GPU или попросите владельца выделить видеокарту занятиям.",
    "en": "This environment needs a GPU, and this machine gives classes none: the kernel will not start. Choose an environment without a GPU, or ask the owner to give classes a card."
  },
  "admin.seminars.env.chosenNoGpuOwner": {
    "ru": "Окружению нужен GPU, а занятиям на этой машине видеокарта не выделена: ядро не запустится. Выберите окружение без GPU или назовите видеокарты в KERNEL_GPUS в .env и перезапустите сервер.",
    "en": "This environment needs a GPU, and this machine gives classes none: the kernel will not start. Choose an environment without a GPU, or name the cards in KERNEL_GPUS in .env and restart the server."
  },
  "admin.seminars.env.chosenGpuToSubmissions": {
    "ru": "Окружению нужен GPU, а все видеокарты машины отданы посылкам соревнований: ядро не запустится, пока владелец не вернёт карту занятиям во вкладке «Ресурсы».",
    "en": "This environment needs a GPU, and every card on this machine is given to competition submissions: the kernel will not start until the owner gives a card back to classes on the Resources tab."
  },
  "admin.seminars.env.chosenGpuToSubmissionsOwner": {
    "ru": "Окружению нужен GPU, а все видеокарты машины отданы посылкам соревнований: ядро не запустится, пока вы не вернёте карту занятиям во вкладке «Ресурсы».",
    "en": "This environment needs a GPU, and every card on this machine is given to competition submissions: the kernel will not start until you give a card back to classes on the Resources tab."
  },
  "admin.seminars.env.chosenUnbuilt": {
    "ru": "Окружение занятия не собрано: ядро не запустится. Соберите его во вкладке «Окружения» или выберите другое.",
    "en": "The class's environment has not been built: its kernel will not start. Build it on the Environments tab or choose another."
  },
  "admin.seminars.env.chosenUnbuiltAsk": {
    "ru": "Окружение занятия не собрано: ядро не запустится. Выберите другое или попросите владельца собрать его.",
    "en": "The class's environment has not been built: its kernel will not start. Choose another, or ask the owner to build it."
  },
  "admin.seminars.env.chosenBuilding": {
    "ru": "Окружение занятия собирается: ядро запустится, когда сборка закончится.",
    "en": "The class's environment is being built: its kernel starts once the build finishes."
  },
  "admin.seminars.env.chosenStale": {
    "ru": "Окружению нужна пересборка: пока его не соберут заново, ядро занятия запускается на прежней сборке.",
    "en": "The environment needs a rebuild: until it is built again, the class's kernel starts on the earlier build."
  },
  "admin.seminars.env.failed": {
    "ru": "Окружение не сменилось: {reason}",
    "en": "The environment was not changed: {reason}"
  },
  "admin.courses": {
    "ru": "Курсы",
    "en": "Courses"
  },
  "admin.environments": {
    "ru": "Окружения",
    "en": "Environments"
  },
  "admin.oracle": {
    "ru": "Оракул",
    "en": "Oracle"
  },
  "admin.who.can.teach": {
    "ru": "Преподаватели",
    "en": "Who can teach"
  },
  "admin.the.server.did.not.respond": {
    "ru": "Сервер не ответил",
    "en": "The server did not respond"
  },
  "admin.your.sign.in.is.no.longer.valid.the.link.may.have.been.replaced.o": {
    "ru": "Сеанс входа больше не действителен. Возможно, ссылку заменили или аккаунт",
    "en": "Your sign-in is no longer valid. The link may have been replaced or the account"
  },
  "admin.removed.ask.an.owner.for.a.new.sign.in.link": {
    "ru": "удалили. Попросите владельца выдать новую ссылку для входа.",
    "en": "removed. Ask an owner for a new sign-in link."
  },
  "admin.you.removed.your.own.account.so.this.browser.is.signed.out.an.own": {
    "ru": "Вы удалили свой аккаунт и вышли из панели в этом браузере. Владелец может добавить вас снова.",
    "en": "You removed your own account, so this browser is signed out. An owner can add you back."
  },
  "admin.no.sign.in.session.was.received.from.this.browser.allow.cookies.f": {
    "ru": "Браузер не отправил сеанс входа. Разрешите cookies для этого",
    "en": "No sign-in session was received from this browser. Allow cookies for this"
  },
  "admin.address.or.open.the.panel.over.the.address.the.server.publishes.a": {
    "ru": "адреса или откройте панель по адресу, который публикует сервер, и войдите снова.",
    "en": "address, or open the panel over the address the server publishes, and sign in again."
  },
  "admin.could.not.save.the.rule.the.server.did.not.respond.try.again": {
    "ru": "Не удалось сохранить правило: сервер не ответил. Попробуйте ещё раз.",
    "en": "Could not save the rule: the server did not respond. Try again."
  },
  "admin.could.not.save.the.rule.your.sign.in.session.is.no.longer.valid.s": {
    "ru": "Не удалось сохранить правило: сеанс входа недействителен. Войдите заново.",
    "en": "Could not save the rule: your sign-in session is no longer valid. Sign in again."
  },
  "admin.could.not.save.the.rule.you.do.not.have.access.to.this.seminar": {
    "ru": "Не удалось сохранить правило: у вас нет прав на это занятие.",
    "en": "Could not save the rule: you do not have access to this class."
  },
  "admin.could.not.save.the.rule.seminar.not.found": {
    "ru": "Не удалось сохранить правило: занятие не найдено.",
    "en": "Could not save the rule: class not found."
  },
  "admin.could.not.save.the.rule.try.again": {
    "ru": "Не удалось сохранить правило. Попробуйте ещё раз.",
    "en": "Could not save the rule. Try again."
  },
  "admin.the.runtime.has.no.address.set": {
    "ru": "не задан адрес среды {p0}",
    "en": "the {p0} runtime has no address set"
  },
  "admin.no.model.key.is.set.for.this.instance": {
    "ru": "для этого инстанса не задан ключ модели",
    "en": "no model key is set for this instance"
  },
  "admin.the.instance.has.the.oracle.off": {
    "ru": "оракул отключён на уровне инстанса",
    "en": "the instance has the oracle off"
  },
  "admin.the.instance.allows.zero.questions.an.hour": {
    "ru": "на уровне инстанса разрешено ноль вопросов в час",
    "en": "the instance allows zero questions an hour"
  },
  "admin.the.instance.allows.hints.only": {
    "ru": "на уровне инстанса разрешены только подсказки",
    "en": "the instance allows hints only"
  },
  "admin.just.now": {
    "ru": "только что",
    "en": "just now"
  },
  "admin.min.ago": {
    "ru": "{p0} мин назад",
    "en": "{p0} min ago"
  },
  "admin.h.ago": {
    "ru": "{p0} ч назад",
    "en": "{p0} h ago"
  },
  "admin.yesterday": {
    "ru": "вчера",
    "en": "yesterday"
  },
  "admin.days.ago": {
    "ru": "{p0} дн. назад",
    "en": "{p0} days ago"
  },
  "admin.1.person": {
    "ru": "1 человек",
    "en": "1 person"
  },
  "admin.people": {
    "ru": "{p0} чел.",
    "en": "{p0} people"
  },
  "admin.created": {
    "ru": "создан {p0}",
    "en": "created {p0}"
  },
  "admin.started": {
    "ru": "начался {p0}",
    "en": "started {p0}"
  },
  "admin.in.the.room": {
    "ru": "{p0} в комнате · {p1}",
    "en": "{p0} in the room · {p1}"
  },
  "admin.group.seminars.on.a.course.page.and.set.their.order": {
    "ru": "Объедините занятия на странице курса и задайте их порядок.",
    "en": "Group classes on a course page and set their order."
  },
  "admin.new.course": {
    "ru": "Новый курс",
    "en": "New course"
  },
  "admin.course.name": {
    "ru": "Название курса",
    "en": "Course name"
  },
  "admin.create": {
    "ru": "Создать",
    "en": "Create"
  },
  "admin.cancel": {
    "ru": "Отмена",
    "en": "Cancel"
  },
  "admin.no.courses.yet": {
    "ru": "Курсов пока нет",
    "en": "No courses yet"
  },
  "admin.create.a.course.and.add.seminars.students.will.see.the.list.and.l": {
    "ru": "Создайте курс и добавьте занятия. Студенты увидят список и ссылки на опубликованные материалы.",
    "en": "Create a course and add classes. Students will see the list and links to published materials."
  },
  "admin.pages.without.a.room": {
    "ru": "Страницы без комнаты",
    "en": "Pages without a room"
  },
  "admin.the.seminar.was.deleted.but.its.publication.was.kept.you.can.with": {
    "ru": "После удаления занятия его публикация сохранена. Здесь можно снять её с публикации или вернуть доступ по ссылке.",
    "en": "The class was deleted but its publication was kept. You can withdraw it here or restore access by link."
  },
  "admin.withdrawn": {
    "ru": "· снята",
    "en": "· withdrawn"
  },
  "admin.open": {
    "ru": "Открыть",
    "en": "Open"
  },
  "admin.withdraw.page": {
    "ru": "Снять страницу",
    "en": "Withdraw page"
  },
  "admin.restore.page": {
    "ru": "Вернуть страницу",
    "en": "Restore page"
  },
  "admin.permanently.delete.page.p.it.cannot.be.restored.through.colloq": {
    "ru": "Удалить страницу /p/{p0} навсегда? Восстановить её через Colloq нельзя.",
    "en": "Permanently delete page /p/{p0}? It cannot be restored through Colloq."
  },
  "admin.delete.permanently": {
    "ru": "Удалить навсегда",
    "en": "Delete permanently"
  },
  "admin.copied": {
    "ru": "Скопировано",
    "en": "Copied"
  },
  "admin.copy.link": {
    "ru": "Копировать ссылку",
    "en": "Copy link"
  },
  "admin.all.courses": {
    "ru": "← Все курсы",
    "en": "← All courses"
  },
  "admin.short.course.description.optional": {
    "ru": "Краткое описание курса (необязательно)",
    "en": "Short course description (optional)"
  },
  "admin.course.description": {
    "ru": "Подпись курса",
    "en": "Course description"
  },
  "admin.save.changes": {
    "ru": "Сохранить изменения",
    "en": "Save changes"
  },
  "admin.save.address": {
    "ru": "Сохранить адрес",
    "en": "Save address"
  },
  "admin.release.previous.address": {
    "ru": "Освободить прежний адрес",
    "en": "Release previous address"
  },
  "admin.the.old.address.c": {
    "ru": "старый адрес /c/",
    "en": "the old address /c/"
  },
  "admin.also.works": {
    "ru": "тоже работает",
    "en": "also works"
  },
  "admin.the.previous.address.of.the": {
    "ru": "— прежний адрес",
    "en": "— the previous address of the"
  },
  "admin.course": {
    "ru": "курса",
    "en": "course"
  },
  "admin.page": {
    "ru": "страницы",
    "en": "page"
  },
  "admin.after.transfer.this.link.will.open.the.current.course.instead.of": {
    "ru": ". После переноса эта ссылка будет открывать текущий курс вместо прежнего.",
    "en": ". After transfer, this link will open the current course instead of the previous one."
  },
  "admin.previous.addresses": {
    "ru": "Прежние адреса",
    "en": "Previous addresses"
  },
  "admin.these.links.open.the.current.course.releasing.an.address.stops.it": {
    "ru": "Эти ссылки открывают текущий курс. Если освободить адрес, он перестанет вести сюда и его сможет занять другой курс.",
    "en": "These links open the current course. Releasing an address stops it from leading here and makes it available to another course."
  },
  "admin.release": {
    "ru": "Освободить",
    "en": "Release"
  },
  "admin.no.seminars.available.to.add": {
    "ru": "Нет доступных занятий для добавления.",
    "en": "No classes available to add."
  },
  "admin.seminar": {
    "ru": "Занятие",
    "en": "Class"
  },
  "admin.move.up": {
    "ru": "Переместить выше",
    "en": "Move up"
  },
  "admin.move.down": {
    "ru": "Переместить ниже",
    "en": "Move down"
  },
  "admin.this.course.has.no.seminars.yet": {
    "ru": "В этом курсе пока нет занятий.",
    "en": "This course has no classes yet."
  },
  "admin.deleting.the.course.removes.the.seminar.list.its.order.and.the.ad": {
    "ru": "При удалении курса будут удалены список занятий, их порядок и адрес",
    "en": "Deleting the course removes the class list, its order and the address"
  },
  "admin.seminars.and.published.pages.will.be.kept": {
    "ru": ". Занятия и опубликованные страницы сохранятся.",
    "en": ". Classes and published pages will be kept."
  },
  "admin.delete.course": {
    "ru": "Удалить курс…",
    "en": "Delete course…"
  },
  "admin.course.218": {
    "ru": "Курс",
    "en": "Course"
  },
  "admin.opening.course": {
    "ru": "Открываем курс…",
    "en": "Opening course…"
  },
  "admin.could.not.open.course": {
    "ru": "Не удалось открыть курс",
    "en": "Could not open course"
  },
  "admin.check.the.address.or.return.to.the.course.list": {
    "ru": "Проверьте адрес или вернитесь к списку курсов.",
    "en": "Check the address or return to the course list."
  },
  "admin.delete.course.224": {
    "ru": "Удалить курс «",
    "en": "Delete course “"
  },
  "admin.the.link": {
    "ru": "Ссылка",
    "en": "The link"
  },
  "admin.will.no.longer.open.the.course.the.seminar.list.and.its.order.wil": {
    "ru": "перестанет открывать курс. Список занятий и его порядок будут удалены. Занятия и их публикации сохранятся.",
    "en": "will no longer open the course. The class list and its order will be deleted. Classes and their publications will be kept."
  },
  "admin.deleting": {
    "ru": "Удаляем…",
    "en": "Deleting…"
  },
  "admin.delete.course.230": {
    "ru": "Удалить курс",
    "en": "Delete course"
  },
  "admin.release.address.c": {
    "ru": "Освободить адрес /c/",
    "en": "Release address /c/"
  },
  "admin.it.currently.leads.to.the": {
    "ru": "Сейчас он ведёт на",
    "en": "It currently leads to the"
  },
  "admin.course.234": {
    "ru": "курс",
    "en": "course"
  },
  "admin.page.235": {
    "ru": "страницу",
    "en": "page"
  },
  "admin.transferring": {
    "ru": "Переносим…",
    "en": "Transferring…"
  },
  "admin.transfer.address": {
    "ru": "Перенести адрес",
    "en": "Transfer address"
  },
  "admin.this.link.will.stop.opening.the.current.course.another.course.may": {
    "ru": "Эта ссылка перестанет открывать текущий курс. Адрес сможет занять другой курс, и тогда ссылка будет вести на него.",
    "en": "This link will stop opening the current course. Another course may take this address, and the link will then lead to that course."
  },
  "admin.releasing": {
    "ru": "Освобождаем…",
    "en": "Releasing…"
  },
  "admin.release.address": {
    "ru": "Освободить адрес",
    "en": "Release address"
  },
  "admin.could.not.complete.the.request.try.again": {
    "ru": "Не удалось выполнить запрос. Попробуйте ещё раз.",
    "en": "Could not complete the request. Try again."
  },
  "admin.another.user.changed.the.course.the.current.version.will.load.ple": {
    "ru": "Курс изменён другим пользователем. Загрузим текущую версию; повторите изменение.",
    "en": "Another user changed the course. The current version will load; please repeat your change."
  },
  "admin.could.not.copy.the.link.copy.it.manually": {
    "ru": "Не удалось скопировать ссылку. Скопируйте её вручную: {p0}",
    "en": "Could not copy the link. Copy it manually: {p0}"
  },
  "admin.address.3.64.lowercase.latin.letters.digits.or.dashes.start.and.e": {
    "ru": "Адрес: 3–64 символа, строчные латинские буквы, цифры и дефис. Первый и последний символ — буква или цифра.",
    "en": "Address: 3–64 lowercase Latin letters, digits or dashes. Start and end with a letter or digit."
  },
  "admin.enter.a.course.name": {
    "ru": "Введите название курса.",
    "en": "Enter a course name."
  },
  "admin.build.container.images.with.the.python.packages.your.seminars.nee": {
    "ru": "Собирайте образы контейнеров с пакетами Python для ваших занятий.",
    "en": "Build container images with the Python packages your classes need."
  },
  "admin.env.pythonVersion": {
    "ru": "Версия Python",
    "en": "Python version"
  },
  "admin.env.pythonHint": {
    "ru": "Соберётся из официального образа python:{version}-slim-bookworm; кнопка пишет это строкой «# colloq: python» в шапку, а про умолчание не пишет ничего.",
    "en": "Built from the official python:{version}-slim-bookworm image; the button writes a “# colloq: python” line into the header, and writes nothing for the default."
  },
  "admin.env.pythonFromParent": {
    "ru": "Версию задаёт «{parent}» — Python {version}: слой поверх готового образа интерпретатор не меняет.",
    "en": "“{parent}” decides the version — Python {version}: a layer on top of a built image does not change the interpreter."
  },
  "admin.env.pythonFromParentUnknown": {
    "ru": "Версию задаёт «{parent}»: слой поверх готового образа интерпретатор не меняет.",
    "en": "“{parent}” decides the version: a layer on top of a built image does not change the interpreter."
  },
  "admin.env.pythonNotUnderstood": {
    "ru": "Строка «{line}» версией не считается: доступны {list}. Окружение соберётся на Python {version}.",
    "en": "The line “{line}” is not a version: {list} are available. The environment will be built on Python {version}."
  },
  "admin.env.pythonConflict": {
    "ru": "«{parent}» собран на Python {version}, и версию задаёт он: сборка со строкой про другую версию откажет.",
    "en": "“{parent}” is built on Python {version} and decides the version: a build asking for another one will be refused."
  },
  "admin.env.pythonNeedsRebuild": {
    "ru": "Файл просит Python {version}, а образ собран на {built} — пересоберите",
    "en": "The file asks for Python {version}; the image was built on {built}. Rebuild it"
  },
  "admin.new.environment": {
    "ru": "Новое окружение",
    "en": "New environment"
  },
  "admin.build.failed": {
    "ru": "сборка завершилась ошибкой",
    "en": "build failed"
  },
  "admin.build.finished": {
    "ru": "сборка завершена",
    "en": "build finished"
  },
  "admin.environments.come.from.the.release.catalog.each.seminar.keeps.its": {
    "ru": "Окружения загружаются из каталога релиза. Каждое занятие сохраняет свою версию образа. Собирайте и импортируйте новые образы с помощью инструментов развёртывания. Kubernetes выделяет GPU при запуске комнаты.",
    "en": "Environments come from the release catalog. Each class keeps its image revision. Build and import new images with the deployment tools. GPU allocation is handled by Kubernetes when a room starts."
  },
  // «Скачать pip freeze» in an environment's window (web/src/components/ui/EnvironmentDetails.svelte · freeze): the
  // panel's note beside the action when the file can be read, and its reason when it cannot, which in a window with no
  // image to read is all the window says, so it speaks for the missing package list too. The action's own words are
  // shared with the competition pages' window (common.environmentFreeze*).
  "admin.env.freezeHint": {
    "ru": "Точный состав образа, на котором сейчас работают комнаты окружения: файл для pip install -r.",
    "en": "The exact packages of the image this environment’s rooms run now: a file for pip install -r."
  },
  "admin.env.freezeUnbuilt": {
    "ru": "Образа ещё нет: состав окружения и pip freeze появятся после первой сборки.",
    "en": "There is no image yet: its installed packages and pip freeze appear after the first build."
  },
  "admin.env.freezeManaged": {
    "ru": "Образ приходит из каталога релиза и закреплён по дайджесту, а Docker у этого сервера нет: ни состав, ни pip freeze здесь не прочитать. pip freeze напечатает эта команда на машине, которая может скачать образ:",
    "en": "The image comes from the release catalog, pinned by its digest, and this server has no Docker: neither its installed packages nor its pip freeze can be read here. This command prints the freeze on any machine that can pull the image:"
  },
  "admin.gpu": {
    "ru": "GPU:",
    "en": "GPU:"
  },
  "admin.slice": {
    "ru": "срез",
    "en": "slice"
  },
  "admin.slices": {
    "ru": "срезов",
    "en": "slices"
  },
  "admin.free.a.room.on.a.gpu.environment.holds.its.slice.for.as.long.as.i": {
    "ru": "свободно. Комната с GPU-окружением занимает срез, пока работает её контейнер, даже если на занятии никого нет.",
    "en": "free. A room on a GPU environment holds its slice for as long as its container lives — a class nobody is in still holds one."
  },
  "admin.no.gpu.slices.are.configured.in.kernel.gpus.seminars.using.a.gpu": {
    "ru": "В KERNEL_GPUS не настроены срезы GPU. Занятия с GPU-окружением не смогут запустить ядро, пока срез GPU не станет доступен.",
    "en": "No GPU slices are configured in KERNEL_GPUS. Classes using a GPU environment cannot start a kernel until a GPU slice is available."
  },
  "admin.env.gpuAllToSubmissions": {
    "ru": "Все видеокарты машины ({count}) отданы посылкам соревнований: занятия с GPU-окружением не запустят ядро, пока владелец не вернёт карту занятиям во вкладке «Ресурсы».",
    "en": "Every GPU on this machine ({count}) is given to competition submissions: classes on a GPU environment cannot start a kernel until the owner gives a card back to classes on the Resources tab."
  },
  "admin.env.gpuRunnersToo": {
    "ru": {
      "one": "Ещё {count} карта отдана посылкам соревнований.",
      "few": "Ещё {count} карты отданы посылкам соревнований.",
      "many": "Ещё {count} карт отдано посылкам соревнований.",
      "other": "Ещё {count} карты отданы посылкам соревнований."
    },
    "en": {
      "one": "{count} more card is given to competition submissions.",
      "other": "{count} more cards are given to competition submissions."
    }
  },
  "admin.a.room.on.this.environment.holds.a.gpu.slice.for.as.long.as.its.c": {
    "ru": "Комната с этим окружением занимает срез GPU, пока работает её контейнер",
    "en": "A room on this environment holds a GPU slice for as long as its container lives"
  },
  "admin.packages.over": {
    "ru": "{p0} пакетов поверх {p1}",
    "en": "{p0} packages over {p1}"
  },
  "admin.the.base": {
    "ru": "базового образа",
    "en": "the base"
  },
  "admin.building": {
    "ru": "Сборка",
    "en": "Building"
  },
  "admin.ready": {
    "ru": "Готово",
    "en": "Ready"
  },
  "admin.build.failed.297": {
    "ru": "Ошибка сборки",
    "en": "Build failed"
  },
  "admin.the.package.list.changed.or.the.parent.image.was.rebuilt": {
    "ru": "Список пакетов изменился или родительский образ {p0} был пересобран",
    "en": "The package list changed or the parent image {p0} was rebuilt"
  },
  "admin.the.package.list.changed.after.the.build": {
    "ru": "Список пакетов изменился после сборки",
    "en": "The package list changed after the build"
  },
  "admin.needs.rebuild": {
    "ru": "Нужна пересборка",
    "en": "Needs rebuild"
  },
  "admin.not.built": {
    "ru": "Не собрано",
    "en": "Not built"
  },
  "admin.default": {
    "ru": "По умолчанию",
    "en": "Default"
  },
  "admin.new.seminars.will.be.created.on.this.environment": {
    "ru": "Новые занятия будут создаваться с этим окружением",
    "en": "New classes will be created on this environment"
  },
  "admin.make.default": {
    "ru": "Использовать по умолчанию",
    "en": "Make default"
  },
  "admin.build": {
    "ru": "Собрать",
    "en": "Build"
  },
  "admin.actions.for": {
    "ru": "Действия для",
    "en": "Actions for"
  },
  "admin.edit.packages": {
    "ru": "Изменить пакеты",
    "en": "Edit packages"
  },
  "admin.duplicate": {
    "ru": "Дублировать",
    "en": "Duplicate"
  },
  "admin.rebuild": {
    "ru": "Пересобрать",
    "en": "Rebuild"
  },
  "admin.build.log": {
    "ru": "Журнал сборки",
    "en": "Build log"
  },
  "admin.delete": {
    "ru": "Удалить…",
    "en": "Delete…"
  },
  "admin.more": {
    "ru": "ещё",
    "en": "more"
  },
  "admin.waiting.for.build.log": {
    "ru": "Ожидание журнала сборки…",
    "en": "Waiting for build log…"
  },
  "admin.full.log": {
    "ru": "Полный журнал",
    "en": "Full log"
  },
  "admin.no.environments.yet": {
    "ru": "Окружений пока нет.",
    "en": "No environments yet."
  },
  "admin.rooms.run.on.the.base.image.numpy.pandas.matplotlib.scikit.learn": {
    "ru": "Комнаты используют базовый образ: numpy, pandas, matplotlib, scikit-learn. Создайте окружение, чтобы добавить пакеты для вашего курса.",
    "en": "Rooms run on the base image: numpy, pandas, matplotlib, scikit-learn. Make one to add your course's own packages on top."
  },
  "admin.an.environment.is.a.container.image.each.seminar.runs.in.its.own": {
    "ru": "Окружение — это образ контейнера. Каждое занятие работает в своём контейнере с выбранным для него окружением. Изменение окружения по умолчанию применяется к",
    "en": "An environment is a container image. Each class runs in its own container using the environment chosen for it. Changing the default applies to"
  },
  "admin.new": {
    "ru": "новым",
    "en": "new"
  },
  "admin.seminars.330": {
    "ru": "занятиям.",
    "en": "classes."
  },
  "admin.existing.seminars.keep.their.pinned.image.revision": {
    "ru": "Существующие занятия сохраняют закреплённую версию образа.",
    "en": "Existing classes keep their pinned image revision."
  },
  "admin.environment": {
    "ru": "Окружение {p0}",
    "en": "Environment {p0}"
  },
  "admin.close": {
    "ru": "Закрыть",
    "en": "Close"
  },
  "admin.name": {
    "ru": "Название",
    "en": "Name"
  },
  "admin.already.exists.choose.another.name.or.use.edit.packages.on.the.ex": {
    "ru": "уже существует. Выберите другое название или нажмите «Изменить пакеты» у существующего окружения.",
    "en": "already exists. Choose another name or use Edit packages on the existing environment."
  },
  "admin.use.1.32.lowercase.letters.digits.or.dashes.start.and.end.with.a": {
    "ru": "От 1 до 32 строчных латинских букв, цифр или дефисов. Первый и последний символ — буква или цифра.",
    "en": "Use 1–32 lowercase letters, digits or dashes. Start and end with a letter or digit."
  },
  "admin.packages": {
    "ru": "Пакеты",
    "en": "Packages"
  },
  "admin.use.requirements.txt.syntax.one.package.per.line.packages.are.add": {
    "ru": "Используйте синтаксис requirements.txt, один пакет на строку. Пакеты добавляются к родительскому образу.",
    "en": "Use requirements.txt syntax, one package per line. Packages are added to the parent image."
  },
  "admin.save.the.package.list.then.build.the.environment.to.install.its.p": {
    "ru": "Сохраните список пакетов, затем соберите окружение, чтобы установить их.",
    "en": "Save the package list, then build the environment to install its packages."
  },
  "admin.save": {
    "ru": "Сохранить",
    "en": "Save"
  },
  "admin.delete.350": {
    "ru": "Удалить",
    "en": "Delete"
  },
  "admin.this.deletes.the.package.list.the.built.image.remains.in.docker.a": {
    "ru": "Будет удалён список пакетов. Собранный образ останется в Docker; его можно удалить отдельно.",
    "en": "This deletes the package list. The built image remains in Docker and can be removed separately."
  },
  "admin.delete.354": {
    "ru": "Удалить",
    "en": "Delete"
  },
  "admin.make": {
    "ru": "Сделать",
    "en": "Make"
  },
  "admin.the.default": {
    "ru": "окружением по умолчанию?",
    "en": "the default?"
  },
  "admin.seminars.created.from.now.on.get": {
    "ru": "Новые занятия будут использовать",
    "en": "Classes created from now on get"
  },
  "admin.existing.seminars.keep.their.selected.environment": {
    "ru": ". Существующие занятия сохранят выбранное окружение.",
    "en": ". Existing classes keep their selected environment."
  },
  "admin.switching": {
    "ru": "Переключаем…",
    "en": "Switching…"
  },
  "admin.could.not.read.the.environments": {
    "ru": "Не удалось прочитать список окружений.",
    "en": "Could not read the environments."
  },
  "admin.log.connection.lost.reopen.build.log.to.check.the.build.status": {
    "ru": "Соединение с журналом потеряно. Откройте «Журнал сборки» снова, чтобы проверить состояние сборки.",
    "en": "Log connection lost. Reopen Build log to check the build status."
  },
  "admin.could.not.update.the.environment.try.again": {
    "ru": "Не удалось обновить окружение. Попробуйте ещё раз.",
    "en": "Could not update the environment. Try again."
  },
  "admin.could.not.read": {
    "ru": "Не удалось прочитать {p0}.",
    "en": "Could not read {p0}."
  },
  "admin.installed.on.top.of.the.base.numpy.pandas.matplotlib.scikit.learn": {
    "ru": "# Устанавливается поверх базового образа (numpy, pandas, matplotlib, scikit-learn),",
    "en": "# Installed on top of the base (numpy, pandas, matplotlib, scikit-learn),"
  },
  "admin.so.there.is.no.need.to.list.those.one.package.per.line.transforme": {
    "ru": "# поэтому их перечислять не нужно. Один пакет на строку:\n#\n# transformers>=4.44",
    "en": "# so there is no need to list those. One package per line: # # transformers>=4.44"
  },
  "admin.environment.already.exists.open.it.with.edit.packages": {
    "ru": "Окружение {p0} уже существует. Откройте его через «Изменить пакеты».",
    "en": "Environment {p0} already exists. Open it with Edit packages."
  },
  "admin.could.not.save.the.package.list.try.again": {
    "ru": "Не удалось сохранить список пакетов. Попробуйте ещё раз.",
    "en": "Could not save the package list. Try again."
  },
  "admin.back.to.seminars": {
    "ru": "К списку занятий",
    "en": "Back to classes"
  },
  "admin.creating": {
    "ru": "Создаём…",
    "en": "Creating…"
  },
  "admin.create.seminar": {
    "ru": "Создать занятие",
    "en": "Create class"
  },
  "admin.new.seminar": {
    "ru": "Новое занятие",
    "en": "New class"
  },
  "admin.choose.a.notebook.environment.and.access.rules.then.create.the.se": {
    "ru": "Выберите тетрадь, окружение и правила доступа, затем создайте занятие.",
    "en": "Choose a notebook, environment and access rules, then create the class."
  },
  "admin.basics": {
    "ru": "Основное",
    "en": "Basics"
  },
  "admin.students.see.this.name.when.they.join.the.seminar": {
    "ru": "Студенты увидят это название при входе на занятие.",
    "en": "Students see this name when they join the class."
  },
  "admin.week.7.attention": {
    "ru": "Неделя 7 — Механизм внимания",
    "en": "Week 7 — Attention"
  },
  "admin.seminar.name": {
    "ru": "Название занятия",
    "en": "Class name"
  },
  "admin.blank": {
    "ru": "Пустая тетрадь",
    "en": "Blank"
  },
  "admin.welcome": {
    "ru": "# Добро пожаловать",
    "en": "# Welcome"
  },
  "admin.start.with.a.text.cell.and.a.code.cell": {
    "ru": "Начните с текстовой ячейки и ячейки кода.",
    "en": "Start with a text cell and a code cell."
  },
  "admin.from.a.file": {
    "ru": "Из файла",
    "en": "From a file"
  },
  "admin.cells.outputs.are.dropped": {
    "ru": "ячеек · результаты не импортируются",
    "en": "cells · outputs are dropped"
  },
  "admin.choose.a.ipynb.file.outputs.are.not.imported": {
    "ru": "Выберите файл .ipynb. Результаты выполнения не импортируются.",
    "en": "Choose a .ipynb file. Outputs are not imported."
  },
  "admin.from.github": {
    "ru": "Из GitHub",
    "en": "From GitHub"
  },
  "admin.public.repositories.only": {
    "ru": "Только публичные репозитории.",
    "en": "Public repositories only."
  },
  "admin.github.link.to.a.notebook.or.a.folder": {
    "ru": "Ссылка GitHub на тетрадь или папку",
    "en": "GitHub link to a notebook or a folder"
  },
  "admin.reading.the.repository": {
    "ru": "Читаем репозиторий…",
    "en": "Reading the repository…"
  },
  "admin.cells": {
    "ru": "ячеек",
    "en": "cells"
  },
  "admin.1.file.exceeds.the.import.limit.and.will.be.skipped": {
    "ru": "1 файл превышает лимит импорта и будет пропущен:",
    "en": "1 file exceeds the import limit and will be skipped:"
  },
  "admin.files.exceed.the.import.limit.and.will.be.skipped": {
    "ru": "{p0} файлов превышают лимит импорта и будут пропущены:",
    "en": "{p0} files exceed the import limit and will be skipped:"
  },
  "admin.environment.464": {
    "ru": "Окружение",
    "en": "Environment"
  },
  "admin.the.python.environment.for.this.class.it.can.be.changed.later.in.its.settings": {
    "ru": "Окружение Python для этого занятия. Потом его можно сменить в настройках занятия, пока ядро занятия не запущено.",
    "en": "The Python environment for this class. It can be changed later in the class settings while the class's kernel is not running."
  },
  "admin.built": {
    "ru": "собрано",
    "en": "built"
  },
  "admin.python.environment": {
    "ru": "Окружение Python",
    "en": "Python environment"
  },
  "admin.or.choose": {
    "ru": "или выберите",
    "en": "or choose"
  },
  "admin.use": {
    "ru": "Использовать {p0}",
    "en": "Use {p0}"
  },
  "admin.has.not.been.built.a.room.cannot.open.on.it": {
    "ru": "Окружение {p0} не собрано — комнату нельзя открыть с ним",
    "en": "{p0} has not been built — a room cannot open on it"
  },
  "admin.not.built.483": {
    "ru": "не собрано",
    "en": "not built"
  },
  "admin.whatever.this.instance.runs": {
    "ru": "Окружение этого инстанса.",
    "en": "Whatever this instance runs."
  },
  "admin.gpu.is.not.configured": {
    "ru": "GPU не настроены.",
    "en": "GPU is not configured."
  },
  "admin.this.environment.needs.a.gpu.but.kernel.gpus.is.not.set.choose.an": {
    "ru": "Окружению нужен GPU, но KERNEL_GPUS не задана. Выберите другое окружение или попросите администратора настроить GPU.",
    "en": "This environment needs a GPU, but KERNEL_GPUS is not set. Choose another environment or ask the administrator to configure GPU access."
  },
  "admin.no.free.slices": {
    "ru": "Свободных срезов нет.",
    "en": "No free slices."
  },
  "admin.all.slices.are.held.by.containers.from.other.seminars.including.i": {
    "ru": "Все срезы заняты контейнерами других занятий, в том числе неактивных. Занятие можно создать, но для запуска ядра потребуется освободить срез.",
    "en": "All slices are held by containers from other classes, including inactive ones. You can create the class, but a slice must be freed before starting its kernel."
  },
  "admin.gpu.allToSubmissions": {
    "ru": "Все видеокарты отданы посылкам.",
    "en": "Every GPU is given to submissions."
  },
  "admin.gpu.allToSubmissionsNote": {
    "ru": "Окружению нужен GPU, а все видеокарты машины владелец отдал посылкам соревнований. Занятие можно создать, но ядро не запустится, пока владелец не вернёт карту занятиям во вкладке «Ресурсы».",
    "en": "This environment needs a GPU, but the owner gave every card on this machine to competition submissions. You can create the class, but its kernel will not start until the owner gives a card back to classes on the Resources tab."
  },
  "admin.materials": {
    "ru": "Материалы",
    "en": "Materials"
  },
  "admin.add.files.to.the.seminar.workspace.participants.can.download.them": {
    "ru": "Добавьте файлы в рабочее пространство занятия. Участники смогут скачать их; для чтения из кода нужно разрешение на выполнение кода.",
    "en": "Add files to the class workspace. Participants can download them; reading them from code requires permission to run code."
  },
  "admin.file": {
    "ru": "файл",
    "en": "file"
  },
  "admin.role": {
    "ru": "роль",
    "en": "role"
  },
  "admin.size": {
    "ru": "размер",
    "en": "size"
  },
  "admin.cells.outputs.dropped": {
    "ru": "ячеек · без результатов выполнения",
    "en": "cells · outputs dropped"
  },
  "admin.live": {
    "ru": "совместная",
    "en": "live"
  },
  "admin.attached.notebook.file": {
    "ru": "Прикреплённый файл тетради",
    "en": "Attached notebook file"
  },
  "admin.read.from.code.with.open": {
    "ru": "Чтение из кода: open(\"",
    "en": "Read from code with open(\""
  },
  "admin.notebook": {
    "ru": "тетрадь",
    "en": "notebook"
  },
  "admin.data": {
    "ru": "данные",
    "en": "data"
  },
  "admin.remove.from.the.upload.list": {
    "ru": "Убрать {p0} из списка загрузки",
    "en": "Remove {p0} from the upload list"
  },
  "admin.drop.notebooks.data.or.slides.or": {
    "ru": "Перетащите тетради, данные или слайды — или",
    "en": "Drop notebooks, data or slides — or"
  },
  "admin.browse": {
    "ru": "выберите файлы",
    "en": "browse"
  },
  "admin.up.to": {
    "ru": "До",
    "en": "Up to"
  },
  "admin.mb.each": {
    "ru": "МБ на файл.",
    "en": "MB each."
  },
  "admin.material": {
    "ru": "материал",
    "en": "material"
  },
  "admin.materials.511": {
    "ru": "материалов",
    "en": "materials"
  },
  "admin.the.room": {
    "ru": "Комната",
    "en": "The room"
  },
  "admin.choose.a.mode.and.adjust.access.rules.you.can.change.them.during": {
    "ru": "Выберите режим и настройте правила доступа. Их можно менять во время занятия.",
    "en": "Choose a mode and adjust access rules. You can change them during the class."
  },
  "admin.you.can.change.the.mode.on.the.seminar.page": {
    "ru": "Режим можно изменить на странице занятия.",
    "en": "You can change the mode on the class page."
  },
  "admin.unavailable.controls": {
    "ru": "Недоступные настройки",
    "en": "Unavailable controls"
  },
  "admin.current.limitations": {
    "ru": "Текущие ограничения",
    "en": "Current limitations"
  },
  "admin.teacher.controls": {
    "ru": "Действия преподавателя",
    "en": "Teacher controls"
  },
  "admin.interrupting.a.cell.somebody.else.started.renaming.the.seminar.re": {
    "ru": "Остановка ячейки, запущенной другим участником · переименование занятия · восстановление старой версии и создание чекпоинта · удаление файлов из панели файлов · закрытие доступа участнику через панель «Люди», которое также удаляет его из комнаты.",
    "en": "Interrupting a cell somebody else started · renaming the class · restoring an old version and marking a checkpoint · deleting files from the file panel · closing somebody's access from the People panel, which also takes them out of the room."
  },
  "admin.choose.oracle.access.for.this.seminar.within.the.server.s.allowed": {
    "ru": "Выберите доступ к оракулу для занятия в пределах режима, разрешённого сервером.",
    "en": "Choose oracle access for this class within the server’s allowed mode."
  },
  "admin.the.server.allows.up.to.mode": {
    "ru": "Сервер разрешает режим до {p0}",
    "en": "The server allows up to {p0} mode"
  },
  "admin.above.what.the.instance.allows": {
    "ru": "выше ограничения инстанса ({p0})",
    "en": "above what the instance allows ({p0})"
  },
  "admin.the.server.s.mode.limits.this.seminar.you.can.further.restrict.th": {
    "ru": "Режим сервера ограничивает это занятие. Здесь можно дополнительно ограничить оракула.",
    "en": "The server’s mode limits this class. You can further restrict the oracle here."
  },
  "admin.the.oracle.is.unavailable": {
    "ru": "Оракул недоступен: {p0}.",
    "en": "The oracle is unavailable: {p0}."
  },
  "admin.server.limit": {
    "ru": "Ограничение сервера: {p0}.",
    "en": "Server limit: {p0}."
  },
  "admin.choose.a.ipynb.notebook.has.a.different.extension": {
    "ru": "Выберите тетрадь .ipynb. У файла {p0} другое расширение.",
    "en": "Choose a .ipynb notebook. {p0} has a different extension."
  },
  "admin.this.notebook.has.no.cells.choose.a.notebook.with.at.least.one.ce": {
    "ru": "В этой тетради нет ячеек. Выберите тетрадь хотя бы с одной ячейкой.",
    "en": "This notebook has no cells. Choose a notebook with at least one cell."
  },
  "admin.could.not.read.this.notebook.check.that.it.is.a.valid.ipynb.file": {
    "ru": "Не удалось прочитать тетрадь. Убедитесь, что это корректный файл .ipynb.",
    "en": "Could not read this notebook. Check that it is a valid .ipynb file."
  },
  "admin.exceed.the.mb.upload.limit.and.were.not.added": {
    "ru": "превышают лимит загрузки {p0} МБ и не были добавлены.",
    "en": "exceed the {p0} MB upload limit and were not added. "
  },
  "admin.choose.smaller.files.or.ask.the.server.administrator.to.increase": {
    "ru": "Выберите файлы поменьше или попросите администратора увеличить MAX_UPLOAD_MB.",
    "en": "Choose smaller files or ask the server administrator to increase MAX_UPLOAD_MB."
  },
  "admin.standard": {
    "ru": "Обычный",
    "en": "Standard"
  },
  "admin.participants.edit.the.notebook.together.run.cells.and.add.files": {
    "ru": "Участники вместе редактируют тетрадь, запускают ячейки и добавляют файлы.",
    "en": "Participants edit the notebook together, run cells and add files."
  },
  "admin.oracle.access.depends.on.its.settings": {
    "ru": "Доступ к оракулу зависит от его настроек.",
    "en": "Oracle access depends on its settings."
  },
  "admin.everyone.can.edit.and.run": {
    "ru": "редактирование и запуск — всем",
    "en": "everyone can edit and run"
  },
  "admin.everyone.can.add.files": {
    "ru": "добавление файлов — всем",
    "en": "everyone can add files"
  },
  "admin.lecture": {
    "ru": "Лекция",
    "en": "Lecture"
  },
  "admin.the.teacher.edits.the.notebook.and.runs.code.students.read.the.no": {
    "ru": "Преподаватель редактирует тетрадь и запускает код. Студенты читают тетрадь;",
    "en": "The teacher edits the notebook and runs code. Students read the notebook;"
  },
  "admin.the.teacher.can.open.individual.cells.for.them.to.work.on": {
    "ru": "преподаватель может открыть отдельные ячейки для работы.",
    "en": "the teacher can open individual cells for them to work on."
  },
  "admin.only.the.teacher.can.edit.and.run": {
    "ru": "редактирование и запуск — преподавателю",
    "en": "only the teacher can edit and run"
  },
  "admin.individual.cells.can.be.opened.to.students": {
    "ru": "отдельные ячейки можно открыть студентам",
    "en": "individual cells can be opened to students"
  },
  "admin.council": {
    "ru": "Консилиум",
    "en": "Council"
  },
  "admin.each.student.writes.a.separate.solution.in.the.open.cell.the.teac": {
    "ru": "В открытой ячейке каждый студент пишет отдельное решение. Преподаватель",
    "en": "Each student writes a separate solution in the open cell. The teacher"
  },
  "admin.reviews.attempts.shares.selected.ones.with.the.class.and.discusse": {
    "ru": "просматривает попытки, показывает выбранные классу и обсуждает их с оракулом.",
    "en": "reviews attempts, shares selected ones with the class and discusses them with the oracle."
  },
  "admin.the.teacher.controls.the.session": {
    "ru": "управление занятием — преподавателю",
    "en": "the teacher controls the session"
  },
  "admin.a.separate.attempt.for.every.student": {
    "ru": "отдельная попытка для каждого студента",
    "en": "a separate attempt for every student"
  },
  "admin.could.not.read.that.link": {
    "ru": "Не удалось прочитать ссылку",
    "en": "Could not read that link"
  },
  "admin.the.seminar.was.created.but": {
    "ru": "Занятие создано, но {p0}",
    "en": "The class was created, but {p0} "
  },
  "admin.one.file": {
    "ru": "один файл",
    "en": "one file"
  },
  "admin.files": {
    "ru": "файлы ({p0})",
    "en": "{p0} files"
  },
  "admin.did.not.upload.add.them.from.the.room": {
    "ru": "не загрузились: {p0}. Добавьте их из комнаты.",
    "en": "did not upload: {p0}. Add them from the room."
  },
  "admin.could.not.create.the.seminar": {
    "ru": "Не удалось создать занятие",
    "en": "Could not create the class"
  },
  "admin.as.set.for.the.instance": {
    "ru": "Как настроено для инстанса",
    "en": "As set for the instance"
  },
  "admin.use.the.server.default": {
    "ru": "использовать режим сервера по умолчанию",
    "en": "use the server default"
  },
  "admin.off": {
    "ru": "Выключен",
    "en": "Off"
  },
  "admin.disable.the.oracle.for.this.seminar": {
    "ru": "отключить оракула для этого занятия",
    "en": "disable the oracle for this class"
  },
  "admin.hints.only": {
    "ru": "Только подсказки",
    "en": "Hints only"
  },
  "admin.instructed.to.give.hints": {
    "ru": "получает инструкцию давать подсказки",
    "en": "instructed to give hints"
  },
  "admin.full.answers": {
    "ru": "Полные ответы",
    "en": "Full answers"
  },
  "admin.explains.and.writes.code": {
    "ru": "объясняет и пишет код",
    "en": "explains and writes code"
  },
  "admin.hide.notebook.cells": {
    "ru": "Скрыть ячейки тетради",
    "en": "Hide notebook cells"
  },
  "admin.participants.receive.the.whole.notebook": {
    "ru": "участники получают всю тетрадь",
    "en": "participants receive the whole notebook"
  },
  "admin.hide.terminal.history": {
    "ru": "Скрыть историю терминала",
    "en": "Hide terminal history"
  },
  "admin.participants.receive.the.terminal.history": {
    "ru": "участники получают историю терминала",
    "en": "participants receive the terminal history"
  },
  "admin.edit.your.own.answer.but.not.your.neighbour.s": {
    "ru": "Редактировать свой ответ, но не ответ соседа",
    "en": "Edit your own answer but not your neighbour's"
  },
  "admin.editing.access.applies.to.the.shared.cell": {
    "ru": "доступ к редактированию действует на общую ячейку",
    "en": "editing access applies to the shared cell"
  },
  "admin.keep.one.student.s.oracle.question.private": {
    "ru": "Скрыть вопрос студента к оракулу от остальных",
    "en": "Keep one student’s oracle question private"
  },
  "admin.questions.are.visible.to.the.room": {
    "ru": "вопросы видны всей комнате",
    "en": "questions are visible to the room"
  },
  "admin.a.model.for.this.room.only": {
    "ru": "Модель только для этой комнаты",
    "en": "A model for this room only"
  },
  "admin.the.model.is.configured.for.the.server": {
    "ru": "модель настраивается для всего сервера",
    "en": "the model is configured for the server"
  },
  "admin.students.can.edit.code.the.teacher.runs": {
    "ru": "Студенты могут менять код, который запускает преподаватель.",
    "en": "Students can edit code the teacher runs."
  },
  "admin.code.is.read.when.execution.starts.a.student.with.editing.access": {
    "ru": "Код считывается в момент запуска. Студент с доступом к редактированию может изменить ячейку в очереди",
    "en": "Code is read when execution starts. A student with editing access can change a queued"
  },
  "admin.cell.before.the.teacher.s.run.begins": {
    "ru": "до того, как начнётся её выполнение преподавателем.",
    "en": "cell before the teacher’s run begins."
  },
  "admin.running.code.also.gives.access.to.files": {
    "ru": "Запуск кода также даёт доступ к файлам.",
    "en": "Running code also gives access to files."
  },
  "admin.the.container.has.access.to.this.room.s.files": {
    "ru": "Контейнер имеет доступ к файлам этой комнаты.",
    "en": "The container has access to this room’s files."
  },
  "admin.anyone.allowed.to.run.code.can.list.read.and.delete.those.files.r": {
    "ru": "Любой участник, которому разрешён запуск кода, может просматривать, читать и удалять эти файлы независимо от",
    "en": "Anyone allowed to run code can list, read and delete those files, regardless of the"
  },
  "admin.file.panel.permissions": {
    "ru": "разрешений панели файлов.",
    "en": "file panel permissions."
  },
  "admin.suggests": {
    "ru": "предлагает",
    "en": "suggests"
  },
  "admin.use.it": {
    "ru": "Использовать",
    "en": "Use it"
  },
  "admin.keep.mine": {
    "ru": "Оставить моё",
    "en": "Keep mine"
  },
  "admin.saved": {
    "ru": "Сохранено",
    "en": "Saved"
  },
  "admin.unsaved": {
    "ru": "Не сохранено",
    "en": "Unsaved"
  },
  "admin.discard": {
    "ru": "Отменить изменения",
    "en": "Discard"
  },
  "admin.saving": {
    "ru": "Сохраняем…",
    "en": "Saving…"
  },
  "admin.configure.the.provider.model.and.limits.for.all.seminars": {
    "ru": "Настройте провайдера, модель и ограничения для всех занятий.",
    "en": "Configure the provider, model and limits for all classes."
  },
  "admin.could.not.load.the.settings.try.again.to.view.the.server.configur": {
    "ru": "Не удалось загрузить настройки. Попробуйте снова, чтобы увидеть конфигурацию сервера.",
    "en": "Could not load the settings. Try again to view the server configuration."
  },
  "admin.try.again": {
    "ru": "Повторить",
    "en": "Try again"
  },
  "admin.read.only": {
    "ru": "Только чтение.",
    "en": "Read-only."
  },
  "admin.only.an.owner.can.change.these.settings.contact.an.owner.to.updat": {
    "ru": "Эти настройки может менять только владелец. Обратитесь к нему, чтобы изменить провайдера, модель или ограничения.",
    "en": "Only an owner can change these settings. Contact an owner to update the provider, model or limits."
  },
  "admin.provider": {
    "ru": "Провайдер",
    "en": "Provider"
  },
  "admin.connect.an.openai.compatible.api.questions.and.notebook.context.a": {
    "ru": "Подключите API, совместимый с OpenAI. Вопросы и контекст тетради отправляются настроенному провайдеру.",
    "en": "Connect an OpenAI-compatible API. Questions and notebook context are sent to the configured provider."
  },
  "admin.base.url": {
    "ru": "Базовый URL",
    "en": "Base URL"
  },
  "admin.model": {
    "ru": "Модель",
    "en": "Model"
  },
  "admin.api.key": {
    "ru": "Ключ API",
    "en": "API key"
  },
  "admin.the.stored.key.will.be.removed.when.you.save": {
    "ru": "Сохранённый ключ будет удалён при сохранении настроек",
    "en": "The stored key will be removed when you save"
  },
  "admin.keep.it": {
    "ru": "Оставить ключ",
    "en": "Keep it"
  },
  "admin.no.key.set": {
    "ru": "Ключ не задан",
    "en": "No key set"
  },
  "admin.replace": {
    "ru": "Заменить",
    "en": "Replace"
  },
  "admin.add.a.key": {
    "ru": "Добавить ключ",
    "en": "Add a key"
  },
  "admin.remove": {
    "ru": "Убрать",
    "en": "Remove"
  },
  "admin.save.changes.and.send.a.test.request": {
    "ru": "Сохранить изменения и отправить тестовый запрос",
    "en": "Save changes and send a test request"
  },
  "admin.send.a.test.request.using.saved.settings": {
    "ru": "Отправить тестовый запрос с сохранёнными настройками",
    "en": "Send a test request using saved settings"
  },
  "admin.testing": {
    "ru": "Проверяем…",
    "en": "Testing…"
  },
  "admin.save.test": {
    "ru": "Сохранить и проверить",
    "en": "Save & test"
  },
  "admin.test.connection": {
    "ru": "Проверить соединение",
    "en": "Test connection"
  },
  "admin.the.new.key.is.stored.when.you.save.leaving.it.empty.changes.noth": {
    "ru": "Новый ключ сохраняется вместе с настройками. Пустое поле ничего не меняет —",
    "en": "The new key is stored when you save. Leaving it empty changes nothing —"
  },
  "admin.cancel.681": {
    "ru": "отмените ввод,",
    "en": "cancel"
  },
  "admin.to.keep.the.one.already.there": {
    "ru": "чтобы сохранить прежний ключ.",
    "en": "to keep the one already there."
  },
  "admin.the.server.will.use": {
    "ru": "Сервер будет использовать",
    "en": "The server will use"
  },
  "admin.if.it.is.set.providers.that.require.a.key.will.be.unavailable.wit": {
    "ru": ", если переменная задана. Провайдеры, которым нужен ключ, будут недоступны без него.",
    "en": "if it is set. Providers that require a key will be unavailable without one."
  },
  "admin.this.key.comes.from": {
    "ru": "Этот ключ получен из",
    "en": "This key comes from"
  },
  "admin.in.the.server.environment.a.key.saved.here.overrides.it.for.this": {
    "ru": "в окружении сервера. Сохранённый здесь ключ заменяет его для этого инстанса; удалите его, чтобы снова использовать ключ из окружения.",
    "en": "in the server environment. A key saved here overrides it for this instance; remove that one and the environment takes over again."
  },
  "admin.the.key.is.stored.on.the.server.and.masked.in.the.browser.the.ser": {
    "ru": "Ключ хранится на сервере и скрыт маской в браузере. Сервер использует его для запросов к провайдеру.",
    "en": "The key is stored on the server and masked in the browser. The server uses it for requests to the provider."
  },
  "admin.no.key.is.set.paste.one.here.or.point.the.base.url.at.a.local.run": {
    "ru": "Ключ не задан. Вставьте его здесь или укажите базовый URL локальной среды (Ollama, vLLM), которой не нужен ключ.",
    "en": "No key is set. Paste one here, or point the base URL at a local runtime (Ollama, vLLM) that does not ask for one."
  },
  "admin.saves.all.changes.on.this.page.before.sending.a.test.request": {
    "ru": "сохраняет все изменения на этой странице перед отправкой тестового запроса.",
    "en": "saves all changes on this page before sending a test request."
  },
  "admin.from.before.the.settings.changed": {
    "ru": "— получено до изменения настроек.",
    "en": "— from before the settings changed."
  },
  "admin.default.mode.and.limit": {
    "ru": "Режим по умолчанию и ограничение",
    "en": "Default mode and limit"
  },
  "admin.applies.to.all.seminars.each.seminar.can.further.restrict.the.ora": {
    "ru": "Применяется ко всем занятиям. Каждое занятие может дополнительно ограничить оракула подсказками или отключить его.",
    "en": "Applies to all classes. Each class can further restrict the oracle to hints or turn it off."
  },
  "admin.request.shape": {
    "ru": "Что уезжает модели",
    "en": "What goes to the model"
  },
  "admin.request.shape.note": {
    "ru": "Касается каждого запроса к провайдеру: и вопросов из комнаты, и оракула консилиума.",
    "en": "Applies to every request to the provider: questions from the room and the council oracle alike."
  },
  "admin.effort.instant": {
    "ru": "Без рассуждений вслух, короткий ответ",
    "en": "No thinking out loud, short answer"
  },
  "admin.effort.normal": {
    "ru": "Как решит сама модель — в запрос ничего не добавляется",
    "en": "Whatever the model does by default — nothing is added to the request"
  },
  "admin.effort.deep": {
    "ru": "Думать дольше; ответ дороже и медленнее",
    "en": "Think longer; slower and more expensive"
  },
  "admin.house.rules": {
    "ru": "Правила курса",
    "en": "House rules"
  },
  "admin.add.instructions.about.the.course.and.expected.answers.model.resp": {
    "ru": "Добавьте инструкции о курсе и ожидаемых ответах. Модель может следовать не всем инструкциям.",
    "en": "Add instructions about the course and expected answers. Model responses may not follow every instruction."
  },
  "admin.second.year.students.have.not.covered.autograd.explain.how.to.cal": {
    "ru": "Студенты второго курса ещё не проходили autograd. Объясняйте, как вычислять градиенты вручную.",
    "en": "Second-year students have not covered autograd. Explain how to calculate gradients by hand."
  },
  "admin.characters": {
    "ru": "символов",
    "en": "characters"
  },
  "admin.usage.limits": {
    "ru": "Ограничения использования",
    "en": "Usage limits"
  },
  "admin.limit.student.questions.and.request.size.teachers.are.exempt.from": {
    "ru": "Ограничьте число вопросов студентов и размер запросов. На преподавателей не действуют почасовой лимит и интервал, кроме случая, когда почасовой лимит равен нулю.",
    "en": "Limit student questions and request size. Teachers are exempt from the hourly and interval limits, except when the hourly limit is zero."
  },
  "admin.questions.per.student": {
    "ru": "Вопросов на студента",
    "en": "Questions per student"
  },
  "admin.per.hour": {
    "ru": "в час",
    "en": "per hour"
  },
  "admin.zero.switches.the.oracle.off.in.every.seminar": {
    "ru": "Ноль отключает оракула на всех занятиях.",
    "en": "Zero switches the oracle off in every class."
  },
  "admin.zero.switches.it.off": {
    "ru": ". Ноль отключает оракула.",
    "en": ". Zero switches it off."
  },
  "admin.between.questions": {
    "ru": "Между вопросами",
    "en": "Between questions"
  },
  "admin.seconds": {
    "ru": "секунд",
    "en": "seconds"
  },
  "admin.no.minimum.interval.between.questions": {
    "ru": "Минимальный интервал между вопросами не задан.",
    "en": "No minimum interval between questions."
  },
  "admin.a.student.waits.this.long.between.questions.the.teacher.does.not": {
    "ru": "Студент ждёт столько времени между вопросами. Преподавателю ждать не нужно.",
    "en": "A student waits this long between questions. The teacher does not."
  },
  "admin.notebook.context": {
    "ru": "Контекст тетради",
    "en": "Notebook context"
  },
  "admin.characters.of.notebook.context.may.be.included.with.a.question": {
    "ru": "символов контекста тетради может быть включено в вопрос.",
    "en": "characters of notebook context may be included with a question."
  },
  "admin.maximum.file.upload": {
    "ru": "Максимальный размер файла",
    "en": "Maximum file upload"
  },
  "admin.mb": {
    "ru": "{p0} МБ",
    "en": "{p0} MB"
  },
  "admin.in.the.server.environment.read.at.boot.change.it.in": {
    "ru": "в окружении сервера, если владелец не сохранил предел в ресурсах сервера: тот действует сразу. Переменную меняют в",
    "en": "in the server environment, unless the owner saved a limit in the instance resources, which applies at once. Change the variable in"
  },
  "admin.and.restart": {
    "ru": "и перезапустите сервер.",
    "en": "and restart."
  },
  "admin.usage": {
    "ru": "Использование",
    "en": "Usage"
  },
  "admin.request.counts.recorded.by.this.server.token.counts.depend.on.wha": {
    "ru": "Число запросов, записанное этим сервером. Число токенов зависит от данных, которые сообщает провайдер.",
    "en": "Request counts recorded by this server. Token counts depend on what the provider reports."
  },
  "admin.questions.asked": {
    "ru": "задано вопросов",
    "en": "questions asked"
  },
  "admin.tokens": {
    "ru": "токенов",
    "en": "tokens"
  },
  "admin.tokens.not.reported.by.this.endpoint": {
    "ru": "токены — этот API не сообщает их число",
    "en": "tokens — not reported by this endpoint"
  },
  "admin.seminars.with.questions": {
    "ru": "занятий с вопросами",
    "en": "classes with questions"
  },
  "admin.no.questions.recorded.in.this.period.the.breakdown.appears.after": {
    "ru": "За этот период вопросов не было. Разбивка появится после первого запроса.",
    "en": "No questions recorded in this period. The breakdown appears after the first request."
  },
  "admin.counted.since": {
    "ru": "Учёт с",
    "en": "Counted since"
  },
  "admin.oracle.disabled": {
    "ru": "Оракул отключён",
    "en": "Oracle disabled"
  },
  "admin.instructed.to.give.hints.761": {
    "ru": "Получает инструкцию давать подсказки",
    "en": "Instructed to give hints"
  },
  "admin.explains.and.writes.code.764": {
    "ru": "Объясняет и пишет код",
    "en": "Explains and writes code"
  },
  "admin.questions": {
    "ru": "Вопросы",
    "en": "Questions"
  },
  "admin.file.tasks": {
    "ru": "Задачи с файлами",
    "en": "File tasks"
  },
  "admin.explain": {
    "ru": "Объяснить",
    "en": "Explain"
  },
  "admin.fix.my.error": {
    "ru": "Исправить мою ошибку",
    "en": "Fix my error"
  },
  "admin.debug": {
    "ru": "Отладить",
    "en": "Debug"
  },
  "admin.improve": {
    "ru": "Улучшить",
    "en": "Improve"
  },
  "admin.hint": {
    "ru": "Подсказка",
    "en": "Hint"
  },
  "admin.m": {
    "ru": "{p0} млн",
    "en": "{p0}M"
  },
  "admin.k": {
    "ru": "{p0} тыс.",
    "en": "{p0}k"
  },
  "admin.not.tested": {
    "ru": "Не проверено",
    "en": "Not tested"
  },
  "admin.not.connected": {
    "ru": "Нет соединения",
    "en": "Not connected"
  },
  "admin.connected": {
    "ru": "Подключено",
    "en": "Connected"
  },
  "admin.connected.ms": {
    "ru": "Подключено · {p0} мс",
    "en": "Connected · {p0} ms"
  },
  "admin.the.server.did.not.answer": {
    "ru": "Сервер не ответил.",
    "en": "The server did not answer."
  },
  "admin.these.links.open.the.current.publication.releasing.an.address.sto": {
    "ru": "Эти ссылки открывают текущую публикацию. Если освободить адрес, он перестанет вести сюда и его сможет занять другая публикация.",
    "en": "These links open the current publication. Releasing an address stops it from leading here and makes it available to another publication."
  },
  "admin.change.address": {
    "ru": "Изменить адрес",
    "en": "Change address"
  },
  "admin.set.address": {
    "ru": "Задать адрес",
    "en": "Set address"
  },
  "admin.the.old.address.p": {
    "ru": "старый адрес /p/",
    "en": "the old address /p/"
  },
  "admin.the.previous.address.of.the.page": {
    "ru": "— прежний адрес страницы",
    "en": "— the previous address of the page"
  },
  "admin.after.transfer.this.link.will.open.the.current.publication.instea": {
    "ru": ". После переноса эта ссылка будет открывать текущую публикацию вместо прежней.",
    "en": ". After transfer, this link will open the current publication instead of the previous one."
  },
  "admin.moment": {
    "ru": "момент",
    "en": "moment"
  },
  "admin.moments": {
    "ru": "момента",
    "en": "moments"
  },
  "admin.moments.819": {
    "ru": "моментов",
    "en": "moments"
  },
  "admin.skipped": {
    "ru": "пропущен",
    "en": "skipped"
  },
  "admin.skipped.821": {
    "ru": "пропущены",
    "en": "skipped"
  },
  "admin.skipped.822": {
    "ru": "пропущены",
    "en": "skipped"
  },
  "admin.release.address.p": {
    "ru": "Освободить адрес /p/",
    "en": "Release address /p/"
  },
  "admin.it.currently.leads.to.the.page": {
    "ru": "Сейчас он ведёт на страницу",
    "en": "It currently leads to the page"
  },
  "admin.this.link.will.stop.opening.the.current.publication.another.publi": {
    "ru": "Эта ссылка перестанет открывать текущую публикацию. Адрес сможет занять другая публикация, и тогда ссылка будет вести на неё.",
    "en": "This link will stop opening the current publication. Another publication may take this address, and the link will then lead to that publication."
  },
  "admin.could.not.save.the.address.try.again": {
    "ru": "Не удалось сохранить адрес. Попробуйте ещё раз.",
    "en": "Could not save the address. Try again."
  },
  "admin.could.not.release.the.previous.address.try.again": {
    "ru": "Не удалось освободить прежний адрес. Попробуйте ещё раз.",
    "en": "Could not release the previous address. Try again."
  },
  "admin.search.seminars": {
    "ru": "Поиск занятий…",
    "en": "Search classes…"
  },
  "admin.search.seminars.by.name": {
    "ru": "Найти занятия по названию",
    "en": "Search classes by name"
  },
  "admin.active": {
    "ru": "активных ·",
    "en": "active ·"
  },
  "admin.archived": {
    "ru": "в архиве",
    "en": "archived"
  },
  "admin.archived.903": {
    "ru": "Архив",
    "en": "Archived"
  },
  "admin.running.now": {
    "ru": "Сейчас идут",
    "en": "Running now"
  },
  "admin.created.906": {
    "ru": "Создан",
    "en": "Created"
  },
  "admin.copy": {
    "ru": "Копировать",
    "en": "Copy"
  },
  "admin.could.not.load.seminars": {
    "ru": "Не удалось загрузить занятия:",
    "en": "Could not load classes:"
  },
  "admin.environment.919": {
    "ru": "Окружение",
    "en": "Environment"
  },
  "admin.date": {
    "ru": "Дата",
    "en": "Date"
  },
  "admin.joined": {
    "ru": "Входили",
    "en": "Joined"
  },
  "admin.status": {
    "ru": "Статус",
    "en": "Status"
  },
  "admin.actions": {
    "ru": "Действия",
    "en": "Actions"
  },
  "admin.importing": {
    "ru": "Импортируем…",
    "en": "Importing…"
  },
  "admin.import": {
    "ru": "Импортировать",
    "en": "Import"
  },
  "admin.name.filled.in.from.the.link": {
    "ru": "Название — заполнится по ссылке",
    "en": "Name — filled in from the link"
  },
  "admin.default.937": {
    "ru": "— по умолчанию",
    "en": "— default"
  },
  "admin.not.built.939": {
    "ru": "— не собрано",
    "en": "— not built"
  },
  "admin.outputs.not.imported": {
    "ru": "результаты не импортируются",
    "en": "outputs not imported"
  },
  "admin.computer.vision.seminar.25.08": {
    "ru": "Семинар по компьютерному зрению — 25.08",
    "en": "Computer Vision Seminar — 25.08"
  },
  "admin.name.of.the.new.seminar": {
    "ru": "Название нового занятия",
    "en": "Name of the new class"
  },
  "admin.python.environment.for.the.new.seminar": {
    "ru": "Окружение Python для нового занятия",
    "en": "Python environment for the new class"
  },
  "admin.rename": {
    "ru": "Переименовать",
    "en": "Rename"
  },
  "admin.link.not.shared.yet": {
    "ru": "ссылка ещё не передана",
    "en": "link not shared yet"
  },
  "admin.by": {
    "ru": "автор:",
    "en": "by"
  },
  "admin.page.taken.down": {
    "ru": "· страница снята с публикации",
    "en": "· page taken down"
  },
  "admin.selected.environment": {
    "ru": "Выбранное окружение:",
    "en": "Selected environment:"
  },
  "admin.no.environment.recorded.for.this.seminar": {
    "ru": "Окружение этого занятия не записано",
    "en": "No environment recorded for this class"
  },
  "admin.joined.in.total": {
    "ru": "всего входили",
    "en": "joined in total"
  },
  "admin.class.ended": {
    "ru": "Занятие завершено",
    "en": "Class ended"
  },
  "admin.student.editing.and.execution.are.disabled": {
    "ru": "— редактирование и выполнение кода студентами отключены",
    "en": "— student editing and execution are disabled"
  },
  "admin.in.the.room.right.now": {
    "ru": "сейчас в комнате",
    "en": "in the room right now"
  },
  "admin.finished": {
    "ru": "Завершён",
    "en": "Finished"
  },
  "admin.live.990": {
    "ru": "Идёт",
    "en": "Live"
  },
  "admin.draft": {
    "ru": "Черновик",
    "en": "Draft"
  },
  "admin.empty": {
    "ru": "Пусто",
    "en": "Empty"
  },
  "admin.open.seminar": {
    "ru": "Открыть занятие",
    "en": "Open class"
  },
  "admin.rules": {
    "ru": "Правила…",
    "en": "Rules…"
  },
  "admin.reopen.the.class": {
    "ru": "Продолжить занятие",
    "en": "Reopen the class"
  },
  "admin.end.the.class": {
    "ru": "Завершить занятие",
    "en": "End the class"
  },
  "admin.copy.public.link": {
    "ru": "Копировать ссылку на публикацию",
    "en": "Copy public link"
  },
  "admin.take.the.page.down": {
    "ru": "Снять страницу с публикации",
    "en": "Take the page down"
  },
  "admin.put.the.page.back": {
    "ru": "Вернуть страницу",
    "en": "Put the page back"
  },
  "admin.move.back.to.the.list": {
    "ru": "Вернуть в список",
    "en": "Move back to the list"
  },
  "admin.archive": {
    "ru": "В архив",
    "en": "Archive"
  },
  "admin.loading.seminars": {
    "ru": "Загружаем занятия…",
    "en": "Loading classes…"
  },
  "admin.loading.courses": {
    "ru": "Загружаем курсы…",
    "en": "Loading courses…"
  },
  "admin.loading.environments": {
    "ru": "Загружаем окружения…",
    "en": "Loading environments…"
  },
  "admin.loading.teachers": {
    "ru": "Загружаем преподавателей…",
    "en": "Loading the teachers…"
  },
  "admin.loading.oracle": {
    "ru": "Загружаем настройки оракула…",
    "en": "Loading the oracle settings…"
  },
  "admin.loading.usage": {
    "ru": "Считаем вопросы…",
    "en": "Counting the questions…"
  },
  "admin.no.seminars.match": {
    "ru": "Нет занятий по запросу «",
    "en": "No classes match “"
  },
  "admin.show.all": {
    "ru": "Показать все",
    "en": "Show all"
  },
  "admin.no.seminars.yet": {
    "ru": "Занятий пока нет.",
    "en": "No classes yet."
  },
  "admin.create.a.seminar.and.share.its.link.with.your.students": {
    "ru": "Создайте занятие и поделитесь ссылкой со студентами.",
    "en": "Create a class and share its link with your students."
  },
  "admin.showing": {
    "ru": "Показано",
    "en": "Showing"
  },
  "admin.of": {
    "ru": "из",
    "en": "of"
  },
  "admin.total": {
    "ru": "всего",
    "en": "total"
  },
  "admin.participant.permissions": {
    "ru": "права участников",
    "en": "participant permissions"
  },
  "admin.in.the.room.1023": {
    "ru": "В комнате",
    "en": "In the room"
  },
  "admin.person": {
    "ru": "человек",
    "en": "person"
  },
  "admin.people.1025": {
    "ru": "человека",
    "en": "people"
  },
  "admin.created.by": {
    "ru": ". Создатель:",
    "en": ". Created by:"
  },
  "admin.rule.changes.apply.immediately": {
    "ru": ". Изменения правил применяются сразу.",
    "en": ". Rule changes apply immediately."
  },
  "admin.changes.apply.immediately.participants.do.not.need.to.sign.in.aga": {
    "ru": "Изменения применяются сразу. Участникам не нужно входить заново.",
    "en": "Changes apply immediately. Participants do not need to sign in again."
  },
  "admin.the.class.has.ended.the.selected.student.permissions.will.take.ef": {
    "ru": "Занятие закончено. Выбранные права студентов начнут действовать, когда преподаватель продолжит занятие.",
    "en": "The class has ended. The selected student permissions will take effect when the teacher reopens the class."
  },
  "admin.done": {
    "ru": "Готово",
    "en": "Done"
  },
  "admin.delete.1035": {
    "ru": "Удалить «",
    "en": "Delete “"
  },
  "admin.this.deletes.the.notebook": {
    "ru": "Будут удалены тетрадь (",
    "en": "This deletes the notebook ("
  },
  "admin.and": {
    "ru": ") и",
    "en": ") and"
  },
  "admin.in.its.workspace": {
    "ru": "в её рабочем пространстве.",
    "en": "in its workspace."
  },
  "admin.you.cannot.restore.the.seminar.through.colloq.after.deletion": {
    "ru": "После удаления занятие нельзя восстановить через Colloq.",
    "en": "You cannot restore the class through Colloq after deletion."
  },
  "admin.delete.the.public.page.as.well": {
    "ru": "Также удалить опубликованную страницу —",
    "en": "Delete the public page as well —"
  },
  "admin.the.link.the.class.was.given.stops.opening": {
    "ru": "Ссылка, переданная студентам, перестанет открываться.",
    "en": "The link the class was given stops opening."
  },
  "admin.the.publication.is.retained.with.its.current.visibility": {
    "ru": "Публикация сохранится с текущими настройками видимости.",
    "en": "The publication is retained with its current visibility."
  },
  "admin.someone.is.in.the.room.right.now": {
    "ru": "Сейчас в комнате есть участник",
    "en": "Someone is in the room right now"
  },
  "admin.people.are.in.the.room.right.now": {
    "ru": "Сейчас в комнате {p0} чел.",
    "en": "{p0} people are in the room right now"
  },
  "admin.deleting.the.seminar.will.disconnect.them": {
    "ru": "— удаление занятия отключит их.",
    "en": "— deleting the class will disconnect them."
  },
  "admin.archiving.removes.the.seminar.from.the.active.list.and.keeps.its": {
    "ru": "Архивация убирает занятие из активного списка и сохраняет тетрадь и файлы.",
    "en": "Archiving removes the class from the active list and keeps its notebook and files."
  },
  "admin.could.not.delete.the.seminar": {
    "ru": "Не удалось удалить занятие:",
    "en": "Could not delete the class:"
  },
  "admin.delete.seminar": {
    "ru": "Удалить занятие",
    "en": "Delete class"
  },
  "admin.could.not.update.the.publication": {
    "ru": "Не удалось обновить публикацию: {p0}",
    "en": "Could not update the publication: {p0}"
  },
  "admin.is.1.person": {
    "ru": "1 человек",
    "en": "is 1 person"
  },
  "admin.are.people": {
    "ru": "{p0} чел.",
    "en": "are {p0} people"
  },
  "admin.there.in.right.now.and.set.it.up": {
    "ru": "Сейчас на занятии «{p1}» {p0}. Автор занятия: {p2}",
    "en": "There {p0} in “{p1}” right now, and {p2} set it up"
  },
  "admin.the.new.name.appears.in.their.header.immediately": {
    "ru": "{p0}. Новое название сразу появится в заголовке у участников.",
    "en": "{p0}. The new name appears in their header immediately. "
  },
  "admin.rename.it.to": {
    "ru": "Переименовать в «{p0}»?",
    "en": "Rename it to “{p0}”?"
  },
  "admin.could.not.rename.the.seminar": {
    "ru": "Не удалось переименовать занятие: {p0}",
    "en": "Could not rename the class: {p0}"
  },
  "admin.ending.the.class.disables.editing.and.running.for.students": {
    "ru": "{p0}. Завершение занятия отключит редактирование и выполнение кода студентами.",
    "en": "{p0}. Ending the class disables editing and running for students. "
  },
  "admin.end.the.class.1110": {
    "ru": "Завершить занятие?",
    "en": "End the class?"
  },
  "admin.reopening.the.class.restores.its.configured.access.rules": {
    "ru": "{p0}. Продолжение занятия восстановит настроенные правила доступа.",
    "en": "{p0}. Reopening the class restores its configured access rules. "
  },
  "admin.reopen.the.class.1112": {
    "ru": "Продолжить занятие?",
    "en": "Reopen the class?"
  },
  "admin.could.not.end.the.class": {
    "ru": "Не удалось завершить занятие: {p0}",
    "en": "Could not end the class: {p0}"
  },
  "admin.could.not.reopen.the.class": {
    "ru": "Не удалось продолжить занятие: {p0}",
    "en": "Could not reopen the class: {p0}"
  },
  "admin.could.not.change.the.archive.status": {
    "ru": "Не удалось изменить статус архивации: {p0}",
    "en": "Could not change the archive status: {p0}"
  },
  "admin.add.a.teacher": {
    "ru": "Добавить преподавателя",
    "en": "Add a teacher"
  },
  "admin.manage.teacher.accounts.and.sign.in.links.teachers.can.create.sem": {
    "ru": "Владелец видит и настраивает всё. Преподаватель видит свои курсы, их комнаты и свои занятия без курса.",
    "en": "An owner sees and manages everything. A teacher sees their courses, those courses' rooms and their own classes outside courses."
  },
  "admin.ada.lovelace": {
    "ru": "Ада Лавлейс",
    "en": "Ada Lovelace"
  },
  "admin.email": {
    "ru": "Эл. почта",
    "en": "Email"
  },
  "admin.creating.a.link": {
    "ru": "Создаём ссылку…",
    "en": "Creating a link…"
  },
  "admin.add.teacher": {
    "ru": "Добавить преподавателя",
    "en": "Add teacher"
  },
  "admin.this.creates.a.teacher.account.and.a.sign.in.link.you.can.change": {
    "ru": "Будут созданы аккаунт преподавателя и ссылка для входа. Затем можно сменить его роль на владельца.",
    "en": "This creates a teacher account and a sign-in link. You can change their role to owner afterward."
  },
  "admin.person.1127": {
    "ru": "Участник",
    "en": "Person"
  },
  "admin.role.1128": {
    "ru": "Роль",
    "en": "Role"
  },
  "admin.sign.in.link": {
    "ru": "Ссылка для входа",
    "en": "Sign-in link"
  },
  "admin.last.seen": {
    "ru": "Последний вход",
    "en": "Last seen"
  },
  "admin.you": {
    "ru": "вы",
    "en": "you"
  },
  "admin.owner": {
    "ru": "Владелец",
    "en": "Owner"
  },
  "admin.last.owner.role.required": {
    "ru": "последний владелец · роль обязательна",
    "en": "last owner · role required"
  },
  "admin.role.for": {
    "ru": "Роль для",
    "en": "Role for"
  },
  "admin.teacher": {
    "ru": "Преподаватель",
    "en": "Teacher"
  },
  "admin.the.link.is.masked.here.copy.puts.the.full.sign.in.link.on.your.c": {
    "ru": "Здесь ссылка скрыта маской. Кнопка копирования помещает полную ссылку для входа в буфер обмена.",
    "en": "The link is masked here. Copy puts the full sign-in link on your clipboard."
  },
  "admin.s.sign.in.link": {
    "ru": "— ссылку для входа",
    "en": "’s sign-in link"
  },
  "admin.create.a.link": {
    "ru": "Создать ссылку",
    "en": "Create a link"
  },
  "admin.no.link.yet": {
    "ru": "Ссылки пока нет",
    "en": "No link yet"
  },
  "admin.never": {
    "ru": "никогда",
    "en": "never"
  },
  "admin.edit.name.and.email": {
    "ru": "Изменить имя и почту",
    "en": "Edit name and email"
  },
  "admin.rotate.sign.in.link": {
    "ru": "Заменить ссылку для входа",
    "en": "Rotate sign-in link"
  },
  "admin.create.a.sign.in.link": {
    "ru": "Создать ссылку для входа",
    "en": "Create a sign-in link"
  },
  "admin.remove.my.account": {
    "ru": "Удалить мой аккаунт",
    "en": "Remove my account"
  },
  "admin.remove.from.staff": {
    "ru": "Удалить из преподавателей",
    "en": "Remove from staff"
  },
  "admin.this.updates.their.name.and.email.their.sign.in.link.stays.the.sa": {
    "ru": "Изменятся имя и почта. Ссылка для входа останется прежней.",
    "en": "This updates their name and email. Their sign-in link stays the same."
  },
  "admin.rotate": {
    "ru": "Заменить",
    "en": "Rotate"
  },
  "admin.s.sign.in.link.1166": {
    "ru": "— ссылку для входа?",
    "en": "’s sign-in link?"
  },
  "admin.the.old.link.will.stop.working.and.their.signed.in.sessions.will": {
    "ru": "Прежняя ссылка перестанет работать, а активные сеансы входа завершатся",
    "en": "The old link will stop working and their signed-in sessions will end"
  },
  "admin.except.this.browser.session.which.will.be.renewed": {
    "ru": ", кроме текущего сеанса в этом браузере: он будет продлён",
    "en": ", except this browser session, which will be renewed"
  },
  "admin.a.new.link.will.appear.here.for.you.to.share": {
    "ru": ". Здесь появится новая ссылка, которой можно поделиться.",
    "en": ". A new link will appear here for you to share."
  },
  "admin.remove.your.own.account": {
    "ru": "Удалить свой аккаунт?",
    "en": "Remove your own account?"
  },
  "admin.remove.1171": {
    "ru": "Удалить {p0}?",
    "en": "Remove {p0}?"
  },
  "admin.their.sign.in.link.will.stop.working.and.their.signed.in.sessions": {
    "ru": "Ссылка для входа перестанет работать, а активные сеансы завершатся",
    "en": "Their sign-in link will stop working and their signed-in sessions will end"
  },
  "admin.including.this.one": {
    "ru": ", включая этот",
    "en": ", including this one"
  },
  "admin.their.seminars.will.remain.adding.them.again.creates.a.new.accoun": {
    "ru": ". Занятия сохранятся. При повторном добавлении будут созданы новый аккаунт и новая ссылка.",
    "en": ". Their classes will remain. Adding them again creates a new account and link."
  },
  "admin.working": {
    "ru": "Выполняем…",
    "en": "Working…"
  },
  "admin.rotate.the.link": {
    "ru": "Заменить ссылку",
    "en": "Rotate the link"
  },
  "admin.my.account": {
    "ru": "мой аккаунт",
    "en": "my account"
  },
  "admin.sign.in.link.for.shown.once": {
    "ru": "Ссылка для входа для {p0} · показана один раз",
    "en": "Sign-in link for {p0} · shown once"
  },
  "admin.is.on.the.staff.list.share.this.personal.sign.in.link.with.them": {
    "ru": "в списке преподавателей. Передайте этому человеку личную ссылку для входа.",
    "en": "is on the staff list. Share this personal sign-in link with them."
  },
  "admin.the.old.link.has.been.replaced.share.this.new.sign.in.link.with": {
    "ru": "Прежняя ссылка заменена. Передайте новую ссылку для входа:",
    "en": "The old link has been replaced. Share this new sign-in link with"
  },
  "admin.sign.in.link.for": {
    "ru": "Ссылка для входа для",
    "en": "Sign-in link for"
  },
  "admin.close.without.copying": {
    "ru": "Закрыть без копирования",
    "en": "Close without copying"
  },
  "admin.after.closing.this.message.use.the.copy.button.on.their.row.to.co": {
    "ru": "После закрытия сообщения ссылку можно снова скопировать кнопкой в строке преподавателя.",
    "en": "After closing this message, use the copy button on their row to copy the link again."
  },
  "admin.anyone.with.a.personal.link.can.sign.in.to.that.account.replace.a": {
    "ru": "Личная ссылка позволяет войти в соответствующий аккаунт. Замените её, если она стала доступна посторонним. Удалите аккаунт, если человеку больше не нужен доступ.",
    "en": "Anyone with a personal link can sign in to that account. Replace a shared or exposed link. Remove the account when the person should no longer have access."
  },
  "admin.anyone.with.a.personal.link.can.sign.in.to.that.account.contact.a": {
    "ru": "Личная ссылка позволяет войти в соответствующий аккаунт. Обратитесь к владельцу, чтобы добавить людей, заменить ссылки или удалить аккаунты.",
    "en": "Anyone with a personal link can sign in to that account. Contact an owner to add people, replace links or remove accounts."
  },
  "admin.setup.token": {
    "ru": "Токен настройки",
    "en": "Setup token"
  },
  "admin.the.setup.token.signs.anyone.holding.it.in.as.the.longest.standin": {
    "ru": "Токен настройки позволяет войти от имени самого давнего владельца. Замена токена делает прежний недействительным и сохраняет новый в",
    "en": "The setup token signs anyone holding it in as the longest-standing owner. Replacing it invalidates the old token and saves the new token in"
  },
  "admin.the.token.is.also.available.through": {
    "ru": "Токен также доступен через",
    "en": "The token is also available through"
  },
  "admin.which.reads.it.from": {
    "ru": ", который читает его из",
    "en": ", which reads it from"
  },
  "admin.the.server.logs.it.only.before.the.first.owner.is.created": {
    "ru": ". Сервер выводит токен в журнал только до появления первого владельца, а тот, что был выведен, при этом заменяется и больше не действует.",
    "en": ". The server logs a token only until the first owner exists, and the one it logged is replaced at that moment and stops working."
  },
  "admin.rotating": {
    "ru": "Заменяем…",
    "en": "Rotating…"
  },
  "admin.rotate.setup.token": {
    "ru": "Заменить токен настройки",
    "en": "Rotate setup token"
  },
  "admin.masked.sign.in.links": {
    "ru": "Маскированные ссылки для входа",
    "en": "Masked sign-in links"
  },
  "admin.the.list.masks.sign.in.links.a.newly.created.or.replaced.link.is": {
    "ru": "В списке ссылки для входа скрыты маской. Новая или заменённая ссылка видна, пока вы не закроете сообщение. Используйте кнопку копирования в строке преподавателя, чтобы снова поделиться его текущей ссылкой.",
    "en": "The list masks sign-in links. A newly created or replaced link is shown until you close its message. Use the copy button on a teacher’s row to share their current link again."
  },
  "admin.lost.your.own.link": {
    "ru": "Если потеряли свою ссылку",
    "en": "Lost your own link"
  },
  "admin.lost.your.link": {
    "ru": "Если потеряли ссылку",
    "en": "Lost your link"
  },
  "admin.the.setup.token.in": {
    "ru": "Токен настройки в",
    "en": "The setup token in"
  },
  "admin.signs.you.in.as.the.longest.standing.current.owner": {
    "ru": "позволяет войти от имени самого давнего из текущих владельцев.",
    "en": "signs you in as the longest-standing current owner."
  },
  "admin.ask.an.owner.to.copy.and.share.your.current.link.if.it.may.have.r": {
    "ru": "Попросите владельца скопировать и передать вашу текущую ссылку. Если она могла попасть к посторонним, попросите заменить её.",
    "en": "Ask an owner to copy and share your current link. If it may have reached someone else, ask them to replace it."
  },
  "admin.a.name.is.required": {
    "ru": "Укажите имя.",
    "en": "A name is required."
  },
  "admin.enter.an.email.address": {
    "ru": "Введите адрес электронной почты.",
    "en": "Enter an email address."
  },
  "admin.could.not.copy.the.token.select.it.and.copy.it.manually": {
    "ru": "Не удалось скопировать токен. Выделите его и скопируйте вручную.",
    "en": "Could not copy the token. Select it and copy it manually."
  },
  "admin.could.not.copy.s.link.try.again.replacing.the.link.will.show.a.ne": {
    "ru": "Не удалось скопировать ссылку для {p0}. Попробуйте снова. Замена ссылки покажет новую и завершит остальные сеансы этого пользователя.",
    "en": "Could not copy {p0}’s link. Try again. Replacing the link will show a new one and sign out their other sessions."
  },
  "admin.could.not.copy.the.link.it.is.selected.copy.it.manually": {
    "ru": "Не удалось скопировать ссылку. Она выделена; скопируйте её вручную.",
    "en": "Could not copy the link. It is selected; copy it manually."
  },
  "admin.language.label": {
    "ru": "Язык интерфейса",
    "en": "Interface language"
  },
  "admin.language.scope": {
    "ru": "Изменится у всех участников.",
    "en": "Changes for everyone on this server."
  },
  "admin.language.current": {
    "ru": "Язык интерфейса: {language}",
    "en": "Interface language: {language}"
  },
  "admin.language.retry": {
    "ru": "Повторить",
    "en": "Try again"
  },
  "admin.language.saving": {
    "ru": "Сохраняем язык…",
    "en": "Saving language…"
  },
  "admin.language.failed": {
    "ru": "Не удалось подтвердить изменение языка. Повторите попытку.",
    "en": "Could not confirm the language change. Try again."
  },
  "admin.role.owner": {
    "ru": "Владелец",
    "en": "Owner"
  },
  "admin.role.teacher": {
    "ru": "Преподаватель",
    "en": "Teacher"
  },
  "admin.unknown.teacher": {
    "ru": "неизвестен",
    "en": "unknown"
  },
  "admin.custom.provider": {
    "ru": "Другой провайдер",
    "en": "Custom provider"
  },
  "admin.oracle.mode.off": {
    "ru": "выключен",
    "en": "off"
  },
  "admin.oracle.mode.hints": {
    "ru": "только подсказки",
    "en": "hints only"
  },
  "admin.oracle.mode.full": {
    "ru": "полные ответы",
    "en": "full answers"
  },
  "admin.count.seminar": {
    "ru": {
      "one": "{count} занятие",
      "few": "{count} занятия",
      "many": "{count} занятий",
      "other": "{count} занятия"
    },
    "en": {
      "one": "{count} class",
      "other": "{count} classes"
    }
  },
  "admin.count.cell": {
    "ru": {
      "one": "{count} ячейка",
      "few": "{count} ячейки",
      "many": "{count} ячеек",
      "other": "{count} ячейки"
    },
    "en": {
      "one": "{count} cell",
      "other": "{count} cells"
    }
  },
  "admin.count.file": {
    "ru": {
      "one": "{count} файл",
      "few": "{count} файла",
      "many": "{count} файлов",
      "other": "{count} файла"
    },
    "en": {
      "one": "{count} file",
      "other": "{count} files"
    }
  },
  "admin.count.step": {
    "ru": {
      "one": "{count} шаг",
      "few": "{count} шага",
      "many": "{count} шагов",
      "other": "{count} шага"
    },
    "en": {
      "one": "{count} step",
      "other": "{count} steps"
    }
  },
  "admin.count.people": {
    "ru": {
      "one": "{count} человек",
      "few": "{count} человека",
      "many": "{count} человек",
      "other": "{count} человека"
    },
    "en": {
      "one": "{count} person",
      "other": "{count} people"
    }
  },
  "admin.count.material": {
    "ru": {
      "one": "{count} материал",
      "few": "{count} материала",
      "many": "{count} материалов",
      "other": "{count} материала"
    },
    "en": {
      "one": "{count} material",
      "other": "{count} materials"
    }
  },
  "admin.count.gpu": {
    "ru": {
      "one": "{count} срез",
      "few": "{count} среза",
      "many": "{count} срезов",
      "other": "{count} среза"
    },
    "en": {
      "one": "{count} slice",
      "other": "{count} slices"
    }
  },
  "admin.count.packages": {
    "ru": {
      "one": "{count} пакет поверх {parent}",
      "few": "{count} пакета поверх {parent}",
      "many": "{count} пакетов поверх {parent}",
      "other": "{count} пакета поверх {parent}"
    },
    "en": {
      "one": "{count} package over {parent}",
      "other": "{count} packages over {parent}"
    }
  },
  "admin.count.skippedFiles": {
    "ru": {
      "one": "{count} файл превышает лимит импорта и будет пропущен:",
      "few": "{count} файла превышают лимит импорта и будут пропущены:",
      "many": "{count} файлов превышают лимит импорта и будут пропущены:",
      "other": "{count} файла превышают лимит импорта и будут пропущены:"
    },
    "en": {
      "one": "{count} file exceeds the import limit and will be skipped:",
      "other": "{count} files exceed the import limit and will be skipped:"
    }
  },
  "admin.course.addPlanned": {
    "ru": "Тема по плану",
    "en": "Planned topic"
  },
  "admin.course.addToPlan": {
    "ru": "Добавить в план",
    "en": "Add to plan"
  },
  "admin.course.seat": {
    "ru": "Поставить занятие",
    "en": "Assign class"
  },
  "admin.course.seatQuestion": {
    "ru": "Какое занятие поставить в строку «{name}»? Тема, день и «о чём» строки останутся.",
    "en": "Which class goes into the row “{name}”? The row keeps its topic, day and summary."
  },
  "admin.course.planRowMoved": {
    "ru": "Эту строку плана уже изменили или переставили. Список обновлён — откройте её ещё раз.",
    "en": "This planned row was changed or moved. The list is up to date now — open it again."
  },
  "admin.course.planHint": {
    "ru": "Строки по плану видны на странице курса с днём занятия. Комната встаёт в свою строку при создании или через «Поставить занятие»; после занятия строка покажет, есть ли у него страница.",
    "en": "Planned rows appear on the course page with their class day. A room takes its row when it is created, or with «Assign class»; after the class the row shows whether it has a page."
  },
  "admin.course.deleteHeading": {
    "ru": "Удалить курс «{name}»?",
    "en": "Delete course “{name}”?"
  },
  "admin.seminar.deleteHeading": {
    "ru": "Удалить «{name}»?",
    "en": "Delete “{name}”?"
  },
  "admin.seminar.noMatch": {
    "ru": "Нет занятий по запросу «{query}».",
    "en": "No classes match “{query}”."
  },
  "admin.teacher.rotateHeading": {
    "ru": "Заменить ссылку для входа: {name}?",
    "en": "Rotate {name}’s sign-in link?"
  },
  "admin.teacher.copyLinkLabel": {
    "ru": "Копировать ссылку для входа: {name}",
    "en": "Copy {name}’s sign-in link"
  },
  "admin.course.releaseHeading": {
    "ru": "Освободить адрес /c/{address}?",
    "en": "Release address /c/{address}?"
  },
  "admin.publication.releaseHeading": {
    "ru": "Освободить адрес /p/{address}?",
    "en": "Release address /p/{address}?"
  },

  /*
   * СОРЕВНОВАНИЯ — вкладка панели (A1, A2, A3).
   *
   * Русские строки дословны по макету (Paper 07 · Соревнования): владелец их
   * вычитал сам, и «ё» в «идёт», строчные в «в зачёт» и «·» разделителем —
   * часть текста, а не оформление. Английский — настоящий перевод.
   *
   * Слов, которые уже назвал `shared/locales/competitions.ts`, здесь нет:
   * плашки исходов, состояние соревнования, направление метрики и отказы
   * дверей — одни на панель и на страницы участника, и второй их копии быть
   * не должно (иначе «ГОТОВО» у преподавателя и у студента разъедутся).
   */
  "admin.competitions.lede": {
    "ru": "Задача, данные и метрика — ваши. Участник присылает тетрадь, сервер исполняет её с нуля и считает результат.",
    "en": "The task, the data and the metric are yours. A participant sends a notebook, the server runs it from scratch and computes the result."
  },
  "admin.competitions.search": {
    "ru": "Поиск…",
    "en": "Search…"
  },
  "admin.competitions.new": {
    "ru": "НОВОЕ СОРЕВНОВАНИЕ",
    "en": "NEW COMPETITION"
  },
  "admin.competitions.runner": {
    "ru": "ИСПОЛНИТЕЛЬ",
    "en": "RUNNER"
  },
  "admin.competitions.runningN": {
    "ru": {
      "one": "исполняет {count} посылку",
      "few": "исполняет {count} посылки",
      "many": "исполняет {count} посылок",
      "other": "исполняет {count} посылки"
    },
    "en": {
      "one": "running {count} submission",
      "other": "running {count} submissions"
    }
  },
  "admin.competitions.runningNone": {
    "ru": "ничего не исполняется",
    "en": "nothing is running"
  },
  "admin.competitions.waitingN": {
    "ru": {
      "one": "{count} ждёт",
      "few": "{count} ждут",
      "many": "{count} ждут",
      "other": "{count} ждут"
    },
    "en": {
      "one": "{count} waiting",
      "other": "{count} waiting"
    }
  },
  "admin.competitions.slots": {
    "ru": {
      "one": "по одной за раз",
      "few": "по {count} за раз",
      "many": "по {count} за раз",
      "other": "по {count} за раз"
    },
    "en": {
      "one": "one at a time",
      "other": "{count} at a time"
    }
  },
  "admin.competitions.noNetwork": {
    "ru": "без сети",
    "en": "no network"
  },
  "admin.competitions.doneToday": {
    "ru": "сегодня исполнено {count}",
    "en": "{count} run today"
  },
  "admin.competitions.doneTodayAvg": {
    "ru": "сегодня исполнено {count}, в среднем {avg}",
    "en": "{count} run today, {avg} on average"
  },
  "admin.competitions.pauseQueue": {
    "ru": "Приостановить очередь",
    "en": "Pause the queue"
  },
  "admin.competitions.resumeQueue": {
    "ru": "Возобновить очередь",
    "en": "Resume the queue"
  },
  "admin.competitions.queuePaused": {
    "ru": "очередь приостановлена",
    "en": "the queue is paused"
  },
  "admin.competitions.gpuBusyN": {
    "ru": "видеокарты {busy} из {count}",
    "en": "GPUs {busy} of {count}"
  },
  "admin.competitions.queuePausedLong": {
    "ru": "Очередь приостановлена: посылки принимаются, но не исполняются.",
    "en": "The queue is paused: submissions are accepted but not run."
  },
  "admin.competitions.col.competition": {
    "ru": "СОРЕВНОВАНИЕ",
    "en": "COMPETITION"
  },
  "admin.competitions.col.status": {
    "ru": "СОСТОЯНИЕ",
    "en": "STATE"
  },
  "admin.competitions.col.deadline": {
    "ru": "ДЕДЛАЙН",
    "en": "DEADLINE"
  },
  "admin.competitions.col.entrants": {
    "ru": "УЧАСТНИКИ",
    "en": "PARTICIPANTS"
  },
  "admin.competitions.col.submissions": {
    "ru": "ПОСЫЛКИ",
    "en": "SUBMISSIONS"
  },
  "admin.competitions.col.bestPublic": {
    "ru": "ЛУЧШИЙ",
    "en": "BEST"
  },
  "admin.competitions.col.entrant": {
    "ru": "УЧАСТНИК",
    "en": "PARTICIPANT"
  },
  "admin.competitions.col.place": {
    "ru": "МЕСТО",
    "en": "PLACE"
  },
  "admin.competitions.col.key": {
    "ru": "КЛЮЧ ВХОДА",
    "en": "SIGN-IN KEY"
  },
  "admin.competitions.col.public": {
    "ru": "ПУБЛИЧНЫЙ",
    "en": "PUBLIC"
  },
  "admin.competitions.col.private": {
    "ru": "ПРИВАТНЫЙ",
    "en": "PRIVATE"
  },
  "admin.competitions.col.shift": {
    "ru": "СДВИГ",
    "en": "SHIFT"
  },
  "admin.competitions.col.when": {
    "ru": "КОГДА",
    "en": "WHEN"
  },
  "admin.competitions.col.outcome": {
    "ru": "ИСХОД",
    "en": "OUTCOME"
  },
  "admin.competitions.col.happened": {
    "ru": "ЧТО СЛУЧИЛОСЬ",
    "en": "WHAT HAPPENED"
  },
  "admin.competitions.col.took": {
    "ru": "ШЛА",
    "en": "TOOK"
  },
  "admin.competitions.publicPart": {
    "ru": "публичная часть {percent} %",
    "en": "public part {percent}%"
  },
  "admin.competitions.baselineNotPassed": {
    "ru": "бейзлайн ещё не прошёл проверку",
    "en": "the baseline has not passed its check yet"
  },
  "admin.competitions.privateBoardOpen": {
    "ru": "приватный лидерборд открыт",
    "en": "the private leaderboard is open"
  },
  "admin.competitions.privateBoardClosed": {
    "ru": "приватный лидерборд ещё закрыт",
    "en": "the private leaderboard is still closed"
  },
  "admin.competitions.readyToOpen": {
    "ru": "готово к открытию",
    "en": "ready to open"
  },
  "admin.competitions.opensAfterCheck": {
    "ru": "откроется после проверки",
    "en": "opens once it passes the check"
  },
  "admin.competitions.deadlineNone": {
    "ru": "не назначен",
    "en": "not set"
  },
  "admin.competitions.deadlineOpenEnded": {
    "ru": "без срока",
    "en": "no deadline"
  },
  "admin.competitions.left": {
    "ru": "осталось {time}",
    "en": "{time} left"
  },
  "admin.competitions.leftNone": {
    "ru": "срок вышел",
    "en": "time is up"
  },
  "admin.competitions.leftDh": {
    "ru": "{d} дн {h} ч",
    "en": "{d} d {h} h"
  },
  "admin.competitions.leftD": {
    "ru": "{d} дн",
    "en": "{d} d"
  },
  "admin.competitions.leftHm": {
    "ru": "{h} ч {m} мин",
    "en": "{h} h {m} min"
  },
  "admin.competitions.leftH": {
    "ru": "{h} ч",
    "en": "{h} h"
  },
  "admin.competitions.leftM": {
    "ru": "{m} мин",
    "en": "{m} min"
  },
  "admin.competitions.leftS": {
    "ru": "{s} с",
    "en": "{s} s"
  },
  "admin.competitions.spanHm": {
    "ru": "{h} ч {m} мин",
    "en": "{h} h {m} min"
  },
  "admin.competitions.spanMs": {
    "ru": "{m} мин {s} с",
    "en": "{m} min {s} s"
  },
  "admin.competitions.spanS": {
    "ru": "{s} с",
    "en": "{s} s"
  },
  "admin.competitions.sinceNow": {
    "ru": "только что",
    "en": "just now"
  },
  "admin.competitions.sinceM": {
    "ru": "{count} мин назад",
    "en": "{count} min ago"
  },
  "admin.competitions.sinceH": {
    "ru": "{count} ч назад",
    "en": "{count} h ago"
  },
  "admin.competitions.sinceYesterday": {
    "ru": "вчера",
    "en": "yesterday"
  },
  "admin.competitions.sinceD": {
    "ru": "{count} дн назад",
    "en": "{count} d ago"
  },
  "admin.competitions.sinceW": {
    "ru": {
      "one": "неделю назад",
      "few": "{count} недели назад",
      "many": "{count} недель назад",
      "other": "{count} недели назад"
    },
    "en": {
      "one": "a week ago",
      "other": "{count} weeks ago"
    }
  },
  "admin.competitions.sinceMonth": {
    "ru": {
      "one": "месяц назад",
      "few": "{count} месяца назад",
      "many": "{count} месяцев назад",
      "other": "{count} месяца назад"
    },
    "en": {
      "one": "a month ago",
      "other": "{count} months ago"
    }
  },
  "admin.competitions.todayAt": {
    "ru": "сегодня, {time}",
    "en": "today, {time}"
  },
  "admin.competitions.baselineScore": {
    "ru": "бейзлайн {score}",
    "en": "baseline {score}"
  },
  "admin.competitions.baselineNotRun": {
    "ru": "бейзлайн не проверяли",
    "en": "the baseline was never checked"
  },
  "admin.competitions.baselineMetricFailed": {
    "ru": "бейзлайн: ошибка метрики",
    "en": "baseline: metric error"
  },
  "admin.competitions.baselineFailed": {
    "ru": "бейзлайн не дошёл до числа",
    "en": "the baseline never reached a score"
  },
  "admin.competitions.countAll": {
    "ru": {
      "one": "{count} соревнование всего",
      "few": "{count} соревнования всего",
      "many": "{count} соревнований всего",
      "other": "{count} соревнования всего"
    },
    "en": {
      "one": "{count} competition in total",
      "other": "{count} competitions in total"
    }
  },
  "admin.competitions.seenAt": {
    "ru": "участники видят открытые по адресу /k",
    "en": "participants see the open ones at /k"
  },
  "admin.competitions.none": {
    "ru": "Соревнований ещё нет",
    "en": "No competitions yet"
  },
  "admin.competitions.noneHint": {
    "ru": "Заведите первое: адрес, данные, скрытые ответы и метрика. Пока оно черновик, участники его не видят.",
    "en": "Set up the first one: an address, the data, the hidden answers and a metric. While it is a draft, no participant sees it."
  },
  "admin.competitions.noMatch": {
    "ru": "Нет соревнований по запросу «{query}».",
    "en": "No competitions match “{query}”."
  },
  "admin.competitions.rowMenu": {
    "ru": "Действия: {name}",
    "en": "Actions: {name}"
  },
  "admin.competitions.menu.open": {
    "ru": "Открыть",
    "en": "Open"
  },
  "admin.competitions.menu.editor": {
    "ru": "Редактор",
    "en": "Editor"
  },
  "admin.competitions.menu.entrantPage": {
    "ru": "Страница участника",
    "en": "Participant page"
  },
  "admin.competitions.menu.delete": {
    "ru": "Удалить соревнование",
    "en": "Delete competition"
  },
  "admin.competitions.deleteHeading": {
    "ru": "Удалить «{name}»?",
    "en": "Delete “{name}”?"
  },
  "admin.competitions.deleteBody": {
    "ru": "Каталог соревнования удаляется целиком: открытые данные, файл ответов, код метрики и посылки участников ({count}). Отменить это нечем.",
    "en": "The whole competition folder goes: the open data, the answer file, the metric code and the participants' submissions ({count}). There is nothing to undo it with."
  },
  "admin.competitions.deleteConfirm": {
    "ru": "Удалить",
    "en": "Delete"
  },
  "admin.competitions.copyFailed": {
    "ru": "Не удалось скопировать. Ссылка: {link}",
    "en": "Could not copy. The link: {link}"
  },
  "admin.competitions.requestFailed": {
    "ru": "Не удалось выполнить запрос. Попробуйте ещё раз.",
    "en": "The request did not go through. Try again."
  },
  "admin.competitions.notOpened": {
    "ru": "Соревнование не открылось",
    "en": "Could not open the competition"
  },
  "admin.competitions.checkAddress": {
    "ru": "Проверьте адрес или вернитесь к списку.",
    "en": "Check the address, or go back to the list."
  },
  "admin.competitions.all": {
    "ru": "Все соревнования",
    "en": "All competitions"
  },
  "admin.competitions.titlePlaceholder": {
    "ru": "Название соревнования",
    "en": "Competition title"
  },
  "admin.competitions.titleLabel": {
    "ru": "Название",
    "en": "Title"
  },
  "admin.competitions.slugLabel": {
    "ru": "Адрес",
    "en": "Address"
  },
  "admin.competitions.createDraft": {
    "ru": "Завести черновик",
    "en": "Create a draft"
  },
  "admin.competitions.crumbDraft": {
    "ru": "черновик",
    "en": "draft"
  },
  "admin.competitions.addressWhenOpen": {
    "ru": "заработает, когда соревнование откроется",
    "en": "works once the competition opens"
  },
  "admin.competitions.saveDraft": {
    "ru": "Сохранить черновик",
    "en": "Save draft"
  },
  "admin.competitions.savedWord": {
    "ru": "Сохранено",
    "en": "Saved"
  },
  "admin.competitions.openCompetition": {
    "ru": "ОТКРЫТЬ СОРЕВНОВАНИЕ",
    "en": "OPEN COMPETITION"
  },
  "admin.competitions.section.basics": {
    "ru": "Основное",
    "en": "Basics"
  },
  "admin.competitions.basicsHint": {
    "ru": "Название и одна строка — в списке у участника. Описание — на странице соревнования: задача, данные, что сдавать.",
    "en": "The title and the one-liner show up in the participant's list. The description lives on the competition page: the task, the data, what to submit."
  },
  "admin.competitions.blurbLabel": {
    "ru": "Краткая строка",
    "en": "One-liner"
  },
  "admin.competitions.blurbPlaceholder": {
    "ru": "Одна строка — её участник читает в списке",
    "en": "One line — what a participant reads in the list"
  },
  "admin.competitions.tabText": {
    "ru": "ТЕКСТ",
    "en": "TEXT"
  },
  "admin.competitions.tabPreview": {
    "ru": "ПРОСМОТР",
    "en": "PREVIEW"
  },
  "admin.competitions.markdownHint": {
    "ru": "Markdown · формулы $…$",
    "en": "Markdown · formulas $…$"
  },
  "admin.competitions.descriptionLabel": {
    "ru": "Описание",
    "en": "Description"
  },
  "admin.competitions.descriptionPlaceholder": {
    "ru": "## Задача\nЧто предсказывать и по каким данным.\n\n## Что отправить\nТетрадь .ipynb, которая при запуске всех ячеек создаёт submission.csv.",
    "en": "## Task\nWhat to predict, and from which data.\n\n## What to submit\nAn .ipynb notebook that writes submission.csv when all its cells are run."
  },
  "admin.competitions.descriptionEmpty": {
    "ru": "Описания пока нет.",
    "en": "No description yet."
  },
  "admin.competitions.previewLoading": {
    "ru": "Готовим просмотр…",
    "en": "Preparing the preview…"
  },
  "admin.competitions.section.data": {
    "ru": "Данные",
    "en": "Data"
  },
  "admin.competitions.dataHint": {
    "ru": "Открытые файлы участник скачивает и видит в тетради как data/. Ответы не покидают сервер: они лежат вне папок, которые попадают в контейнеры, и достаются только проверяющему коду.",
    "en": "A participant downloads the open files and sees them in the notebook as data/. The answers never leave the server: they sit outside the folders that get mounted into containers, and only the scoring code can reach them."
  },
  "admin.competitions.openFilesHead": {
    "ru": "ВИДЯТ УЧАСТНИКИ · DATA/",
    "en": "PARTICIPANTS SEE · DATA/"
  },
  "admin.competitions.hiddenHead": {
    "ru": "СКРЫТЫЕ ОТВЕТЫ",
    "en": "HIDDEN ANSWERS"
  },
  "admin.competitions.rows": {
    "ru": {
      "one": "{n} строка",
      "few": "{n} строки",
      "many": "{n} строк",
      "other": "{n} строки"
    },
    "en": {
      "one": "{n} row",
      "other": "{n} rows"
    }
  },
  "admin.competitions.addFiles": {
    "ru": "+ добавить файлы · до {mb} МБ на соревнование",
    "en": "+ add files · up to {mb} MB per competition"
  },
  "admin.competitions.addSolution": {
    "ru": "+ загрузить файл ответов",
    "en": "+ upload the answer file"
  },
  "admin.competitions.noData": {
    "ru": "Файлов данных ещё нет.",
    "en": "No data files yet."
  },
  "admin.competitions.dropFile": {
    "ru": "Удалить {name}",
    "en": "Delete {name}"
  },
  "admin.competitions.publicPercentLabel": {
    "ru": "Доля публичной части, %",
    "en": "Public part, %"
  },
  "admin.competitions.publicPercentUnit": {
    "ru": "% строк — публичная часть",
    "en": "% of rows — the public part"
  },
  "admin.competitions.splitNow": {
    "ru": {
      "one": "{n} строка считается сразу",
      "few": "{n} строки считаются сразу",
      "many": "{n} строк считаются сразу",
      "other": "{n} строки считаются сразу"
    },
    "en": {
      "one": "{n} row is scored right away",
      "other": "{n} rows are scored right away"
    }
  },
  "admin.competitions.splitAfter": {
    "ru": "{n} — после дедлайна.",
    "en": "{n} — after the deadline."
  },
  "admin.competitions.splitBySeed": {
    "ru": "Деление случайное, зерно записано; колонка Usage в файле его заменит.",
    "en": "The split is random with a recorded seed; a Usage column in the file replaces it."
  },
  "admin.competitions.splitByUsage": {
    "ru": "Делит колонка Usage в самом файле ответов.",
    "en": "The Usage column inside the answer file makes the split."
  },
  "admin.competitions.splitUnknown": {
    "ru": "Строки поделятся, когда приедет файл ответов.",
    "en": "Rows get split once the answer file arrives."
  },
  "admin.competitions.section.baseline": {
    "ru": "Сэмпл-тетрадь",
    "en": "Sample notebook"
  },
  "admin.competitions.baselineHint": {
    "ru": "Бейзлайн, с которого начнёт каждый участник. Сервер исполняет его так же, как посылку: пока он не прошёл весь путь до числа, соревнование не открыть.",
    "en": "The baseline every participant starts from. The server runs it exactly as it runs a submission: until it has gone all the way to a score, the competition cannot open."
  },
  "admin.competitions.cells": {
    "ru": {
      "one": "{count} ячейка",
      "few": "{count} ячейки",
      "many": "{count} ячеек",
      "other": "{count} ячейки"
    },
    "en": {
      "one": "{count} cell",
      "other": "{count} cells"
    }
  },
  "admin.competitions.uploadedAt": {
    "ru": "загружена {when}",
    "en": "uploaded {when}"
  },
  "admin.competitions.replace": {
    "ru": "Заменить",
    "en": "Replace"
  },
  "admin.competitions.baselinePasses": {
    "ru": "ПРОХОДИТ",
    "en": "PASSES"
  },
  "admin.competitions.baselineGoing": {
    "ru": "ИДЁТ",
    "en": "RUNNING"
  },
  "admin.competitions.baselineBroken": {
    "ru": "НЕ ПРОШЛА",
    "en": "FAILED"
  },
  "admin.competitions.baselineNotRunShort": {
    "ru": "НЕ ПРОВЕРЕНА",
    "en": "NOT CHECKED"
  },
  "admin.competitions.ofLimit": {
    "ru": "{span} из {limit}",
    "en": "{span} of {limit}"
  },
  "admin.competitions.publicScore": {
    "ru": "ПУБЛИЧНЫЙ",
    "en": "PUBLIC"
  },
  "admin.competitions.privateScore": {
    "ru": "ПРИВАТНЫЙ",
    "en": "PRIVATE"
  },
  "admin.competitions.baselinePassed": {
    "ru": "Исполнена с нуля в окружении {env}, без сети. Эта строка встанет в лидерборд отметкой «бейзлайн».",
    "en": "Run from scratch in the {env} environment, with no network. This row goes on the leaderboard marked “baseline”."
  },
  "admin.competitions.baselineWaiting": {
    "ru": "Проверка идёт тем же путём, что и посылка участника: свой контейнер, без сети.",
    "en": "The check takes the same path a participant's submission does: its own container, no network."
  },
  "admin.competitions.checkBaseline": {
    "ru": "Проверить целиком",
    "en": "Run the full check"
  },
  "admin.competitions.checkAgain": {
    "ru": "Проверить заново",
    "en": "Check again"
  },
  "admin.competitions.noBaseline": {
    "ru": "Сэмпл-тетради ещё нет",
    "en": "No sample notebook yet"
  },
  "admin.competitions.noBaselineHint": {
    "ru": "Тетрадь .ipynb до {mb} МБ. С неё начнёт каждый участник, и ею же проверяется, что задача вообще решается.",
    "en": "An .ipynb notebook up to {mb} MB. Every participant starts from it, and it is what proves the task can be solved at all."
  },
  "admin.competitions.pickFile": {
    "ru": "Выбрать файл",
    "en": "Pick a file"
  },
  "admin.competitions.section.metric": {
    "ru": "Метрика",
    "en": "Metric"
  },
  "admin.competitions.metricHint": {
    "ru": "Одна функция: ответы и посылка на входе, число на выходе. Сервер зовёт её дважды — на публичных и на приватных строках. ParticipantVisibleError участник прочтёт дословно; любую другую ошибку увидите только вы.",
    "en": "One function: the answers and the submission in, a number out. The server calls it twice — on the public rows and on the private ones. A ParticipantVisibleError is read word for word by the participant; any other error is seen by you alone."
  },
  "admin.competitions.presets": {
    "ru": "ЗАГОТОВКИ",
    "en": "TEMPLATES"
  },
  "admin.competitions.metricNameLabel": {
    "ru": "Имя метрики",
    "en": "Metric name"
  },
  "admin.competitions.metricNamePlaceholder": {
    "ru": "MAPE",
    "en": "MAPE"
  },
  "admin.competitions.metricNameHint": {
    "ru": "— имя колонки в лидерборде",
    "en": "— the leaderboard column name"
  },
  "admin.competitions.metricCodeLabel": {
    "ru": "Код метрики",
    "en": "Metric code"
  },
  "admin.competitions.checkMetric": {
    "ru": "Проверить на бейзлайне",
    "en": "Check against the baseline"
  },
  "admin.competitions.checkMetricHint": {
    "ru": "Считается в отдельном контейнере без сети, до 60 с. Посылки хранятся, поэтому после правки метрики всё пересчитывается без повторного исполнения тетрадей.",
    "en": "Computed in a separate container with no network, within 60 s. Submissions are kept, so after the metric is edited everything is rescored without running the notebooks again."
  },
  "admin.competitions.metricImage.head": {
    "ru": "Образ метрики",
    "en": "Metric image"
  },
  "admin.competitions.metricImage.note": {
    "ru": "Метрика соревнования с видеокартой считается не в GPU-образе посылок, а в лёгком kaggle-base, закреплённом за соревнованием: новый kaggle-base на сервере её не сдвигает, чтобы баллы одного рейтинга не пришли из двух образов. Пропал закреплённый образ с сервера — метрика падает у каждой посылки, пока её не переведут.",
    "en": "The metric of a competition with a GPU runs not in the submissions' GPU image but in the light kaggle-base pinned to the competition: a newer kaggle-base on this server does not move it, so that one leaderboard never holds scores from two images. If the pinned image leaves the server, the metric fails for every submission until it is moved."
  },
  "admin.competitions.metricImage.noteCardOff": {
    "ru": "У соревнования выключена видеокарта, но его метрика по-прежнему считается в закреплённом за ним kaggle-base — чтобы баллы одного рейтинга не пришли из двух образов. Перевести метрику можно только здесь.",
    "en": "The competition's GPU is off, but its metric still runs in the kaggle-base pinned to it, so that one leaderboard never holds scores from two images. The metric moves only from here."
  },
  "admin.competitions.metricImage.move": {
    "ru": "Перевести на текущий kaggle-base",
    "en": "Move to the current kaggle-base"
  },
  "admin.competitions.metricImage.rowMove": {
    "ru": "Перевести метрику на текущий kaggle-base",
    "en": "Move the metric to the current kaggle-base"
  },
  "admin.competitions.metricImage.question": {
    "ru": "Перевести метрику «{title}» на текущий kaggle-base? Все посылки соревнования пересчитаются в нём заново: баллы и места могут измениться. Тетради заново не выполняются.",
    "en": "Move the metric of “{title}” to the current kaggle-base? Every submission of the competition is scored again in it: scores and places may change. No notebook runs again."
  },
  "admin.competitions.metricImage.moved": {
    "ru": {
      "one": "Метрика переведена на текущий kaggle-base: пересчитывается {count} посылка.",
      "few": "Метрика переведена на текущий kaggle-base: пересчитываются {count} посылки.",
      "many": "Метрика переведена на текущий kaggle-base: пересчитываются {count} посылок.",
      "other": "Метрика переведена на текущий kaggle-base: пересчитываются {count} посылки."
    },
    "en": {
      "one": "The metric now runs in the current kaggle-base: {count} submission is being rescored.",
      "other": "The metric now runs in the current kaggle-base: {count} submissions are being rescored."
    }
  },
  "admin.competitions.presetColumns": {
    "ru": "Заготовка собрана по колонкам ответов: {id}, {target}.",
    "en": "The template is built from the answer columns: {id}, {target}."
  },
  "admin.competitions.preset.columns": {
    "ru": "Укажите колонки {cols} в этом порядке.",
    "en": "Use the columns {cols}, in this order."
  },
  "admin.competitions.preset.missing": {
    "ru": "Не для всех строк test.csv есть прогноз",
    "en": "Not every row of test.csv has a prediction"
  },
  "admin.competitions.section.run": {
    "ru": "Исполнение посылки",
    "en": "Running a submission"
  },
  "admin.competitions.runHint": {
    "ru": "Каждая посылка — свой одноразовый контейнер: тетрадь исполняется с нуля, без сети, данные только на чтение. Вышло время — контейнер убит, без уговоров.",
    "en": "Every submission gets its own throwaway container: the notebook runs from scratch, with no network and read-only data. Time is up — the container is killed, no negotiation."
  },
  "admin.competitions.environmentLabel": {
    "ru": "Окружение",
    "en": "Environment"
  },
  "admin.competitions.envReady": {
    "ru": "СОБРАНО",
    "en": "BUILT"
  },
  "admin.competitions.envUnbuilt": {
    "ru": "НЕ СОБРАНО",
    "en": "NOT BUILT"
  },
  "admin.competitions.sameAsRoom": {
    "ru": "то же окружение, что у ядра в занятии",
    "en": "the same environment the class kernel runs"
  },
  "admin.competitions.limit.time": {
    "ru": "ВРЕМЯ",
    "en": "TIME"
  },
  "admin.competitions.limit.timeUnit": {
    "ru": "мин на посылку",
    "en": "min per submission"
  },
  "admin.competitions.limit.memory": {
    "ru": "ПАМЯТЬ",
    "en": "MEMORY"
  },
  "admin.competitions.limit.memoryUnit": {
    "ru": "ГБ",
    "en": "GB"
  },
  "admin.competitions.limit.cpu": {
    "ru": "ПРОЦЕССОР",
    "en": "PROCESSOR"
  },
  "admin.competitions.limit.cpuUnit": {
    "ru": "ядра",
    "en": "cores"
  },
  "admin.competitions.limit.perDay": {
    "ru": "ПОСЫЛОК В ДЕНЬ",
    "en": "SUBMISSIONS A DAY"
  },
  "admin.competitions.limit.perDayUnit": {
    "ru": "с числом, на участника",
    "en": "with a score, per participant"
  },
  "admin.competitions.machineFree": {
    "ru": "На этой машине свободно {free} ГБ: одна посылка за раз оставляет идущему занятию {rest} ГБ.",
    "en": "This machine has {free} GB free: one submission at a time leaves {rest} GB to the class in progress."
  },
  "admin.competitions.limit.gpu": {
    "ru": "ВИДЕОКАРТА",
    "en": "GPU"
  },
  "admin.competitions.gpuOff": {
    "ru": "нет",
    "en": "off"
  },
  "admin.competitions.gpuSlice": {
    "ru": "срез ≈\u00a0{value}\u00a0ГБ",
    "en": "share ≈\u00a0{value}\u00a0GB"
  },
  "admin.competitions.gpuSliceBare": {
    "ru": "срез",
    "en": "share"
  },
  "admin.competitions.gpuWhole": {
    "ru": "вся карта",
    "en": "whole card"
  },
  "admin.competitions.gpuOnHint": {
    "ru": "посылка видит карту как cuda:0; срез и число мест задаёт владелец в «Ресурсах»",
    "en": "the submission sees the card as cuda:0; the owner sets the share and the number of places in Resources"
  },
  "admin.competitions.gpuOnHintCluster": {
    "ru": "посылка видит карту как cuda:0; долю карты задаёт кластер",
    "en": "the submission sees the card as cuda:0; the cluster decides its share"
  },
  "admin.competitions.gpuCpuEnv": {
    "ru": "окружение {environment} без CUDA — карту посылке дать нельзя, считает процессор",
    "en": "{environment} has no CUDA: a submission cannot get a card, the CPU computes"
  },
  "admin.competitions.gpuOffHint": {
    "ru": "посылки пойдут на процессоре: torch с CUDA работает и без карты, но медленнее",
    "en": "submissions will run on the CPU: CUDA torch works without a card, only slower"
  },
  "admin.competitions.gpuNoCards": {
    "ru": "посылкам не выдано ни одной видеокарты",
    "en": "no GPU is given to submissions"
  },
  "admin.competitions.gpuNoCardsOwner": {
    "ru": "Пока карт нет, посылки не примутся, а сэмпл-тетрадь не проверится: участник увидит, что видеокарт для посылок нет. Владелец отдаёт карты посылкам во вкладке «Ресурсы».",
    "en": "Until there is a card, submissions are not accepted and the sample notebook is not checked: the participant sees that there are no GPUs for submissions. The owner gives cards to submissions on the Resources tab."
  },
  "admin.competitions.gpuNoCardsTeacher": {
    "ru": "Пока карт нет, посылки не примутся, а сэмпл-тетрадь не проверится: участник увидит, что видеокарт для посылок нет. Попросите владельца отдать посылкам карту во вкладке «Ресурсы».",
    "en": "Until there is a card, submissions are not accepted and the sample notebook is not checked: the participant sees that there are no GPUs for submissions. Ask the owner to give submissions a card on the Resources tab."
  },
  "admin.competitions.gpuNoCardsClusterOwner": {
    "ru": "Пока кластер не выдаёт посылкам видеокарт, посылки не примутся, а сэмпл-тетрадь не проверится: участник увидит, что видеокарт для посылок нет. Видеокарты посылкам выдаёт кластер: задайте gpu.competitions.resource в Helm (у брокера это RUNTIME_COMPETITION_GPU_RESOURCE) — или обновите брокер, если он старше приложения.",
    "en": "Until the cluster gives submissions a GPU, submissions are not accepted and the sample notebook is not checked: the participant sees that there are no GPUs for submissions. The cluster gives GPUs to submissions: set gpu.competitions.resource in Helm (RUNTIME_COMPETITION_GPU_RESOURCE on the broker), or update the broker if it is older than the app."
  },
  "admin.competitions.openResources": {
    "ru": "Открыть «Ресурсы» в новой вкладке",
    "en": "Open Resources in a new tab"
  },
  "admin.competitions.gpuPlaces": {
    "ru": {
      "one": "На картах для посылок {count} место: {cards} по {per}, {share}.",
      "few": "На картах для посылок {count} места: {cards} по {per}, {share}.",
      "many": "На картах для посылок {count} мест: {cards} по {per}, {share}.",
      "other": "На картах для посылок {count} места: {cards} по {per}, {share}."
    },
    "en": {
      "one": "{count} place on the submission cards ({cards}, {per} each), {share}.",
      "other": "{count} places on the submission cards ({cards}, {per} each), {share}."
    }
  },
  "admin.competitions.gpuRunsPer": {
    "ru": {
      "one": "{count} посылке",
      "few": "{count} посылки",
      "many": "{count} посылок",
      "other": "{count} посылки"
    },
    "en": {
      "one": "{count} run",
      "other": "{count} runs"
    }
  },
  "admin.competitions.gpuShareWhole": {
    "ru": "карта целиком",
    "en": "the whole card"
  },
  "admin.competitions.gpuShareUnknown": {
    "ru": "объём карты неизвестен",
    "en": "card size unknown"
  },
  "admin.competitions.gpuMemoryNote": {
    "ru": "Память {memory} ГБ — это память машины для данных и torch, видеопамять считается отдельно.",
    "en": "Memory {memory} GB is the machine's memory for data and torch; GPU memory is counted separately."
  },
  "admin.competitions.section.terms": {
    "ru": "Сроки и зачёт",
    "en": "Dates and standings"
  },
  "admin.competitions.termsHint": {
    "ru": "Публичный лидерборд виден всё время. Приватный считается с первой посылки, но скрыт до дедлайна — чтобы под него нельзя было подгониться.",
    "en": "The public leaderboard is visible the whole time. The private one is computed from the very first submission but stays hidden until the deadline — so nobody can fit to it."
  },
  "admin.competitions.startsAt": {
    "ru": "НАЧАЛО",
    "en": "START"
  },
  "admin.competitions.startsAtHint": {
    "ru": "пусто — сразу после открытия",
    "en": "empty — as soon as it opens"
  },
  "admin.competitions.deadlineAt": {
    "ru": "ДЕДЛАЙН",
    "en": "DEADLINE"
  },
  "admin.competitions.deadlineHint": {
    "ru": "время вашего часового пояса",
    "en": "in your own time zone"
  },
  "admin.competitions.privateBoard": {
    "ru": "ПРИВАТНЫЙ ЛИДЕРБОРД",
    "en": "PRIVATE LEADERBOARD"
  },
  "admin.competitions.privateAuto": {
    "ru": "открыть сам после дедлайна",
    "en": "open it by itself after the deadline"
  },
  "admin.competitions.privateManual": {
    "ru": "открою вручную — на разборе",
    "en": "I will open it by hand — at the review"
  },
  "admin.competitions.scoringHead": {
    "ru": "ЧТО ИДЁТ В ЗАЧЁТ",
    "en": "WHAT COUNTS"
  },
  "admin.competitions.scoringChosen": {
    "ru": "участник выбирает одну посылку",
    "en": "the participant picks one submission"
  },
  "admin.competitions.scoringBest": {
    "ru": "лучшая по публичной",
    "en": "the best on the public part"
  },
  "admin.competitions.scoringLast": {
    "ru": "последняя",
    "en": "the last one"
  },
  "admin.competitions.scoringNote": {
    "ru": "Не выбрал — берётся лучшая по публичной части. Выбор между «верю лидерборду» и «верю своей валидации» — половина урока.",
    "en": "If they pick none, the best on the public part is taken. Choosing between “I trust the leaderboard” and “I trust my own validation” is half the lesson."
  },
  "admin.competitions.percentRange": {
    "ru": "Публичная часть — от {min} до {max} %.",
    "en": "The public part must be between {min} and {max}%."
  },
  "admin.competitions.tab.submissions": {
    "ru": "Посылки",
    "en": "Submissions"
  },
  "admin.competitions.tab.board": {
    "ru": "Лидерборд · оба",
    "en": "Leaderboard · both"
  },
  "admin.competitions.tab.entrants": {
    "ru": "Участники",
    "en": "Participants"
  },
  "admin.competitions.tab.settings": {
    "ru": "Настройки",
    "en": "Settings"
  },
  "admin.competitions.boardOnScreen": {
    "ru": "Лидерборд на проектор",
    "en": "Leaderboard on the projector"
  },
  "admin.competitions.finishNow": {
    "ru": "Завершить сейчас",
    "en": "Finish now"
  },
  "admin.competitions.finishHeading": {
    "ru": "Завершить «{name}» сейчас?",
    "en": "Finish “{name}” now?"
  },
  "admin.competitions.finishBodyAuto": {
    "ru": "Приём посылок закроется у всего класса, а приватный лидерборд откроется сразу: для завершённого соревнования дедлайн уже наступил.",
    "en": "Submissions close for the whole class, and the private leaderboard opens at once: for a finished competition the deadline has already come."
  },
  "admin.competitions.finishBodyManual": {
    "ru": "Приём посылок закроется у всего класса. Приватный лидерборд останется закрытым, пока вы не откроете его сами.",
    "en": "Submissions close for the whole class. The private leaderboard stays closed until you open it yourself."
  },
  "admin.competitions.unpublish": {
    "ru": "Снять с публикации",
    "en": "Unpublish"
  },
  "admin.competitions.republish": {
    "ru": "Опубликовать снова",
    "en": "Publish again"
  },
  "admin.competitions.hiddenBadge": {
    "ru": "Скрыто",
    "en": "Hidden"
  },
  "admin.competitions.hiddenSince": {
    "ru": "Скрыто от участников: {when}",
    "en": "Hidden from participants: {when}"
  },
  "admin.competitions.unpublishHeading": {
    "ru": "Снять «{name}» с публикации?",
    "en": "Unpublish “{name}”?"
  },
  "admin.competitions.unpublishBody": {
    "ru": "Соревнование пропадёт из списка, а по ссылке участники увидят «Такого соревнования нет». Новые посылки не принимаются. Посылки, которые уже в очереди или проверяются, досчитаются как обычно. Задание, файлы, участники, посылки и лидерборд сохранятся: «Опубликовать снова» вернёт всё как было.",
    "en": "The competition disappears from the list, and its link tells participants “No such competition.” New submissions are not accepted. Submissions already queued or being checked finish and are scored as usual. The task, files, participants, submissions and leaderboard are all kept: “Publish again” brings everything back as it was."
  },
  "admin.competitions.openPrivate": {
    "ru": "Открыть приватный лидерборд",
    "en": "Open the private leaderboard"
  },
  "admin.competitions.runningNow": {
    "ru": "ИСПОЛНЯЕТСЯ СЕЙЧАС",
    "en": "RUNNING NOW"
  },
  "admin.competitions.cellOf": {
    "ru": "ячейка {done} из {total}",
    "en": "cell {done} of {total}"
  },
  "admin.competitions.ofClock": {
    "ru": "{now} из {limit}",
    "en": "{now} of {limit}"
  },
  "admin.competitions.kill": {
    "ru": "Убить",
    "en": "Kill"
  },
  "admin.competitions.nothingRunning": {
    "ru": "Сейчас ничего не исполняется.",
    "en": "Nothing is running right now."
  },
  "admin.competitions.waitingHead": {
    "ru": "ЖДУТ · {count}",
    "en": "WAITING · {count}"
  },
  "admin.competitions.queueEmpty": {
    "ru": "Очередь пуста.",
    "en": "The queue is empty."
  },
  "admin.competitions.waitingElsewhere": {
    "ru": "и ещё {count} в других соревнованиях",
    "en": "and {count} more in other competitions"
  },
  "admin.competitions.fairQueue": {
    "ru": "Очередь честная: у кого уже что-то исполняется, тот пропускает остальных вперёд.",
    "en": "The queue is fair: whoever already has something running lets the others go first."
  },
  "admin.competitions.eta": {
    "ru": "≈ {time}",
    "en": "≈ {time}"
  },
  "admin.competitions.etaSoon": {
    "ru": "вот-вот",
    "en": "any moment"
  },
  "admin.competitions.etaUnknown": {
    "ru": "неизвестно",
    "en": "unknown"
  },
  "admin.competitions.sum.submissions": {
    "ru": "ПОСЫЛОК",
    "en": "SUBMISSIONS"
  },
  "admin.competitions.sum.scored": {
    "ru": "ДОШЛИ ДО ЧИСЛА",
    "en": "REACHED A SCORE"
  },
  "admin.competitions.sum.notebookFailed": {
    "ru": "УПАЛА ТЕТРАДЬ",
    "en": "NOTEBOOK FAILED"
  },
  "admin.competitions.sum.rejected": {
    "ru": "ОТВЕТ НЕ ПРИНЯТ",
    "en": "ANSWER REJECTED"
  },
  "admin.competitions.sum.timedOut": {
    "ru": "ВЫШЛО ВРЕМЯ",
    "en": "OUT OF TIME"
  },
  "admin.competitions.median": {
    "ru": "Медиана исполнения {span}.",
    "en": "Median run {span}."
  },
  "admin.competitions.worstCell": {
    "ru": "Чаще всего тетради падают на ячейке {cell} — {hits} посылок из {total}.",
    "en": "Notebooks most often die on cell {cell} — {hits} submissions out of {total}."
  },
  "admin.competitions.noSubmissions": {
    "ru": "Посылок ещё нет",
    "en": "No submissions yet"
  },
  "admin.competitions.noSubmissionsHint": {
    "ru": "Дайте классу адрес {link} — и первая тетрадь приедет сюда.",
    "en": "Give the class the address {link} — the first notebook will land here."
  },
  "admin.competitions.stateRunning": {
    "ru": "исполняется",
    "en": "running"
  },
  "admin.competitions.stateQueued": {
    "ru": "в очереди",
    "en": "in queue"
  },
  "admin.competitions.outcome.metricFailed": {
    "ru": "Ошибка в вашем коде, не у участника: посылка в счёт не пошла и ждёт пересчёта.",
    "en": "The error is in your code, not the participant's: this submission did not count and is waiting to be rescored."
  },
  "admin.competitions.outcome.newBest": {
    "ru": "новый лучший результат соревнования",
    "en": "a new best result for the competition"
  },
  "admin.competitions.outcome.chosen": {
    "ru": "выбрана автором в зачёт",
    "en": "picked by its author to count"
  },
  "admin.competitions.outcome.cellFailed": {
    "ru": "ячейка {cell}",
    "en": "cell {cell}"
  },
  "admin.competitions.entrantSees": {
    "ru": "Участник видит: «{text}».",
    "en": "The participant sees: “{text}”."
  },
  "admin.competitions.fixAndRescore": {
    "ru": "Исправить метрику и пересчитать всех",
    "en": "Fix the metric and rescore everyone"
  },
  "admin.competitions.submissionMenu": {
    "ru": "Действия: посылка #{number}",
    "en": "Actions: submission #{number}"
  },
  "admin.competitions.menu.notebook": {
    "ru": "Открыть исполненную тетрадь",
    "en": "Open the executed notebook"
  },
  "admin.competitions.menu.output": {
    "ru": "Весь вывод",
    "en": "All output"
  },
  "admin.competitions.menu.rerun": {
    "ru": "Исполнить заново",
    "en": "Run again"
  },
  "admin.competitions.menu.rescore": {
    "ru": "Пересчитать метрику",
    "en": "Rescore the metric"
  },
  // The English names what the item does in the words the entrant then reads
  // (competitions.note.droppedByTeacher): the submission is cancelled and
  // leaves the standings, which "Do not count it" left to guesswork.
  "admin.competitions.menu.drop": {
    "ru": "Не засчитывать",
    "en": "Drop from the standings"
  },
  "admin.competitions.moreRows": {
    "ru": {
      "one": "Ещё {count} строка не показана.",
      "few": "Ещё {count} строки не показаны.",
      "many": "Ещё {count} строк не показано.",
      "other": "Ещё {count} строки не показаны."
    },
    "en": {
      "one": "{count} more row is not shown.",
      "other": "{count} more rows are not shown."
    }
  },
  "admin.competitions.showAll": {
    "ru": "Показать все",
    "en": "Show all"
  },
  // Names every item of a row's menu (competitions/Live.svelte), in the
  // menu's own words; it had missed rescoring.
  "admin.competitions.feedNote": {
    "ru": "В меню строки: открыть исполненную тетрадь · весь вывод · исполнить заново · пересчитать метрику · не засчитывать. Приватный столбец видите только вы — участникам он откроется после дедлайна.",
    "en": "In a row's menu: open the executed notebook · all output · run again · rescore the metric · drop from the standings. The private column is yours alone — participants get it after the deadline."
  },
  "admin.competitions.noEntrants": {
    "ru": "Участников ещё нет",
    "en": "No participants yet"
  },
  "admin.competitions.noEntrantsHint": {
    "ru": "Человек становится участником, когда впервые открывает соревнование и называет себя. Ключ входа он получает там же.",
    "en": "A person becomes a participant the first time they open the competition and give a name. That is also where they get their sign-in key."
  },
  "admin.competitions.keyRevoked": {
    "ru": "ключ отключён",
    "en": "key turned off"
  },
  "admin.competitions.rotateKey": {
    "ru": "Выдать новый ключ",
    "en": "Issue a new key"
  },
  "admin.competitions.keyNote": {
    "ru": "Ключ входа возвращает человека с другого устройства. Новый ключ отключает старый в ту же секунду.",
    "en": "The sign-in key brings a person back from another device. A new key turns the old one off the same second."
  },
  "admin.competitions.addEntrant": {
    "ru": "Добавить участника",
    "en": "Add a participant"
  },
  "admin.competitions.addEntrantNote": {
    "ru": "Участник получит ключ входа — передайте его человеку. Он сразу вступает в это соревнование и появляется в списке.",
    "en": "The participant gets a sign-in key — pass it on to them. They join this competition at once and appear in the list."
  },
  "admin.competitions.addedKey": {
    "ru": "Ключ входа для {name}:",
    "en": "Sign-in key for {name}:"
  },
  "admin.competitions.keyWithheld": {
    "ru": "Ключ скрыт: участник есть и в соревнованиях, которые ведёте не вы. Ключ покажет владелец.",
    "en": "The key is hidden: this person also takes part in competitions you do not run. An owner can show it."
  },
  "admin.competitions.otherCourseRun": {
    "ru": "Посылка другого курса",
    "en": "Another course's submission"
  },
  "admin.competitions.courseMeta": {
    "ru": "курс «{name}»",
    "en": "course “{name}”"
  },
  "admin.competitions.courseLabel": {
    "ru": "Курс",
    "en": "Course"
  },
  "admin.competitions.noCourse": {
    "ru": "Без курса",
    "en": "No course"
  },
  "admin.competitions.courseNotYours": {
    "ru": "Курс, который вы не ведёте",
    "en": "A course you do not teach"
  },
  "admin.competitions.courseHint": {
    "ru": "Видно преподавателям курса, автору и владельцам.",
    "en": "Visible to the course's teachers, its author and the owners."
  },
  "admin.competitions.noCourseHint": {
    "ru": "Видно автору и владельцам.",
    "en": "Visible to its author and the owners."
  },
  "admin.competitions.renameEntrantNote": {
    "ru": "Имя сменится во всех соревнованиях этого участника сразу; ключ входа останется прежним.",
    "en": "The name changes in all of this person's competitions at once; the sign-in key stays the same."
  },
  "admin.competitions.noBoard": {
    "ru": "Лидерборда пока нет",
    "en": "No leaderboard yet"
  },
  "admin.competitions.kindHead": {
    "ru": "ЧТО СДАЮТ УЧАСТНИКИ",
    "en": "WHAT PARTICIPANTS SUBMIT"
  },
  "admin.competitions.kindNotebook": {
    "ru": "Тетрадь .ipynb",
    "en": "Notebook .ipynb"
  },
  "admin.competitions.kindFile": {
    "ru": "Файл с ответами",
    "en": "Predictions file"
  },
  "admin.competitions.answerFileLabel": {
    "ru": "Имя и формат файла",
    "en": "File name and format"
  },
  "admin.competitions.kindNotebookNote": {
    "ru": "Сервер запускает тетрадь с нуля в изолированном контейнере без сети и оценивает файл ответов, который она создала.",
    "en": "The server runs the notebook from scratch in an isolated container without network and scores the file it wrote."
  },
  "admin.competitions.kindFileNoteCsv": {
    "ru": "Участник считает прогнозы у себя и загружает готовый .csv до {mb} МБ; сервер сверяет колонку id и считает метрику.",
    "en": "Participants compute predictions locally and upload a .csv file up to {mb} MB; the server aligns the id column and scores the metric."
  },
  "admin.competitions.kindFileNoteRaw": {
    "ru": "Участник загружает готовый файл {ext} до {mb} МБ; метрика читает пути к ответам и посылке через score_files(solution, submission).",
    "en": "Participants upload a ready {ext} file up to {mb} MB; the metric reads paths via score_files(solution, submission)."
  },
  "admin.competitions.kindLockedNote": {
    "ru": "Формат посылок зафиксирован после открытия или первой посылки.",
    "en": "The submission format is locked once the competition opens or receives a submission."
  },
  "admin.competitions.dataHintFile": {
    "ru": "Открытые файлы участник скачивает во вкладке «Задача и данные». Ответы не покидают сервер и передаются только проверяющему коду метрики.",
    "en": "Participants download the open files on the Task and data tab. The answers never leave the server and go only to the metric container."
  },
  "admin.competitions.openFilesHeadFile": {
    "ru": "ВИДЯТ УЧАСТНИКИ · ОТКРЫТЫЕ ФАЙЛЫ",
    "en": "PARTICIPANTS SEE · OPEN FILES"
  },
  "admin.competitions.publicPercentUnitRaw": {
    "ru": "% — публичная часть (split_ids)",
    "en": "% — the public part (split_ids)"
  },
  "admin.competitions.splitByMetric": {
    "ru": "Публичную и приватную оценку считает score_files(solution, submission); доля доступна через colloq_metric.split_ids.",
    "en": "score_files(solution, submission) returns the public and private scores; the share is available via colloq_metric.split_ids."
  },
  "admin.competitions.section.baselineFile": {
    "ru": "Образцовый ответ",
    "en": "Sample submission"
  },
  "admin.competitions.baselineFileHint": {
    "ru": "Эталонный файл {ext}, который проходит проверку метрикой и встаёт в лидерборд строкой «бейзлайн». Пока он не дошёл до числа, соревнование не открыть.",
    "en": "A sample {ext} file checked by the metric and placed on the leaderboard as the “baseline” row. Until it reaches a score, the competition cannot open."
  },
  "admin.competitions.noBaselineFileTitle": {
    "ru": "Образцового ответа ещё нет",
    "en": "No sample submission yet"
  },
  "admin.competitions.noBaselineFileHint": {
    "ru": "Файл {ext} до {mb} МБ — проверяет, что ключ ответов и код метрики сходятся в число.",
    "en": "A {ext} file up to {mb} MB — verifies that the answer key and the metric code produce a score."
  },
  "admin.competitions.baselineFilePassed": {
    "ru": "Проверен метрикой в окружении {env}. Эта строка встанет в лидерборд отметкой «бейзлайн».",
    "en": "Scored by the metric in the {env} environment. This row goes on the leaderboard marked “baseline”."
  },
  "admin.competitions.baselineFileWaiting": {
    "ru": "Проверка запускает код метрики на этом файле в отдельном контейнере без сети.",
    "en": "The check runs the metric code on this file in a separate container with no network."
  },
  "admin.competitions.checkBaselineFile": {
    "ru": "Проверить метрикой",
    "en": "Check with metric"
  },
  "admin.competitions.metricHintRaw": {
    "ru": "Функция score_files(solution, submission) получает пути pathlib.Path к скрытым ответам и посылке и возвращает {'public': …, 'private': …}. colloq_metric.split_ids(ids) делит ключи по записанному зерну; ParticipantVisibleError участник прочтёт дословно.",
    "en": "score_files(solution, submission) receives pathlib.Path paths to the hidden answers and the submission and returns {'public': …, 'private': …}. colloq_metric.split_ids(ids) splits keys with the recorded seed; a ParticipantVisibleError is shown to the participant verbatim."
  },
  "admin.competitions.presetRawFiles": {
    "ru": "Файлы (score_files)",
    "en": "Files (score_files)"
  },
  "admin.competitions.section.runFile": {
    "ru": "Проверка и дневной лимит",
    "en": "Scoring and daily limit"
  },
  "admin.competitions.runFileHint": {
    "ru": "Тетради не запускаются: сервер только считает метрику в выбранном окружении (до 60 с, без сети).",
    "en": "No notebooks run: the server only computes the metric in the chosen environment (up to 60 s, no network)."
  },
  "admin.competitions.metricEnvironmentHint": {
    "ru": "окружение, в котором исполняется код метрики",
    "en": "the environment the metric code runs in"
  },
  "admin.competitions.rule.freeTextFile": {
    "ru": "Ответ не принят (ParticipantVisibleError) или сбой кода метрики — дневной лимит не тратят.",
    "en": "A rejected answer (ParticipantVisibleError) or a metric error does not spend the daily limit."
  },
  "admin.competitions.menu.downloadSubmission": {
    "ru": "Скачать отправленный файл",
    "en": "Download the submitted file"
  },
  "admin.competitions.feedNoteFile": {
    "ru": "В меню строки: скачать отправленный файл · весь вывод · пересчитать метрику · не засчитывать. Приватный столбец видите только вы — участникам он откроется после дедлайна.",
    "en": "In a row's menu: download the submitted file · all output · rescore the metric · drop from the standings. The private column is yours alone — participants get it after the deadline."
  },
  "admin.competitions.noSubmissionsHintFile": {
    "ru": "Дайте классу адрес {link} — и первый файл с ответами приедет сюда.",
    "en": "Give the class the address {link} — the first predictions file will land here."
  },
  "admin.competitions.descriptionPlaceholderFile": {
    "ru": "## Задача\nЧто предсказывать и по каким данным.\n\n## Что отправить\nФайл {file} с прогнозами для теста.",
    "en": "## Task\nWhat to predict, and from which data.\n\n## What to submit\nA {file} file with predictions for the test."
  },
  "admin.competitions.downloadBoard": {
    "ru": "Скачать CSV",
    "en": "Download CSV"
  },
  "admin.competitions.csv.publicPlace": {
    "ru": "Место public",
    "en": "Public place"
  },
  "admin.competitions.csv.entrant": {
    "ru": "Участник",
    "en": "Participant"
  },
  "admin.competitions.csv.publicScore": {
    "ru": "Результат public",
    "en": "Public score"
  },
  "admin.competitions.csv.privatePlace": {
    "ru": "Место private",
    "en": "Private place"
  },
  "admin.competitions.csv.privateScore": {
    "ru": "Результат private",
    "en": "Private score"
  },
  "admin.competitions.noBoardHint": {
    "ru": "В него встают посылки, дошедшие до числа. Пока таких нет.",
    "en": "It fills with submissions that reached a score. There are none yet."
  },
  "admin.competitions.boardBothOpen": {
    "ru": "Приватный лидерборд открыт: класс видит обе колонки.",
    "en": "The private leaderboard is open: the class sees both columns."
  },
  "admin.competitions.boardBothHidden": {
    "ru": "Приватную колонку видите только вы — участникам она откроется после дедлайна.",
    "en": "The private column is yours alone — participants get it after the deadline."
  },
  "admin.competitions.unknownEntrant": {
    "ru": "участник",
    "en": "participant"
  },
  "admin.competitions.runNotebook": {
    "ru": "ТЕТРАДЬ",
    "en": "NOTEBOOK"
  },
  "admin.competitions.runMetric": {
    "ru": "МЕТРИКА",
    "en": "METRIC"
  },
  "admin.competitions.noRuns": {
    "ru": "Прогонов не было.",
    "en": "There were no runs."
  },
  "admin.competitions.artifacts": {
    "ru": "ЧТО ОСТАЛОСЬ НА ДИСКЕ",
    "en": "WHAT IS LEFT ON DISK"
  },
  "admin.competitions.noArtifacts": {
    "ru": "От прогона ничего не осталось: каталог уже убран.",
    "en": "Nothing is left of the run: the folder has been swept."
  },
  "admin.competitions.metricUnnamed": {
    "ru": "метрика",
    "en": "metric"
  },
  "admin.resourcesTab.title": {
    "ru": "Ресурсы",
    "en": "Resources"
  },
  "admin.resourcesTab.subtitle": {
    "ru": "Сколько машины получает каждая часть занятия и где она считается. Это значения по умолчанию: у занятия и соревнования их можно поменять.",
    "en": "How much of the machine each part of a class gets, and where it runs. These are defaults: a class or a competition can change its own."
  },
  "admin.resourcesTab.loading": {
    "ru": "Загружаем ресурсы…",
    "en": "Loading resources…"
  },
  "admin.resourcesTab.readOnly": {
    "ru": "Менять эти числа может только владелец.",
    "en": "Only an owner can change these numbers."
  },
  "admin.resourcesTab.unsaved": {
    "ru": {
      "one": "{count} изменение не сохранено",
      "few": "{count} изменения не сохранены",
      "many": "{count} изменений не сохранено",
      "other": "{count} изменения не сохранены"
    },
    "en": {
      "one": "{count} unsaved change",
      "other": "{count} unsaved changes"
    }
  },
  "admin.resourcesTab.was": {
    "ru": "было {value}",
    "en": "was {value}"
  },
  "admin.resourcesTab.wasSameAsRoom": {
    "ru": "было как у комнаты",
    "en": "was the same as the room"
  },
  "admin.resourcesTab.willForget": {
    "ru": "после сохранения — как в .env или по умолчанию",
    "en": "after saving: as in .env or the default"
  },
  "admin.resourcesTab.sourceSaved": {
    "ru": "сохранено здесь",
    "en": "saved here"
  },
  "admin.resourcesTab.backToEnv": {
    "ru": "вернуть как в .env",
    "en": "back to .env"
  },
  "admin.resourcesTab.backToDefault": {
    "ru": "вернуть умолчание",
    "en": "back to the default"
  },
  "admin.resourcesTab.sourceEnv": {
    "ru": "из .env:",
    "en": "from .env:"
  },
  "admin.resourcesTab.sourceDefault": {
    "ru": "по умолчанию",
    "en": "default"
  },
  "admin.resourcesTab.machineTitle": {
    "ru": "Как поделена машина",
    "en": "How the machine is divided"
  },
  "admin.resourcesTab.machineNote": {
    "ru": "Что обещано прямо сейчас: запущенные комнаты, личные тетради и исполнители соревнований по их пределам. Память делить нельзя — ядра можно: посылки просто пойдут медленнее.",
    "en": "What is promised right now: running rooms, personal notebooks and competition executors, by their limits. Memory cannot be shared — cores can: submissions just run slower."
  },
  "admin.resourcesTab.memory": {
    "ru": "Память",
    "en": "Memory"
  },
  "admin.resourcesTab.cores": {
    "ru": "Ядра",
    "en": "Cores"
  },
  "admin.resourcesTab.ofPromisedGb": {
    "ru": "из {total} ГБ обещано",
    "en": "of {total} GB promised"
  },
  "admin.resourcesTab.ofPromised": {
    "ru": "из {total} обещано",
    "en": "of {total} promised"
  },
  "admin.resourcesTab.freeGb": {
    "ru": "свободно {value} ГБ",
    "en": "{value} GB free"
  },
  "admin.resourcesTab.shortGb": {
    "ru": "не хватает {value} ГБ",
    "en": "{value} GB short"
  },
  "admin.resourcesTab.rooms": {
    "ru": "Комнаты",
    "en": "Rooms"
  },
  "admin.resourcesTab.roomsDetail": {
    "ru": {
      "one": "{count} запущена · {memory} ГБ",
      "few": "{count} запущены · {memory} ГБ",
      "many": "{count} запущено · {memory} ГБ",
      "other": "{count} запущено · {memory} ГБ"
    },
    "en": {
      "one": "{count} running · {memory} GB",
      "other": "{count} running · {memory} GB"
    }
  },
  "admin.resourcesTab.notebooks": {
    "ru": "Личные тетради",
    "en": "Personal notebooks"
  },
  "admin.resourcesTab.notebooksDetail": {
    "ru": {
      "one": "{count} класс · {memory} ГБ",
      "few": "{count} класса · {memory} ГБ",
      "many": "{count} классов · {memory} ГБ",
      "other": "{count} класса · {memory} ГБ"
    },
    "en": {
      "one": "{count} class · {memory} GB",
      "other": "{count} classes · {memory} GB"
    }
  },
  "admin.resourcesTab.competitions": {
    "ru": "Соревнования",
    "en": "Competitions"
  },
  "admin.resourcesTab.competitionsDetail": {
    "ru": {
      "one": "{count} исполнитель × {memory} ГБ",
      "few": "{count} исполнителя × {memory} ГБ",
      "many": "{count} исполнителей × {memory} ГБ",
      "other": "{count} исполнителя × {memory} ГБ"
    },
    "en": {
      "one": "{count} executor × {memory} GB",
      "other": "{count} executors × {memory} GB"
    }
  },
  "admin.resourcesTab.metricsDetail": {
    "ru": {
      "one": "{count} оценка × {memory} ГБ",
      "few": "{count} оценки × {memory} ГБ",
      "many": "{count} оценок × {memory} ГБ",
      "other": "{count} оценки × {memory} ГБ"
    },
    "en": {
      "one": "{count} metric × {memory} GB",
      "other": "{count} metrics × {memory} GB"
    }
  },
  "admin.resourcesTab.free": {
    "ru": "Свободно",
    "en": "Free"
  },
  "admin.resourcesTab.freeDetail": {
    "ru": "{memory} ГБ · {reserve} ГБ системе",
    "en": "{memory} GB · {reserve} GB kept for the system"
  },
  "admin.resourcesTab.overcommitNote": {
    "ru": "Если все исполнители соревнований займут память разом, её не хватит: ядро, которому не достанется памяти, упадёт. Уменьшите память посылки или число исполнителей.",
    "en": "If every competition executor takes its memory at once, there will not be enough: a kernel left without memory is killed. Lower the submission memory or the number of executors."
  },
  "admin.resourcesTab.incompleteNote": {
    "ru": "Docker не ответил на перепись контейнеров — полоса показывает меньше, чем обещано на самом деле.",
    "en": "Docker did not answer the container census — the bar shows less than is really promised."
  },
  "admin.resourcesTab.coresShared": {
    "ru": "ядра делятся — это нормально",
    "en": "cores are shared — that is fine"
  },
  "admin.resourcesTab.coresNote": {
    "ru": "{rooms} — комнаты, {own} — личные тетради, {queue} — исполнители соревнований. Потоки numpy и torch в каждом контейнере ограничены его ядрами, поэтому соседи не отнимают друг у друга машину.",
    "en": "{rooms} for rooms, {own} for personal notebooks, {queue} for competition executors. numpy and torch threads in each container are capped at its cores, so neighbours do not take the machine from each other."
  },
  "admin.resourcesTab.gpus": {
    "ru": "Видеокарты",
    "en": "GPUs"
  },
  "admin.resourcesTab.gpusOnMachine": {
    "ru": {
      "one": "карта на машине",
      "few": "карты на машине",
      "many": "карт на машине",
      "other": "карты на машине"
    },
    "en": {
      "one": "card on the machine",
      "other": "cards on the machine"
    }
  },
  "admin.resourcesTab.gpusFree": {
    "ru": {
      "one": "свободна {count} карта",
      "few": "свободны {count} карты",
      "many": "свободно {count} карт",
      "other": "свободно {count} карты"
    },
    "en": {
      "one": "{count} card free",
      "other": "{count} cards free"
    }
  },
  "admin.resourcesTab.gpusBusyOne": {
    "ru": "свободной нет — карта при деле",
    "en": "none free — the card is in use"
  },
  "admin.resourcesTab.gpusBusyTwo": {
    "ru": "свободных нет — обе при деле",
    "en": "none free — both are in use"
  },
  "admin.resourcesTab.gpusBusyAll": {
    "ru": "свободных нет — все при деле",
    "en": "none free — all are in use"
  },
  "admin.resourcesTab.gpuClasses": {
    "ru": "Классы",
    "en": "Classes"
  },
  "admin.resourcesTab.gpuSubmissions": {
    "ru": "Посылки",
    "en": "Submissions"
  },
  "admin.resourcesTab.gpuCount": {
    "ru": {
      "one": "{count} карта",
      "few": "{count} карты",
      "many": "{count} карт",
      "other": "{count} карты"
    },
    "en": {
      "one": "{count} card",
      "other": "{count} cards"
    }
  },
  "admin.resourcesTab.gpuWholePerClass": {
    "ru": "целиком на класс",
    "en": "a whole card per class"
  },
  "admin.resourcesTab.gpuAtOnce": {
    "ru": "по {count} сразу",
    "en": "{count} at once"
  },
  "admin.resourcesTab.gpuWholePerRun": {
    "ru": "каждой посылке целиком",
    "en": "a whole card per submission"
  },
  "admin.resourcesTab.gpuSliceShort": {
    "ru": "срез ≈\u00a0{value}\u00a0ГБ",
    "en": "share ≈\u00a0{value}\u00a0GB"
  },
  "admin.resourcesTab.gpusNote": {
    "ru": "Карта одна на двоих не бывает: класс и посылки никогда не делят видеопамять.",
    "en": "A card is never shared between the two: a class and submissions never share GPU memory."
  },
  "admin.resourcesTab.disk": {
    "ru": "Диск",
    "en": "Disk"
  },
  "admin.resourcesTab.diskData": {
    "ru": "Диск данных",
    "en": "Data disk"
  },
  "admin.resourcesTab.diskDataNote": {
    "ru": "База, загрузки и файлы соревнований.",
    "en": "The database, uploads and competition files."
  },
  "admin.resourcesTab.diskWorkspace": {
    "ru": "Диск комнат",
    "en": "Rooms disk"
  },
  "admin.resourcesTab.diskWorkspaceNote": {
    "ru": "Папки занятий: всё, что загружают и пишут ячейки.",
    "en": "Class folders: everything uploaded and written by cells."
  },
  "admin.resourcesTab.ofUsedGb": {
    "ru": "из {total} ГБ занято",
    "en": "of {total} GB used"
  },
  "admin.resourcesTab.diskLowNote": {
    "ru": "Свободно меньше 15 % или 10 ГБ. Когда место кончится, тетради перестанут сохраняться во всех комнатах. Удалите старые резервные копии и ненужные файлы комнат или добавьте диску места.",
    "en": "Less than 15% or 10 GB is free. When the space runs out, notebooks stop saving in every room. Delete old backups and room files nobody needs, or give the disk more space."
  },
  "admin.resourcesTab.roomTitle": {
    "ru": "Комната по умолчанию",
    "en": "Default room"
  },
  "admin.resourcesTab.roomNote": {
    "ru": "Общее ядро занятия — тетрадь, в которой работают все вместе. Новые занятия берут эти числа; у каждого их можно поменять и во время пары.",
    "en": "A class's shared kernel — the notebook everyone works in together. New classes take these numbers; each can change its own, during class too."
  },
  "admin.resourcesTab.brokerNote": {
    "ru": "Ядра на этом сервере запускает k3s: память и ядра комнат он берёт из своих настроек, и числа ниже на него не действуют.",
    "en": "On this server k3s runs the kernels: it sizes rooms from its own settings, and the numbers below do not apply to it."
  },
  "admin.resourcesTab.brokerNotebooksOff": {
    "ru": "Тетради соревнований на этом сервере выключены («только метрики»), а под Kubernetes машин для посылок нет: ни одна посылка не посчитается, пока их не включить.",
    "en": "Competition notebooks on this server are off (metrics only), and under Kubernetes there are no machines for submissions: no submission runs until they are back on."
  },
  "admin.resourcesTab.brokerNotebooksOn": {
    "ru": "Включить тетради на этом сервере",
    "en": "Turn notebooks on this server back on"
  },
  "admin.resourcesTab.brokerNotebooksPending": {
    "ru": "Тетради включатся, когда вы сохраните изменения.",
    "en": "Notebooks come back on once you save the changes."
  },
  "admin.resourcesTab.gpuMemory": {
    "ru": "На GPU-окружениях",
    "en": "On GPU environments"
  },
  "admin.resourcesTab.unitGb": {
    "ru": "ГБ",
    "en": "GB"
  },
  "admin.resourcesTab.unitCores": {
    "ru": "ядра",
    "en": "cores"
  },
  "admin.resourcesTab.perEnvironment": {
    "ru": "Для окружений в .env задано отдельно, и это главнее чисел выше:",
    "en": "Set per environment in .env, and these win over the numbers above:"
  },
  "admin.resourcesTab.notebooksTitle": {
    "ru": "Личные тетради студентов",
    "en": "Students' personal notebooks"
  },
  "admin.resourcesTab.notebooksNote": {
    "ru": "У каждого своя тетрадь и своё ядро, но все они живут в одном контейнере занятия и делят его память. Считайте на весь класс — около полутора гигабайт на человека.",
    "en": "Everyone has their own notebook and kernel, but they all live in one container per class and share its memory. Count for the whole class — about one and a half gigabytes per person."
  },
  "admin.resourcesTab.memoryPerClass": {
    "ru": "Память на класс",
    "en": "Memory per class"
  },
  "admin.resourcesTab.sameAsRoom": {
    "ru": "как у комнаты",
    "en": "same as the room"
  },
  "admin.resourcesTab.classOf": {
    "ru": "На класс из",
    "en": "For a class of"
  },
  "admin.resourcesTab.perNotebook": {
    "ru": {
      "one": "человека — по {memory} ГБ и {cpus} ядра на тетрадь",
      "few": "человек — по {memory} ГБ и {cpus} ядра на тетрадь",
      "many": "человек — по {memory} ГБ и {cpus} ядра на тетрадь",
      "other": "человека — по {memory} ГБ и {cpus} ядра на тетрадь"
    },
    "en": {
      "one": "person — {memory} GB and {cpus} cores per notebook",
      "other": "people — {memory} GB and {cpus} cores per notebook"
    }
  },
  "admin.resourcesTab.ownMax": {
    "ru": "Живых ядер не больше",
    "en": "Live kernels at most"
  },
  "admin.resourcesTab.unitPerClass": {
    "ru": "на занятие",
    "en": "per class"
  },
  "admin.resourcesTab.ownIdle": {
    "ru": "Гасить после",
    "en": "Stop after"
  },
  "admin.resourcesTab.unitIdleMinutes": {
    "ru": "мин простоя",
    "en": "idle min"
  },
  "admin.resourcesTab.ownMaxNote": {
    "ru": "Следующая тетрадь подождёт, пока освободится место. Погашенное ядро теряет переменные, текст тетради остаётся. 0 минут — не гасить.",
    "en": "The next notebook waits until a place frees up. A stopped kernel loses its variables; the notebook's text stays. 0 minutes: never stop."
  },
  "admin.resourcesTab.roomIdle": {
    "ru": "Пустая комната отпускает ядро через",
    "en": "An empty room releases its kernel after"
  },
  "admin.resourcesTab.unitRoomIdleMinutes": {
    "ru": "мин",
    "en": "min"
  },
  "admin.resourcesTab.roomIdleNote": {
    "ru": "Когда в комнате никого нет и ничего не считается, ядро занятия освобождает память через это время: переменные теряются, файлы остаются. От 5 минут; 0 — не отпускать.",
    "en": "When nobody is in the room and nothing is computing, the class kernel frees its memory after this long: the variables are lost, the files stay. From 5 minutes; 0: never."
  },
  "admin.resourcesTab.running.title": {
    "ru": "Работают сейчас",
    "en": "Running now"
  },
  "admin.resourcesTab.running.note": {
    "ru": "Что держит память прямо сейчас. Резерв — это потолок ядра: пока контейнер запущен, другим занятиям его не отдать, даже если внутри почти пусто.",
    "en": "What holds memory right now. A reservation is a kernel’s ceiling: while its container runs, no other class can have it, even when almost nothing is used inside."
  },
  "admin.resourcesTab.running.noteTeacher": {
    "ru": "Что держит память прямо сейчас. Занятия и соревнования других курсов видны только цифрами — серым квадратом.",
    "en": "What holds memory right now. Other courses’ classes and competitions show as numbers only, with a grey square."
  },
  "admin.resourcesTab.running.loading": {
    "ru": "Смотрю, что запущено…",
    "en": "Checking what is running…"
  },
  "admin.resourcesTab.running.loadFailed": {
    "ru": "Не удалось узнать, что запущено.",
    "en": "Could not find out what is running."
  },
  "admin.resourcesTab.running.empty": {
    "ru": "Сейчас ни одно ядро не запущено.",
    "en": "No kernel is running right now."
  },
  "admin.resourcesTab.running.incomplete": {
    "ru": "Среда исполнения ответила не полностью: часть контейнеров может не попасть в список.",
    "en": "The runtime did not answer in full: some containers may be missing from the list."
  },
  "admin.resourcesTab.running.held": {
    "ru": {
      "one": "{count} контейнер держит",
      "few": "{count} контейнера держат",
      "many": "{count} контейнеров держат",
      "other": "{count} контейнера держат"
    },
    "en": {
      "one": "{count} container holds",
      "other": "{count} containers hold"
    }
  },
  "admin.resourcesTab.running.gb": {
    "ru": "{value}\u00a0ГБ",
    "en": "{value}\u00a0GB"
  },
  "admin.resourcesTab.running.realUse": {
    "ru": "реально занято",
    "en": "really in use"
  },
  "admin.resourcesTab.running.useUnknown": {
    "ru": "расход неизвестен",
    "en": "use unknown"
  },
  "admin.resourcesTab.running.stopIdle": {
    "ru": "Остановить простаивающие ({count}) · освободит {memory}\u00a0ГБ",
    "en": "Stop idle ({count}) · frees {memory}\u00a0GB"
  },
  "admin.resourcesTab.running.ownerOnly": {
    "ru": "Останавливать ядра может владелец сервера",
    "en": "Only the server owner can stop kernels"
  },
  "admin.resourcesTab.running.col.class": {
    "ru": "Занятие",
    "en": "Class"
  },
  "admin.resourcesTab.running.col.now": {
    "ru": "Сейчас",
    "en": "Now"
  },
  "admin.resourcesTab.running.col.books": {
    "ru": "Тетради",
    "en": "Notebooks"
  },
  "admin.resourcesTab.running.col.memory": {
    "ru": "Память",
    "en": "Memory"
  },
  "admin.resourcesTab.running.col.cores": {
    "ru": "Ядра",
    "en": "Cores"
  },
  "admin.resourcesTab.running.busy.cell": {
    "ru": "считает",
    "en": "computing"
  },
  "admin.resourcesTab.running.busy.queue": {
    "ru": "считает очередь",
    "en": "running a queue"
  },
  "admin.resourcesTab.running.busy.attempt": {
    "ru": "считает попытку",
    "en": "running an attempt"
  },
  "admin.resourcesTab.running.busy.terminal": {
    "ru": "терминал занят",
    "en": "terminal busy"
  },
  "admin.resourcesTab.running.busy.starting": {
    "ru": "запускается",
    "en": "starting"
  },
  "admin.resourcesTab.running.busy.restarting": {
    "ru": "перезапускается",
    "en": "restarting"
  },
  "admin.resourcesTab.running.busyFor": {
    "ru": "идёт {time}",
    "en": "for {time}"
  },
  "admin.resourcesTab.running.people": {
    "ru": "в\u00a0комнате {people}",
    "en": "{people} in the room"
  },
  "admin.resourcesTab.running.runningFor": {
    "ru": "занятие идёт {time}",
    "en": "class on for {time}"
  },
  "admin.resourcesTab.running.idleFor": {
    "ru": "пусто {time}",
    "en": "empty for {time}"
  },
  "admin.resourcesTab.running.idleNow": {
    "ru": "пусто",
    "en": "empty"
  },
  "admin.resourcesTab.running.stopsIn": {
    "ru": "сам остановится через {time}",
    "en": "stops by itself in {time}"
  },
  "admin.resourcesTab.running.stopsSoon": {
    "ru": "остановится с минуты на минуту",
    "en": "stops any minute now"
  },
  "admin.resourcesTab.running.neverStops": {
    "ru": "не остановится сам",
    "en": "will not stop by itself"
  },
  "admin.resourcesTab.running.stopping": {
    "ru": "останавливается…",
    "en": "stopping…"
  },
  "admin.resourcesTab.running.hiddenClass": {
    "ru": "Другое занятие",
    "en": "Another class"
  },
  "admin.resourcesTab.running.hiddenRun": {
    "ru": "Посылка соревнования",
    "en": "Competition submission"
  },
  "admin.resourcesTab.running.hiddenOn": {
    "ru": "идёт",
    "en": "in progress"
  },
  "admin.resourcesTab.running.hiddenIdle": {
    "ru": "простаивает",
    "en": "idle"
  },
  "admin.resourcesTab.running.unnamed": {
    "ru": "без названия",
    "en": "untitled"
  },
  "admin.resourcesTab.running.minutes": {
    "ru": "{count}\u00a0мин",
    "en": "{count}\u00a0min"
  },
  "admin.resourcesTab.running.hours": {
    "ru": "{count}\u00a0ч",
    "en": "{count}\u00a0h"
  },
  "admin.resourcesTab.running.hoursMinutes": {
    "ru": "{hours}\u00a0ч {minutes}\u00a0мин",
    "en": "{hours}\u00a0h {minutes}\u00a0min"
  },
  "admin.resourcesTab.running.underMinute": {
    "ru": "меньше минуты",
    "en": "under a minute"
  },
  "admin.resourcesTab.running.ofGb": {
    "ru": "{used} из {reserved}\u00a0ГБ",
    "en": "{used} of {reserved}\u00a0GB"
  },
  "admin.resourcesTab.running.reserve": {
    "ru": "резерв",
    "en": "reserved"
  },
  "admin.resourcesTab.running.cores": {
    "ru": {
      "one": "{value}\u00a0ядро",
      "few": "{value}\u00a0ядра",
      "many": "{value}\u00a0ядер",
      "other": "{value}\u00a0ядра"
    },
    "en": {
      "one": "{value}\u00a0core",
      "other": "{value}\u00a0cores"
    }
  },
  "admin.resourcesTab.running.cpu": {
    "ru": "{value}\u00a0%",
    "en": "{value}%"
  },
  "admin.resourcesTab.running.gpu": {
    "ru": "GPU\u00a0{value}",
    "en": "GPU\u00a0{value}"
  },
  "admin.resourcesTab.running.booksCount": {
    "ru": {
      "one": "{count}\u00a0тетрадь",
      "few": "{count}\u00a0тетради",
      "many": "{count}\u00a0тетрадей",
      "other": "{count}\u00a0тетради"
    },
    "en": {
      "one": "{count}\u00a0notebook",
      "other": "{count}\u00a0notebooks"
    }
  },
  "admin.resourcesTab.running.showBooks": {
    "ru": "Показать тетради «{name}»",
    "en": "Show the notebooks of “{name}”"
  },
  "admin.resourcesTab.running.hideBooks": {
    "ru": "Скрыть тетради «{name}»",
    "en": "Hide the notebooks of “{name}”"
  },
  "admin.resourcesTab.running.phase.busy": {
    "ru": "Считает",
    "en": "Computing"
  },
  "admin.resourcesTab.running.phase.idle": {
    "ru": "Ждёт",
    "en": "Waiting"
  },
  "admin.resourcesTab.running.phase.starting": {
    "ru": "Запускается…",
    "en": "Starting…"
  },
  "admin.resourcesTab.running.phase.restarting": {
    "ru": "Перезапуск",
    "en": "Restarting"
  },
  "admin.resourcesTab.running.phase.dead": {
    "ru": "Упало",
    "en": "Crashed"
  },
  "admin.resourcesTab.running.phase.off": {
    "ru": "Не запущено",
    "en": "Not running"
  },
  "admin.resourcesTab.running.ownRow": {
    "ru": "Личные тетради",
    "en": "Personal notebooks"
  },
  "admin.resourcesTab.running.ownMeta": {
    "ru": "отдельный контейнер для тетрадей студентов",
    "en": "a separate container for students’ notebooks"
  },
  "admin.resourcesTab.running.run.meta": {
    "ru": "соревнование · посылка",
    "en": "competition · submission"
  },
  "admin.resourcesTab.running.run.metaScore": {
    "ru": "соревнование · оценка",
    "en": "competition · scoring"
  },
  "admin.resourcesTab.running.run.label": {
    "ru": "запуск",
    "en": "run"
  },
  "admin.resourcesTab.running.run.labelScore": {
    "ru": "оценка",
    "en": "scoring"
  },
  "admin.resourcesTab.running.run.of": {
    "ru": "{elapsed} из {limit}",
    "en": "{elapsed} of {limit}"
  },
  "admin.resourcesTab.running.run.stop": {
    "ru": "Остановить посылку",
    "en": "Stop the submission"
  },
  "admin.resourcesTab.running.run.title": {
    "ru": "Остановить посылку в «{name}»?",
    "en": "Stop the submission in “{name}”?"
  },
  "admin.resourcesTab.running.run.body": {
    "ru": "Запуск прервётся. Освободится {memory}\u00a0ГБ.",
    "en": "The run is cut short. This frees {memory}\u00a0GB."
  },
  "admin.resourcesTab.running.run.stopped": {
    "ru": "Посылка в «{name}» остановлена",
    "en": "The submission in “{name}” stopped"
  },
  "admin.resourcesTab.running.prep.title": {
    "ru": "Подготовка пакетов",
    "en": "Package preparation"
  },
  "admin.resourcesTab.running.prep.meta": {
    "ru": "соревнование · пакеты",
    "en": "competition · packages"
  },
  "admin.resourcesTab.running.prep.status": {
    "ru": "собирает пакеты",
    "en": "building packages"
  },
  "admin.resourcesTab.running.stopButton": {
    "ru": "Остановить ядро",
    "en": "Stop the kernel"
  },
  "admin.resourcesTab.running.stopOwnButton": {
    "ru": "Остановить личные тетради",
    "en": "Stop the personal notebooks"
  },
  "admin.resourcesTab.running.stop.title": {
    "ru": "Остановить ядро «{name}»?",
    "en": "Stop the kernel of “{name}”?"
  },
  "admin.resourcesTab.running.stop.titleOwn": {
    "ru": "Остановить личные тетради «{name}»?",
    "en": "Stop the personal notebooks of “{name}”?"
  },
  "admin.resourcesTab.running.stop.people": {
    "ru": "Сейчас в\u00a0комнате {people}.",
    "en": "In the room right now: {people}."
  },
  "admin.resourcesTab.running.stop.nobody": {
    "ru": "В\u00a0комнате никого нет.",
    "en": "Nobody is in the room."
  },
  "admin.resourcesTab.running.stop.idleFor": {
    "ru": "В\u00a0комнате никого нет уже {time}.",
    "en": "Nobody has been in the room for {time}."
  },
  "admin.resourcesTab.running.stop.books": {
    "ru": {
      "one": "Переменные {count}\u00a0тетради пропадут, файлы останутся.",
      "few": "Переменные {count}\u00a0тетрадей пропадут, файлы останутся.",
      "many": "Переменные {count}\u00a0тетрадей пропадут, файлы останутся.",
      "other": "Переменные {count}\u00a0тетради пропадут, файлы останутся."
    },
    "en": {
      "one": "The variables of {count} notebook are lost; the files stay.",
      "other": "The variables of {count} notebooks are lost; the files stay."
    }
  },
  "admin.resourcesTab.running.stop.noBooks": {
    "ru": "Переменные пропадут, файлы останутся.",
    "en": "The variables are lost; the files stay."
  },
  "admin.resourcesTab.running.stop.terminal": {
    "ru": "Общий терминал закроется.",
    "en": "The shared terminal closes."
  },
  "admin.resourcesTab.running.stop.frees": {
    "ru": "Освободится {memory}\u00a0ГБ.",
    "en": "This frees {memory}\u00a0GB."
  },
  "admin.resourcesTab.running.stop.back": {
    "ru": "Ядро поднимется само, когда кто-нибудь запустит ячейку.",
    "en": "The kernel comes back by itself when someone runs a cell."
  },
  "admin.resourcesTab.running.stop.backOwn": {
    "ru": "Личная тетрадь поднимется сама, когда студент запустит в\u00a0ней ячейку.",
    "en": "A personal notebook comes back by itself when its student runs a cell in it."
  },
  "admin.resourcesTab.running.stop.confirm": {
    "ru": "Остановить",
    "en": "Stop"
  },
  "admin.resourcesTab.running.stop.working": {
    "ru": "Останавливаю…",
    "en": "Stopping…"
  },
  "admin.resourcesTab.running.busy.title": {
    "ru": "В\u00a0«{name}» сейчас считают",
    "en": "“{name}” is computing right now"
  },
  "admin.resourcesTab.running.busy.titleTerminal": {
    "ru": "В\u00a0«{name}» занят терминал",
    "en": "The terminal of “{name}” is busy"
  },
  "admin.resourcesTab.running.busy.body.cell": {
    "ru": "Считается ячейка.",
    "en": "A cell is running."
  },
  "admin.resourcesTab.running.busy.body.queue": {
    "ru": "Считается очередь ячеек.",
    "en": "A queue of cells is running."
  },
  "admin.resourcesTab.running.busy.body.attempt": {
    "ru": "Считается попытка консилиума.",
    "en": "A council attempt is running."
  },
  "admin.resourcesTab.running.busy.body.terminal": {
    "ru": "В общем терминале выполняется команда.",
    "en": "A command is running in the shared terminal."
  },
  "admin.resourcesTab.running.busy.body.restarting": {
    "ru": "Ядро как раз перезапускается.",
    "en": "The kernel is restarting."
  },
  "admin.resourcesTab.running.busy.body.starting": {
    "ru": "Ядро как раз запускается.",
    "en": "The kernel is starting."
  },
  "admin.resourcesTab.running.busy.people": {
    "ru": "В\u00a0комнате {people}.",
    "en": "In the room: {people}."
  },
  "admin.resourcesTab.running.busy.loss": {
    "ru": "Если остановить сейчас, расчёт прервётся и\u00a0у\u00a0всех пропадут переменные.",
    "en": "Stopping now cuts the work short, and everyone loses their variables."
  },
  "admin.resourcesTab.running.busy.chip.compute": {
    "ru": "Считает",
    "en": "Computing"
  },
  "admin.resourcesTab.running.busy.chip.terminal": {
    "ru": "Терминал",
    "en": "Terminal"
  },
  "admin.resourcesTab.running.busy.chip.restarting": {
    "ru": "Перезапуск",
    "en": "Restarting"
  },
  "admin.resourcesTab.running.busy.chip.starting": {
    "ru": "Запуск",
    "en": "Starting"
  },
  "admin.resourcesTab.running.busy.force": {
    "ru": "Остановить всё равно",
    "en": "Stop anyway"
  },
  "admin.resourcesTab.running.bulk.title": {
    "ru": {
      "one": "Остановить {count} простаивающее занятие?",
      "few": "Остановить {count} простаивающих занятия?",
      "many": "Остановить {count} простаивающих занятий?",
      "other": "Остановить {count} простаивающих занятия?"
    },
    "en": {
      "one": "Stop {count} idle class?",
      "other": "Stop {count} idle classes?"
    }
  },
  "admin.resourcesTab.running.bulk.body": {
    "ru": "В\u00a0этих комнатах никого нет и\u00a0ничего не считается. Переменные пропадут, файлы останутся.",
    "en": "Nobody is in these rooms and nothing is computing. The variables are lost; the files stay."
  },
  "admin.resourcesTab.running.bulk.total": {
    "ru": "Освободится",
    "en": "Frees"
  },
  "admin.resourcesTab.running.bulk.confirm": {
    "ru": {
      "one": "Остановить",
      "few": "Остановить все",
      "many": "Остановить все",
      "other": "Остановить все"
    },
    "en": {
      "one": "Stop",
      "other": "Stop all"
    }
  },
  "admin.resourcesTab.running.result.stopped": {
    "ru": "Ядро «{name}» остановлено · освобождено {memory}\u00a0ГБ",
    "en": "The kernel of “{name}” stopped · {memory}\u00a0GB freed"
  },
  "admin.resourcesTab.running.result.stoppedOwn": {
    "ru": "Личные тетради «{name}» остановлены · освобождено {memory}\u00a0ГБ",
    "en": "The personal notebooks of “{name}” stopped · {memory}\u00a0GB freed"
  },
  "admin.resourcesTab.running.result.bulk": {
    "ru": {
      "one": "Остановлено {count}\u00a0занятие · освобождено {memory}\u00a0ГБ",
      "few": "Остановлено {count}\u00a0занятия · освобождено {memory}\u00a0ГБ",
      "many": "Остановлено {count}\u00a0занятий · освобождено {memory}\u00a0ГБ",
      "other": "Остановлено {count}\u00a0занятия · освобождено {memory}\u00a0ГБ"
    },
    "en": {
      "one": "{count} class stopped · {memory}\u00a0GB freed",
      "other": "{count} classes stopped · {memory}\u00a0GB freed"
    }
  },
  "admin.resourcesTab.running.result.partial": {
    "ru": "Остановлено {done} из\u00a0{total} · освобождено {memory}\u00a0ГБ.",
    "en": "{done} of {total} stopped · {memory}\u00a0GB freed."
  },
  "admin.resourcesTab.running.result.none": {
    "ru": "Ни одно занятие не остановлено.",
    "en": "No class was stopped."
  },
  "admin.resourcesTab.running.skipped.busy": {
    "ru": "В\u00a0«{name}» только что запустили ячейку — его не тронули.",
    "en": "Someone just ran a cell in “{name}”, so it was left alone."
  },
  "admin.resourcesTab.running.skipped.online": {
    "ru": "В\u00a0«{name}» кто-то вошёл — его не тронули.",
    "en": "Someone came into “{name}”, so it was left alone."
  },
  "admin.resourcesTab.running.skipped.stopping": {
    "ru": "«{name}» уже останавливают.",
    "en": "“{name}” is already being stopped."
  },
  "admin.resourcesTab.running.skipped.gone": {
    "ru": "«{name}» уже остановлено.",
    "en": "“{name}” had already stopped."
  },
  "admin.resourcesTab.running.skipped.failed": {
    "ru": "«{name}» остановить не удалось.",
    "en": "“{name}” could not be stopped."
  },
  "admin.resourcesTab.running.footnote": {
    "ru": "Остановленное ядро теряет переменные, файлы остаются. Оно поднимется само при следующем запуске ячейки или входе в\u00a0комнату.",
    "en": "A stopped kernel loses its variables; the files stay. It comes back by itself at the next cell run or when someone enters the room."
  },
  "admin.resourcesTab.running.footnoteIdle": {
    "ru": "Пустая комната отпускает ядро сама через {time} — срок меняется в\u00a0«Комнате по умолчанию».",
    "en": "An empty room releases its kernel by itself after {time}; the time is set under “Default room”."
  },
  "admin.resourcesTab.running.footnoteNever": {
    "ru": "Пустая комната держит ядро, пока его не остановят, — срок меняется в\u00a0«Комнате по умолчанию».",
    "en": "An empty room keeps its kernel until someone stops it; the time is set under “Default room”."
  },
  "admin.resourcesTab.running.footnoteIdleRead": {
    "ru": "Пустая комната отпускает ядро сама через {time}.",
    "en": "An empty room releases its kernel by itself after {time}."
  },
  "admin.resourcesTab.running.footnoteNeverRead": {
    "ru": "Пустая комната держит ядро, пока его не остановит владелец сервера.",
    "en": "An empty room keeps its kernel until the server owner stops it."
  },
  "admin.resourcesTab.competitionsTitle": {
    "ru": "Соревнования",
    "en": "Competitions"
  },
  "admin.resourcesTab.competitionsNote": {
    "ru": "Каждая посылка исполняется с нуля в своём контейнере без сети. Здесь — сколько их идёт одновременно, что получает новое соревнование и какие видеокарты отданы посылкам.",
    "en": "Every submission runs from scratch in its own container without network. Here: how many run at once, what a new competition gets, and which GPUs are given to submissions."
  },
  "admin.resourcesTab.slots": {
    "ru": "Исполнителей одновременно",
    "en": "Executors at once"
  },
  "admin.resourcesTab.slotsAuto": {
    "ru": "Авто · {count}",
    "en": "Auto · {count}"
  },
  "admin.resourcesTab.slotsAutoBare": {
    "ru": "Авто",
    "en": "Auto"
  },
  "admin.resourcesTab.slotsAutoHint": {
    "ru": "по {cpus} ядра и {memory} ГБ из {machineCpus} ядер и {machineMemory} ГБ машины",
    "en": "{cpus} cores and {memory} GB each, out of the machine's {machineCpus} cores and {machineMemory} GB"
  },
  "admin.resourcesTab.slotsFixed": {
    "ru": "Своё число",
    "en": "A fixed number"
  },
  "admin.resourcesTab.slotsFixedHint": {
    "ru": "от {min} до {max}; остальные ждут в очереди",
    "en": "from {min} to {max}; the rest wait in the queue"
  },
  "admin.resourcesTab.slotsNumber": {
    "ru": "Исполнителей",
    "en": "Executors"
  },
  "admin.resourcesTab.unitSlots": {
    "ru": "одновременно",
    "en": "at once"
  },
  "admin.resourcesTab.wall": {
    "ru": "Время",
    "en": "Time"
  },
  "admin.resourcesTab.unitSeconds": {
    "ru": "с",
    "en": "s"
  },
  "admin.resourcesTab.perDay": {
    "ru": "Посылок в день",
    "en": "Submissions a day"
  },
  "admin.resourcesTab.defaultsNote": {
    "ru": "Столько получит новое соревнование; у идущего это меняется на его вкладке «Настройки».",
    "en": "This is what a new competition gets; a running one changes it on its own Settings tab."
  },
  "admin.resourcesTab.uploads": {
    "ru": "Загрузок в минуту на участника",
    "en": "Uploads per minute per participant"
  },
  "admin.resourcesTab.unitPerMinute": {
    "ru": "в минуту",
    "en": "a minute"
  },
  "admin.resourcesTab.uploadsNote": {
    "ru": "Считается по участнику, а не по адресу: класс за одним школьным NAT больше не делит общий лимит.",
    "en": "Counted per participant, not per address: a class behind one school NAT no longer shares one limit."
  },
  "admin.resourcesTab.gpuTitle": {
    "ru": "Видеокарты для посылок",
    "en": "GPUs for submissions"
  },
  "admin.resourcesTab.gpuCardsHere": {
    "ru": {
      "one": "на машине {count} карта",
      "few": "на машине {count} карты",
      "many": "на машине {count} карт",
      "other": "на машине {count} карты"
    },
    "en": {
      "one": "{count} card on the machine",
      "other": "{count} cards on the machine"
    }
  },
  "admin.resourcesTab.gpuSizeUnknown": {
    "ru": "объём неизвестен",
    "en": "size unknown"
  },
  "admin.resourcesTab.gpuHolder.runners": {
    "ru": "у посылок",
    "en": "for submissions"
  },
  "admin.resourcesTab.gpuHolder.leaving": {
    "ru": "у класса, пока он открыт",
    "en": "a class has it until it ends"
  },
  "admin.resourcesTab.gpuHolder.rooms": {
    "ru": "у классов",
    "en": "for classes"
  },
  "admin.resourcesTab.gpuHolder.finishing": {
    "ru": "у посылки, пока она не досчитается",
    "en": "a submission has it until its run ends"
  },
  "admin.resourcesTab.gpuHolder.free": {
    "ru": "свободна",
    "en": "free"
  },
  "admin.resourcesTab.gpuPick": {
    "ru": "Отдать посылкам {card}",
    "en": "Give {card} to submissions"
  },
  "admin.resourcesTab.gpuPerDevice": {
    "ru": "Посылок на одной карте",
    "en": "Runs per card"
  },
  "admin.resourcesTab.gpuPerDeviceUnit": {
    "ru": "от {min} до {max}",
    "en": "{min} to {max}"
  },
  "admin.resourcesTab.gpuSlice": {
    "ru": "Срез",
    "en": "Share"
  },
  "admin.resourcesTab.gpuSliceGb": {
    "ru": "≈\u00a0{value}\u00a0ГБ",
    "en": "≈\u00a0{value}\u00a0GB"
  },
  "admin.resourcesTab.gpuSliceWhole": {
    "ru": "вся карта",
    "en": "whole card"
  },
  "admin.resourcesTab.gpuSlicePerRun": {
    "ru": "видеопамяти на посылку",
    "en": "of GPU memory per submission"
  },
  "admin.resourcesTab.gpuPlaces": {
    "ru": {
      "one": "{count} место на картах",
      "few": "{count} места на картах",
      "many": "{count} мест на картах",
      "other": "{count} места на картах"
    },
    "en": {
      "one": "{count} place on the cards",
      "other": "{count} places on the cards"
    }
  },
  "admin.resourcesTab.gpuHeld": {
    "ru": "Срез держится честно: torch в посылке не возьмёт больше {value} ГБ, а посылку, которая всё же заняла больше, сервер остановит и скажет участнику, что она вышла за свой срез.",
    "en": "The share is enforced: torch in a submission will not take more than {value} GB, and a submission that takes more anyway is stopped by the server, which tells the participant it went past its share."
  },
  "admin.resourcesTab.gpuTimeShared": {
    "ru": {
      "one": "Карта делится по времени: срез бережёт память соседей, а не скорость — {count} посылка на одной карте считает медленнее, чем одна. Отданная посылкам карта уходит у классов; при 1 на карте каждая посылка получает её целиком.",
      "few": "Карта делится по времени: срез бережёт память соседей, а не скорость — {count} посылки на одной карте считают медленнее, чем одна. Отданная посылкам карта уходит у классов; при 1 на карте каждая посылка получает её целиком.",
      "many": "Карта делится по времени: срез бережёт память соседей, а не скорость — {count} посылок на одной карте считают медленнее, чем одна. Отданная посылкам карта уходит у классов; при 1 на карте каждая посылка получает её целиком.",
      "other": "Карта делится по времени: срез бережёт память соседей, а не скорость — {count} посылки на одной карте считают медленнее, чем одна. Отданная посылкам карта уходит у классов; при 1 на карте каждая посылка получает её целиком."
    },
    "en": {
      "one": "A card is shared in time: the share protects the neighbours' memory, not their speed — {count} submission on one card runs slower than one. A card given to submissions leaves the classes; at 1 per card each submission gets the whole card.",
      "other": "A card is shared in time: the share protects the neighbours' memory, not their speed — {count} submissions on one card run slower than one. A card given to submissions leaves the classes; at 1 per card each submission gets the whole card."
    }
  },
  "admin.resourcesTab.gpuWholeLine": {
    "ru": "Каждая посылка получает карту целиком.",
    "en": "Each submission gets the whole card."
  },
  "admin.resourcesTab.gpuLeavesClasses": {
    "ru": "Отданная посылкам карта уходит у классов.",
    "en": "A card given to submissions leaves the classes."
  },
  "admin.resourcesTab.gpuUnknownLine": {
    "ru": "Объём карты неизвестен: доля видеопамяти не ограничена.",
    "en": "The card's size is unknown: the GPU memory share is not capped."
  },
  "admin.resourcesTab.gpuNoneGiven": {
    "ru": "Посылкам не отдана ни одна карта: соревнование с видеокартой не примет посылки.",
    "en": "No card is given to submissions: a competition with a GPU will not accept submissions."
  },
  "admin.resourcesTab.gpuNoCards": {
    "ru": "На этой машине видеокарт нет (KERNEL_GPUS пуст).",
    "en": "This machine has no GPUs (KERNEL_GPUS is empty)."
  },
  "admin.resourcesTab.gpuCluster": {
    "ru": "Видеокарты посылкам выдаёт кластер: gpu.competitions.resource в Helm.",
    "en": "The cluster gives GPUs to submissions: gpu.competitions.resource in Helm."
  },
  "admin.resourcesTab.filesTitle": {
    "ru": "Файлы",
    "en": "Files"
  },
  "admin.resourcesTab.filesNote": {
    "ru": "Сколько можно загрузить в папку занятия за раз и всего.",
    "en": "How much can be uploaded into a class's folder at once and in total."
  },
  "admin.resourcesTab.uploadMb": {
    "ru": "Один файл до",
    "en": "One file up to"
  },
  "admin.resourcesTab.sessionMb": {
    "ru": "Все файлы занятия до",
    "en": "All of a class's files up to"
  },
  "admin.resourcesTab.unitMb": {
    "ru": "МБ",
    "en": "MB"
  },
  "admin.resourcesTab.appliesNote": {
    "ru": "Всё применяется без перезапуска сервера. Ядра и память личных тетрадей подхватываются на лету; память комнаты по умолчанию получат новые контейнеры — у идущего занятия её меняют в его настройках.",
    "en": "Everything applies without restarting the server. Cores and personal-notebook memory are picked up live; the default room memory goes to new containers — a running class changes its own in its settings."
  },
  "admin.resourcesTab.perNotebookTight": {
    "ru": "Меньше гигабайта на человека: первый настоящий датасет уронит общий контейнер, а с ним — все личные тетради класса.",
    "en": "Less than a gigabyte per person: the first real dataset will bring down the shared container, and every personal notebook in it."
  },
  "admin.ownNotebooks.title": {
    "ru": "Личные тетради",
    "en": "Personal notebooks"
  },
  "admin.ownNotebooks.lede": {
    "ru": "свой листок и своё ядро у каждого — до трёх на человека",
    "en": "a notebook and a kernel of their own for everyone — up to three each"
  },
  "admin.ownNotebooks.off": {
    "ru": "Нельзя",
    "en": "Not allowed"
  },
  "admin.ownNotebooks.on": {
    "ru": "Можно",
    "en": "Allowed"
  },
  "admin.ownNotebooks.asRoom": {
    "ru": "как у комнаты",
    "en": "same as the room"
  },
  "admin.ownNotebooks.asRoomValue": {
    "ru": "как у комнаты · {value}",
    "en": "same as the room · {value}"
  },
  "admin.ownNotebooks.asDefaultValue": {
    "ru": "по умолчанию · {value}",
    "en": "default · {value}"
  },
  "admin.ownNotebooks.memory": {
    "ru": "Память личных тетрадей на класс",
    "en": "Personal notebooks' memory per class"
  },
  "admin.ownNotebooks.cpus": {
    "ru": "Ядра личных тетрадей на класс",
    "en": "Personal notebooks' cores per class"
  },
  "admin.ownNotebooks.gbPerClass": {
    "ru": "ГБ на класс",
    "en": "GB per class"
  },
  "admin.ownNotebooks.cores": {
    "ru": "ядер",
    "en": "cores"
  },
  "admin.ownNotebooks.classOf": {
    "ru": "В классе",
    "en": "In a class of"
  },
  "admin.ownNotebooks.perNotebook": {
    "ru": {
      "one": "человек → по {memory} ГБ и {cpus} ядра на тетрадь",
      "few": "человека → по {memory} ГБ и {cpus} ядра на тетрадь",
      "many": "человек → по {memory} ГБ и {cpus} ядра на тетрадь",
      "other": "человека → по {memory} ГБ и {cpus} ядра на тетрадь"
    },
    "en": {
      "one": "person → {memory} GB and {cpus} cores per notebook",
      "other": "people → {memory} GB and {cpus} cores per notebook"
    }
  },
  "admin.ownNotebooks.note": {
    "ru": "Все личные тетради занятия делят один контейнер: тяжёлая тетрадь одного студента не уронит общую, но может задеть соседние личные.",
    "en": "All of a class's personal notebooks share one container: one student's heavy notebook will not bring down the shared one, but can hit the other personal ones."
  },
  "admin.footprint.title": {
    "ru": "Занятие займёт",
    "en": "This class will take"
  },
  "admin.footprint.takes": {
    "ru": {
      "one": "до {memory} ГБ и {count} ядра",
      "few": "до {memory} ГБ и {count} ядер",
      "many": "до {memory} ГБ и {count} ядер",
      "other": "до {memory} ГБ и {count} ядра"
    },
    "en": {
      "one": "up to {memory} GB and {count} core",
      "other": "up to {memory} GB and {count} cores"
    }
  },
  "admin.footprint.left": {
    "ru": "останется {memory} ГБ",
    "en": "{memory} GB will be left"
  },
  "admin.footprint.short": {
    "ru": "не хватит {memory} ГБ",
    "en": "{memory} GB short"
  },
  "admin.footprint.room": {
    "ru": "общее ядро {memory} ГБ",
    "en": "shared kernel {memory} GB"
  },
  "admin.footprint.own": {
    "ru": "личные тетради {memory} ГБ",
    "en": "personal notebooks {memory} GB"
  },
  "admin.footprint.others": {
    "ru": "уже обещано другим {memory} ГБ",
    "en": "already promised to others {memory} GB"
  },
  "admin.footprint.machine": {
    "ru": {
      "one": "машина {memory} ГБ · {count} ядро",
      "few": "машина {memory} ГБ · {count} ядра",
      "many": "машина {memory} ГБ · {count} ядер",
      "other": "машина {memory} ГБ · {count} ядра"
    },
    "en": {
      "one": "machine {memory} GB · {count} core",
      "other": "machine {memory} GB · {count} cores"
    }
  },
  "admin.footprint.shortNote": {
    "ru": "С тем, что уже обещано комнатам и соревнованиям, памяти не хватит: при полной нагрузке ядро упадёт. Уменьшите память занятия или соревнований во вкладке «Ресурсы».",
    "en": "With what is already promised to rooms and competitions there is not enough memory: under full load a kernel will be killed. Lower this class's memory, or the competitions' on the Resources tab."
  },
  "admin.competitions.slotsHead": {
    "ru": {
      "one": "ИСПОЛНИТЕЛИ · {busy} ИЗ {count} ЗАНЯТ",
      "few": "ИСПОЛНИТЕЛИ · {busy} ИЗ {count} ЗАНЯТЫ",
      "many": "ИСПОЛНИТЕЛИ · {busy} ИЗ {count} ЗАНЯТЫ",
      "other": "ИСПОЛНИТЕЛИ · {busy} ИЗ {count} ЗАНЯТЫ"
    },
    "en": {
      "one": "EXECUTORS · {busy} OF {count} BUSY",
      "other": "EXECUTORS · {busy} OF {count} BUSY"
    }
  },
  "admin.competitions.waitingCount": {
    "ru": {
      "one": "{count} ждёт",
      "few": "{count} ждут",
      "many": "{count} ждут",
      "other": "{count} ждут"
    },
    "en": {
      "one": "{count} waiting",
      "other": "{count} waiting"
    }
  },
  "admin.competitions.lastResult": {
    "ru": "последняя досчитается ≈ через {eta}",
    "en": "the last result in ≈ {eta}"
  },
  "admin.competitions.lastResultSoon": {
    "ru": "последняя досчитается вот-вот",
    "en": "the last result any moment now"
  },
  "admin.competitions.medianShort": {
    "ru": "медиана {span}",
    "en": "median {span}"
  },
  "admin.competitions.slotsSetting": {
    "ru": "настроить в «Ресурсах»",
    "en": "set in Resources"
  },
  "admin.competitions.slotFree": {
    "ru": "свободен — возьмёт первую из очереди",
    "en": "free — takes the next in the queue"
  },
  "admin.competitions.slotPaused": {
    "ru": "свободен · очередь на паузе",
    "en": "free · the queue is paused"
  },
  "admin.competitions.stageStarting": {
    "ru": "запускается",
    "en": "starting"
  },
  "admin.competitions.stageMetric": {
    "ru": "считает метрику",
    "en": "scoring"
  },
  "admin.competitions.resultIn": {
    "ru": "результат через",
    "en": "result in"
  },
  "admin.competitions.fairQueueSlots": {
    "ru": {
      "one": "Очередь честная: у кого уже что-то исполняется, тот пропускает остальных. Время — по {count} исполнителю и медиане этого соревнования; то же число видит участник.",
      "few": "Очередь честная: у кого уже что-то исполняется, тот пропускает остальных. Время — по {count} исполнителям и медиане этого соревнования; то же число видит участник.",
      "many": "Очередь честная: у кого уже что-то исполняется, тот пропускает остальных. Время — по {count} исполнителям и медиане этого соревнования; то же число видит участник.",
      "other": "Очередь честная: у кого уже что-то исполняется, тот пропускает остальных. Время — по {count} исполнителям и медиане этого соревнования; то же число видит участник."
    },
    "en": {
      "one": "The queue is fair: whoever already has something running lets the others go first. Times assume {count} executor and this competition's median; the participant sees the same number.",
      "other": "The queue is fair: whoever already has something running lets the others go first. Times assume {count} executors and this competition's median; the participant sees the same number."
    }
  },
  "admin.competitions.slotsHeadGpu": {
    "ru": "ИСПОЛНИТЕЛИ · {busy} ИЗ {count} · ВИДЕОКАРТЫ {gpuBusy} ИЗ {gpuCount}",
    "en": "EXECUTORS · {busy} OF {count} · GPUS {gpuBusy} OF {gpuCount}"
  },
  "admin.competitions.waitingCard": {
    "ru": {
      "one": "{count} из них — видеокарту",
      "few": "{count} из них — видеокарту",
      "many": "{count} из них — видеокарту",
      "other": "{count} из них — видеокарту"
    },
    "en": {
      "one": "{count} of them for a GPU",
      "other": "{count} of them for a GPU"
    }
  },
  "admin.competitions.waitingCardOne": {
    "ru": "одна из них — видеокарту",
    "en": "one of them for a GPU"
  },
  "admin.competitions.gpuNoPlace": {
    "ru": "Посылкам с видеокартой сейчас негде считать: ни одна карта не отдана посылкам или её ещё держит класс. Карту посылкам отдаёт владелец во вкладке «Ресурсы».",
    "en": "GPU submissions have nowhere to run right now: no card is given to submissions, or a class still holds it. The owner gives submissions a card on the Resources tab."
  },
  "admin.competitions.waitingAllCard": {
    "ru": {
      "one": "{count} ждёт видеокарту",
      "few": "{count} ждут видеокарту",
      "many": "{count} ждут видеокарту",
      "other": "{count} ждут видеокарту"
    },
    "en": {
      "one": "{count} waiting for a GPU",
      "other": "{count} waiting for a GPU"
    }
  },
  "admin.competitions.waitsForCard": {
    "ru": "ждёт место на видеокарте",
    "en": "waiting for a place on a GPU"
  },
  "admin.competitions.exampleBadge": {
    "ru": "пример",
    "en": "example"
  },
  "admin.competitions.exampleTitle": {
    "ru": "При проверке вместо этого файла тетрадь читает скрытый тест",
    "en": "During the check the notebook reads the hidden test instead of this file"
  },
  "admin.competitions.solutionForSealed": {
    "ru": "Ответы — к скрытому тесту, а не к примеру.",
    "en": "The answers belong to the hidden test, not to the example."
  },
  "admin.competitions.section.sealed": {
    "ru": "Скрытый тест",
    "en": "Hidden test"
  },
  "admin.competitions.sealedHint": {
    "ru": "Файл, которого участник не скачает. На каждой проверке тетрадь получает его вместо открытого примера — модель проверяется на строках, которых никто не видел.",
    "en": "A file participants never download. On every check the notebook gets it in place of the open example, so the model is tested on rows nobody has seen."
  },
  "admin.competitions.sealedHead": {
    "ru": "Скрытый тест",
    "en": "Hidden test"
  },
  "admin.competitions.sealedHeadNote": {
    "ru": "участникам не отдаётся · подставляется при проверке",
    "en": "never given to participants · swapped in during the check"
  },
  "admin.competitions.sealedReplaces": {
    "ru": "заменяет пример",
    "en": "replaces the example"
  },
  "admin.competitions.sealedExampleOpen": {
    "ru": "({rows}, открыт участникам)",
    "en": "({rows}, open to participants)"
  },
  "admin.competitions.sealedExampleOpenPlain": {
    "ru": "(открыт участникам)",
    "en": "(open to participants)"
  },
  "admin.competitions.sealedNewFile": {
    "ru": "новый файл: в открытых данных такого нет",
    "en": "a new file: the open data has none by this name"
  },
  "admin.competitions.sealedColumnsSame": {
    "ru": "Колонки совпадают с примером — {n}",
    "en": "Columns match the example — {n}"
  },
  "admin.competitions.sealedColumnsDiffer": {
    "ru": "Колонки не совпадают с примером: {sealed} — а в примере {open}",
    "en": "Columns differ from the example: {sealed}, while the example has {open}"
  },
  "admin.competitions.sealedDropFirst": {
    "ru": "Перетащите скрытый файл",
    "en": "Drop a hidden file here"
  },
  "admin.competitions.sealedDropMore": {
    "ru": "Перетащите ещё один скрытый файл",
    "en": "Drop one more hidden file"
  },
  "admin.competitions.sealedDropHint": {
    "ru": "CSV, Parquet, картинки или ZIP · до {mb} МБ на весь скрытый тест, не больше {max} файлов. По умолчанию подменит открытый файл с тем же именем.",
    "en": "CSV, Parquet, images or ZIP · up to {mb} MB for the whole hidden test, at most {max} files. By default it replaces the open file of the same name."
  },
  "admin.competitions.sealedPathHead": {
    "ru": "Путь при проверке",
    "en": "Path during the check"
  },
  "admin.competitions.sealedPathLabel": {
    "ru": "Имя файла в data/ на проверке",
    "en": "The file name in data/ during the check"
  },
  "admin.competitions.sealedPathPlaceholder": {
    "ru": "имя выбранного файла",
    "en": "the chosen file’s name"
  },
  "admin.competitions.sealedPathHint": {
    "ru": "По умолчанию — путь примера с тем же именем. Новое имя добавит файл, а не заменит.",
    "en": "By default the example’s path with the same name. A new name adds a file instead of replacing one."
  },
  "admin.competitions.sealedPathOne": {
    "ru": "Своё имя можно дать только одному файлу за раз.",
    "en": "A name of your own goes with one file at a time."
  },
  "admin.competitions.sealedWhatHead": {
    "ru": "Что лежит по этому пути",
    "en": "What is at this path"
  },
  "admin.competitions.sealedInNotebook": {
    "ru": "в тетради участника",
    "en": "in the participant’s notebook"
  },
  "admin.competitions.sealedOnCheck": {
    "ru": "на каждой проверке",
    "en": "on every check"
  },
  "admin.competitions.sealedExampleRows": {
    "ru": "пример · {rows}",
    "en": "example · {rows}"
  },
  "admin.competitions.sealedExampleFile": {
    "ru": "пример",
    "en": "example"
  },
  "admin.competitions.sealedNoFile": {
    "ru": "файла нет",
    "en": "no file"
  },
  "admin.competitions.sealedTestRows": {
    "ru": "скрытый тест · {rows}",
    "en": "hidden test · {rows}"
  },
  "admin.competitions.sealedTestFile": {
    "ru": "скрытый тест",
    "en": "hidden test"
  },
  "admin.competitions.sealedNotYet": {
    "ru": "тот же пример — скрытого файла ещё нет",
    "en": "the same example: no hidden file yet"
  },
  "admin.competitions.sealedDownloadable": {
    "ru": "скачивается",
    "en": "downloadable"
  },
  // The competition's materials for another teacher (routes/admin-competitions.ts · materials.zip, files, sealed, baseline).
  "admin.competitions.materials.download": {
    "ru": "Скачать материалы",
    "en": "Download materials"
  },
  "admin.competitions.materials.button": {
    "ru": "Материалы",
    "en": "Materials"
  },
  "admin.competitions.materials.title": {
    "ru": "Скачать материалы: условие, настройки, метрику, данные, скрытый тест и базовое решение — одним архивом. Ответов в нём нет; скачивание скрытого теста записывается в журнал действий.",
    "en": "Download the materials: the task, the settings, the metric, the data, the hidden test and the baseline in one archive. The answers are not in it; downloading the hidden test is recorded in the audit log."
  },
  "admin.competitions.download": {
    "ru": "Скачать",
    "en": "Download"
  },
  "admin.competitions.downloadFile": {
    "ru": "Скачать {name}",
    "en": "Download {name}"
  },
  "admin.competitions.sealedDownloadNote": {
    "ru": "Скачивание скрытого теста записывается в журнал действий",
    "en": "Downloading the hidden test is recorded in the audit log"
  },
  "admin.audit.action.competition.hidden_test_downloaded": {
    "ru": "Скачан скрытый тест",
    "en": "Hidden test downloaded"
  },
  // Which of its files, and by which door: the materials archive or the file's own link (web/src/admin/audit.ts).
  "admin.audit.hiddenTestViaArchive": {
    "ru": "{files} — в архиве материалов",
    "en": "{files} — in the materials archive"
  },
  "admin.audit.hiddenTestViaFile": {
    "ru": "{files} — по ссылке на файл",
    "en": "{files} — by the file's own link"
  },
  // A submission's cores and memory against what its executors can give (competitions/settings.ts · submissionCeiling).
  "admin.competitions.coresOverHome": {
    "ru": {
      "one": "Ядер больше, чем у этого сервера ({count}): такие посылки возьмёт машина для посылок, а если подходящей нет на связи — их выполнит этот сервер на своём {count} ядре.",
      "other": "Ядер больше, чем у этого сервера ({count}): такие посылки возьмёт машина для посылок, а если подходящей нет на связи — их выполнит этот сервер на своих {count} ядрах."
    },
    "en": {
      "one": "More cores than this server has ({count}): a machine that runs submissions will take them, and if none that fits is online, this server runs them on its own {count} core.",
      "other": "More cores than this server has ({count}): a machine that runs submissions will take them, and if none that fits is online, this server runs them on its own {count} cores."
    }
  },
  "admin.competitions.coresOverCeiling": {
    "ru": {
      "one": "Столько ядер не даёт ни этот сервер, ни машины для посылок (самое большее {max} — {where}): такие посылки выполнит этот сервер на своём {count} ядре, медленнее, чем рассчитано.",
      "other": "Столько ядер не даёт ни этот сервер, ни машины для посылок (самое большее {max} — {where}): такие посылки выполнит этот сервер на своих {count} ядрах, медленнее, чем рассчитано."
    },
    "en": {
      "one": "Neither this server nor any machine that runs submissions gives that many cores (at most {max}, {where}): this server runs them on its own {count} core, slower than planned.",
      "other": "Neither this server nor any machine that runs submissions gives that many cores (at most {max}, {where}): this server runs them on its own {count} cores, slower than planned."
    }
  },
  "admin.competitions.coresOverMachines": {
    "ru": "Столько ядер не даёт ни одна машина для посылок (самое большее {max} — {where}): такие посылки не запустятся, пока не подключится машина побольше.",
    "en": "No machine that runs submissions gives that many cores (at most {max}, {where}): such submissions will not start until a bigger machine joins."
  },
  "admin.competitions.memoryOverHome": {
    "ru": "Столько памяти этот сервер посылке не даст (самое большее {gb} ГБ): такие посылки он не выполнит — их возьмёт машина для посылок, которой хватит памяти, а пока такой нет на связи, они ждут в очереди.",
    "en": "This server cannot give a submission that much memory (at most {gb} GB), so it never runs them: a machine that runs submissions and has enough memory takes them, and until one is online they wait in the queue."
  },
  "admin.competitions.memoryOverMachines": {
    "ru": "Столько памяти не даёт ни одна машина для посылок (самое большее {gb} ГБ — {where}): такие посылки не запустятся, пока не подключится машина побольше.",
    "en": "No machine that runs submissions gives that much memory (at most {gb} GB, {where}): such submissions will not start until a bigger machine joins."
  },
  "admin.resourcesTab.ceilingHome": {
    "ru": "На посылку — не больше {cores} и {memory}: столько есть у этого сервера.",
    "en": "Per submission: at most {cores} and {memory}, as much as this server has."
  },
  "admin.resourcesTab.ceilingMachine": {
    "ru": "На посылку — не больше {cores} и {memory}: столько даёт машина {name}, самая большая из машин для посылок.",
    "en": "Per submission: at most {cores} and {memory}, what {name} gives, the biggest of the machines that run submissions."
  },
  "admin.resourcesTab.ceilingSomeMachine": {
    "ru": "На посылку — не больше {cores} и {memory}: столько даёт самая большая из машин для посылок.",
    "en": "Per submission: at most {cores} and {memory}, what the biggest of the machines that run submissions gives."
  },
  "admin.resourcesTab.ceilingSplit": {
    "ru": "На посылку — не больше {cores} ({coresFrom}) и {memory} ({memoryFrom}).",
    "en": "Per submission: at most {cores} ({coresFrom}) and {memory} ({memoryFrom})."
  },
  "admin.resourcesTab.ceilingCores": {
    "ru": {
      "one": "{count} ядра",
      "few": "{count} ядер",
      "many": "{count} ядер",
      "other": "{count} ядер"
    },
    "en": {
      "one": "{count} core",
      "other": "{count} cores"
    }
  },
  "admin.resourcesTab.ceilingMemory": {
    "ru": "{gb} ГБ памяти",
    "en": "{gb} GB of memory"
  },
  "admin.resourcesTab.ceilingWhereHome": {
    "ru": "этот сервер",
    "en": "this server"
  },
  "admin.resourcesTab.ceilingWhereMachine": {
    "ru": "машина {name}",
    "en": "machine {name}"
  },
  "admin.resourcesTab.ceilingWhereSomeMachine": {
    "ru": "самая большая машина для посылок",
    "en": "the biggest machine"
  },
  // A default stored past its bound, under the defaults (web/src/admin/competition-materials.ts · pastBoundNote).
  "admin.resourcesTab.pastBound": {
    "ru": "Сохранено {saved} — больше, чем посылке можно дать сейчас; пока так, новое соревнование получает то, что в полях.",
    "en": "Saved: {saved}, more than a submission can be given now; until that changes, a new competition gets what the fields show."
  },
  "admin.resourcesTab.pastBoundBoth": {
    "ru": "{cores} и {memory}",
    "en": "{cores} and {memory}"
  },
  "admin.resourcesTab.pastBoundCores": {
    "ru": {
      "one": "{count} ядро",
      "few": "{count} ядра",
      "many": "{count} ядер",
      "other": "{count} ядра"
    },
    "en": {
      "one": "{count} core",
      "other": "{count} cores"
    }
  },
  "admin.competitions.sealedNotGiven": {
    "ru": "не отдаётся",
    "en": "never handed out"
  },
  "admin.competitions.sealedNote": {
    "ru": "Участники видят только пример; при проверке тетрадь читает скрытый файл по тому же пути. Имя и число строк скрытого теста видны им на странице соревнования, содержимое — никому из них.",
    "en": "Participants see only the example; during the check the notebook reads the hidden file at the same path. Its name and row count are shown on the competition page; its contents to none of them."
  },
  "admin.competitions.policyHead": {
    "ru": "Что показывать участнику при проверке",
    "en": "What participants see of a check"
  },
  "admin.competitions.policyAside": {
    "ru": "вы в ленте всегда видите весь вывод",
    "en": "you always see the full output in the feed"
  },
  "admin.competitions.policyBrief": {
    "ru": "Только статус и тип ошибки",
    "en": "Only the outcome and the error type"
  },
  "admin.competitions.policyRecommended": {
    "ru": "рекомендуем",
    "en": "recommended"
  },
  "admin.competitions.policyBriefHint": {
    "ru": "Исход, номер упавшей ячейки и тип исключения. Ни вывода ячеек, ни текста ошибки, ни трассировки; исполненная тетрадь участнику не отдаётся.",
    "en": "The outcome, the failing cell’s number and the exception type. No cell output, no error text, no traceback; the executed notebook is not handed back."
  },
  "admin.competitions.policySees": {
    "ru": "Участник видит",
    "en": "The participant sees"
  },
  "admin.competitions.policyFull": {
    "ru": "Полный вывод",
    "en": "Full output"
  },
  "admin.competitions.policyFullHint": {
    "ru": "Как без скрытого теста: вывод ячеек, текст ошибки, трассировка и исполненная тетрадь с выводом.",
    "en": "As without a hidden test: cell output, the error text, the traceback and the executed notebook with its output."
  },
  "admin.competitions.policyFullWarning": {
    "ru": "Вывод может выдать скрытый тест: test.head(), describe() или текст KeyError со значением покажут участнику его строки — и подогнать ответ станет можно. Включайте, только если раскрыть эти строки не страшно.",
    "en": "Output can give the hidden test away: test.head(), describe() or a KeyError quoting a value show the participant its rows, and fitting the answer becomes possible. Turn it on only if revealing those rows is harmless."
  },
  "admin.competitions.policyNoSealed": {
    "ru": "Действует на проверки со скрытым тестом; пока его нет, участник видит весь вывод.",
    "en": "Applies to checks on a hidden test; until there is one, participants see the full output."
  },
  "admin.competitions.rule.spends": {
    "ru": "Тратит лимит",
    "en": "Spends the limit"
  },
  "admin.competitions.rule.spendsText": {
    "ru": "Только посылка, получившая число.",
    "en": "Only a submission that gets a score."
  },
  "admin.competitions.rule.holds": {
    "ru": "Занимает на время",
    "en": "Holds a place for now"
  },
  "admin.competitions.rule.holdsText": {
    "ru": "Держит место, пока проверяется. Упадёт — место вернётся.",
    "en": "Holds a place while it is checked. If it fails, the place comes back."
  },
  "admin.competitions.rule.free": {
    "ru": "Не тратит — любая неудача",
    "en": "Free — any failure"
  },
  "admin.competitions.rule.freeText": {
    "ru": "Ошибка в тетради, вышло время, не хватило памяти, ответ не принят или его нет, отмена. И сбой метрики или сервера — в нём участник не виноват вовсе.",
    "en": "A notebook error, the time or memory limit, a missing or rejected answer, a cancellation. And a metric or server failure, which is never the participant’s fault."
  },
  "admin.competitions.ceiling.head": {
    "ru": "Попыток с ошибкой",
    "en": "Failed attempts"
  },
  "admin.competitions.ceiling.unit": {
    "ru": "в день · автоматически",
    "en": "a day · automatic"
  },
  "admin.competitions.ceiling.off": {
    "ru": "без потолка",
    "en": "no ceiling"
  },
  "admin.competitions.ceiling.text": {
    "ru": "Отдельный щедрый потолок, чтобы упавшие посылки не забили очередь: втрое больше лимита, но не меньше 10 — max(10, 3 × {perDay}). Сбои метрики и сервера в него не считаются.",
    "en": "A separate, generous ceiling so failed submissions do not clog the queue: three times the limit, never fewer than 10 — max(10, 3 × {perDay}). Metric and server failures do not count toward it."
  },
  "admin.competitions.ceiling.hit": {
    "ru": "Упёрся — услышит, сколько упавших уже сегодня и когда счёт начнётся заново. Лимит посылок при этом не тронут.",
    "en": "Whoever reaches it is told how many failed today and when the count starts over. The submission limit stays untouched."
  },
  "admin.competitions.ceiling.offText": {
    "ru": "Лимит выключен: посылок в день сколько угодно, и потолка на упавшие тоже нет.",
    "en": "The limit is off: any number of submissions a day, and no ceiling on failed ones either."
  },
  "admin.competitions.afterDeadline": {
    "ru": "После дедлайна",
    "en": "After the deadline"
  },
  "admin.competitions.lateSwitch": {
    "ru": "Поздние посылки",
    "en": "Late submissions"
  },
  "admin.competitions.lateOn": {
    "ru": "принимаются",
    "en": "accepted"
  },
  "admin.competitions.lateOff": {
    "ru": "не принимаются",
    "en": "not accepted"
  },
  "admin.competitions.late.accepted": {
    "ru": "Принимаются",
    "en": "Accepted"
  },
  "admin.competitions.late.acceptedText": {
    "ru": "После дедлайна и после «Завершить сейчас». Проверяются так же: публичный счёт сразу, итоговый — когда откроются итоги.",
    "en": "After the deadline and after “Finish now”. Checked the same way: the public score at once, the final one when the results open."
  },
  "admin.competitions.late.sameLimit": {
    "ru": "Тот же лимит",
    "en": "The same limit"
  },
  "admin.competitions.late.sameLimitText": {
    "ru": {
      "one": "{count} посылка с числом в день на участника, вместе с обычными. Неудачи и тут бесплатны.",
      "few": "{count} посылки с числом в день на участника, вместе с обычными. Неудачи и тут бесплатны.",
      "many": "{count} посылок с числом в день на участника, вместе с обычными. Неудачи и тут бесплатны.",
      "other": "{count} посылки с числом в день на участника, вместе с обычными. Неудачи и тут бесплатны."
    },
    "en": {
      "one": "{count} scored submission a day per participant, shared with the on-time ones. Failures are free here too.",
      "other": "{count} scored submissions a day per participant, shared with the on-time ones. Failures are free here too."
    }
  },
  "admin.competitions.late.noLimitText": {
    "ru": "Без дневного лимита, как и до дедлайна. Неудачи бесплатны.",
    "en": "No daily limit, as before the deadline. Failures are free."
  },
  "admin.competitions.late.outside": {
    "ru": "Вне зачёта — всегда",
    "en": "Outside the standings — always"
  },
  "admin.competitions.late.outsideText": {
    "ru": "Не идут в места, лидерборд, зачёт, сводку и ожидание итогов. Участник видит «после дедлайна · вне зачёта», вы — «поздняя».",
    "en": "Never in places, the leaderboard, the counted submission, the summary or the wait for results. The participant sees “after the deadline · not counted”, you see “late”."
  },
  "admin.competitions.late.offNote": {
    "ru": "После дедлайна загрузка закрывается; «Завершить сейчас» закрывает её сразу.",
    "en": "After the deadline uploads close; “Finish now” closes them at once."
  },
  "admin.competitions.late.moveNote": {
    "ru": "Перенесёте дедлайн позже — посылки, отправленные до нового дедлайна, перестанут быть поздними и войдут в зачёт. Перенос раньше никого задним числом поздним не сделает.",
    "en": "Move the deadline later and submissions sent before the new one stop being late and join the standings. Moving it earlier makes no one late after the fact."
  },
  "admin.competitions.group.open": {
    "ru": "ИДУТ",
    "en": "RUNNING"
  },
  "admin.competitions.group.draft": {
    "ru": "ЧЕРНОВИКИ",
    "en": "DRAFTS"
  },
  "admin.competitions.group.over": {
    "ru": "ЗАВЕРШЁННЫЕ",
    "en": "FINISHED"
  },
  "admin.competitions.lateLine": {
    "ru": "поздние принимаются · {count}",
    "en": "late ones accepted · {count}"
  },
  "admin.competitions.lateLineNone": {
    "ru": "поздние принимаются",
    "en": "late ones accepted"
  },
  "admin.competitions.bestCountedNote": {
    "ru": "в зачёте · публичный {score}",
    "en": "counted · public {score}"
  },
  "admin.competitions.deadlinePassedAgo": {
    "ru": "дедлайн прошёл {ago}",
    "en": "deadline passed {ago}"
  },
  "admin.competitions.finishedEarly": {
    "ru": "завершено до дедлайна",
    "en": "finished before the deadline"
  },
  "admin.competitions.closeLate": {
    "ru": "Закрыть поздний приём",
    "en": "Close late intake"
  },
  "admin.competitions.openLate": {
    "ru": "Принимать поздние",
    "en": "Take late submissions"
  },
  "admin.competitions.sum.late": {
    "ru": "ПОЗДНИХ",
    "en": "LATE"
  },
  "admin.competitions.sum.counted": {
    "ru": "В ЗАЧЁТЕ",
    "en": "COUNTED"
  },
  "admin.competitions.filterLabel": {
    "ru": "Какие посылки показать",
    "en": "Which submissions to show"
  },
  "admin.competitions.filter.all": {
    "ru": "Все",
    "en": "All"
  },
  "admin.competitions.filter.onTime": {
    "ru": "В зачёте",
    "en": "Counted"
  },
  "admin.competitions.filter.late": {
    "ru": "Поздние · {count}",
    "en": "Late · {count}"
  },
  "admin.competitions.lateBadge": {
    "ru": "Поздняя",
    "en": "Late"
  },
  "admin.competitions.deadlineDivider": {
    "ru": "Дедлайн · {when}",
    "en": "Deadline · {when}"
  },
  "admin.competitions.deadlineDividerNote": {
    "ru": "выше — поздние: проверены, но в места, лидерборд, зачёт и итоги не идут",
    "en": "above: late ones, checked but not in places, the leaderboard, the counted submission or the results"
  },
  "admin.competitions.limitNotSpent": {
    "ru": "лимит не потрачен",
    "en": "limit not spent"
  },
  "admin.competitions.limitNotSpentCeiling": {
    "ru": "лимит не потрачен · в потолок неудач не идёт",
    "en": "limit not spent · not toward the failure ceiling"
  },
  "admin.competitions.limitSpent": {
    "ru": "в счёт лимита",
    "en": "counts toward the limit"
  },
  "admin.competitions.limitHeld": {
    "ru": "держит место в лимите",
    "en": "holds a place in the limit"
  },
  "admin.competitions.outcome.late": {
    "ru": "вне зачёта",
    "en": "not counted"
  },
  "admin.competitions.outcome.lateNote": {
    "ru": "в места и итоги не идёт",
    "en": "not in places or the results"
  },
  "admin.competitions.outcome.cellType": {
    "ru": "ячейка {cell} · {type}",
    "en": "cell {cell} · {type}"
  },
  "admin.competitions.blindNote": {
    "ru": "Участник видит только это: «{text}»",
    "en": "The participant sees only this: “{text}”"
  },
  "admin.competitions.blindNoteFull": {
    "ru": "Проверка на скрытом тесте; участник видит этот же текст — показ полного вывода включён.",
    "en": "A check on the hidden test; the participant sees this same text, since full output is on."
  },
  "admin.competitions.noLate": {
    "ru": "Поздних посылок нет",
    "en": "No late submissions"
  },
  "admin.competitions.noLateHint": {
    "ru": "Всё, что пришло после дедлайна, появится здесь с пометкой «поздняя».",
    "en": "Anything that arrives after the deadline shows up here marked “late”."
  },
  "admin.competitions.lateFeedNote": {
    "ru": "Под каждой строкой — что посылка сделала с лимитом участника. Поздние видны только здесь и у самого участника; в лидерборде, местах и «Итогах» их нет.",
    "en": "Under each row: what the submission did to the participant’s limit. Late ones are seen only here and by their author; the leaderboard, the places and the results do not have them."
  },
  "admin.audit.title": {
    "ru": "Журнал действий",
    "en": "Audit log"
  },
  "admin.audit.subtitleShort": {
    "ru": "Что делали сотрудники в панели: входы, состав преподавателей, удаления, настройки.",
    "en": "What staff did in the panel: sign-ins, the staff list, deletions, settings."
  },
  "admin.audit.subtitle": {
    "ru": {
      "one": "Что делали сотрудники в панели: входы, состав преподавателей, удаления, настройки. Записи хранятся {days} день, видят их только владельцы.",
      "few": "Что делали сотрудники в панели: входы, состав преподавателей, удаления, настройки. Записи хранятся {days} дня, видят их только владельцы.",
      "many": "Что делали сотрудники в панели: входы, состав преподавателей, удаления, настройки. Записи хранятся {days} дней, видят их только владельцы.",
      "other": "Что делали сотрудники в панели: входы, состав преподавателей, удаления, настройки. Записи хранятся {days} дня, видят их только владельцы."
    },
    "en": {
      "one": "What staff did in the panel: sign-ins, the staff list, deletions, settings. Events are kept for {days} day, and only owners see them.",
      "other": "What staff did in the panel: sign-ins, the staff list, deletions, settings. Events are kept for {days} days, and only owners see them."
    }
  },
  "admin.audit.when": {
    "ru": "Когда",
    "en": "When"
  },
  "admin.audit.who": {
    "ru": "Кто",
    "en": "Who"
  },
  "admin.audit.what": {
    "ru": "Что сделано",
    "en": "What happened"
  },
  "admin.audit.address": {
    "ru": "Адрес",
    "en": "Address"
  },
  "admin.audit.empty": {
    "ru": "Пока ничего не записано.",
    "en": "Nothing has been recorded yet."
  },
  "admin.audit.more": {
    "ru": "Показать ещё",
    "en": "Show more"
  },
  "admin.audit.loading": {
    "ru": "Загружается…",
    "en": "Loading…"
  },
  "admin.audit.loadFailed": {
    "ru": "Не удалось прочитать журнал действий.",
    "en": "Could not read the audit log."
  },
  "admin.audit.claimedDetail": {
    "ru": "напечатанный токен установки заменён новым",
    "en": "the printed setup token was replaced with a new one"
  },
  "admin.audit.viaLink": {
    "ru": "по личной ссылке",
    "en": "with a personal link"
  },
  "admin.audit.viaSetupToken": {
    "ru": "по токену установки",
    "en": "with the setup token"
  },
  "admin.audit.word.yes": {
    "ru": "да",
    "en": "yes"
  },
  "admin.audit.word.no": {
    "ru": "нет",
    "en": "no"
  },
  "admin.audit.word.set": {
    "ru": "задан",
    "en": "set"
  },
  "admin.audit.word.cleared": {
    "ru": "удалён",
    "en": "cleared"
  },
  "admin.audit.word.replaced": {
    "ru": "заменён",
    "en": "replaced"
  },
  "admin.audit.word.changed": {
    "ru": "изменены",
    "en": "changed"
  },
  "admin.audit.word.kept": {
    "ru": "оставлена",
    "en": "kept"
  },
  "admin.audit.word.deleted": {
    "ru": "удалена",
    "en": "deleted"
  },
  "admin.audit.word.ru": {
    "ru": "русский",
    "en": "Russian"
  },
  "admin.audit.word.en": {
    "ru": "английский",
    "en": "English"
  },
  "admin.audit.action.instance.claimed": {
    "ru": "Инстанс получил владельца",
    "en": "Instance claimed"
  },
  "admin.audit.action.staff.signed_in": {
    "ru": "Вход в панель",
    "en": "Signed in"
  },
  "admin.audit.action.staff.added": {
    "ru": "Добавлен преподаватель",
    "en": "Teacher added"
  },
  "admin.audit.action.staff.removed": {
    "ru": "Удалён преподаватель",
    "en": "Teacher removed"
  },
  "admin.audit.action.staff.role_changed": {
    "ru": "Изменена роль",
    "en": "Role changed"
  },
  "admin.audit.action.staff.identity_changed": {
    "ru": "Изменены имя или почта",
    "en": "Name or email changed"
  },
  "admin.audit.action.staff.link_rotated": {
    "ru": "Заменена ссылка входа",
    "en": "Sign-in link replaced"
  },
  "admin.audit.action.staff.link_copied": {
    "ru": "Скопирована ссылка входа",
    "en": "Sign-in link copied"
  },
  "admin.audit.action.setup_token.rotated": {
    "ru": "Заменён токен установки",
    "en": "Setup token replaced"
  },
  "admin.audit.action.room.deleted": {
    "ru": "Удалено занятие",
    "en": "Class deleted"
  },
  "admin.audit.action.room.created": {
    "ru": "Создано занятие",
    "en": "Class created"
  },
  "admin.audit.action.room.teacher_added": {
    "ru": "Добавлен ведущий занятия",
    "en": "Class teacher added"
  },
  "admin.audit.action.room.teacher_removed": {
    "ru": "Убран ведущий занятия",
    "en": "Class teacher removed"
  },
  "admin.audit.action.course.teacher_added": {
    "ru": "Добавлен преподаватель курса",
    "en": "Course teacher added"
  },
  "admin.audit.action.course.teacher_removed": {
    "ru": "Убран преподаватель курса",
    "en": "Course teacher removed"
  },
  "admin.audit.action.course.class_hidden": {
    "ru": "Занятие скрыто из курса",
    "en": "Class hidden from the course"
  },
  "admin.audit.action.course.class_shown": {
    "ru": "Занятие снова показано в курсе",
    "en": "Class shown in the course again"
  },
  "admin.audit.action.course.created": {
    "ru": "Создан курс",
    "en": "Course created"
  },
  "admin.audit.action.course.deleted": {
    "ru": "Удалён курс",
    "en": "Course deleted"
  },
  "admin.audit.action.publication.published": {
    "ru": "Опубликована страница",
    "en": "Page published"
  },
  "admin.audit.action.publication.withdrawn": {
    "ru": "Страница снята",
    "en": "Page withdrawn"
  },
  "admin.audit.action.publication.restored": {
    "ru": "Страница возвращена",
    "en": "Page restored"
  },
  "admin.audit.action.publication.deleted": {
    "ru": "Страница удалена навсегда",
    "en": "Page deleted for good"
  },
  "admin.audit.action.publication.material_removed": {
    "ru": "Материал убран со страницы",
    "en": "Material removed from a page"
  },
  "admin.audit.action.publication.room_access": {
    "ru": "Изменён вход в комнату со страницы",
    "en": "Room access from a page changed"
  },
  "admin.audit.action.quiz.created": {
    "ru": "Создан квиз",
    "en": "Quiz created"
  },
  "admin.audit.action.quiz.deleted": {
    "ru": "Удалён квиз",
    "en": "Quiz deleted"
  },
  "admin.audit.action.quiz.run.started": {
    "ru": "Квиз запущен",
    "en": "Quiz run started"
  },
  "admin.audit.action.quiz.run.deleted": {
    "ru": "Удалены итоги запуска квиза",
    "en": "Quiz run results deleted"
  },
  "admin.audit.action.competition.created": {
    "ru": "Создано соревнование",
    "en": "Competition created"
  },
  "admin.audit.action.competition.deleted": {
    "ru": "Удалено соревнование",
    "en": "Competition deleted"
  },
  "admin.audit.action.competition.opened": {
    "ru": "Соревнование открыто",
    "en": "Competition opened"
  },
  "admin.audit.action.competition.closed": {
    "ru": "Соревнование завершено",
    "en": "Competition closed"
  },
  "admin.audit.action.competition.unpublished": {
    "ru": "Соревнование снято с публикации",
    "en": "Competition unpublished"
  },
  "admin.audit.action.competition.republished": {
    "ru": "Соревнование опубликовано снова",
    "en": "Competition published again"
  },
  "admin.audit.action.competition.entrant_deleted": {
    "ru": "Удалён участник соревнования",
    "en": "Competition entrant deleted"
  },
  "admin.audit.action.environment.created": {
    "ru": "Создано окружение",
    "en": "Environment created"
  },
  "admin.audit.action.environment.edited": {
    "ru": "Изменён список пакетов",
    "en": "Package list changed"
  },
  "admin.audit.action.environment.deleted": {
    "ru": "Удалено окружение",
    "en": "Environment deleted"
  },
  "admin.audit.action.environment.built": {
    "ru": "Запущена сборка окружения",
    "en": "Environment build started"
  },
  "admin.audit.action.environment.made_default": {
    "ru": "Окружение сделано основным",
    "en": "Environment made the default"
  },
  "admin.audit.action.settings.oracle_changed": {
    "ru": "Изменены настройки оракула",
    "en": "Oracle settings changed"
  },
  "admin.audit.action.settings.resources_changed": {
    "ru": "Изменены ресурсы сервера",
    "en": "Instance resources changed"
  },
  "admin.audit.action.settings.competitions_changed": {
    "ru": "Изменены настройки соревнований",
    "en": "Competition settings changed"
  },
  "admin.audit.action.settings.instance_changed": {
    "ru": "Изменён язык сервера",
    "en": "Instance language changed"
  },
  "admin.audit.action.room.kernel_stopped": {
    "ru": "Остановлено ядро занятия",
    "en": "Class kernel stopped"
  },
  "admin.env.ownerEditsOnly": {
    "ru": "Создавать, менять и собирать списки пакетов может только владелец: при сборке образа пакеты из списка ставятся с правами root. Готовые окружения выбирает для своих занятий любой преподаватель.",
    "en": "Only an owner can create, change and build package lists: when an image is built, its packages are installed as root. Any teacher can choose a ready environment for their classes."
  },
  "admin.sso.notStaff": {
    "ru": "Корпоративный вход узнал вас как {email}, но этого адреса нет среди преподавателей. Попросите владельца добавить его в разделе «Преподаватели» и обновите страницу.",
    "en": "Your organisation's sign-in knows you as {email}, but that address is not on the staff list. Ask an owner to add it under Who can teach, then reload this page."
  },
  "admin.sso.noEmail": {
    "ru": "Корпоративный вход не передал адрес почты, поэтому Colloq не может узнать в вас преподавателя. Войдите по личной ссылке или попросите администратора проверить AUTH_JWT_EMAIL_CLAIM.",
    "en": "Your organisation's sign-in sent no email address, so Colloq cannot tell whether you are on the staff. Use your personal link, or ask the administrator to check AUTH_JWT_EMAIL_CLAIM."
  },
  "admin.page.title": {
    "ru": "Страница занятия",
    "en": "Class page"
  },
  "admin.page.backToCourse": {
    "ru": "← К курсу «{name}»",
    "en": "← Back to «{name}»"
  },
  "admin.page.backToCourseBare": {
    "ru": "← К курсу",
    "en": "← Back to the course"
  },
  "admin.page.backToCourses": {
    "ru": "← К курсам",
    "en": "← Back to courses"
  },
  "admin.page.backToClasses": {
    "ru": "← К занятиям",
    "en": "← Back to classes"
  },
  "admin.page.editInCourse": {
    "ru": "Изменить в курсе",
    "en": "Edit in the course"
  },
  "admin.page.heldOn": {
    "ru": "День занятия",
    "en": "Class day"
  },
  "admin.page.loading": {
    "ru": "Смотрим, что есть в комнате…",
    "en": "Reading the room…"
  },
  "admin.page.loadFailed": {
    "ru": "Не удалось открыть страницу занятия. Обновите страницу.",
    "en": "Could not open the class page. Reload the page."
  },
  "admin.page.publishFailed": {
    "ru": "Не удалось собрать страницу. Попробуйте ещё раз.",
    "en": "Could not build the page. Try again."
  },
  "admin.page.unconfirmed": {
    "ru": "В проверке появилось новое — посмотрите и подтвердите.",
    "en": "Something new turned up in the check: look at it and confirm."
  },
  "admin.page.notebooks": {
    "ru": "Тетради",
    "en": "Notebooks"
  },
  "admin.page.notebooksNote": {
    "ru": "— публикуются с результатами запусков",
    "en": "— published with their run results"
  },
  "admin.page.files": {
    "ru": "Файлы",
    "en": "Files"
  },
  "admin.page.pickedOf": {
    "ru": "{picked} из {total}",
    "en": "{picked} of {total}"
  },
  "admin.page.noNotebooks": {
    "ru": "В комнате нет тетрадей.",
    "en": "The room has no notebooks."
  },
  "admin.page.noFiles": {
    "ru": "Других файлов в комнате нет.",
    "en": "The room has no other files."
  },
  "admin.page.pickThis": {
    "ru": "Публиковать {path}",
    "en": "Publish {path}"
  },
  "admin.page.tabName": {
    "ru": "Название вкладки",
    "en": "Tab name"
  },
  "admin.page.fileName": {
    "ru": "Название на странице",
    "en": "Name on the page"
  },
  "admin.page.new": {
    "ru": "новая",
    "en": "new"
  },
  "admin.page.withOutputs": {
    "ru": "{count} с результатами",
    "en": "{count} with results"
  },
  "admin.page.bytes": {
    "ru": "{p0} Б",
    "en": "{p0} B"
  },
  "admin.page.kb": {
    "ru": "{p0} КБ",
    "en": "{p0} KB"
  },
  "admin.page.mb": {
    "ru": "{p0} МБ",
    "en": "{p0} MB"
  },
  "admin.page.kind.notebook": {
    "ru": "Тетрадь",
    "en": "Notebook"
  },
  "admin.page.kind.pdf": {
    "ru": "PDF",
    "en": "PDF"
  },
  "admin.page.kind.data": {
    "ru": "Данные",
    "en": "Data"
  },
  "admin.page.kind.code": {
    "ru": "Код",
    "en": "Code"
  },
  "admin.page.kind.text": {
    "ru": "Текст",
    "en": "Text"
  },
  "admin.page.kind.image": {
    "ru": "Картинка",
    "en": "Image"
  },
  "admin.page.kind.file": {
    "ru": "Файл",
    "en": "File"
  },
  "admin.page.why.student": {
    "ru": "тетрадь ученика · {name}",
    "en": "a student's notebook · {name}"
  },
  "admin.page.why.studentBare": {
    "ru": "тетрадь ученика",
    "en": "a student's notebook"
  },
  "admin.page.why.roster": {
    "ru": "похоже на работу ученика",
    "en": "looks like a student's work"
  },
  "admin.page.why.private": {
    "ru": "имя начинается с «_»",
    "en": "the name starts with «_»"
  },
  "admin.page.why.answers": {
    "ru": "похоже на ответы",
    "en": "looks like answers"
  },
  "admin.page.why.empty": {
    "ru": "пустая",
    "en": "empty"
  },
  "admin.page.why.generated": {
    "ru": "похоже на результат запуска",
    "en": "looks like a run's output"
  },
  "admin.page.why.unused": {
    "ru": "не упоминается в тетрадях",
    "en": "not mentioned in the notebooks"
  },
  "admin.page.why.secret": {
    "ru": "похоже на ключ или пароль",
    "en": "looks like a key or a password"
  },
  "admin.page.why.unchecked": {
    "ru": "не проверить на ключи — откройте и решите сами",
    "en": "cannot be checked for keys — open it and decide"
  },
  "admin.page.why.image": {
    "ru": "картинка уже в тексте тетради",
    "en": "the picture is already in a notebook's text"
  },
  "admin.page.why.tooLarge": {
    "ru": "больше {size}",
    "en": "over {size}"
  },
  "admin.page.usedIn": {
    "ru": "используется в {paths}",
    "en": "used in {paths}"
  },
  "admin.page.kind.folder": {
    "ru": "Папка",
    "en": "Folder"
  },
  "admin.page.folder.readIn": {
    "ru": "читается в {paths}",
    "en": "read in {paths}"
  },
  "admin.page.folder.importedIn": {
    "ru": "импортируется в {paths}",
    "en": "imported in {paths}"
  },
  "admin.page.folder.pictures": {
    "ru": "картинки из текста тетрадей — нужны, чтобы архив открывался без интернета",
    "en": "pictures from the notebooks' text — the archive needs them to open offline"
  },
  "admin.page.folder.contents": {
    "ru": "состав папки",
    "en": "what is inside"
  },
  "admin.page.folder.note": {
    "ru": "Папка публикуется целиком, одной строкой на странице. Внутри — те же правила: файлы на «_», ответы и мусор от запусков в неё не попадают.",
    "en": "A folder goes out whole, as one row on the page. The same rules apply inside: files starting with «_», answers and leftovers from runs stay out of it."
  },
  "admin.page.why.tooMany": {
    "ru": "больше {count} файлов",
    "en": "over {count} files"
  },
  "admin.page.why.folderNothing": {
    "ru": "внутри нечего публиковать",
    "en": "nothing inside can go out"
  },
  "admin.page.refused.folderMissing": {
    "ru": "{path} — папки больше нет или в ней нечего публиковать",
    "en": "{path} — the folder is gone or holds nothing that can go out"
  },
  "admin.page.refused.tooMany": {
    "ru": "{path} — в папке больше {count} файлов",
    "en": "{path} — the folder holds over {count} files"
  },
  "admin.page.check": {
    "ru": "Проверка",
    "en": "Check"
  },
  "admin.page.warnings": {
    "ru": {
      "one": "{count} предупреждение",
      "few": "{count} предупреждения",
      "many": "{count} предупреждений",
      "other": "{count} предупреждения"
    },
    "en": {
      "one": "{count} warning",
      "other": "{count} warnings"
    }
  },
  "admin.page.scrubbed": {
    "ru": {
      "one": "Адрес комнаты убран из {count} ячейки — на странице его не будет.",
      "few": "Адрес комнаты убран из {count} ячеек — на странице его не будет.",
      "many": "Адрес комнаты убран из {count} ячеек — на странице его не будет.",
      "other": "Адрес комнаты убран из {count} ячеек — на странице его не будет."
    },
    "en": {
      "one": "The room's address was removed from {count} cell; it will not be on the page.",
      "other": "The room's address was removed from {count} cells; it will not be on the page."
    }
  },
  "admin.page.check.secret": {
    "ru": "Похоже на ключ API — {where}:",
    "en": "Looks like an API key — {where}:"
  },
  "admin.page.check.name": {
    "ru": "Похоже на имя ученика — {where}:",
    "en": "Looks like a student's name — {where}:"
  },
  "admin.page.check.roomId": {
    "ru": "Адрес комнаты в файле {path} — файл публикуется как есть",
    "en": "The room's address is in {path}; the file is published as it is"
  },
  "admin.page.openInRoom": {
    "ru": "Открыть в комнате",
    "en": "Open in the room"
  },
  "admin.page.ack": {
    "ru": "Проверил(а) — публиковать как есть",
    "en": "Checked — publish as it is"
  },
  "admin.page.public": {
    "ru": "Что станет публичным",
    "en": "What becomes public"
  },
  "admin.page.public.notebooks": {
    "ru": "Отмеченные тетради — код, текст и результаты запусков",
    "en": "Ticked notebooks — code, text and run results"
  },
  "admin.page.public.files": {
    "ru": "Отмеченные файлы — как лежат в папке комнаты",
    "en": "Ticked files — as they are in the room's folder"
  },
  "admin.page.private.who": {
    "ru": "Кто что писал и запускал",
    "en": "Who wrote and ran what"
  },
  "admin.page.private.oracle": {
    "ru": "Вопросы оракулу — остаются в комнате",
    "en": "Questions to the oracle — they stay in the room"
  },
  "admin.page.private.terminal": {
    "ru": "Терминал",
    "en": "The terminal"
  },
  "admin.page.private.unticked": {
    "ru": "Неотмеченные тетради и файлы",
    "en": "Unticked notebooks and files"
  },
  "admin.page.autoRefresh": {
    "ru": "Обновлять страницу при каждом «Завершить занятие»",
    "en": "Update the page every time the class is ended"
  },
  "admin.page.autoRefreshHint": {
    "ru": "Отмеченное запоминается; новые тетради и файлы сами не добавятся.",
    "en": "The ticks are remembered; new notebooks and files are not added by themselves."
  },
  "admin.page.roomAccess": {
    "ru": "Вход в комнату со страницы",
    "en": "Entering the room from the page"
  },
  "admin.page.roomAccess.members": {
    "ru": "Участники",
    "en": "Participants"
  },
  "admin.page.roomAccess.anyone": {
    "ru": "Все",
    "en": "Everyone"
  },
  "admin.page.roomAccess.none": {
    "ru": "Никто",
    "en": "No one"
  },
  "admin.page.roomAccessHint": {
    "ru": "По умолчанию «Все»: вход видит каждый, у кого есть страница. «Участники» — только браузеры, с которых входили в комнату; «Никто» прячет вход. Преподаватели видят вход всегда. В комнате видны имена учеников и их вопросы оракулу.",
    "en": "“Everyone” is the default: anyone with the page sees the way in. “Participants” limits it to browsers that have entered the room; “No one” hides it. Teachers always see the way in. The room shows the students’ names and their questions to the oracle."
  },
  "admin.page.roomAccessFailed": {
    "ru": "Не удалось сохранить вход в комнату — попробуйте ещё раз.",
    "en": "Could not save the room access — try again."
  },
  "admin.page.address": {
    "ru": "Адрес страницы",
    "en": "Page address"
  },
  "admin.page.addressLater": {
    "ru": "Адрес можно будет изменить после публикации.",
    "en": "The address can be changed once the page is published."
  },
  "admin.page.withdrawn": {
    "ru": "Страница снята: по ссылке студенты видят, что её убрали.",
    "en": "The page is withdrawn: the link tells students it was taken down."
  },
  "admin.page.size": {
    "ru": "Страница: {size} из {limit}",
    "en": "Page: {size} of {limit}"
  },
  "admin.page.nothing": {
    "ru": "Отметьте хотя бы одну тетрадь или файл.",
    "en": "Tick at least one notebook or file."
  },
  "admin.page.tooMany": {
    "ru": "На странице помещается не больше {count} материалов.",
    "en": "A page holds at most {count} materials."
  },
  "admin.page.confirmFirst": {
    "ru": "Посмотрите проверку и отметьте «Проверил(а)».",
    "en": "Look through the check and tick «Checked»."
  },
  "admin.page.publish": {
    "ru": "Опубликовать",
    "en": "Publish"
  },
  "admin.page.update": {
    "ru": "Обновить страницу",
    "en": "Update the page"
  },
  "admin.page.publishAgain": {
    "ru": "Опубликовать снова",
    "en": "Publish again"
  },
  "admin.page.building": {
    "ru": "Собираем страницу…",
    "en": "Building the page…"
  },
  "admin.page.ready": {
    "ru": "Страница готова:",
    "en": "The page is ready:"
  },
  "admin.page.refused": {
    "ru": "Не вошли на страницу:",
    "en": "Left off the page:"
  },
  "admin.page.refused.missing": {
    "ru": "{path} — файла больше нет в комнате",
    "en": "{path} — the file is no longer in the room"
  },
  "admin.page.refused.tooLarge": {
    "ru": "{path} — больше лимита загрузки",
    "en": "{path} — over the upload limit"
  },
  "admin.page.refused.budget": {
    "ru": "{path} — страница уже заполнена до предела",
    "en": "{path} — the page is already full"
  },
  "admin.page.current": {
    "ru": "На странице",
    "en": "On the page"
  },
  "admin.page.roomGone": {
    "ru": "Комнаты больше нет — новое на страницу не добавить. Лишнее можно убрать.",
    "en": "The room is gone, so nothing new can be added. You can still take things off."
  },
  "admin.page.remove": {
    "ru": "Убрать со страницы",
    "en": "Take off the page"
  },
  "admin.page.removeConfirm": {
    "ru": "Убрать «{name}» со страницы? Вернуть его можно будет только новой публикацией из комнаты.",
    "en": "Take «{name}» off the page? Only a new publish from the room can bring it back."
  },
  "admin.course.col.n": {
    "ru": "№",
    "en": "No."
  },
  "admin.course.col.day": {
    "ru": "День",
    "en": "Day"
  },
  "admin.course.col.class": {
    "ru": "Занятие",
    "en": "Class"
  },
  "admin.course.col.page": {
    "ru": "Страница",
    "en": "Page"
  },
  "admin.course.openPage": {
    "ru": "открыть",
    "en": "open"
  },
  "admin.course.copyLink": {
    "ru": "скопировать",
    "en": "copy"
  },
  "admin.course.addRoom": {
    "ru": "Добавить занятие",
    "en": "Add a class"
  },
  "admin.course.addQuestion": {
    "ru": "Какое занятие добавить в конец курса? Сначала самые новые.",
    "en": "Which class goes at the end of the course? Newest first."
  },
  "admin.course.settings": {
    "ru": "Настройки курса",
    "en": "Course settings"
  },
  "admin.course.tally.pages": {
    "ru": {
      "one": "{count} со страницей",
      "few": "{count} со страницей",
      "many": "{count} со страницей",
      "other": "{count} со страницей"
    },
    "en": {
      "one": "{count} with a page",
      "other": "{count} with a page"
    }
  },
  "admin.course.tally.rooms": {
    "ru": {
      "one": "{count} без страницы",
      "few": "{count} без страницы",
      "many": "{count} без страницы",
      "other": "{count} без страницы"
    },
    "en": {
      "one": "{count} without a page",
      "other": "{count} without a page"
    }
  },
  "admin.course.tally.planned": {
    "ru": {
      "one": "{count} по плану",
      "few": "{count} по плану",
      "many": "{count} по плану",
      "other": "{count} по плану"
    },
    "en": {
      "one": "{count} planned",
      "other": "{count} planned"
    }
  },
  "admin.course.today": {
    "ru": "Сегодня · {day}",
    "en": "Today · {day}"
  },
  "admin.course.isToday": {
    "ru": "Сегодня",
    "en": "Today"
  },
  "admin.course.nextTomorrow": {
    "ru": "Следующее · завтра",
    "en": "Next · tomorrow"
  },
  "admin.course.nextIn": {
    "ru": {
      "one": "Следующее · через {count} день",
      "few": "Следующее · через {count} дня",
      "many": "Следующее · через {count} дней",
      "other": "Следующее · через {count} дня"
    },
    "en": {
      "one": "Next · in {count} day",
      "other": "Next · in {count} days"
    }
  },
  "admin.course.roomGone": {
    "ru": "комната удалена",
    "en": "room deleted"
  },
  "admin.course.page.page": {
    "ru": {
      "one": "страница · {count} материал",
      "few": "страница · {count} материала",
      "many": "страница · {count} материалов",
      "other": "страница · {count} материала"
    },
    "en": {
      "one": "page · {count} material",
      "other": "page · {count} materials"
    }
  },
  "admin.course.page.early": {
    "ru": {
      "one": "до занятия · {count} материал",
      "few": "до занятия · {count} материала",
      "many": "до занятия · {count} материалов",
      "other": "до занятия · {count} материала"
    },
    "en": {
      "one": "before class · {count} material",
      "other": "before class · {count} materials"
    }
  },
  "admin.course.page.bare": {
    "ru": "страница",
    "en": "page"
  },
  "admin.course.page.withdrawn": {
    "ru": "снята",
    "en": "withdrawn"
  },
  "admin.course.page.missing": {
    "ru": "Занятие прошло, страницы нет — Опубликовать…",
    "en": "The class is over and has no page — Publish…"
  },
  "admin.course.page.room": {
    "ru": "страницы пока нет",
    "en": "no page yet"
  },
  "admin.course.page.plan": {
    "ru": "по плану",
    "en": "planned"
  },
  "admin.course.page.pause": {
    "ru": "перерыв",
    "en": "break"
  },
  "admin.course.page.gone": {
    "ru": "страницы нет",
    "en": "no page"
  },
  "admin.course.createRoom": {
    "ru": "Создать комнату",
    "en": "Create a room"
  },
  "admin.course.fits": {
    "ru": "подходит по дате",
    "en": "matches the day"
  },
  "admin.course.scope.label": {
    "ru": "Какие курсы показать",
    "en": "Which courses to show"
  },
  "admin.course.scope.mine": {
    "ru": "Мои",
    "en": "Mine"
  },
  "admin.course.scope.all": {
    "ru": "Все",
    "en": "All"
  },
  "admin.course.list.teachers": {
    "ru": "ведут: {names}",
    "en": "taught by {names}"
  },
  "admin.course.list.teachersMore": {
    "ru": {
      "one": "ведут: {names} и ещё {count}",
      "few": "ведут: {names} и ещё {count}",
      "many": "ведут: {names} и ещё {count}",
      "other": "ведут: {names} и ещё {count}"
    },
    "en": {
      "one": "taught by {names} and {count} more",
      "other": "taught by {names} and {count} more"
    }
  },
  "admin.course.list.nobody": {
    "ru": "никто не ведёт",
    "en": "nobody teaches it"
  },
  "admin.course.list.mineEmpty": {
    "ru": "Вас ещё не добавили ни в один курс. Создайте свой — или попросите коллегу добавить вас в его курс.",
    "en": "You have not been added to any course yet. Create your own, or ask a colleague to add you to theirs."
  },
  "admin.course.list.ownerMineEmpty": {
    "ru": "Вы не ведёте ни одного курса. Курсы коллег — во вкладке «Все».",
    "en": "You do not teach any course. Your colleagues' courses are under «All»."
  },
  "admin.course.teachers.label": {
    "ru": "Ведут",
    "en": "Teaching"
  },
  "admin.course.teachers.you": {
    "ru": "вы",
    "en": "you"
  },
  "admin.course.teachers.remove": {
    "ru": "Убрать {name} из курса",
    "en": "Remove {name} from the course"
  },
  "admin.course.teachers.add": {
    "ru": "+ Добавить преподавателя",
    "en": "+ Add a teacher"
  },
  "admin.course.teachers.note": {
    "ru": "Курс и его комнаты видят только они и владельцы. В комнате они — ведущие.",
    "en": "Only they and the owners see the course and its rooms. In a room they are its hosts."
  },
  "admin.course.teachers.nobody": {
    "ru": "Курс никто не ведёт — его видят только владельцы.",
    "en": "Nobody teaches this course: only the owners see it."
  },
  "admin.course.teachers.search": {
    "ru": "Имя или почта",
    "en": "Name or email"
  },
  "admin.course.teachers.addOne": {
    "ru": "Добавить",
    "en": "Add"
  },
  "admin.course.teachers.courses": {
    "ru": {
      "one": "{count} курс",
      "few": "{count} курса",
      "many": "{count} курсов",
      "other": "{count} курса"
    },
    "en": {
      "one": "{count} course",
      "other": "{count} courses"
    }
  },
  "admin.course.teachers.noCourses": {
    "ru": "без курсов",
    "en": "no courses"
  },
  "admin.course.teachers.loading": {
    "ru": "Загружаю список преподавателей…",
    "en": "Loading the staff list…"
  },
  "admin.course.teachers.notFound": {
    "ru": "Никого не нашли.",
    "en": "Nobody found."
  },
  "admin.course.teachers.everyoneIn": {
    "ru": "Все преподаватели инстанса уже ведут этот курс.",
    "en": "Everyone on the staff already teaches this course."
  },
  "admin.course.teachers.more": {
    "ru": {
      "one": "Ещё {count} — уточните поиск.",
      "few": "Ещё {count} — уточните поиск.",
      "many": "Ещё {count} — уточните поиск.",
      "other": "Ещё {count} — уточните поиск."
    },
    "en": {
      "one": "{count} more: narrow the search.",
      "other": "{count} more: narrow the search."
    }
  },
  "admin.course.teachers.inviteLead": {
    "ru": "Нет в списке?",
    "en": "Not on the list?"
  },
  "admin.course.teachers.inviteLink": {
    "ru": "Пригласить по почте",
    "en": "Invite by email"
  },
  "admin.course.teachers.inviteTail": {
    "ru": "— новый преподаватель сразу попадёт в этот курс.",
    "en": "— the new teacher joins this course straight away."
  },
  "admin.course.teachers.email": {
    "ru": "Почта",
    "en": "Email"
  },
  "admin.course.teachers.name": {
    "ru": "Имя",
    "en": "Name"
  },
  "admin.course.teachers.nameHint": {
    "ru": "Если почта уже в списке преподавателей, человека просто добавят в курс, а имя останется прежним.",
    "en": "If the email is already on the staff list, that person is simply added to the course and keeps their name."
  },
  "admin.course.teachers.invite": {
    "ru": "Пригласить",
    "en": "Invite"
  },
  "admin.course.teachers.back": {
    "ru": "Назад",
    "en": "Back"
  },
  "admin.course.teachers.badEmail": {
    "ru": "Введите адрес почты целиком: name@university.ru.",
    "en": "Enter the whole email address: name@university.edu."
  },
  "admin.course.teachers.linkFor": {
    "ru": "Ссылка для входа · {name} · показывается один раз",
    "en": "Sign-in link · {name} · shown once"
  },
  "admin.course.teachers.invited": {
    "ru": "{name} теперь в списке преподавателей и ведёт этот курс. Отправьте эту личную ссылку для входа — по ней не нужен пароль.",
    "en": "{name} is on the staff list now and teaches this course. Send them this personal sign-in link: it needs no password."
  },
  "admin.course.teachers.linkLater": {
    "ru": "Закроете — ссылку здесь больше не покажут; выдать её заново сможет владелец на экране «Преподаватели».",
    "en": "Once closed, the link is not shown here again; an owner can hand it out again on the Teachers screen."
  },
  "admin.course.teachers.existing": {
    "ru": "{name} уже в списке преподавателей — добавили в курс. Ссылка для входа у них уже есть.",
    "en": "{name} is already on the staff list and has been added to the course. They already have a sign-in link."
  },
  "admin.course.teachers.added": {
    "ru": "{name} теперь ведёт этот курс.",
    "en": "{name} now teaches this course."
  },
  "admin.course.teachers.leave": {
    "ru": "Убрать себя из курса «{name}»? Вы перестанете видеть курс и его комнаты. Вернуть вас сможет другой преподаватель курса или владелец.",
    "en": "Remove yourself from «{name}»? You will no longer see the course or its rooms. Another teacher of the course or an owner can add you back."
  },
  "admin.course.teachers.leaveOwner": {
    "ru": "Убрать себя из преподавателей курса «{name}»? Как владелец вы и дальше будете видеть курс.",
    "en": "Remove yourself from the teachers of «{name}»? As an owner you will still see the course."
  },
  "admin.course.teachers.lastKept": {
    "ru": "Это последний преподаватель курса: убрать его может только владелец.",
    "en": "This is the course's last teacher: only an owner can remove them."
  },
  "admin.course.status.draft": {
    "ru": "не начиналось",
    "en": "not started"
  },
  "admin.course.status.live": {
    "ru": "идёт",
    "en": "in progress"
  },
  "admin.course.status.idle": {
    "ru": "было",
    "en": "held"
  },
  "admin.course.status.finished": {
    "ru": "завершено",
    "en": "finished"
  },
  "admin.course.menu.label": {
    "ru": "Действия со строкой «{name}»",
    "en": "Actions for «{name}»"
  },
  "admin.course.menu.page": {
    "ru": "Страница занятия…",
    "en": "Class page…"
  },
  "admin.course.page.edit": {
    "ru": "Изменить материалы",
    "en": "Edit the materials"
  },
  "admin.course.menu.refresh": {
    "ru": "Обновить страницу",
    "en": "Update the page"
  },
  "admin.course.menu.address": {
    "ru": "Адрес страницы…",
    "en": "Page address…"
  },
  "admin.course.menu.asStudent": {
    "ru": "Открыть как студент",
    "en": "Open as a student"
  },
  "admin.course.menu.withdraw": {
    "ru": "Снять страницу",
    "en": "Take the page down"
  },
  "admin.course.menu.restore": {
    "ru": "Вернуть страницу",
    "en": "Put the page back"
  },
  "admin.course.menu.hide": {
    "ru": "Скрыть из курса",
    "en": "Hide from the course"
  },
  "admin.course.menu.show": {
    "ru": "Показать в курсе",
    "en": "Show in the course"
  },
  "admin.course.hidden": {
    "ru": "Скрыто из курса",
    "en": "Hidden from the course"
  },
  "admin.course.hiddenHint": {
    "ru": "Студенты видят строку плана, страница для них не существует. Преподаватели курса открывают её как обычно",
    "en": "Students see a plan row, and the page does not exist for them. The course's teachers open it as usual"
  },
  "admin.course.hiddenElsewhere": {
    "ru": "Скрыто в другом курсе",
    "en": "Hidden in another course"
  },
  "admin.course.hiddenElsewhereHint": {
    "ru": "Эту комнату скрыли в другом курсе, где она тоже стоит: страница закрыта для студентов везде, показать её снова можно только там",
    "en": "This room was hidden in another course it also sits in: the page is closed to students everywhere, and only that course can show it again"
  },
  "admin.seminars.list.row.hidden": {
    "ru": "· скрыто из курса",
    "en": "· hidden from the course"
  },
  "admin.seminars.list.row.hiddenElsewhere": {
    "ru": "· скрыто в другом курсе",
    "en": "· hidden in another course"
  },
  "admin.course.menu.edit": {
    "ru": "Изменить строку…",
    "en": "Edit the row…"
  },
  "admin.course.menu.up": {
    "ru": "Выше",
    "en": "Move up"
  },
  "admin.course.menu.down": {
    "ru": "Ниже",
    "en": "Move down"
  },
  "admin.course.menu.remove": {
    "ru": "Убрать из курса",
    "en": "Remove from the course"
  },
  "admin.course.refreshed": {
    "ru": {
      "one": "Страница занятия обновлена · {count} материал",
      "few": "Страница занятия обновлена · {count} материала",
      "many": "Страница занятия обновлена · {count} материалов",
      "other": "Страница занятия обновлена · {count} материала"
    },
    "en": {
      "one": "Class page updated · {count} material",
      "other": "Class page updated · {count} materials"
    }
  },
  "admin.course.refreshHeld": {
    "ru": "Страница не обновилась: в проверке появилось новое.",
    "en": "The page was not updated: something new turned up in the check."
  },
  "admin.course.refreshNoPick": {
    "ru": "Страница не обновилась: сначала выберите материалы.",
    "en": "The page was not updated: choose its materials first."
  },
  "admin.course.refreshFailed": {
    "ru": "Страница не обновилась: {reason}",
    "en": "The page was not updated: {reason}"
  },
  "admin.course.moreRows": {
    "ru": {
      "one": "Дальше ещё {count} строка по плану",
      "few": "Дальше ещё {count} строки по плану",
      "many": "Дальше ещё {count} строк по плану",
      "other": "Дальше ещё {count} строки по плану"
    },
    "en": {
      "one": "{count} more planned row",
      "other": "{count} more planned rows"
    }
  },
  "admin.course.showAll": {
    "ru": "показать все {count}",
    "en": "show all {count}"
  },
  "admin.course.field.topic": {
    "ru": "Тема",
    "en": "Topic"
  },
  "admin.course.field.title": {
    "ru": "Название для студентов",
    "en": "Title for students"
  },
  "admin.course.field.day": {
    "ru": "День занятия",
    "en": "Class day"
  },
  "admin.course.field.about": {
    "ru": "О чём — одна-две фразы",
    "en": "What it is about — a sentence or two"
  },
  "admin.course.field.pause": {
    "ru": "Перерыв — без номера",
    "en": "A break — no number"
  },
  "admin.course.field.whenLegacy": {
    "ru": "в плане: {when}",
    "en": "in the plan: {when}"
  },
  "admin.new.courseRow": {
    "ru": "Строка курса",
    "en": "Course row"
  },
  "admin.new.noCourse": {
    "ru": "Без курса",
    "en": "No course"
  },
  "admin.new.courseHint": {
    "ru": "Комната встанет в эту строку курса: тема и дата уже там.",
    "en": "The room takes this course row: its topic and day are already there."
  },
  "admin.new.appendHint": {
    "ru": "Комната встанет новой строкой в конце курса.",
    "en": "The room becomes a new row at the end of the course."
  },
  "admin.new.atTheEnd": {
    "ru": "Новой строкой в конце",
    "en": "As a new row at the end"
  },
  "admin.new.orAtTheEnd": {
    "ru": "или новой строкой в конце",
    "en": "or as a new row at the end"
  },
  "admin.new.rowTaken": {
    "ru": "Строку уже заняли — комната встала новой строкой в конце курса",
    "en": "That row was taken meanwhile — the room became a new row at the end of the course"
  },
  "admin.new.notSeated": {
    "ru": "Комната создана, но в курс не встала — поставьте её со страницы курса",
    "en": "The room was created but did not join the course — add it from the course page"
  },
  "admin.new.backToCourse": {
    "ru": "К курсу",
    "en": "Back to the course"
  },
  "admin.teachers.courses": {
    "ru": "Курсы",
    "en": "Courses"
  },
  "admin.teachers.seesAll": {
    "ru": "видит все курсы",
    "en": "sees every course"
  },
  "admin.teachers.teaches": {
    "ru": {
      "one": "ведёт {count}",
      "few": "ведёт {count}",
      "many": "ведёт {count}",
      "other": "ведёт {count}"
    },
    "en": {
      "one": "teaches {count}",
      "other": "teaches {count}"
    }
  },
  "admin.teachers.noCourses": {
    "ru": "ещё ни в одном курсе",
    "en": "not in any course yet"
  },
  "admin.teachers.addCourse": {
    "ru": "курс",
    "en": "course"
  },
  "admin.teachers.pickCourse": {
    "ru": "Добавить {name} в курс",
    "en": "Add {name} to a course"
  },
  "admin.teachers.findCourse": {
    "ru": "Найти курс…",
    "en": "Find a course…"
  },
  "admin.teachers.loadingCourses": {
    "ru": "Загружаем курсы…",
    "en": "Loading courses…"
  },
  "admin.teachers.noCoursesYet": {
    "ru": "Курсов пока нет.",
    "en": "There are no courses yet."
  },
  "admin.teachers.noCourseMatches": {
    "ru": "Такого курса нет.",
    "en": "No course matches."
  },
  "admin.teachers.inEveryCourse": {
    "ru": "Уже ведёт все курсы.",
    "en": "Already teaches every course."
  },
  "admin.teachers.removeFromCourse": {
    "ru": "Убрать {name} из курса «{course}»",
    "en": "Remove {name} from «{course}»"
  },
  "admin.teachers.composeCourses": {
    "ru": "Курсы — необязательно",
    "en": "Courses — optional"
  },
  "admin.teachers.coursesNotJoined": {
    "ru": "Преподаватель добавлен, но не попал в курсы: {names}. Добавьте через «+ курс».",
    "en": "The teacher was added but did not join: {names}. Add them with «+ course»."
  },
  "admin.new.notebook.title": {
    "ru": "Тетрадь",
    "en": "Notebook"
  },
  "admin.new.notebook.about": {
    "ru": "С чего начнётся тетрадь занятия: с пустой, с файла .ipynb или с репозитория на GitHub.",
    "en": "What the class notebook starts from: a blank one, an .ipynb file or a GitHub repository."
  },
  "admin.new.course.pastRow": {
    "ru": "строка без комнаты: {row}",
    "en": "row without a room: {row}"
  },
  "admin.new.course.title": {
    "ru": "Курс",
    "en": "Course"
  },
  "admin.new.course.about": {
    "ru": "Комнату курса видят и ведут его преподаватели. Без курса — только вы и те, кого вы добавите.",
    "en": "A course room is seen and run by the course's teachers. Without a course, only by you and whoever you add."
  },
  "admin.new.course.taughtBy": {
    "ru": {
      "one": "ведёт {count}",
      "few": "ведут {count}",
      "many": "ведут {count}",
      "other": "ведут {count}"
    },
    "en": {
      "one": "{count} teacher",
      "other": "{count} teachers"
    }
  },
  "admin.new.course.nextRow": {
    "ru": "следующая строка: {row}",
    "en": "next row: {row}"
  },
  "admin.new.course.noOpenRow": {
    "ru": "строк по плану нет — встанет в конец",
    "en": "no plan rows left — goes to the end"
  },
  "admin.new.course.noneAbout": {
    "ru": "консультация, пробное, разовое",
    "en": "a consultation, a trial, a one-off"
  },
  "admin.new.course.noneYet": {
    "ru": "Курсов у вас пока нет: они появятся, когда вас добавит преподаватель курса или владелец. Комнату без курса видите вы и те, кого вы добавите.",
    "en": "You have no courses yet: they appear once a course's teacher or an owner adds you. A room without a course is seen by you and whoever you add."
  },
  "admin.seminar.pageCopy": {
    "ru": {
      "one": " — страницу занятия: {count} материал, тетради с результатами запусков.",
      "few": " — страницу занятия: {count} материала, тетради с результатами запусков.",
      "many": " — страницу занятия: {count} материалов, тетради с результатами запусков.",
      "other": " — страницу занятия: {count} материала, тетради с результатами запусков."
    },
    "en": {
      "one": ", the class page: {count} material, notebooks with their run results.",
      "other": ", the class page: {count} materials, notebooks with their run results."
    }
  },
  "admin.seminar.finishedOffer": {
    "ru": "Занятие завершено.",
    "en": "The class is over."
  },
  "admin.seminar.choosePage": {
    "ru": "Опубликовать материалы…",
    "en": "Publish the materials…"
  },
  "admin.seminar.finishedWaiting": {
    "ru": "Занятие завершено · страница обновится, когда досчитаются ячейки.",
    "en": "The class is over · the page updates once the queued cells finish."
  },
  "admin.seminar.finishedRefreshing": {
    "ru": "Занятие завершено · страница занятия обновляется.",
    "en": "The class is over · the class page is being updated."
  },
  "admin.seminars.list.scope.label": {
    "ru": "Чьи занятия показывать",
    "en": "Whose classes to show"
  },
  "admin.seminars.list.scope.mine": {
    "ru": "Мои",
    "en": "Mine"
  },
  "admin.seminars.list.scope.all": {
    "ru": "Все",
    "en": "All"
  },
  "admin.seminars.list.folders.label": {
    "ru": "Папки занятий",
    "en": "Class folders"
  },
  "admin.seminars.list.folder.all": {
    "ru": "Все занятия",
    "en": "All classes"
  },
  "admin.seminars.list.folder.none": {
    "ru": "Без курса",
    "en": "No course"
  },
  "admin.seminars.list.folder.archive": {
    "ru": "Архив",
    "en": "Archive"
  },
  "admin.seminars.list.folder.myCourses": {
    "ru": "Мои курсы",
    "en": "My courses"
  },
  "admin.seminars.list.folder.courses": {
    "ru": "Курсы",
    "en": "Courses"
  },
  "admin.seminars.list.folder.newCourse": {
    "ru": "+ Новый курс",
    "en": "+ New course"
  },
  "admin.seminars.list.folder.newCourseName": {
    "ru": "Название курса",
    "en": "Course name"
  },
  "admin.seminars.list.folder.newCourseCreate": {
    "ru": "Создать",
    "en": "Create"
  },
  "admin.seminars.list.folder.newCourseFailed": {
    "ru": "Курс не создан: {reason}",
    "en": "The course was not created: {reason}"
  },
  "admin.seminars.list.folder.noteTeacher": {
    "ru": "Курс видят только его преподаватели. Чужие курсы — во вкладке «Все», она есть у владельцев.",
    "en": "A course is seen only by its teachers. Other courses are under «All», which owners have."
  },
  "admin.seminars.list.folder.noteOwner": {
    "ru": "Курс видят только его преподаватели. «Все» — курсы и занятия всего инстанса: эта вкладка есть только у владельцев.",
    "en": "A course is seen only by its teachers. «All» is every course and class on the instance: only owners have it."
  },
  "admin.seminars.list.tabs.label": {
    "ru": "Состояние занятий",
    "en": "Class state"
  },
  "admin.seminars.list.tab.all": {
    "ru": "Все",
    "en": "All"
  },
  "admin.seminars.list.tab.running": {
    "ru": "Идут",
    "en": "Live"
  },
  "admin.seminars.list.tab.upcoming": {
    "ru": "Предстоят",
    "en": "Upcoming"
  },
  "admin.seminars.list.tab.past": {
    "ru": "Завершены",
    "en": "Past"
  },
  "admin.seminars.list.group.teach": {
    "ru": "ведут: {names}",
    "en": "taught by {names}"
  },
  "admin.seminars.list.group.course": {
    "ru": "Курс →",
    "en": "Course →"
  },
  "admin.seminars.list.group.add": {
    "ru": "+ Занятие в курс",
    "en": "+ Class in this course"
  },
  "admin.seminars.list.group.noneHint": {
    "ru": "видны автору и тем, кого он добавил",
    "en": "seen by the author and whoever they added"
  },
  "admin.seminars.list.group.addNone": {
    "ru": "+ Занятие без курса",
    "en": "+ Class without a course"
  },
  "admin.seminars.list.group.empty": {
    "ru": "Здесь пока нет занятий.",
    "en": "No classes here yet."
  },
  "admin.seminars.list.badge.running": {
    "ru": "идёт",
    "en": "live"
  },
  "admin.seminars.list.badge.upcoming": {
    "ru": "предстоит",
    "en": "upcoming"
  },
  "admin.seminars.list.badge.past": {
    "ru": "прошло",
    "en": "held"
  },
  "admin.seminars.list.badge.finished": {
    "ru": "завершено",
    "en": "finished"
  },
  "admin.seminars.list.row.author": {
    "ru": "автор: {name}",
    "en": "author: {name}"
  },
  "admin.seminars.list.row.you": {
    "ru": "вы",
    "en": "you"
  },
  "admin.seminars.list.row.coTeachOne": {
    "ru": "ещё ведёт {names}",
    "en": "also taught by {names}"
  },
  "admin.seminars.list.row.coTeachMany": {
    "ru": "ещё ведут: {names}",
    "en": "also taught by {names}"
  },
  "admin.seminars.list.row.inRoom": {
    "ru": "{count} в комнате",
    "en": "{count} in the room"
  },
  "admin.seminars.list.row.today": {
    "ru": "сегодня",
    "en": "today"
  },
  "admin.seminars.list.row.number": {
    "ru": "Номер в курсе",
    "en": "Number in the course"
  },
  "admin.seminars.list.empty.title": {
    "ru": "Пока у вас нет курсов",
    "en": "You have no courses yet"
  },
  "admin.seminars.list.empty.hint": {
    "ru": "Курсы появятся здесь, когда вас добавит их преподаватель или владелец. А занятие без курса можно создать прямо сейчас — его увидите вы и те, кого вы добавите.",
    "en": "Courses appear here once one of their teachers or an owner adds you. A class without a course you can create right now: you and whoever you add will see it."
  },
  "admin.seminars.list.empty.room": {
    "ru": "+ Занятие без курса",
    "en": "+ Class without a course"
  },
  "admin.seminars.list.empty.course": {
    "ru": "Создать курс",
    "en": "Create a course"
  },
  "admin.seminars.list.hosts.title": {
    "ru": "Ведущие",
    "en": "Teachers"
  },
  "admin.seminars.list.hosts.hint": {
    "ru": "Ведущие видят комнату в своих «Занятиях» и входят в неё как преподаватели. Остальные по ссылке входят участниками.",
    "en": "Teachers see the room in their Classes and enter it as hosts. Anyone else with the link enters as a participant."
  },
  "admin.seminars.list.hosts.viaCourse": {
    "ru": "Через курс «{course}» ведут: {names}",
    "en": "Through the course «{course}»: {names}"
  },
  "admin.seminars.list.hosts.you": {
    "ru": "вы",
    "en": "you"
  },
  "admin.seminars.list.hosts.remove": {
    "ru": "Убрать {name} из ведущих",
    "en": "Remove {name} from the teachers"
  },
  "admin.seminars.list.hosts.add": {
    "ru": "+ Добавить ведущего",
    "en": "+ Add a teacher"
  },
  "admin.seminars.list.hosts.search": {
    "ru": "Имя или почта",
    "en": "Name or email"
  },
  "admin.seminars.list.hosts.addOne": {
    "ru": "Добавить",
    "en": "Add"
  },
  "admin.seminars.list.hosts.nobody": {
    "ru": "Никого не нашлось.",
    "en": "Nobody found."
  },
  "admin.seminars.list.hosts.everyone": {
    "ru": "Все преподаватели инстанса уже ведут эту комнату.",
    "en": "Every teacher on the instance already teaches this room."
  },
  "admin.seminars.list.hosts.loading": {
    "ru": "Загружаем ведущих…",
    "en": "Loading the teachers…"
  },
  "admin.seminars.list.hosts.none": {
    "ru": "У комнаты нет своих ведущих.",
    "en": "The room has no teachers of its own."
  },
  "admin.seminars.list.hosts.failed": {
    "ru": "Не получилось: {reason}",
    "en": "That did not work: {reason}"
  },
  /*
   * «Машины для посылок» (docs/architecture/remote-runners.md, Paper 16 ·
   * M1–M7): the Resources block, the connect dialog, a machine's page, and
   * what the console, «Работают сейчас» and the editor say about runs on
   * machines. «Машина» is feminine, so its states are too (decision 9):
   * «устарела», «отключена», «доверенная». The console's «исполнители» keep
   * meaning places.
   */
  "admin.runners.title": {
    "ru": "Машины",
    "en": "Machines"
  },
  "admin.runners.note": {
    "ru": "Подключённые машины берут посылки соревнований из общей очереди. Машина, которой вы открыли занятия, ещё и держит ядра классов: тетрадей класса и личных тетрадей. Тетради, файлы и ответы по-прежнему хранит этот сервер — кроме файлов крупнее предела и пакетов pip -t: они остаются на машине.",
    "en": "Connected machines take competition submissions from the shared queue. A machine you opened to classes also holds class kernels: of class notebooks and personal notebooks. This server still keeps the notebooks, files and answers — except files over the cap and pip -t packages, which stay on the machine."
  },
  "admin.runners.ownerOnly": {
    "ru": "Машины для посылок и занятий подключает и видит только владелец сервера.",
    "en": "Only the server's owner connects and sees the machines for submissions and classes."
  },
  "admin.runners.loading": {
    "ru": "Загружаем машины…",
    "en": "Loading the machines…"
  },
  "admin.runners.loadFailed": {
    "ru": "Список машин не загрузился:",
    "en": "The list of machines did not load:"
  },
  "admin.runners.connect": {
    "ru": "Подключить машину",
    "en": "Connect a machine"
  },
  "admin.runners.auto": {
    "ru": "авто",
    "en": "auto"
  },
  "admin.runners.and": {
    "ru": "и",
    "en": "and"
  },
  "admin.runners.trusted": {
    "ru": "доверенная",
    "en": "trusted"
  },
  "admin.runners.gb": {
    "ru": "{value} ГБ",
    "en": "{value} GB"
  },
  "admin.runners.mb": {
    "ru": "{value} МБ",
    "en": "{value} MB"
  },
  "admin.runners.updateCommand": {
    "ru": "make runners-update",
    "en": "make runners-update"
  },
  "admin.runners.state.online": {
    "ru": "на связи",
    "en": "online"
  },
  "admin.runners.state.silent": {
    "ru": "молчит",
    "en": "silent"
  },
  "admin.runners.state.silentMin": {
    "ru": "молчит {count} мин",
    "en": "silent {count} min"
  },
  "admin.runners.state.silentHours": {
    "ru": "молчит {count} ч",
    "en": "silent {count} h"
  },
  "admin.runners.state.outdated": {
    "ru": "устарела",
    "en": "outdated"
  },
  "admin.runners.state.draining": {
    "ru": "осушается",
    "en": "draining"
  },
  "admin.runners.state.quarantined": {
    "ru": "на карантине",
    "en": "quarantined"
  },
  "admin.runners.state.revoked": {
    "ru": "отключена",
    "en": "disconnected"
  },
  "admin.runners.state.left": {
    "ru": "ушла",
    "en": "left"
  },
  "admin.runners.seen.seconds": {
    "ru": "{count} с назад",
    "en": "{count} s ago"
  },
  "admin.runners.seen.minutes": {
    "ru": "{count} мин назад",
    "en": "{count} min ago"
  },
  "admin.runners.seen.hours": {
    "ru": "{count} ч назад",
    "en": "{count} h ago"
  },
  "admin.runners.seen.days": {
    "ru": {
      "one": "{count} день назад",
      "few": "{count} дня назад",
      "many": "{count} дней назад",
      "other": "{count} дня назад"
    },
    "en": {
      "one": "{count} day ago",
      "other": "{count} days ago"
    }
  },
  "admin.runners.seen.never": {
    "ru": "ещё не выходила на связь",
    "en": "not heard from yet"
  },
  "admin.runners.seen.lastAt": {
    "ru": "была в {time}",
    "en": "last heard at {time}"
  },
  "admin.runners.cores": {
    "ru": {
      "one": "{count} ядро",
      "few": "{count} ядра",
      "many": "{count} ядер",
      "other": "{count} ядра"
    },
    "en": {
      "one": "{count} core",
      "other": "{count} cores"
    }
  },
  "admin.runners.noCards": {
    "ru": "без карт",
    "en": "no GPUs"
  },
  "admin.runners.cardsPer": {
    "ru": "по {count}",
    "en": "{count} per card"
  },
  "admin.runners.placesOf": {
    "ru": "{busy} из {count}",
    "en": "{busy} of {count}"
  },
  "admin.runners.summary.online": {
    "ru": "на связи из {count}",
    "en": "online of {count}"
  },
  "admin.runners.summary.places": {
    "ru": {
      "one": "место",
      "few": "места",
      "many": "мест",
      "other": "места"
    },
    "en": {
      "one": "place",
      "other": "places"
    }
  },
  "admin.runners.summary.busy": {
    "ru": {
      "one": "{count} занято",
      "few": "{count} заняты",
      "many": "{count} занято",
      "other": "{count} занято"
    },
    "en": {
      "one": "{count} busy",
      "other": "{count} busy"
    }
  },
  "admin.runners.summary.cards": {
    "ru": {
      "one": "карта",
      "few": "карты",
      "many": "карт",
      "other": "карты"
    },
    "en": {
      "one": "GPU",
      "other": "GPUs"
    }
  },
  "admin.runners.homeNotebooks": {
    "ru": "Тетради на этом сервере",
    "en": "Notebooks on this server"
  },
  "admin.runners.homeNotebooks.on": {
    "ru": "считать и здесь",
    "en": "run them here too"
  },
  "admin.runners.homeNotebooks.off": {
    "ru": "только метрики",
    "en": "metrics only"
  },
  "admin.runners.homeNotebooks.onNote": {
    "ru": "Тетради считают и этот сервер, и машины; метрику всегда считает сервер.",
    "en": "This server and the machines both run notebooks; the metric always runs here."
  },
  "admin.runners.homeNotebooks.offNote": {
    "ru": "Тетради считают машины; здесь — только оценка готовых ответов. Ядра сервера остаются занятию.",
    "en": "The machines run the notebooks; this server only scores finished answers. Its cores stay with the class."
  },
  "admin.runners.homeNotebooks.offConfirm": {
    "ru": "Ни одной машины на связи нет. С выключенными тетрадями на этом сервере посылки никто не посчитает — они будут ждать, пока не подключится машина. Выключить тетради на этом сервере?",
    "en": "No machine is online. With notebooks off on this server nobody runs the submissions: they wait until a machine connects. Turn notebooks on this server off?"
  },
  "admin.runners.homeNotebooks.offConfirmUnknown": {
    "ru": "Список машин не загрузился, и не видно, есть ли машины на связи. Если их нет, с выключенными тетрадями на этом сервере посылки будут ждать. Выключить тетради на этом сервере?",
    "en": "The machines list did not load, so it is not known whether any machine is online. If none is, with notebooks off on this server submissions wait. Turn notebooks on this server off?"
  },
  "admin.runners.scoreSlots": {
    "ru": "Оценок одновременно",
    "en": "Scores at once"
  },
  "admin.runners.scoreSlots.unit": {
    "ru": "метрики",
    "en": "metrics"
  },
  "admin.runners.scoreSlots.note": {
    "ru": "Метрика — до 2 минут и 2 ГБ на ответ; от {min} до {max}.",
    "en": "A metric takes up to 2 minutes and 2 GB per answer; {min} to {max}."
  },
  "admin.runners.col.state": {
    "ru": "Состояние",
    "en": "State"
  },
  "admin.runners.col.machine": {
    "ru": "Машина",
    "en": "Machine"
  },
  "admin.runners.col.resources": {
    "ru": "Ресурсы",
    "en": "Resources"
  },
  "admin.runners.col.places": {
    "ru": "Места",
    "en": "Places"
  },
  "admin.runners.col.readiness": {
    "ru": "Готовность",
    "en": "Readiness"
  },
  "admin.runners.col.readinessOf": {
    "ru": "Готовность · {title}",
    "en": "Readiness · {title}"
  },
  "admin.runners.readyFor": {
    "ru": "«{title}»:",
    "en": "“{title}”:"
  },
  "admin.runners.empty.title": {
    "ru": "Машин пока нет",
    "en": "No machines yet"
  },
  "admin.runners.empty.hint": {
    "ru": "Подключите машину с Docker — арендованную на vast или университетский сервер: она будет брать посылки из общей очереди.",
    "en": "Connect a machine with Docker, a vast rental or a university server: it takes submissions from the shared queue."
  },
  "admin.runners.nobodyRuns": {
    "ru": "Тетради на этом сервере выключены, а ни одной машины на связи нет: посылки будут ждать, пока не подключится машина.",
    "en": "Notebooks on this server are off and no machine is online: submissions wait until a machine connects."
  },
  "admin.runners.revokeAll": {
    "ru": "Отключить все",
    "en": "Disconnect all"
  },
  "admin.runners.footnote": {
    "ru": "Машина видит тетради участников и открытые данные. Машина, которая принимает занятия, видит ещё и всё у своих классов: код, файлы и личные тетради студентов — поэтому скрытый тест ей не дают. Ответы и метрика никогда не уезжают с этого сервера.",
    "en": "A machine sees participants' notebooks and the open data. A machine that takes classes also sees everything of its classes: code, files and students' personal notebooks, so it gets no hidden test. The answers and the metric never leave this server."
  },
  "admin.runners.banner": {
    "ru": "{name} на карантине с {time}: слишком много потерь или отказов подряд, и сервер перестал давать ей посылки. Посмотрите её события и верните в работу, когда причина устранена.",
    "en": "{name} is quarantined since {time}: too many losses or declines in a row, and this server stopped giving it submissions. Look at its events, and resume it once the cause is fixed."
  },
  "admin.runners.bannerOpen": {
    "ru": "Открыть машину",
    "en": "Open the machine"
  },
  "admin.runners.menu.label": {
    "ru": "Действия с машиной {name}",
    "en": "Actions for {name}"
  },
  "admin.runners.menu.open": {
    "ru": "Страница машины",
    "en": "Machine page"
  },
  "admin.runners.menu.places": {
    "ru": "Места…",
    "en": "Places…"
  },
  "admin.runners.menu.perDevice": {
    "ru": "Посылок на карту…",
    "en": "Runs per GPU…"
  },
  "admin.runners.menu.trust": {
    "ru": "Доверенная",
    "en": "Trusted"
  },
  "admin.runners.menu.drain": {
    "ru": "Осушить",
    "en": "Drain"
  },
  "admin.runners.menu.resume": {
    "ru": "Вернуть в работу",
    "en": "Resume"
  },
  "admin.runners.menu.revoke": {
    "ru": "Отключить",
    "en": "Disconnect"
  },
  "admin.runners.working": {
    "ru": "Отправляем…",
    "en": "Sending…"
  },
  "admin.runners.places.title": {
    "ru": "Места на {name}",
    "en": "Places on {name}"
  },
  "admin.runners.places.body": {
    "ru": "Сколько посылок машина считает одновременно. Пусто — авто: сколько она сама предлагает по ядрам и памяти.",
    "en": "How many submissions the machine runs at once. Empty means auto: what it offers by its own cores and memory."
  },
  "admin.runners.places.field": {
    "ru": "Мест",
    "en": "Places"
  },
  "admin.runners.places.autoNow": {
    "ru": "авто · {count}",
    "en": "auto · {count}"
  },
  "admin.runners.places.invalid": {
    "ru": "Целое число от {min} до {max} — или пусто.",
    "en": "A whole number from {min} to {max}, or empty."
  },
  "admin.runners.perDevice.title": {
    "ru": "Посылок на карту на {name}",
    "en": "Runs per GPU on {name}"
  },
  "admin.runners.perDevice.body": {
    "ru": "Сколько посылок делят одну карту этой машины; срез видеопамяти — её карта, делённая на это число. Пусто — как во вкладке «Видеокарты для посылок».",
    "en": "How many submissions share one of this machine's GPUs; each gets that GPU's memory divided by this number. Empty: as set under GPUs for submissions."
  },
  "admin.runners.perDevice.field": {
    "ru": "Посылок на карту",
    "en": "Runs per GPU"
  },
  "admin.runners.perDevice.inherit": {
    "ru": "как на сервере",
    "en": "as on the server"
  },
  "admin.runners.trust.title": {
    "ru": "Доверить {name} скрытый тест?",
    "en": "Trust {name} with the hidden test?"
  },
  "admin.runners.trust.body": {
    "ru": "Машина получит скрытый тест каждого соревнования, где он есть, и сможет его прочитать. Включайте только для своих машин: арендованной лучше не отдавать — посылки со скрытым тестом дождутся доверенной.",
    "en": "The machine gets the hidden test of every competition that has one, and can read it. Turn this on only for your own machines: better not give it to a rented one, since hidden-test submissions wait for a trusted machine."
  },
  "admin.runners.trust.confirm": {
    "ru": "Доверить",
    "en": "Trust it"
  },
  "admin.runners.revoke.title": {
    "ru": "Отключить {name}?",
    "en": "Disconnect {name}?"
  },
  "admin.runners.revoke.body": {
    "ru": "Её посылки вернутся в очередь без потери лимита, поздние ответы не примутся, скрытый тест удалится с машины. Сама она обратно не подключится, но код, с которым она пришла, действует, пока не истечёт, не израсходуется или пока вы его не отмените в списке кодов.",
    "en": "Its submissions go back to the queue without spending any quota, late answers are refused, and the hidden test is purged from the machine. It does not come back by itself, but the code it joined with stays valid until it expires, is used up, or you cancel it in the list of codes."
  },
  "admin.runners.revoke.confirm": {
    "ru": "Отключить",
    "en": "Disconnect"
  },
  "admin.runners.revokeAll.body": {
    "ru": "Их посылки вернутся в очередь без потери лимита, поздние ответы не примутся, скрытый тест удалится с машин. Все действующие коды подключения тоже отменятся: подключить машину снова можно будет только новым кодом.",
    "en": "Their submissions go back to the queue without spending any quota, late answers are refused, and the hidden test is purged from them. Every join code still valid is cancelled too: a machine can join again only with a new code."
  },
  "admin.runners.revokeAll.title": {
    "ru": {
      "one": "Отключить {count} машину?",
      "few": "Отключить {count} машины?",
      "many": "Отключить {count} машин?",
      "other": "Отключить {count} машины?"
    },
    "en": {
      "one": "Disconnect {count} machine?",
      "other": "Disconnect {count} machines?"
    }
  },
  "admin.runners.codes.title": {
    "ru": "Коды подключения",
    "en": "Join codes"
  },
  "admin.runners.codes.uses": {
    "ru": {
      "one": "на {count} машину, подключилось {used}",
      "few": "на {count} машины, подключилось {used}",
      "many": "на {count} машин, подключилось {used}",
      "other": "на {count} машины, подключилось {used}"
    },
    "en": {
      "one": "for {count} machine, {used} joined",
      "other": "for {count} machines, {used} joined"
    }
  },
  "admin.runners.codes.places": {
    "ru": {
      "one": "{count} место на машину",
      "few": "{count} места на машину",
      "many": "{count} мест на машину",
      "other": "{count} места на машину"
    },
    "en": {
      "one": "{count} place a machine",
      "other": "{count} places a machine"
    }
  },
  "admin.runners.codes.until": {
    "ru": "действует до {time}",
    "en": "valid until {time}"
  },
  "admin.runners.codes.by": {
    "ru": "выпуск: {name}",
    "en": "minted by {name}"
  },
  "admin.runners.codes.console": {
    "ru": "выпущен на консоли сервера",
    "en": "minted on the server's console"
  },
  "admin.runners.codes.note": {
    "ru": "Код действует, пока не истечёт, не израсходуется или пока вы его не отмените — и тот, у кого он есть, может подключить по нему машину. Отмена не трогает машины, что уже подключились: их отключают отдельно.",
    "en": "A code stays valid until it expires, is used up, or you cancel it, and anyone holding it can join a machine with it. Cancelling leaves the machines that already joined alone: disconnect those on their own."
  },
  "admin.runners.codes.cancel": {
    "ru": "Отменить",
    "en": "Cancel"
  },
  "admin.runners.codes.cancelLabel": {
    "ru": "Отменить код {id}",
    "en": "Cancel code {id}"
  },
  "admin.runners.codes.cancelTitle": {
    "ru": "Отменить код {id}?",
    "en": "Cancel code {id}?"
  },
  "admin.runners.codes.cancelBody": {
    "ru": "По нему больше не подключится ни одна машина — даже та, на которой команда с ним уже вставлена. Машины, что уже подключились, продолжают работать.",
    "en": "No machine can join with it any more, not even one that already has the command pasted. The machines that already joined keep working."
  },
  "admin.runners.codes.cancelConfirm": {
    "ru": "Отменить код",
    "en": "Cancel the code"
  },
  "admin.runners.codes.keep": {
    "ru": "Оставить",
    "en": "Keep it"
  },
  "admin.runners.ready.what.image": {
    "ru": "образ",
    "en": "image"
  },
  "admin.runners.ready.what.data": {
    "ru": "данные",
    "en": "data"
  },
  "admin.runners.ready.what.sealed": {
    "ru": "тест",
    "en": "hidden test"
  },
  "admin.runners.ready.item.ready": {
    "ru": "{what} ✓",
    "en": "{what} ✓"
  },
  "admin.runners.ready.item.fetching": {
    "ru": "{what} ↓ {percent} %",
    "en": "{what} ↓ {percent}%"
  },
  "admin.runners.ready.item.fetchingBare": {
    "ru": "{what} ↓",
    "en": "{what} ↓"
  },
  "admin.runners.ready.item.waiting": {
    "ru": "{what} в очереди",
    "en": "{what} queued"
  },
  "admin.runners.ready.item.problem": {
    "ru": "{what} ✗",
    "en": "{what} ✗"
  },
  "admin.runners.ready.taking": {
    "ru": "готова",
    "en": "ready"
  },
  "admin.runners.ready.dataSize": {
    "ru": "данные {size}",
    "en": "data {size}"
  },
  "admin.runners.ready.preparingBare": {
    "ru": "готовится",
    "en": "preparing"
  },
  "admin.runners.ready.preparing": {
    "ru": "посылки «{title}» возьмёт, когда скачает всё нужное",
    "en": "takes “{title}” submissions once everything is downloaded"
  },
  "admin.runners.ready.preparingBusy": {
    "ru": "посылки «{title}» возьмёт, когда скачает всё нужное; другие уже считает",
    "en": "takes “{title}” submissions once everything is downloaded; already running others"
  },
  "admin.runners.ready.problem": {
    "ru": "не готова: подготовка не удалась",
    "en": "not ready: preparing failed"
  },
  "admin.runners.ready.homeOnly": {
    "ru": "считает только сервер",
    "en": "only this server runs it"
  },
  "admin.runners.ready.homeOnlyDetail": {
    "ru": "среду {environment} собрали здесь — её образа нет в реестре",
    "en": "{environment} was built here: its image is not in the registry"
  },
  "admin.runners.ready.needsTrusted": {
    "ru": "скрытый тест — только доверенным",
    "en": "hidden test: trusted machines only"
  },
  "admin.runners.ready.needsTrustedDetail": {
    "ru": "посылки «{title}» не возьмёт, пока она не доверенная",
    "en": "takes no “{title}” submissions until it is trusted"
  },
  "admin.runners.ready.needsCard": {
    "ru": "без карт — посылки «{title}» не возьмёт",
    "en": "no GPU: takes no “{title}” submissions"
  },
  "admin.runners.ready.outdated": {
    "ru": "код {machine}, сервер {home} — новых посылок не берёт",
    "en": "code {machine}, server {home}: takes no new submissions"
  },
  "admin.runners.ready.outdatedBare": {
    "ru": "код машины не совпадает с сервером — новых посылок не берёт",
    "en": "its code differs from the server's: takes no new submissions"
  },
  "admin.runners.ready.outdatedBusy": {
    "ru": "досчитает начатые ({count}); make runners-update обновит все машины",
    "en": "finishes the {count} it holds; make runners-update updates every machine"
  },
  "admin.runners.ready.outdatedIdle": {
    "ru": "make runners-update обновит все машины",
    "en": "make runners-update updates every machine"
  },
  "admin.runners.ready.draining": {
    "ru": "осушается: досчитает начатые ({count}), новых не берёт",
    "en": "draining: finishes the {count} it holds, takes nothing new"
  },
  "admin.runners.ready.drained": {
    "ru": "осушена: новых посылок не берёт",
    "en": "drained: takes no new submissions"
  },
  "admin.runners.ready.resumeHint": {
    "ru": "вернуть в работу — в меню ⋯",
    "en": "resume it from the ⋯ menu"
  },
  "admin.runners.ready.stopping": {
    "ru": "останавливается сама: досчитает начатые ({count}), новых не берёт",
    "en": "stopping by itself: finishes the {count} it holds, takes nothing new"
  },
  "admin.runners.ready.stoppingIdle": {
    "ru": "останавливается сама: новых посылок не берёт",
    "en": "stopping by itself: takes no new submissions"
  },
  "admin.runners.ready.stoppingHint": {
    "ru": "так делает обновление или остановка на самой машине: запустившись снова, она сама вернётся в работу; чтобы не вернулась — «Осушить» в меню ⋯",
    "en": "an update or a stop on the machine itself does this: once it starts again it takes work by itself; to keep it out, Drain it from the ⋯ menu"
  },
  "admin.runners.ready.leaving": {
    "ru": "уходит сама: досчитает начатые ({count}) и отключится",
    "en": "leaving by itself: finishes the {count} it holds, then disconnects"
  },
  "admin.runners.ready.leavingIdle": {
    "ru": "уходит сама: новых посылок не берёт",
    "en": "leaving by itself: takes no new submissions"
  },
  "admin.runners.ready.leavingHint": {
    "ru": "на машине выполнили leave: она отключится сама, и вернуть её можно, только подключив заново",
    "en": "leave was run on the machine: it disconnects by itself, and only joining it again brings it back"
  },
  "admin.runners.ready.quarantined": {
    "ru": "на карантине: слишком много потерь или отказов подряд",
    "en": "quarantined: too many losses or declines in a row"
  },
  "admin.runners.ready.quarantinedWhy": {
    "ru": "на карантине: {why}",
    "en": "quarantined: {why}"
  },
  "admin.runners.ready.quarantinedHint": {
    "ru": "вернуть в работу — когда причина устранена, в меню ⋯",
    "en": "once the cause is fixed, resume it from the ⋯ menu"
  },
  "admin.runners.ready.revoked": {
    "ru": "отключена — посылок не берёт",
    "en": "disconnected: takes no submissions"
  },
  "admin.runners.ready.left": {
    "ru": "ушла сама — посылок не берёт",
    "en": "left on its own: takes no submissions"
  },
  "admin.runners.ready.none": {
    "ru": "готовиться пока не к чему",
    "en": "nothing to prepare for yet"
  },
  "admin.runners.ready.noneDetail": {
    "ru": "скачает образ и данные, когда откроется соревнование",
    "en": "downloads the image and the data once a competition opens"
  },
  "admin.runners.ready.unknown": {
    "ru": "о «{title}» машина ничего не сообщила",
    "en": "the machine said nothing about “{title}”"
  },
  "admin.runners.ready.notAnswering": {
    "ru": "не отвечает",
    "en": "not answering"
  },
  "admin.runners.ready.silentDetail": {
    "ru": "если не ответит, её посылки вернутся в очередь и их посчитают другие; лимит не тратится",
    "en": "if it stays silent, its submissions go back to the queue for others to run; no quota is spent"
  },
  "admin.runners.problem.driver": {
    "ru": "драйвер {driver}, нужен {min}+ — GPU-образ не запустится",
    "en": "driver {driver}, {min}+ needed: the GPU image will not start"
  },
  "admin.runners.problem.smoke": {
    "ru": "torch не видит CUDA — GPU-образ не запустится",
    "en": "torch sees no CUDA: the GPU image will not start"
  },
  "admin.runners.problem.image": {
    "ru": "образ не скачался",
    "en": "the image did not download"
  },
  "admin.runners.problem.layers": {
    "ru": "скачанный образ не совпал с образом сервера",
    "en": "the downloaded image does not match the server's"
  },
  "admin.runners.problem.data": {
    "ru": "данные не скачались или не сошлись суммы",
    "en": "the data did not download, or its checksums did not match"
  },
  "admin.runners.problem.wheels": {
    "ru": "пакеты не скачались",
    "en": "the packages did not download"
  },
  "admin.runners.problem.disk": {
    "ru": "на диске мало места",
    "en": "low on disk"
  },
  "admin.runners.problem.docker": {
    "ru": "Docker не отвечает",
    "en": "Docker does not answer"
  },
  "admin.runners.problem.cards": {
    "ru": "карты не отвечают",
    "en": "the GPUs do not answer"
  },
  "admin.runners.connect.lede": {
    "ru": "Любая машина с Docker: арендованная на vast, университетский сервер. Она сама придёт сюда по HTTPS — открывать порты не нужно.",
    "en": "Any machine with Docker: a vast rental, a university server. It comes here by itself over HTTPS, with no ports to open."
  },
  "admin.runners.connect.machines": {
    "ru": "Сколько машин",
    "en": "How many machines"
  },
  "admin.runners.connect.machinesUnit": {
    "ru": "по одному коду",
    "en": "on one code"
  },
  "admin.runners.connect.hours": {
    "ru": "Код действует",
    "en": "Code valid for"
  },
  "admin.runners.connect.hoursUnit": {
    "ru": {
      "one": "час",
      "few": "часа",
      "many": "часов",
      "other": "часа"
    },
    "en": {
      "one": "hour",
      "other": "hours"
    }
  },
  "admin.runners.connect.places": {
    "ru": "Места",
    "en": "Places"
  },
  "admin.runners.connect.placesAuto": {
    "ru": "по ядрам",
    "en": "by cores"
  },
  "admin.runners.connect.placesFixed": {
    "ru": "на машину",
    "en": "per machine"
  },
  "admin.runners.connect.sealed": {
    "ru": "Скрытый тест",
    "en": "Hidden test"
  },
  "admin.runners.connect.trust": {
    "ru": "Доверить машинам скрытый тест",
    "en": "Trust the machines with the hidden test"
  },
  "admin.runners.connect.trustNote": {
    "ru": "Машины с этим кодом сразу получат скрытый тест. Отмечайте так только свои машины.",
    "en": "Machines joining with this code get the hidden test at once. Do this only for your own machines."
  },
  "admin.runners.connect.untrustedNote": {
    "ru": "Скрытый тест машины не получат: посылки с ним посчитают сервер и доверенные машины. Доверить можно и потом, на странице машины.",
    "en": "The machines do not get the hidden test: this server and trusted machines run those submissions. You can trust a machine later, on its page."
  },
  "admin.runners.connect.mint": {
    "ru": "Показать команды",
    "en": "Show the commands"
  },
  "admin.runners.connect.bounds": {
    "ru": "Код покажем один раз: на 1–{machines} машин, действует до {hours} ч.",
    "en": "The code is shown once: for 1 to {machines} machines, valid up to {hours} h."
  },
  "admin.runners.connect.run": {
    "ru": "Выполните одну команду на машине",
    "en": "Run one command on the machine"
  },
  "admin.runners.connect.once": {
    "ru": {
      "one": "код показан один раз · действует {hours} ч · на {count} машину",
      "few": "код показан один раз · действует {hours} ч · на {count} машины",
      "many": "код показан один раз · действует {hours} ч · на {count} машин",
      "other": "код показан один раз · действует {hours} ч · на {count} машины"
    },
    "en": {
      "one": "the code is shown once · valid {hours} h · for {count} machine",
      "other": "the code is shown once · valid {hours} h · for {count} machines"
    }
  },
  "admin.runners.connect.docker": {
    "ru": "Docker уже стоит",
    "en": "Docker is installed"
  },
  "admin.runners.connect.bare": {
    "ru": "Голая машина (Ubuntu) — поставит Docker, а для карт NVIDIA — Container Toolkit, и проверит, что драйвер {min}+",
    "en": "A bare machine (Ubuntu): installs Docker and, for NVIDIA GPUs, the Container Toolkit, and checks for driver {min}+"
  },
  "admin.runners.connect.vast": {
    "ru": "Арендовать на vast и подключить (из репозитория)",
    "en": "Rent on vast and connect (from the repository)"
  },
  "admin.runners.connect.vastLeftOut": {
    "ru": "Команды make vast-runner здесь нет: машины из репозитория берут опубликованный образ colloq-server этого релиза, а этот сервер работает на своём образе.",
    "en": "There is no make vast-runner command here: machines from the repository take the published colloq-server image of this release, and this server runs an image of its own."
  },
  "admin.runners.connect.copy": {
    "ru": "Копировать",
    "en": "Copy"
  },
  "admin.runners.connect.copyFailed": {
    "ru": "Не скопировалось — выделите команду и скопируйте её вручную.",
    "en": "Could not copy: select the command and copy it by hand."
  },
  "admin.runners.connect.waiting": {
    "ru": "Ждём первую машину…",
    "en": "Waiting for the first machine…"
  },
  "admin.runners.connect.waitingMore": {
    "ru": "Ждём остальные машины…",
    "en": "Waiting for the other machines…"
  },
  "admin.runners.connect.allJoined": {
    "ru": "Все машины подключились",
    "en": "Every machine has joined"
  },
  "admin.runners.connect.waitingNote": {
    "ru": "Выполните команду на машине — она появится здесь сама. Окно можно закрыть: машины появятся в списке.",
    "en": "Run a command on the machine: it shows up here by itself. You can close this window; the machines appear in the list."
  },
  "admin.runners.connect.andMore": {
    "ru": "и ещё {count}",
    "en": "and {count} more"
  },
  "admin.runners.connect.joined": {
    "ru": {
      "one": "Подключилась {count} из {total}: {names} — {status}. Окно можно закрыть: машины появятся в списке сами.",
      "few": "Подключились {count} из {total}: {names} — {status}. Окно можно закрыть: машины появятся в списке сами.",
      "many": "Подключились {count} из {total}: {names} — {status}. Окно можно закрыть: машины появятся в списке сами.",
      "other": "Подключились {count} из {total}: {names} — {status}. Окно можно закрыть: машины появятся в списке сами."
    },
    "en": {
      "one": "{count} of {total} joined: {names}, {status}. You can close this window; the machines appear in the list by themselves.",
      "other": "{count} of {total} joined: {names}, {status}. You can close this window; the machines appear in the list by themselves."
    }
  },
  "admin.runners.connect.joinedCount": {
    "ru": {
      "one": "Подключилась {count} из {total}. Окно можно закрыть: машины появятся в списке сами.",
      "few": "Подключились {count} из {total}. Окно можно закрыть: машины появятся в списке сами.",
      "many": "Подключились {count} из {total}. Окно можно закрыть: машины появятся в списке сами.",
      "other": "Подключились {count} из {total}. Окно можно закрыть: машины появятся в списке сами."
    },
    "en": {
      "one": "{count} of {total} joined. You can close this window; the machines appear in the list by themselves.",
      "other": "{count} of {total} joined. You can close this window; the machines appear in the list by themselves."
    }
  },
  "admin.runners.connect.status.quiet": {
    "ru": "ещё не вышла на связь",
    "en": "not heard from yet"
  },
  "admin.runners.connect.status.image": {
    "ru": "качает образ {environment}",
    "en": "downloading the {environment} image"
  },
  "admin.runners.connect.status.imageSized": {
    "ru": "качает образ {environment}, {size}",
    "en": "downloading the {environment} image, {size}"
  },
  "admin.runners.connect.status.data": {
    "ru": "качает данные «{title}»",
    "en": "downloading the data of “{title}”"
  },
  "admin.runners.connect.status.ready": {
    "ru": "готова к посылкам",
    "en": "ready for submissions"
  },
  "admin.runners.connect.status.online": {
    "ru": "на связи",
    "en": "online"
  },
  "admin.runners.connect.done": {
    "ru": "Готово",
    "en": "Done"
  },
  "admin.runners.connect.loopback": {
    "ru": "Адрес в командах — loopback этого сервера (localhost): машина в другом месте до него не дойдёт. Задайте PUBLIC_URL — адрес, по которому сервер виден снаружи, — и покажите команды заново.",
    "en": "The address in these commands is this server's own loopback (localhost): a machine anywhere else cannot reach it. Set PUBLIC_URL to the address the server is reachable at, then show the commands again."
  },
  "admin.runners.connect.closeConfirm": {
    "ru": "Код показан только в этом окне: закрыв его, увидеть код снова не получится. Сам код продолжит действовать — пока не истечёт, не израсходуется или пока вы не отмените его в списке машин. Закрыть окно?",
    "en": "The code is shown in this window only: once it is closed you cannot see the code again. The code itself stays valid until it expires, is used up, or you cancel it in the machines list. Close the window?"
  },
  "admin.runners.connect.invalid.machines": {
    "ru": "Машин — от 1 до {max}.",
    "en": "Machines: 1 to {max}."
  },
  "admin.runners.connect.invalid.hours": {
    "ru": "Код действует от 1 до {max} часов.",
    "en": "A code lasts 1 to {max} hours."
  },
  "admin.runners.connect.invalid.places": {
    "ru": "Мест — от 1 до {max}, или пусто: авто.",
    "en": "Places: 1 to {max}, or empty for auto."
  },
  "admin.runners.page.loading": {
    "ru": "Загружаем машину…",
    "en": "Loading the machine…"
  },
  "admin.runners.page.notFound": {
    "ru": "Такой машины нет: её удалили, или в адресе ошибка.",
    "en": "There is no such machine: it was removed, or the address is wrong."
  },
  "admin.runners.page.toList": {
    "ru": "Ко всем машинам",
    "en": "To all machines"
  },
  "admin.runners.page.codeSame": {
    "ru": "код совпадает с сервером",
    "en": "its code matches the server's"
  },
  "admin.runners.page.codeDiffers": {
    "ru": "код отличается от сервера",
    "en": "its code differs from the server's"
  },
  "admin.runners.page.joined": {
    "ru": "подключена {when}",
    "en": "joined {when}"
  },
  "admin.runners.page.heard": {
    "ru": "на связи {ago}",
    "en": "heard {ago}"
  },
  "admin.runners.page.heardAt": {
    "ru": "была на связи в {time}",
    "en": "last heard at {time}"
  },
  "admin.runners.page.scored": {
    "ru": {
      "one": "посылку посчитала",
      "few": "посылки посчитала",
      "many": "посылок посчитала",
      "other": "посылки посчитала"
    },
    "en": {
      "one": "submission run",
      "other": "submissions run"
    }
  },
  "admin.runners.page.busyOf": {
    "ru": {
      "one": "из {count} места в работе",
      "few": "из {count} мест в работе",
      "many": "из {count} мест в работе",
      "other": "из {count} места в работе"
    },
    "en": {
      "one": "of {count} place in use",
      "other": "of {count} places in use"
    }
  },
  "admin.runners.page.lost": {
    "ru": {
      "one": "потеря",
      "few": "потери",
      "many": "потерь",
      "other": "потери"
    },
    "en": {
      "one": "loss",
      "other": "losses"
    }
  },
  "admin.runners.page.declined": {
    "ru": {
      "one": "отказ",
      "few": "отказа",
      "many": "отказов",
      "other": "отказа"
    },
    "en": {
      "one": "decline",
      "other": "declines"
    }
  },
  "admin.runners.page.lastTrouble": {
    "ru": "Последний сбой: {text}",
    "en": "Last trouble: {text}"
  },
  "admin.runners.page.machine": {
    "ru": "Машина",
    "en": "Machine"
  },
  "admin.runners.page.machineNote": {
    "ru": "Что машина сообщила о себе при подключении и в последнем отклике. Места и срез карты задаёте здесь; машина применит их к следующим посылкам.",
    "en": "What the machine said about itself when it joined and in its last call. You set its places and GPU share here; it applies them to its next submissions."
  },
  "admin.runners.fact.cores": {
    "ru": "Ядра",
    "en": "Cores"
  },
  "admin.runners.fact.memory": {
    "ru": "Память",
    "en": "Memory"
  },
  "admin.runners.fact.disk": {
    "ru": "Диск",
    "en": "Disk"
  },
  "admin.runners.fact.cards": {
    "ru": "Видеокарты",
    "en": "GPUs"
  },
  "admin.runners.fact.driver": {
    "ru": "Драйвер",
    "en": "Driver"
  },
  "admin.runners.fact.docker": {
    "ru": "Docker",
    "en": "Docker"
  },
  "admin.runners.fact.host": {
    "ru": "Хост",
    "en": "Host"
  },
  "admin.runners.page.placesNote": {
    "ru": "Пусто — авто: сколько машина предлагает по ядрам и памяти, сейчас {count}.",
    "en": "Empty means auto: what the machine offers by its cores and memory, {count} now."
  },
  "admin.runners.page.perDeviceInherit": {
    "ru": "как на сервере · {count}",
    "en": "as on the server · {count}"
  },
  "admin.runners.page.perDeviceNote": {
    "ru": "Как во вкладке «Видеокарты для посылок», но для этой машины. Пусто — как там.",
    "en": "As under GPUs for submissions, but for this machine. Empty: as set there."
  },
  "admin.runners.page.trustedOn": {
    "ru": "Доверенная: получает скрытый тест",
    "en": "Trusted: gets the hidden test"
  },
  "admin.runners.page.trustedOff": {
    "ru": "Не доверенная: скрытый тест не получает",
    "en": "Not trusted: gets no hidden test"
  },
  "admin.runners.page.trustNote": {
    "ru": "Включайте только для своих машин. Арендованной машине скрытый тест лучше не отдавать: посылки с ним дождутся доверенной.",
    "en": "Turn this on only for your own machines. Better not give a rented machine the hidden test: those submissions wait for a trusted one."
  },
  "admin.runners.page.applies": {
    "ru": "Сохранено — машина применит со следующей посылки",
    "en": "Saved: the machine applies it from its next submission"
  },
  "admin.runners.page.readiness": {
    "ru": "Готовность к соревнованиям",
    "en": "Readiness for competitions"
  },
  "admin.runners.page.readinessNote": {
    "ru": "Машина заранее скачивает образ среды, пакеты и данные каждого открытого соревнования. Посылки соревнования она берёт, только когда всё на месте и суммы сошлись.",
    "en": "The machine downloads the environment image, the packages and the data of every open competition in advance. It takes a competition's submissions only once everything is in place and the checksums match."
  },
  "admin.runners.page.noReadiness": {
    "ru": "Готовиться пока не к чему: открытых соревнований нет.",
    "en": "Nothing to prepare for yet: no competition is open."
  },
  "admin.runners.page.col.competition": {
    "ru": "Соревнование",
    "en": "Competition"
  },
  "admin.runners.page.col.image": {
    "ru": "Образ",
    "en": "Image"
  },
  "admin.runners.page.col.data": {
    "ru": "Данные",
    "en": "Data"
  },
  "admin.runners.page.col.result": {
    "ru": "Итог",
    "en": "Verdict"
  },
  "admin.runners.page.withCard": {
    "ru": "видеокарта",
    "en": "GPU"
  },
  "admin.runners.page.withoutCard": {
    "ru": "без карты",
    "en": "no GPU"
  },
  "admin.runners.page.withSealed": {
    "ru": "скрытый тест",
    "en": "hidden test"
  },
  "admin.runners.page.builtHere": {
    "ru": "собрана на этом сервере",
    "en": "built on this server"
  },
  "admin.runners.page.envReady": {
    "ru": "{environment} ✓",
    "en": "{environment} ✓"
  },
  "admin.runners.page.envFetching": {
    "ru": "{environment} ↓ {percent} %",
    "en": "{environment} ↓ {percent}%"
  },
  "admin.runners.page.envFetchingBare": {
    "ru": "{environment} ↓",
    "en": "{environment} ↓"
  },
  "admin.runners.page.envWaiting": {
    "ru": "{environment} — в очереди",
    "en": "{environment}: queued"
  },
  "admin.runners.page.envProblem": {
    "ru": "{environment} ✗",
    "en": "{environment} ✗"
  },
  "admin.runners.page.ofSize": {
    "ru": "{done} из {total}",
    "en": "{done} of {total}"
  },
  "admin.runners.page.sealedTrustedOnly": {
    "ru": "тест — только доверенным",
    "en": "hidden test: trusted only"
  },
  "admin.runners.page.dataReady": {
    "ru": "✓ {size}",
    "en": "✓ {size}"
  },
  "admin.runners.page.dataFetching": {
    "ru": "↓ {percent} %",
    "en": "↓ {percent}%"
  },
  "admin.runners.page.dataFetchingBare": {
    "ru": "↓ качается",
    "en": "↓ downloading"
  },
  "admin.runners.page.dataWaiting": {
    "ru": "в очереди",
    "en": "queued"
  },
  "admin.runners.page.dataProblem": {
    "ru": "✗ не скачались",
    "en": "✗ not downloaded"
  },
  "admin.runners.page.result.taking": {
    "ru": "берёт посылки",
    "en": "takes submissions"
  },
  "admin.runners.page.result.running": {
    "ru": "сейчас считает {count}",
    "en": "running {count} now"
  },
  "admin.runners.page.result.preparing": {
    "ru": "возьмёт, когда скачает",
    "en": "takes them once downloaded"
  },
  "admin.runners.page.result.problem": {
    "ru": "не берёт: подготовка не удалась",
    "en": "takes none: preparing failed"
  },
  "admin.runners.page.result.homeOnly": {
    "ru": "среду, собранную на этом сервере, машины не получают: её образа нет в реестре",
    "en": "machines never get an environment built on this server: its image is not in the registry"
  },
  "admin.runners.page.result.needsTrusted": {
    "ru": "не берёт: скрытый тест",
    "en": "takes none: hidden test"
  },
  "admin.runners.page.result.needsTrustedWhy": {
    "ru": "скрытый тест получают только доверенные машины",
    "en": "only trusted machines get the hidden test"
  },
  "admin.runners.page.result.needsCard": {
    "ru": "не берёт: нужна видеокарта",
    "en": "takes none: needs a GPU"
  },
  "admin.runners.page.result.outdated": {
    "ru": "не берёт: код устарел",
    "en": "takes none: outdated code"
  },
  "admin.runners.page.runs": {
    "ru": "Сейчас считает · {count}",
    "en": "Running now · {count}"
  },
  "admin.runners.page.runsNote": {
    "ru": "Остановка доходит до машины со следующим её откликом, до 15 с. Если машина замолчит, посылка вернётся в очередь сама.",
    "en": "A stop reaches the machine with its next call, within 15 s. If the machine goes silent, the submission goes back to the queue by itself."
  },
  "admin.runners.page.noRuns": {
    "ru": "Сейчас ничего не считает.",
    "en": "Nothing running now."
  },
  "admin.runners.page.stop": {
    "ru": "Остановить посылку",
    "en": "Stop the submission"
  },
  "admin.runners.page.stopLabel": {
    "ru": "Остановить посылку {who}",
    "en": "Stop {who}"
  },
  "admin.runners.page.events": {
    "ru": "События",
    "en": "Events"
  },
  "admin.runners.page.eventsNote": {
    "ru": "Последние 50. Отказ — машина сама вернула посылку и назвала причину; потеря — машина замолчала, и посылку пересчитал кто-то другой.",
    "en": "The last 50. A decline is the machine giving a submission back with a reason; a loss is the machine going silent, so someone else ran it again."
  },
  "admin.runners.page.noEvents": {
    "ru": "Событий пока нет.",
    "en": "No events yet."
  },
  "admin.runners.page.showAll": {
    "ru": "Показать все {count}",
    "en": "Show all {count}"
  },
  "admin.runners.phase.accepted": {
    "ru": "принята",
    "en": "accepted"
  },
  "admin.runners.phase.preparing": {
    "ru": "готовится",
    "en": "preparing"
  },
  "admin.runners.phase.exporting": {
    "ru": "отдаёт результат",
    "en": "exporting"
  },
  "admin.runners.phase.uploading": {
    "ru": "отправляет ответ",
    "en": "uploading"
  },
  "admin.runners.event.someone": {
    "ru": "(удалена)",
    "en": "(deleted)"
  },
  "admin.runners.event.competition": {
    "ru": "«{title}»",
    "en": "“{title}”"
  },
  "admin.runners.event.joined": {
    "ru": "Подключилась",
    "en": "Joined"
  },
  "admin.runners.event.leased": {
    "ru": "Взяла посылку {who}",
    "en": "Took {who}"
  },
  "admin.runners.event.applied": {
    "ru": "Ответ посылки {who} принят; метрику считает сервер",
    "en": "The answer of {who} was accepted; this server runs the metric"
  },
  "admin.runners.event.declined": {
    "ru": "Отказ: посылка {who} не запустилась — вернулась в очередь, лимит не потрачен",
    "en": "Declined: {who} did not start; back in the queue, no quota spent"
  },
  "admin.runners.event.lost": {
    "ru": "Потеря: посылка {who}; лимит не потрачен",
    "en": "Lost: {who}; no quota spent"
  },
  "admin.runners.event.withdrawn": {
    "ru": "Не подтвердила посылку {who} — та вернулась в очередь",
    "en": "Never confirmed {who}: it went back to the queue"
  },
  "admin.runners.event.revokedRun": {
    "ru": "Посылка {who} отменена на машине",
    "en": "{who} was cancelled on the machine"
  },
  "admin.runners.event.revoked": {
    "ru": "Отключена: посылки вернулись в очередь, поздние ответы не примутся",
    "en": "Disconnected: its submissions went back to the queue, late answers are refused"
  },
  "admin.runners.event.quarantined": {
    "ru": "На карантине: осушена, пока её не вернут в работу",
    "en": "Quarantined: drained until it is resumed"
  },
  "admin.runners.event.resumed": {
    "ru": "Возвращена в работу",
    "en": "Resumed"
  },
  "admin.runners.event.drained": {
    "ru": "Осушается: досчитает начатое и новых не берёт",
    "en": "Draining: finishes what it holds and takes nothing new"
  },
  "admin.runners.event.trusted": {
    "ru": "Отмечена доверенной: получает скрытый тест",
    "en": "Marked trusted: gets the hidden test"
  },
  "admin.runners.event.untrusted": {
    "ru": "Больше не доверенная: скрытый тест удалён с машины",
    "en": "No longer trusted: the hidden test was purged from it"
  },
  "admin.runners.event.renamed": {
    "ru": "Переименована",
    "en": "Renamed"
  },
  "admin.runners.event.outdated": {
    "ru": "Код устарел — новых посылок не берёт",
    "en": "Its code is outdated: takes no new submissions"
  },
  "admin.runners.event.image_ready": {
    "ru": "Образ скачан и проверен",
    "en": "Image downloaded and verified"
  },
  "admin.runners.event.data_ready": {
    "ru": "Данные получены, суммы сошлись",
    "en": "Data received, checksums match"
  },
  "admin.runners.event.sealed_fetched": {
    "ru": "Скрытый тест получен",
    "en": "Hidden test received"
  },
  "admin.runners.event.problem": {
    "ru": "Ошибка",
    "en": "Problem"
  },
  "admin.runners.event.left": {
    "ru": "Ушла сама: colloq-host runner leave",
    "en": "Left on its own: colloq-host runner leave"
  },
  "admin.competitions.fleet.where": {
    "ru": {
      "one": "на сервере и {count} машине",
      "few": "на сервере и {count} машинах",
      "many": "на сервере и {count} машинах",
      "other": "на сервере и {count} машинах"
    },
    "en": {
      "one": "on this server and {count} machine",
      "other": "on this server and {count} machines"
    }
  },
  "admin.competitions.fleet.whereMachines": {
    "ru": {
      "one": "на {count} машине",
      "few": "на {count} машинах",
      "many": "на {count} машинах",
      "other": "на {count} машинах"
    },
    "en": {
      "one": "on {count} machine",
      "other": "on {count} machines"
    }
  },
  "admin.competitions.fleet.home": {
    "ru": "Сервер",
    "en": "This server"
  },
  "admin.competitions.fleet.homeMetrics": {
    "ru": "только метрики · {busy} из {count}",
    "en": "metrics only · {busy} of {count}"
  },
  "admin.competitions.fleet.homeMetricsBare": {
    "ru": "только метрики",
    "en": "metrics only"
  },
  "admin.competitions.fleet.places": {
    "ru": "{busy} из {count}",
    "en": "{busy} of {count}"
  },
  "admin.competitions.fleet.cards": {
    "ru": {
      "one": "{count} карта по {per}",
      "few": "{count} карты по {per}",
      "many": "{count} карт по {per}",
      "other": "{count} карты по {per}"
    },
    "en": {
      "one": "{count} GPU, {per} a card",
      "other": "{count} GPUs, {per} a card"
    }
  },
  "admin.competitions.fleet.homeScores": {
    "ru": "ответы с машин оцениваются здесь",
    "en": "answers from the machines are scored here"
  },
  "admin.competitions.fleet.finishing": {
    "ru": "досчитывает {count} · новых не берёт",
    "en": "finishing {count} · takes nothing new"
  },
  "admin.competitions.fleet.noNew": {
    "ru": "новых посылок не берёт",
    "en": "takes no new submissions"
  },
  "admin.competitions.fleet.versions": {
    "ru": "на ней {machine}, на сервере {home}",
    "en": "it runs {machine}, the server {home}"
  },
  "admin.competitions.fleet.silent": {
    "ru": "не отвечает: если не ответит, её посылки вернутся в начало очереди",
    "en": "not answering: if it stays silent, its submissions go back to the head of the queue"
  },
  "admin.competitions.fleet.silentReturned": {
    "ru": {
      "one": "её {count} посылка вернулась в начало очереди; лимит участников не потрачен",
      "few": "её {count} посылки вернулись в начало очереди; лимит участников не потрачен",
      "many": "её {count} посылок вернулись в начало очереди; лимит участников не потрачен",
      "other": "её {count} посылки вернулись в начало очереди; лимит участников не потрачен"
    },
    "en": {
      "one": "its {count} submission went back to the head of the queue; no participant's quota was spent",
      "other": "its {count} submissions went back to the head of the queue; no participant's quota was spent"
    }
  },
  "admin.competitions.fleet.open": {
    "ru": "карточка машины",
    "en": "machine page"
  },
  "admin.competitions.fleet.more": {
    "ru": "ещё {count} на этой машине",
    "en": "{count} more on this machine"
  },
  "admin.competitions.fleet.less": {
    "ru": "свернуть",
    "en": "show fewer"
  },
  "admin.competitions.fleet.free": {
    "ru": {
      "one": "свободно {count} место",
      "few": "свободно {count} места",
      "many": "свободно {count} мест",
      "other": "свободно {count} места"
    },
    "en": {
      "one": "{count} place free",
      "other": "{count} places free"
    }
  },
  "admin.competitions.fleet.setting": {
    "ru": "машины — во вкладке «Ресурсы»",
    "en": "machines are on the Resources tab"
  },
  "admin.competitions.fleet.queueNote": {
    "ru": "Очередь общая для сервера и машин: посылку берёт первое свободное место, где готова её среда; вернувшиеся с машины идут первыми и лимит не тратят.",
    "en": "The queue is shared by this server and the machines: a submission goes to the first free place where its environment is ready; those that came back from a machine go first and spend no quota."
  },
  "admin.competitions.fleet.phase.accepted": {
    "ru": "принята машиной",
    "en": "accepted by the machine"
  },
  "admin.competitions.fleet.phase.preparing": {
    "ru": "готовится на машине",
    "en": "preparing on the machine"
  },
  "admin.competitions.fleet.phase.exporting": {
    "ru": "отдаёт результат",
    "en": "exporting the result"
  },
  "admin.competitions.fleet.phase.uploading": {
    "ru": "возвращает ответ",
    "en": "sending the answer back"
  },
  "admin.competitions.fleet.reason.returnedBare": {
    "ru": "вернулась в очередь с машины",
    "en": "back in the queue from a machine"
  },
  "admin.competitions.fleet.reason.returned": {
    "ru": "вернулась с машины {machine}",
    "en": "back from {machine}"
  },
  "admin.competitions.fleet.reason.returnedSilent": {
    "ru": "вернулась: {machine} замолчала",
    "en": "back: {machine} went silent"
  },
  "admin.competitions.fleet.reason.returnedDeclined": {
    "ru": "вернулась: {machine} не смогла её запустить",
    "en": "back: {machine} could not start it"
  },
  "admin.competitions.fleet.reason.returnedReleased": {
    "ru": "вернулась: {machine} её отпустила",
    "en": "back: {machine} let it go"
  },
  "admin.competitions.fleet.reason.no_runners": {
    "ru": "некому считать: сервер считает только метрики, а машины работу не берут",
    "en": "nobody to run it: this server only scores, and no machine takes work"
  },
  "admin.competitions.fleet.reason.no_runnersTooBig": {
    "ru": "некому считать: для этого сервера посылка велика, а машины работу не берут",
    "en": "nobody to run it: too big for this server, and no machine takes work"
  },
  "admin.competitions.fleet.reason.no_gpu_runner": {
    "ru": "ждёт карту: её нет ни здесь, ни на машинах",
    "en": "waiting for a GPU: none here or on the machines"
  },
  "admin.competitions.fleet.reason.preparing_image": {
    "ru": "машины качают образ",
    "en": "machines are downloading the image"
  },
  "admin.competitions.fleet.reason.preparing_data": {
    "ru": "машины качают данные",
    "en": "machines are downloading the data"
  },
  "admin.competitions.fleet.reason.needs_trusted": {
    "ru": "ждёт доверенную машину: скрытый тест",
    "en": "waiting for a trusted machine: hidden test"
  },
  "admin.competitions.fleet.reason.home_only_env": {
    "ru": "среда есть только на сервере, а он считает только метрики",
    "en": "its environment is on this server only, and this server only scores"
  },
  "admin.competitions.fleet.reason.home_only_envNoCard": {
    "ru": "среда есть только на сервере, а карты для посылок здесь нет",
    "en": "its environment is on this server only, and this server gives no GPU to submissions"
  },
  "admin.competitions.fleet.reason.home_only_envTooBig": {
    "ru": "среда есть только на сервере, а для него посылка велика",
    "en": "its environment is on this server only, and the submission is too big for this server"
  },
  "admin.competitions.fleet.metricLane": {
    "ru": "МЕТРИКИ · {busy} ИЗ {count}",
    "en": "METRICS · {busy} OF {count}"
  },
  "admin.competitions.fleet.metricLaneBare": {
    "ru": "МЕТРИКИ · {busy}",
    "en": "METRICS · {busy}"
  },
  "admin.competitions.fleet.reason.no_fit": {
    "ru": "не помещается ни на одну машину на связи",
    "en": "fits no machine online"
  },
  "admin.competitions.fleet.reason.no_fitTooBig": {
    "ru": "не помещается ни на этот сервер, ни на одну машину на связи",
    "en": "fits neither this server nor any machine online"
  },
  "admin.competitions.fleet.reason.scoring": {
    "ru": "оценивается",
    "en": "being scored"
  },
  "admin.competitions.fleet.gpuNoPlace": {
    "ru": "Посылкам с видеокартой сейчас негде считать: ни на этом сервере, ни на машинах на связи нет свободной карты для посылок. Машину с картами подключает владелец во вкладке «Ресурсы».",
    "en": "GPU submissions have nowhere to run right now: no card is free for submissions on this server or on any machine online. The owner connects a machine with GPUs on the Resources tab."
  },
  "admin.resourcesTab.running.remote.onMachines": {
    "ru": {
      "one": "{count} посылка на машинах",
      "few": "{count} посылки на машинах",
      "many": "{count} посылок на машинах",
      "other": "{count} посылки на машинах"
    },
    "en": {
      "one": "{count} submission on machines",
      "other": "{count} submissions on machines"
    }
  },
  "admin.resourcesTab.running.remote.scoringHere": {
    "ru": {
      "one": "здесь только метрика: {count} ответ",
      "few": "здесь только метрика: {count} ответа",
      "many": "здесь только метрика: {count} ответов",
      "other": "здесь только метрика: {count} ответа"
    },
    "en": {
      "one": "only the metric here: {count} answer",
      "other": "only the metric here: {count} answers"
    }
  },
  "admin.resourcesTab.running.remote.nothingHere": {
    "ru": "здесь — только их строки в очереди",
    "en": "only their rows in the queue are here"
  },
  "admin.resourcesTab.running.remote.meta": {
    "ru": "соревнование · посылки на машинах",
    "en": "competition · submissions on machines"
  },
  "admin.resourcesTab.running.remote.hidden": {
    "ru": "Соревнование другого курса",
    "en": "Another course's competition"
  },
  "admin.resourcesTab.running.remote.zero": {
    "ru": "0 МБ",
    "en": "0 MB"
  },
  "admin.resourcesTab.running.remote.here": {
    "ru": "здесь",
    "en": "here"
  },
  "admin.resourcesTab.running.remote.metricHere": {
    "ru": "метрика · здесь",
    "en": "metric · here"
  },
  "admin.resourcesTab.running.remote.chipScoring": {
    "ru": "считает",
    "en": "scoring"
  },
  "admin.resourcesTab.running.remote.chipOnMachine": {
    "ru": "на машине",
    "en": "on a machine"
  },
  "admin.resourcesTab.running.remote.metricLine": {
    "ru": {
      "one": "{count} ответ с машин",
      "few": "{count} ответа с машин",
      "many": "{count} ответов с машин",
      "other": "{count} ответа с машин"
    },
    "en": {
      "one": "{count} answer from the machines",
      "other": "{count} answers from the machines"
    }
  },
  "admin.resourcesTab.running.remote.machineRuns": {
    "ru": {
      "one": "{count} посылка",
      "few": "{count} посылки",
      "many": "{count} посылок",
      "other": "{count} посылки"
    },
    "en": {
      "one": "{count} submission",
      "other": "{count} submissions"
    }
  },
  "admin.resourcesTab.running.remote.zeroHere": {
    "ru": "здесь 0 МБ",
    "en": "0 MB here"
  },
  "admin.resourcesTab.running.remote.stop": {
    "ru": "Остановить посылки на машинах",
    "en": "Stop the submissions on machines"
  },
  "admin.resourcesTab.running.remote.stopTitle": {
    "ru": "Остановить посылки «{name}» на машинах?",
    "en": "Stop the submissions of “{name}” on machines?"
  },
  "admin.resourcesTab.running.remote.stopBody": {
    "ru": {
      "one": "{count} посылка будет снята: на машине она остановится со следующим откликом машины, до 15 с. Попытку дня участник не потратит.",
      "few": "{count} посылки будут сняты: на машинах они остановятся со следующим откликом машины, до 15 с. Попытку дня участники не потратят.",
      "many": "{count} посылок будут сняты: на машинах они остановятся со следующим откликом машины, до 15 с. Попытку дня участники не потратят.",
      "other": "{count} посылки будут сняты: на машинах они остановятся со следующим откликом машины, до 15 с. Попытку дня участники не потратят."
    },
    "en": {
      "one": "{count} submission is cancelled: it stops on its machine with the machine's next call, within 15 s. Its participant does not spend the day's attempt.",
      "other": "{count} submissions are cancelled: they stop on their machines with each machine's next call, within 15 s. Their participants do not spend the day's attempts."
    }
  },
  "admin.resourcesTab.running.remote.stopped": {
    "ru": {
      "one": "В «{name}» снята {count} посылка на машинах.",
      "few": "В «{name}» сняты {count} посылки на машинах.",
      "many": "В «{name}» снято {count} посылок на машинах.",
      "other": "В «{name}» сняты {count} посылки на машинах."
    },
    "en": {
      "one": "{count} submission of “{name}” on machines cancelled.",
      "other": "{count} submissions of “{name}” on machines cancelled."
    }
  },
  "admin.resourcesTab.running.remote.stoppedEnded": {
    "ru": "Уже закончились сами: {count}.",
    "en": "Already over: {count}."
  },
  "admin.resourcesTab.running.remote.allEnded": {
    "ru": "Посылки «{name}» на машинах уже закончились.",
    "en": "The submissions of “{name}” on machines had already ended."
  },
  "admin.resourcesTab.running.remote.stoppedPartly": {
    "ru": "Не все ответили — нажмите «Остановить» ещё раз.",
    "en": "Not all of them answered: press Stop again."
  },
  "admin.resourcesTab.running.remote.footnote": {
    "ru": "Посылки на машинах память сервера не занимают: здесь остаются только их строки в очереди и метрика на пришедшие ответы. Остановка посылки на машине доходит со следующим её откликом, до 15 с.",
    "en": "Submissions on machines hold none of this server's memory: only their rows in the queue and the metric of the answers that came back stay here. A stop reaches a machine with its next call, within 15 s."
  },
  "admin.competitions.where.head": {
    "ru": "Где считается",
    "en": "Runs on"
  },
  "admin.competitions.where.home": {
    "ru": "сервер",
    "en": "this server"
  },
  "admin.competitions.where.homeMetrics": {
    "ru": "сервер · метрика",
    "en": "this server · metric"
  },
  "admin.competitions.where.homeOnly": {
    "ru": "только этот сервер",
    "en": "this server only"
  },
  "admin.competitions.where.homeOnlyLine": {
    "ru": "машины эту среду не получат",
    "en": "machines will not get this environment"
  },
  "admin.competitions.where.homeOnlyLead": {
    "ru": "среда {environment} собрана здесь — машины её не получат",
    "en": "{environment} was built here: machines will not get it"
  },
  "admin.competitions.where.machines": {
    "ru": {
      "one": "{count} машина",
      "few": "{count} машины",
      "many": "{count} машин",
      "other": "{count} машины"
    },
    "en": {
      "one": "{count} machine",
      "other": "{count} machines"
    }
  },
  "admin.competitions.where.machinesCards": {
    "ru": {
      "one": "{count} машина с картами",
      "few": "{count} машины с картами",
      "many": "{count} машин с картами",
      "other": "{count} машины с картами"
    },
    "en": {
      "one": "{count} machine with GPUs",
      "other": "{count} machines with GPUs"
    }
  },
  "admin.competitions.where.places": {
    "ru": {
      "one": "{count} место",
      "few": "{count} места",
      "many": "{count} мест",
      "other": "{count} места"
    },
    "en": {
      "one": "{count} place",
      "other": "{count} places"
    }
  },
  "admin.competitions.where.noneTaking": {
    "ru": "ни одна машина пока не берёт",
    "en": "no machine takes it yet"
  },
  "admin.competitions.where.noMachines": {
    "ru": "машин нет",
    "en": "no machines"
  },
  "admin.competitions.where.preparing": {
    "ru": {
      "one": "{names} готовится",
      "few": "{names} готовятся",
      "many": "{names} готовятся",
      "other": "{names} готовятся"
    },
    "en": {
      "one": "{names} is preparing",
      "other": "{names} are preparing"
    }
  },
  "admin.competitions.where.preparingDraft": {
    "ru": {
      "one": "{names} подготовится к открытию",
      "few": "{names} подготовятся к открытию",
      "many": "{names} подготовятся к открытию",
      "other": "{names} подготовятся к открытию"
    },
    "en": {
      "one": "{names} prepares once it opens",
      "other": "{names} prepare once it opens"
    }
  },
  "admin.competitions.where.preparingUnsaved": {
    "ru": {
      "one": "{names} подготовится после сохранения",
      "few": "{names} подготовятся после сохранения",
      "many": "{names} подготовятся после сохранения",
      "other": "{names} подготовятся после сохранения"
    },
    "en": {
      "one": "{names} prepares once this is saved",
      "other": "{names} prepare once this is saved"
    }
  },
  "admin.competitions.where.unfit": {
    "ru": "{name} не подходит — {why}",
    "en": "{name} does not fit: {why}"
  },
  "admin.competitions.where.moreUnfit": {
    "ru": "и ещё {count}",
    "en": "and {count} more"
  },
  "admin.competitions.where.why.needs_card": {
    "ru": "у неё нет карт",
    "en": "it has no GPU"
  },
  "admin.competitions.where.why.needs_trusted": {
    "ru": "она не доверенная, а здесь скрытый тест",
    "en": "it is not trusted, and this has a hidden test"
  },
  "admin.competitions.where.why.outdated": {
    "ru": "её код устарел",
    "en": "its code is outdated"
  },
  "admin.competitions.where.why.problem": {
    "ru": "её подготовка не удалась",
    "en": "it failed to prepare"
  },
  "admin.competitions.where.gpuOnHint": {
    "ru": "посылка видит карту как cuda:0; срез задаёт машина, на которой считается посылка",
    "en": "the submission sees the card as cuda:0; the machine it runs on sets the share"
  },
  "admin.competitions.where.gpuNote": {
    "ru": "Срез задаёт каждая машина сама.",
    "en": "Each machine sets its own GPU share."
  },
  "admin.competitions.where.gpuNoHomeCards": {
    "ru": "На этом сервере карт для посылок нет — посылки примутся, пока машина с картами была на связи за последний час.",
    "en": "This server gives no GPU to submissions: uploads are accepted while a machine with GPUs was heard within the last hour."
  },
  "admin.competitions.where.homeOnlyHome": {
    "ru": {
      "one": "Посылки посчитает сервер: {count} место. Чтобы помогали машины, выберите среду из реестра — {list}: их образы машины берут сами.",
      "few": "Посылки посчитает сервер: {count} места. Чтобы помогали машины, выберите среду из реестра — {list}: их образы машины берут сами.",
      "many": "Посылки посчитает сервер: {count} мест. Чтобы помогали машины, выберите среду из реестра — {list}: их образы машины берут сами.",
      "other": "Посылки посчитает сервер: {count} места. Чтобы помогали машины, выберите среду из реестра — {list}: их образы машины берут сами."
    },
    "en": {
      "one": "This server runs the submissions: {count} place. For machines to help, pick an environment from the registry ({list}): machines fetch those images themselves.",
      "other": "This server runs the submissions: {count} places. For machines to help, pick an environment from the registry ({list}): machines fetch those images themselves."
    }
  },
  "admin.competitions.where.homeOnlyHomeBare": {
    "ru": {
      "one": "Посылки посчитает сервер: {count} место. Чтобы помогали машины, нужна среда, образ которой есть в реестре.",
      "few": "Посылки посчитает сервер: {count} места. Чтобы помогали машины, нужна среда, образ которой есть в реестре.",
      "many": "Посылки посчитает сервер: {count} мест. Чтобы помогали машины, нужна среда, образ которой есть в реестре.",
      "other": "Посылки посчитает сервер: {count} места. Чтобы помогали машины, нужна среда, образ которой есть в реестре."
    },
    "en": {
      "one": "This server runs the submissions: {count} place. For machines to help, the environment needs an image in the registry.",
      "other": "This server runs the submissions: {count} places. For machines to help, the environment needs an image in the registry."
    }
  },
  "admin.competitions.where.homeOnlyNobody": {
    "ru": "Эти посылки никто не посчитает: тетради на этом сервере выключены, а машины среду {environment} не получат. Выберите среду из реестра — {list} — или включите «Тетради на этом сервере» во вкладке «Ресурсы».",
    "en": "Nobody will run these submissions: this server runs no notebooks, and machines will not get {environment}. Pick an environment from the registry ({list}), or turn Notebooks on this server back on in Resources."
  },
  "admin.competitions.where.homeOnlyNobodyBare": {
    "ru": "Эти посылки никто не посчитает: тетради на этом сервере выключены, а машины среду {environment} не получат. Включите «Тетради на этом сервере» во вкладке «Ресурсы» или выберите среду, образ которой есть в реестре.",
    "en": "Nobody will run these submissions: this server runs no notebooks, and machines will not get {environment}. Turn Notebooks on this server back on in Resources, or pick an environment with an image in the registry."
  },
  "admin.competitions.where.homeOnlyNoCard": {
    "ru": "Эти посылки никто не посчитает: на этом сервере нет карты для посылок, а машины среду {environment} не получат. Выберите среду из реестра — {list} — или отдайте посылкам карту этого сервера во вкладке «Ресурсы».",
    "en": "Nobody will run these submissions: this server gives no GPU to submissions, and machines will not get {environment}. Pick an environment from the registry ({list}), or give submissions one of this server's GPUs in Resources."
  },
  "admin.competitions.where.homeOnlyNoCardBare": {
    "ru": "Эти посылки никто не посчитает: на этом сервере нет карты для посылок, а машины среду {environment} не получат. Нужна среда, образ которой есть в реестре, или карта этого сервера, отданная посылкам во вкладке «Ресурсы».",
    "en": "Nobody will run these submissions: this server gives no GPU to submissions, and machines will not get {environment}. Pick an environment with an image in the registry, or give submissions one of this server's GPUs in Resources."
  },
  "admin.competitions.where.changeEnvironment": {
    "ru": "Сменить среду",
    "en": "Change the environment"
  },
  "admin.competitions.where.sealedHead": {
    "ru": "Скрытый тест",
    "en": "Hidden test"
  },
  "admin.competitions.where.sealedTrusted": {
    "ru": "посылки этого соревнования считают только доверенные машины: скрытый тест на другие не уезжает",
    "en": "only trusted machines run this competition's submissions: the hidden test goes nowhere else"
  },
  "admin.competitions.where.sealedTrustedHome": {
    "ru": "посылки этого соревнования считают сервер и доверенные машины: скрытый тест на другие не уезжает",
    "en": "this server and trusted machines run this competition's submissions: the hidden test goes nowhere else"
  },
  "admin.competitions.where.sealedHomeOnly": {
    "ru": "ни одна доверенная машина их не возьмёт — посылки со скрытым тестом посчитает только сервер",
    "en": "no trusted machine will take them: only this server runs submissions with the hidden test"
  },
  "admin.competitions.where.sealedWaits": {
    "ru": "ни одна доверенная машина их не возьмёт, а сервер считает только метрики — посылки со скрытым тестом будут ждать",
    "en": "no trusted machine will take them, and this server only scores: submissions with the hidden test will wait"
  },
  "admin.competitions.where.sealedWaitsNoCard": {
    "ru": "ни одна доверенная машина их не возьмёт, а карты для посылок на этом сервере нет — посылки со скрытым тестом будут ждать",
    "en": "no trusted machine will take them, and this server gives no GPU to submissions: submissions with the hidden test will wait"
  },
  "admin.competitions.where.noCardsHint": {
    "ru": "карт нет ни на сервере, ни на машинах за последний час",
    "en": "no GPU here or on any machine heard within the last hour"
  },
  "admin.competitions.where.noCardsOwner": {
    "ru": "Посылки не примутся, пока не подключится машина с картами: участник увидит, что видеокарт для посылок нет.",
    "en": "Submissions are not accepted until a machine with GPUs connects: the participant sees that there are no GPUs for submissions."
  },
  "admin.competitions.where.noCardsTeacher": {
    "ru": "Посылки не примутся, пока у посылок нет карты: участник увидит, что видеокарт для посылок нет. Попросите владельца подключить машину с картами.",
    "en": "Submissions are not accepted until there is a GPU for them: the participant sees that there are no GPUs for submissions. Ask the owner to connect a machine with GPUs."
  },
  "admin.competitions.where.noCardsLast": {
    "ru": "Последняя машина с картами, {name}, была на связи {ago}.",
    "en": "The last machine with GPUs, {name}, was heard {ago}."
  },
  "admin.audit.action.runner.enrolled": {
    "ru": "Подключена машина для посылок",
    "en": "Submission machine connected"
  },
  "admin.audit.action.runner.trusted": {
    "ru": "Изменено доверие машине: скрытый тест",
    "en": "Machine's hidden-test trust changed"
  },
  "admin.audit.runnerTrusted": {
    "ru": "доверен скрытый тест",
    "en": "trusted with the hidden test"
  },
  "admin.audit.runnerUntrusted": {
    "ru": "доверие снято: скрытый тест машине больше не уходит, и она его удалит",
    "en": "trust removed: the hidden test no longer goes to the machine, and it deletes its copy"
  },
  "admin.audit.action.runner.revoked": {
    "ru": "Отключена машина для посылок",
    "en": "Submission machine disconnected"
  },
  "admin.audit.action.runner.code_minted": {
    "ru": "Выпущен код подключения машин",
    "en": "Machine enrollment code minted"
  },
  "admin.audit.action.runner.code_ended": {
    "ru": "Отменён код подключения машин",
    "en": "Machine enrollment code cancelled"
  },
  "admin.audit.action.runner.classes": {
    "ru": "Изменён приём занятий на машине",
    "en": "Machine's classes setting changed"
  },
  "admin.audit.runnerClassesOn": {
    "ru": "принимает занятия: машина видит их код, данные, файлы и личные тетради студентов",
    "en": "takes classes: the machine sees their code, data, files and students' personal notebooks"
  },
  "admin.audit.runnerClassesOff": {
    "ru": "больше не принимает занятия: их ядра перенесены с неё",
    "en": "no longer takes classes: their kernels were moved off it"
  },
  "admin.audit.action.runner.classes_resumed": {
    "ru": "Машине вернули занятия после карантина",
    "en": "Machine taken back for classes after its quarantine"
  },
  "admin.audit.action.runner.classes_moved": {
    "ru": "Занятия перенесены с машины",
    "en": "Classes moved off a machine"
  },
  "admin.audit.console": {
    "ru": "Консоль сервера",
    "en": "Server console"
  },
  "admin.runners.chip.submissions": {
    "ru": "посылки",
    "en": "submissions"
  },
  "admin.runners.chip.classes": {
    "ru": "занятия",
    "en": "classes"
  },
  "admin.runners.classes.label": {
    "ru": "Занятия:",
    "en": "Classes:"
  },
  "admin.runners.classes.count": {
    "ru": {
      "one": "{count} класс",
      "few": "{count} класса",
      "many": "{count} классов",
      "other": "{count} класса"
    },
    "en": {
      "one": "{count} class",
      "other": "{count} classes"
    }
  },
  "admin.runners.summary.classes": {
    "ru": "ведут занятия · {classes}",
    "en": "with classes · {classes}"
  },
  "admin.runners.classes.memory": {
    "ru": "{used} из {total} ГБ",
    "en": "{used} of {total} GB"
  },
  "admin.runners.classes.memoryHeld": {
    "ru": "{used} ГБ",
    "en": "{used} GB"
  },
  "admin.runners.classes.card": {
    "ru": "карта {card} занята классом",
    "en": "card {card} held by a class"
  },
  "admin.runners.classes.link": {
    "ru": "связь {ms} мс (p95 {p95})",
    "en": "link {ms} ms (p95 {p95})"
  },
  "admin.runners.classes.linkOnly": {
    "ru": "связь {ms} мс",
    "en": "link {ms} ms"
  },
  "admin.runners.classes.ready": {
    "ru": "готова",
    "en": "ready"
  },
  "admin.runners.classes.image": {
    "ru": "образ ↓ {percent} % — возьмёт классы, когда скачает {env}",
    "en": "image ↓ {percent}% — takes classes once {env} is downloaded"
  },
  "admin.runners.classes.imageBare": {
    "ru": "образ ↓ {percent} % — возьмёт классы, когда его скачает",
    "en": "image ↓ {percent}% — takes classes once it is downloaded"
  },
  "admin.runners.classes.hostNetwork": {
    "ru": "нужен --network host — перезапустите машину командой из панели",
    "en": "needs --network host — restart the machine with the command from the panel"
  },
  "admin.runners.classes.perimeter.noIptables": {
    "ru": "периметр: у Docker нет iptables",
    "en": "perimeter: Docker has no iptables"
  },
  "admin.runners.classes.perimeter.noDockerd": {
    "ru": "периметр: Docker не отвечает",
    "en": "perimeter: Docker does not answer"
  },
  "admin.runners.classes.perimeter.refused": {
    "ru": "периметр: Docker без root или только с nftables — занятия нельзя",
    "en": "perimeter: rootless Docker or nftables only — no classes"
  },
  "admin.runners.classes.perimeter.failing": {
    "ru": "периметр вышел из-под контроля — занятия перенесены",
    "en": "the perimeter got out of control — classes moved away"
  },
  "admin.runners.classes.canary": {
    "ru": "проверка допуска не прошла: {detail}",
    "en": "the admission check failed: {detail}"
  },
  "admin.runners.classes.canaryPending": {
    "ru": "проверка допуска пройдёт, когда на машине будет образ класса",
    "en": "the admission check runs once a class image is on the machine"
  },
  "admin.runners.classes.sameDaemon": {
    "ru": "на этой машине стоит сервер Colloq — занятия нельзя",
    "en": "this machine runs the Colloq server — no classes"
  },
  "admin.runners.classes.quarantined": {
    "ru": "на карантине с {time} — дважды пропадала за 30 минут; посылки берёт как обычно. Вернуть — в меню ⋯",
    "en": "quarantined since {time} — went silent twice in 30 minutes; it still takes submissions. Resume from the ⋯ menu"
  },
  "admin.runners.classes.silent": {
    "ru": "{classes} · нет связи {elapsed} · перенесём в {time}",
    "en": "{classes} · no link for {elapsed} · moving at {time}"
  },
  "admin.runners.classes.silentWait": {
    "ru": "{classes} · нет связи {elapsed}",
    "en": "{classes} · no link for {elapsed}"
  },
  "admin.runners.classes.silentIdle": {
    "ru": "нет связи — новые занятия не берёт",
    "en": "no link — takes no new classes"
  },
  "admin.runners.classes.winding": {
    "ru": "убирает занятия: ждём, пока машина остановит их ядра",
    "en": "winding classes down: waiting for the machine to stop their kernels"
  },
  "admin.runners.classes.outdated": {
    "ru": "устарела — новые занятия не берёт, начатые продолжает",
    "en": "outdated — takes no new classes, keeps the ones it has"
  },
  "admin.runners.classes.facts": {
    "ru": "ждём, что машина скажет о себе",
    "en": "waiting for the machine to report what it can do"
  },
  "admin.runners.classes.tunnel": {
    "ru": "туннель не поднят — занятия ждут связь",
    "en": "the tunnel is down — classes wait for the link"
  },
  "admin.runners.menu.classes": {
    "ru": "Принимает занятия",
    "en": "Takes classes"
  },
  "admin.runners.menu.classesWarning": {
    "ru": "Машина видит код, данные, файлы и личные тетради студентов. Скрытый тест ей не дают.",
    "en": "The machine sees students' code, data, files and personal notebooks. It gets no hidden test."
  },
  "admin.runners.menu.moveClasses": {
    "ru": "Перенести занятия",
    "en": "Move classes"
  },
  "admin.runners.menu.moveClassesHint": {
    "ru": "{classes} переедут на сервер или другую машину; переменные пропадут",
    "en": "{classes} move to this server or another machine; variables are lost"
  },
  "admin.runners.menu.moveClassesNone": {
    "ru": "сейчас на машине нет занятий",
    "en": "no class runs on the machine now"
  },
  "admin.runners.menu.trustNotWithClasses": {
    "ru": "нельзя вместе с занятиями",
    "en": "not together with classes"
  },
  "admin.runners.menu.classesNotWithTrust": {
    "ru": "нельзя вместе с доверием",
    "en": "not together with trust"
  },
  "admin.runners.menu.resumeClasses": {
    "ru": "Вернуть занятиям",
    "en": "Resume classes"
  },
  "admin.runners.classesOn.title": {
    "ru": "Принимать занятия на «{name}»?",
    "en": "Take classes on “{name}”?"
  },
  "admin.runners.classesOn.body": {
    "ru": "На машину поедут ядра классов, которым преподаватель выбрал «на машинах». Машина увидит код, данные, файлы и личные тетради студентов. Скрытый тест ей не дают, пока занятия включены.",
    "en": "Kernels of classes whose teacher chose “on machines” will go to the machine. It will see students' code, data, files and personal notebooks. It gets no hidden test while classes are on."
  },
  "admin.runners.classesOn.confirm": {
    "ru": "Принимать занятия",
    "en": "Take classes"
  },
  "admin.runners.classesOff.title": {
    "ru": "Больше не принимать занятия на «{name}»?",
    "en": "Stop taking classes on “{name}”?"
  },
  "admin.runners.classesOff.body": {
    "ru": "{classes} переедут на сервер или другую машину сейчас: переменные пропадут, файлы останутся. Новые занятия на эту машину не пойдут.",
    "en": "{classes} move to this server or another machine now: variables are lost, files stay. No new class goes to this machine."
  },
  "admin.runners.classesOff.bodyEmpty": {
    "ru": "Новые занятия на эту машину больше не пойдут. Посылки она берёт как раньше.",
    "en": "No new class goes to this machine. It takes submissions as before."
  },
  "admin.runners.classesOff.confirm": {
    "ru": "Не принимать занятия",
    "en": "Stop taking classes"
  },
  "admin.runners.moveClasses.title": {
    "ru": "Перенести занятия с «{name}»?",
    "en": "Move the classes off “{name}”?"
  },
  "admin.runners.moveClasses.body": {
    "ru": "{classes} переедут на сервер или другую машину сейчас: переменные пропадут, файлы останутся. Машина и дальше принимает занятия.",
    "en": "{classes} move to this server or another machine now: variables are lost, files stay. The machine keeps taking classes."
  },
  "admin.runners.moveClasses.confirm": {
    "ru": "Перенести",
    "en": "Move"
  },
  "admin.runners.classBanner.quarantined": {
    "ru": "Машина «{name}» дважды пропадала за 30 минут — занятия на неё больше не отправляются.",
    "en": "Machine “{name}” went silent twice in 30 minutes — classes are no longer sent to it."
  },
  "admin.runners.classBanner.resume": {
    "ru": "Вернуть",
    "en": "Resume"
  },
  "admin.runners.classBanner.tunnel": {
    "ru": {
      "one": "Связь машины «{name}» за {minutes} минут {count} раз перехватывали с разных адресов: {addresses}. Проверьте, не утёк ли её ключ.",
      "few": "Связь машины «{name}» за {minutes} минут {count} раза перехватывали с разных адресов: {addresses}. Проверьте, не утёк ли её ключ.",
      "many": "Связь машины «{name}» за {minutes} минут {count} раз перехватывали с разных адресов: {addresses}. Проверьте, не утёк ли её ключ.",
      "other": "Связь машины «{name}» за {minutes} минут {count} раза перехватывали с разных адресов: {addresses}. Проверьте, не утёк ли её ключ."
    },
    "en": {
      "one": "The link of machine “{name}” was taken over {count} time in {minutes} minutes from different addresses: {addresses}. Check whether its key leaked.",
      "other": "The link of machine “{name}” was taken over {count} times in {minutes} minutes from different addresses: {addresses}. Check whether its key leaked."
    }
  },
  "admin.runners.classBanner.perimeter": {
    "ru": "Сеть на машине «{name}» вышла из-под контроля: ядро остановлено ради безопасности и поднимется заново.",
    "en": "The network on machine “{name}” got out of control: the kernel was stopped for safety and will start again."
  },
  "admin.runners.classes.trustRefused": {
    "ru": "Машине с занятиями скрытый тест не доверяют: сначала выключите «Принимает занятия».",
    "en": "A machine that takes classes is never given the hidden test: turn off Takes classes first."
  },
  "admin.runners.classes.trustedRefused": {
    "ru": "Доверенной машине занятия не дают: сначала снимите «Доверенная».",
    "en": "A trusted machine takes no classes: turn off Trusted first."
  },
  "admin.runners.classes.invalid": {
    "ru": "Поле classes бывает только true или false.",
    "en": "classes must be true or false."
  },
  "admin.runners.classes.nothingToMove": {
    "ru": "На машине нет занятий — переносить нечего.",
    "en": "No class runs on the machine: nothing to move."
  },
  "admin.runners.connect.classesTitle": {
    "ru": "Занятия",
    "en": "Classes"
  },
  "admin.runners.connect.classes": {
    "ru": "Принимать занятия — машина увидит код, данные, файлы и личные тетради студентов",
    "en": "Take classes — the machine will see students' code, data, files and personal notebooks"
  },
  "admin.runners.connect.classesNote": {
    "ru": "На неё поедут ядра классов, которым преподаватель выбрал «на машинах». Подходит своя или университетская машина; арендованной отдавайте только учебные данные. Включить и выключить можно потом в меню машины.",
    "en": "Kernels of classes whose teacher chose “on machines” will go to it. Your own or a university machine fits; give a rented one only teaching data. You can switch this later in the machine’s menu."
  },
  "admin.runners.connect.classesSealed": {
    "ru": "Нельзя вместе с занятиями: машине с классами скрытый тест не дают",
    "en": "Not together with classes: a machine with classes gets no hidden test"
  },
  "admin.runners.connect.classImage": {
    "ru": "{name} качает образ {env} для занятий · {percent} %",
    "en": "{name} is downloading the {env} image for classes · {percent}%"
  },
  "admin.runners.page.classesCount": {
    "ru": {
      "one": "класс на машине",
      "few": "класса на машине",
      "many": "классов на машине",
      "other": "класса на машине"
    },
    "en": {
      "one": "class on the machine",
      "other": "classes on the machine"
    }
  },
  "admin.runners.page.classesMemory": {
    "ru": "из {total} ГБ у классов",
    "en": "of {total} GB held by classes"
  },
  "admin.runners.page.classesMemoryHeld": {
    "ru": "ГБ у классов",
    "en": "GB held by classes"
  },
  "admin.runners.page.linkCounter": {
    "ru": "мс связь · p95 {p95}",
    "en": "ms link · p95 {p95}"
  },
  "admin.runners.page.linkCounterOnly": {
    "ru": "мс связь",
    "en": "ms link"
  },
  "admin.runners.page.moves": {
    "ru": {
      "one": "переезд за сутки",
      "few": "переезда за сутки",
      "many": "переездов за сутки",
      "other": "переезда за сутки"
    },
    "en": {
      "one": "move in a day",
      "other": "moves in a day"
    }
  },
  "admin.runners.page.classesLabel": {
    "ru": "Занятия",
    "en": "Classes"
  },
  "admin.runners.page.classesOn": {
    "ru": "Принимает занятия",
    "en": "Takes classes"
  },
  "admin.runners.page.classesOff": {
    "ru": "Не принимает занятия",
    "en": "Takes no classes"
  },
  "admin.runners.page.classesNote": {
    "ru": "Машина видит код, данные, файлы и личные тетради студентов своих классов. Скрытый тест ей не дают, пока занятия включены.",
    "en": "The machine sees the code, data, files and personal notebooks of its classes' students. It gets no hidden test while classes are on."
  },
  "admin.runners.page.classesSection": {
    "ru": "Занятия на машине · {count}",
    "en": "Classes on the machine · {count}"
  },
  "admin.runners.page.classesSectionNote": {
    "ru": "Ядра классов: тетради класса и личных тетрадей. Файлы ядро пишет здесь, на машине, и они едут на сервер после каждого запуска. «Перенести» поднимет ядро на сервере или другой машине — переменные пропадут, файлы останутся.",
    "en": "Class kernels: of the class notebooks and the personal notebooks. The kernel writes files here, on the machine, and they travel to the server after every run. “Move” starts the kernel on the server or another machine: variables are lost, files stay."
  },
  "admin.runners.page.noClasses": {
    "ru": "Сейчас на машине нет занятий.",
    "en": "No class runs on the machine now."
  },
  "admin.runners.page.col.class": {
    "ru": "Занятие",
    "en": "Class"
  },
  "admin.runners.page.col.kernels": {
    "ru": "Ядра",
    "en": "Kernels"
  },
  "admin.runners.page.col.memory": {
    "ru": "Память",
    "en": "Memory"
  },
  "admin.runners.page.col.cpu": {
    "ru": "ЦП",
    "en": "CPU"
  },
  "admin.runners.page.col.link": {
    "ru": "Связь",
    "en": "Link"
  },
  "admin.runners.page.col.files": {
    "ru": "Файлы",
    "en": "Files"
  },
  "admin.runners.role.room": {
    "ru": "класс",
    "en": "class"
  },
  "admin.runners.role.own": {
    "ru": "личные",
    "en": "personal"
  },
  "admin.runners.role.council": {
    "ru": "консилиум",
    "en": "council"
  },
  "admin.runners.page.workers": {
    "ru": {
      "one": "{count} исполнитель",
      "few": "{count} исполнителя",
      "many": "{count} исполнителей",
      "other": "{count} исполнителя"
    },
    "en": {
      "one": "{count} worker",
      "other": "{count} workers"
    }
  },
  "admin.runners.page.cardWithClass": {
    "ru": "карта {card} у класса",
    "en": "card {card} with the class"
  },
  "admin.runners.page.waiting": {
    "ru": "ждёт машину",
    "en": "waiting for the machine"
  },
  "admin.runners.page.memoryOf": {
    "ru": "{used} из {limit} ГБ",
    "en": "{used} of {limit} GB"
  },
  "admin.runners.page.memoryLimit": {
    "ru": "{limit} ГБ",
    "en": "{limit} GB"
  },
  "admin.runners.page.cpuPercent": {
    "ru": "{value} %",
    "en": "{value}%"
  },
  "admin.runners.page.ms": {
    "ru": "{ms} мс",
    "en": "{ms} ms"
  },
  "admin.runners.page.p95": {
    "ru": "p95 {ms}",
    "en": "p95 {ms}"
  },
  "admin.runners.files.count": {
    "ru": {
      "one": "{count} файл",
      "few": "{count} файла",
      "many": "{count} файлов",
      "other": "{count} файла"
    },
    "en": {
      "one": "{count} file",
      "other": "{count} files"
    }
  },
  "admin.runners.files.synced": {
    "ru": "синхронно",
    "en": "in sync"
  },
  "admin.runners.files.pending": {
    "ru": "↑ {files}, {size}",
    "en": "↑ {files}, {size}"
  },
  "admin.runners.files.heldOnly": {
    "ru": "{files} только на машине",
    "en": "{files} only on the machine"
  },
  "admin.runners.event.tunnel_replaced": {
    "ru": "Связь перехвачена с адреса {address} — прежний туннель с {previous} закрыт",
    "en": "Link taken over from {address} — the previous tunnel from {previous} closed"
  },
  "admin.runners.event.tunnel_reconnected": {
    "ru": "Машина переподключила туннель",
    "en": "The machine reconnected its tunnel"
  },
  "admin.runners.event.class_failover": {
    "ru": "Занятия перенесены с машины: {why}",
    "en": "Classes moved off the machine: {why}"
  },
  "admin.runners.event.class_failover_by": {
    "ru": "Занятия перенесены с машины вручную: {who}",
    "en": "Classes moved off the machine by hand: {who}"
  },
  "admin.runners.event.why.silence": {
    "ru": "не отвечала",
    "en": "it did not answer"
  },
  "admin.runners.event.why.tunnel": {
    "ru": "связь не вернулась",
    "en": "the link did not come back"
  },
  "admin.runners.event.why.revoked": {
    "ru": "машину отключили",
    "en": "the machine was disconnected"
  },
  "admin.runners.event.why.unclassed": {
    "ru": "занятия на ней выключены",
    "en": "classes were turned off on it"
  },
  "admin.runners.event.why.leaving": {
    "ru": "машина ушла",
    "en": "the machine left"
  },
  "admin.runners.event.why.perimeter": {
    "ru": "сеть вышла из-под контроля",
    "en": "its network got out of control"
  },
  "admin.runners.event.why.moved": {
    "ru": "перенесли вручную",
    "en": "moved by hand"
  },
  "admin.runners.event.why.blocked": {
    "ru": "закрытые сети сервера не помещаются в машину",
    "en": "this server's blocked networks do not fit the machine"
  },
  "admin.runners.event.classes_quarantined": {
    "ru": "Дважды пропадала за 30 минут — занятия на неё не отправляются",
    "en": "Went silent twice in 30 minutes — classes are not sent to it"
  },
  "admin.runners.event.classes_resumed": {
    "ru": "Владелец вернул машину занятиям",
    "en": "The owner resumed classes on the machine"
  },
  "admin.runners.event.unclassed": {
    "ru": "Занятия выключены: «Принимает занятия» снят",
    "en": "Classes turned off: Takes classes is off"
  },
  "admin.runners.event.unclassedMoved": {
    "ru": {
      "one": "Занятия выключены: перенесено {count} ядро",
      "few": "Занятия выключены: перенесено {count} ядра",
      "many": "Занятия выключены: перенесено {count} ядер",
      "other": "Занятия выключены: перенесено {count} ядра"
    },
    "en": {
      "one": "Classes turned off: {count} kernel moved",
      "other": "Classes turned off: {count} kernels moved"
    }
  },
  "admin.runners.event.perimeter_failing": {
    "ru": "Сеть машины вышла из-под контроля — занятия перенесены с машины",
    "en": "The machine's network got out of control — classes moved off the machine"
  },
  "admin.classes.title": {
    "ru": "Занятия на машинах",
    "en": "Classes on machines"
  },
  "admin.classes.note": {
    "ru": "Кто решает, где считается класс, что делать, когда машина пропала, и сколько связи отдать файлам. Действует сразу, без перезапуска.",
    "en": "Who decides where a class runs, what happens when a machine disappears, and how much of the link files get. Takes effect at once, no restart."
  },
  "admin.classes.teachers": {
    "ru": "Учителя отправляют занятия на машины",
    "en": "Teachers send classes to machines"
  },
  "admin.classes.teachersNote": {
    "ru": "Преподаватель выбирает «Где считается» у своего занятия — среди машин, которые принимают занятия. Выключено — решаете только вы.",
    "en": "A teacher picks “Where it runs” for their class, among machines that take classes. When off, only you decide."
  },
  "admin.classes.newClasses": {
    "ru": "Новые занятия по умолчанию",
    "en": "Default for new classes"
  },
  "admin.classes.newClassesNote": {
    "ru": "Тетрадь класса остаётся здесь — лекция не теряет в скорости. Уже созданные занятия не меняются.",
    "en": "The class notebook stays here, so the lecture keeps its speed. Existing classes do not change."
  },
  "admin.classes.newClassesNoteOther": {
    "ru": "Уже созданные занятия не меняются.",
    "en": "Existing classes do not change."
  },
  "admin.classes.failoverSec": {
    "ru": "Переезд через",
    "en": "Move after"
  },
  "admin.classes.seconds": {
    "ru": "с",
    "en": "s"
  },
  "admin.classes.failoverNote": {
    "ru": "От 30 до 300 с. Класс может выбрать «ждать машину».",
    "en": "30 to 300 s. A class may choose “wait for the machine”."
  },
  "admin.classes.machineFileMb": {
    "ru": "Файл с машины — до",
    "en": "File from a machine — up to"
  },
  "admin.classes.mb": {
    "ru": "МБ",
    "en": "MB"
  },
  "admin.classes.classBulkMBps": {
    "ru": "Файлы занятий",
    "en": "Class files"
  },
  "admin.classes.mbps": {
    "ru": "МБ/с",
    "en": "MB/s"
  },
  "admin.classes.competitionMBps": {
    "ru": "Раздача посылок во время занятий",
    "en": "Submission downloads during classes"
  },
  "admin.classes.ratesNote": {
    "ru": "Файл крупнее предела остаётся на машине — преподаватель может его «Привезти». Скорости — на все машины вместе, пока на них идут занятия: связь сначала нужна запуску ячейки, потом файлам, потом данным посылок.",
    "en": "A file over the cap stays on the machine, and a teacher can “Fetch” it. Speeds are for all machines together while classes run on them: the link serves cell runs first, then files, then submission data."
  },
  "admin.classes.bounds": {
    "ru": "От {min} до {max}",
    "en": "{min} to {max}"
  },
  "admin.classes.loadFailed": {
    "ru": "Настройки занятий на машинах не прочитались:",
    "en": "The settings of classes on machines could not be read:"
  },
  "admin.classes.preset.home": {
    "ru": "Всё здесь",
    "en": "Everything here"
  },
  "admin.classes.preset.homeNote": {
    "ru": "как было: ничего не уезжает",
    "en": "as before: nothing leaves"
  },
  "admin.classes.preset.personal": {
    "ru": "Консилиум и личные тетради — на машинах",
    "en": "Council and personal notebooks on machines"
  },
  "admin.classes.preset.personalNote": {
    "ru": "лекция здесь, нагрузка студентов — на машине",
    "en": "the lecture here, the students' load on a machine"
  },
  "admin.classes.preset.machines": {
    "ru": "Всё на машинах",
    "en": "Everything on machines"
  },
  "admin.classes.preset.machinesNote": {
    "ru": "здесь только файлы и тетради",
    "en": "only files and notebooks here"
  },
  "admin.classes.preset.gpu": {
    "ru": "Всё на машине с картой",
    "en": "Everything on a machine with a card"
  },
  "admin.classes.preset.gpuNote": {
    "ru": "карта целиком тетради класса",
    "en": "a whole card for the class notebooks"
  },
  "admin.placement.title": {
    "ru": "Где считается",
    "en": "Where it runs"
  },
  "admin.placement.note": {
    "ru": "Готовые наборы сверху, по частям — ниже. Переменные живут там, где ядро: переезд их теряет, файлы — нет. Тетради и файлы хранит этот сервер — кроме файлов крупнее предела и пакетов pip -t: они остаются на машине.",
    "en": "Presets on top, the parts below. Variables live where the kernel is: a move loses them, files survive. This server keeps notebooks and files — except files over the cap and pip -t packages, which stay on the machine."
  },
  "admin.placement.presets": {
    "ru": "Готовый набор",
    "en": "Preset"
  },
  "admin.placement.room": {
    "ru": "Тетради класса",
    "en": "Class notebooks"
  },
  "admin.placement.roomNote": {
    "ru": "Общие тетради и терминал. Здесь лекция идёт без задержки связи.",
    "en": "Shared notebooks and the terminal. Here the lecture has no link delay."
  },
  "admin.placement.own": {
    "ru": "Личные тетради",
    "en": "Personal notebooks"
  },
  "admin.placement.ownNote": {
    "ru": "Ядро у каждого студента — тридцать ядер уезжают с этого сервера.",
    "en": "A kernel per student — thirty kernels leave this server."
  },
  "admin.placement.council": {
    "ru": "Консилиум",
    "en": "Council"
  },
  "admin.placement.councilNote": {
    "ru": "Попытки считаются параллельно на снимке тетради, а не по очереди в её ядре.",
    "en": "Attempts run in parallel on a snapshot of the notebook, not one by one in its kernel."
  },
  "admin.placement.here": {
    "ru": "Здесь",
    "en": "Here"
  },
  "admin.placement.machines": {
    "ru": "На машинах",
    "en": "On machines"
  },
  "admin.placement.shared": {
    "ru": "В общем ядре",
    "en": "In the shared kernel"
  },
  "admin.placement.fallback": {
    "ru": "Если машин нет — здесь",
    "en": "If no machine fits — here"
  },
  "admin.placement.fallbackNote": {
    "ru": "Ядро поднимется на этом сервере, если хватит памяти.",
    "en": "The kernel starts on this server if memory allows."
  },
  "admin.placement.failover": {
    "ru": "Если машина пропала",
    "en": "If the machine disappears"
  },
  "admin.placement.failoverAuto": {
    "ru": "перенести через",
    "en": "move after"
  },
  "admin.placement.failoverWait": {
    "ru": "ждать машину",
    "en": "wait for the machine"
  },
  "admin.placement.failoverNote": {
    "ru": "Переезд стирает переменные; «ждать» держит класс, пока машина не вернётся.",
    "en": "A move wipes the variables; “wait” holds the class until the machine returns."
  },
  "admin.placement.seconds": {
    "ru": "с",
    "en": "s"
  },
  "admin.placement.workers": {
    "ru": "Попыток одновременно",
    "en": "Attempts at once"
  },
  "admin.placement.workersAuto": {
    "ru": "авто",
    "en": "auto"
  },
  "admin.placement.workersCustom": {
    "ru": "своё число",
    "en": "custom"
  },
  "admin.placement.workersNote": {
    "ru": "От 2 до 16 исполнителей — сколько поместится. Лишние попытки ждут.",
    "en": "2 to 16 workers, as many as fit. Extra attempts wait."
  },
  "admin.placement.attemptMb": {
    "ru": "Память на попытку",
    "en": "Memory per attempt"
  },
  "admin.placement.gb": {
    "ru": "ГБ",
    "en": "GB"
  },
  "admin.placement.attemptNote": {
    "ru": "Жадная попытка упрётся сама — соседи не заметят.",
    "en": "A greedy attempt hits its own limit; neighbours won't notice."
  },
  "admin.placement.fits": {
    "ru": "Подходят: {list}",
    "en": "Fit: {list}"
  },
  "admin.placement.fitsOne": {
    "ru": "Подходит: {list}",
    "en": "Fits: {list}"
  },
  "admin.placement.fitFirst": {
    "ru": "{name} (свободно {free} ГБ)",
    "en": "{name} ({free} GB free)"
  },
  "admin.placement.fitFirstCards": {
    "ru": "{name} (свободно {free} ГБ · {cards})",
    "en": "{name} ({free} GB free · {cards})"
  },
  "admin.placement.fitOther": {
    "ru": "{name} ({free} ГБ)",
    "en": "{name} ({free} GB)"
  },
  "admin.placement.fitOtherCards": {
    "ru": "{name} ({free} ГБ · {cards})",
    "en": "{name} ({free} GB · {cards})"
  },
  "admin.placement.fitBare": {
    "ru": "{name}",
    "en": "{name}"
  },
  "admin.placement.cards": {
    "ru": {
      "one": "{count} карта",
      "few": "{count} карты",
      "many": "{count} карт",
      "other": "{count} карты"
    },
    "en": {
      "one": "{count} card",
      "other": "{count} cards"
    }
  },
  "admin.placement.far": {
    "ru": "· далеко: +{ms} мс на ячейку",
    "en": "· far: +{ms} ms per cell"
  },
  "admin.placement.updated": {
    "ru": "обновлено {time}",
    "en": "updated {time}"
  },
  "admin.placement.notFit": {
    "ru": "Сейчас не подходит ни одна: {list}",
    "en": "None fits now: {list}"
  },
  "admin.placement.notFitItem": {
    "ru": "{name} — {why}",
    "en": "{name} — {why}"
  },
  "admin.placement.why.memory": {
    "ru": "мало памяти",
    "en": "not enough memory"
  },
  "admin.placement.why.cpus": {
    "ru": "мало ядер",
    "en": "not enough cores"
  },
  "admin.placement.why.card": {
    "ru": "нет свободной карты",
    "en": "no free card"
  },
  "admin.placement.why.image": {
    "ru": "нет образа",
    "en": "no image yet"
  },
  "admin.placement.why.full": {
    "ru": "занята",
    "en": "full"
  },
  "admin.placement.why.notLive": {
    "ru": "не на связи",
    "en": "not online"
  },
  "admin.placement.why.outdated": {
    "ru": "устарела",
    "en": "outdated"
  },
  "admin.placement.why.classesOff": {
    "ru": "не принимает занятия",
    "en": "takes no classes"
  },
  "admin.placement.why.quarantined": {
    "ru": "на карантине",
    "en": "quarantined"
  },
  "admin.placement.why.sealed": {
    "ru": "держит скрытый тест",
    "en": "holds the hidden test"
  },
  "admin.placement.why.tunnel": {
    "ru": "нет туннеля",
    "en": "no tunnel"
  },
  "admin.placement.why.facts": {
    "ru": "не сообщила о себе",
    "en": "has not reported yet"
  },
  "admin.placement.why.hostNetwork": {
    "ru": "нужен --network host",
    "en": "needs --network host"
  },
  "admin.placement.why.perimeter": {
    "ru": "нет периметра",
    "en": "no perimeter"
  },
  "admin.placement.why.canary": {
    "ru": "не прошла проверку",
    "en": "failed the check"
  },
  "admin.placement.why.sameDaemon": {
    "ru": "на ней сервер Colloq",
    "en": "runs the Colloq server"
  },
  "admin.placement.why.avoided": {
    "ru": "недавно пропадала",
    "en": "went silent recently"
  },
  "admin.placement.why.other": {
    "ru": "не подходит",
    "en": "does not fit"
  },
  "admin.placement.refusal.label": {
    "ru": "только этот сервер",
    "en": "this server only"
  },
  "admin.placement.refusal.notPortable": {
    "ru": "Среда собрана на этом сервере — на машинах её нет",
    "en": "The environment was built on this server — machines do not have it"
  },
  "admin.placement.refusal.notPortableNote": {
    "ru": "Среда {env} собрана преподавателем, её образа нет в реестре. Все три части считаются здесь. Чтобы уехать на машины, выберите среду colloq: base, base-gpu, kaggle-base или kaggle-gpu.",
    "en": "The {env} environment was built by a teacher and its image is not in the registry. All three parts run here. To use machines, pick a colloq environment: base, base-gpu, kaggle-base or kaggle-gpu."
  },
  "admin.placement.refusal.changeEnvironment": {
    "ru": "Сменить среду",
    "en": "Change environment"
  },
  "admin.placement.refusal.gpu": {
    "ru": "Нужна видеокарта: на машине с картой",
    "en": "A graphics card is needed: on a machine with a card"
  },
  "admin.placement.refusal.gpuNote": {
    "ru": "Тетради класса просят карту, а у этого сервера её нет. Набор «Всё на машине с картой» отдаст классу целую карту на машине; личные тетради и консилиум карту не получают нигде.",
    "en": "The class notebooks need a card, and this server has none. The “Everything on a machine with a card” preset gives the class a whole card on a machine; personal notebooks and the council never get a card."
  },
  "admin.placement.refusal.noMachines": {
    "ru": "Машины не принимают занятия — Ресурсы → Машины",
    "en": "Machines do not take classes — Resources → Machines"
  },
  "admin.placement.refusal.noMachinesNote": {
    "ru": "Ни одна машина не открыта занятиям: всё считается здесь, как раньше. Открыть машину классам может владелец — в меню машины, «Принимает занятия».",
    "en": "No machine is open to classes: everything runs here, as before. The owner can open a machine to classes in its menu, “Takes classes”."
  },
  "admin.placement.refusal.openResources": {
    "ru": "Открыть «Ресурсы»",
    "en": "Open “Resources”"
  },
  "admin.placement.refusal.blockedRanges": {
    "ru": "Закрытые сети этого сервера не передать машине — занятия считаются здесь",
    "en": "This server's blocked networks cannot be passed to a machine — classes run here"
  },
  "admin.placement.locked": {
    "ru": "Где считать занятия, сейчас решает владелец: отправлять их на машины учителям не разрешено. Всё считается здесь.",
    "en": "The owner decides where classes run for now: teachers may not send them to machines. Everything runs here."
  },
  "admin.placement.lockedPlaced": {
    "ru": "Где считать занятия, сейчас решает владелец: отправлять их на машины учителям не разрешено.",
    "en": "The owner decides where classes run for now: teachers may not send them to machines."
  },
  "admin.placement.notSaved": {
    "ru": "Не сохранилось, где считается занятие.",
    "en": "Where the class runs was not saved."
  },
  "admin.placement.notApplied": {
    "ru": "Занятие создано, но «Где считается» осталось по умолчанию: изменить можно в настройках занятия.",
    "en": "The class was created, but “Where it runs” stayed at the default: change it in the class settings."
  },
  "admin.resourcesTab.running.machine.on": {
    "ru": "на {name}",
    "en": "on {name}"
  },
  "admin.resourcesTab.running.machine.onHidden": {
    "ru": "на машине",
    "en": "on a machine"
  },
  "admin.resourcesTab.running.machine.files.synced": {
    "ru": "файлы: синхронно",
    "en": "files: in sync"
  },
  "admin.resourcesTab.running.machine.files.pending": {
    "ru": "файлы: ↑ {count}, {size}",
    "en": "files: ↑ {count}, {size}"
  },
  "admin.resourcesTab.running.machine.files.heldOnly": {
    "ru": "файлы: {count} только на машине",
    "en": "files: {count} only on the machine"
  },
  "admin.resourcesTab.running.machine.workers": {
    "ru": "{count} исп.",
    "en": {
      "one": "{count} worker",
      "other": "{count} workers"
    }
  },
  "admin.resourcesTab.running.machine.zeroCores": {
    "ru": "0 ядер здесь",
    "en": "0 cores here"
  },
  "admin.resourcesTab.running.machine.cpu": {
    "ru": "{value} % ЦП",
    "en": "{value}% CPU"
  },
  "admin.resourcesTab.running.machine.all": {
    "ru": "всё на {name}",
    "en": "all on {name}"
  },
  "admin.resourcesTab.running.machine.part": {
    "ru": "часть на {name}",
    "en": "part on {name}"
  },
  "admin.resourcesTab.running.machine.lost": {
    "ru": "нет связи с {name} · {elapsed}",
    "en": "no link to {name} · {elapsed}"
  },
  "admin.resourcesTab.running.machine.lostHidden": {
    "ru": "нет связи с машиной · {elapsed}",
    "en": "no link to the machine · {elapsed}"
  },
  "admin.resourcesTab.running.machine.moveAt": {
    "ru": "перенесём в {time}",
    "en": "moving at {time}"
  },
  "admin.resourcesTab.running.machine.waits": {
    "ru": "ждём машину",
    "en": "waiting for the machine"
  },
  "admin.resourcesTab.running.machine.moved": {
    "ru": "на сервере · переехало в {time}",
    "en": "on this server · moved at {time}"
  },
  "admin.resourcesTab.running.machine.movedFrom": {
    "ru": "с {name}",
    "en": "from {name}"
  },
  "admin.resourcesTab.running.machine.filesAt": {
    "ru": "файлы — по {time}",
    "en": "files as of {time}"
  },
  "admin.resourcesTab.running.machine.link": {
    "ru": "связь {ms} мс",
    "en": "link {ms} ms"
  },
  "admin.resourcesTab.running.machine.stopLater": {
    "ru": "остановится, когда машина выйдет на связь",
    "en": "stops when the machine is back"
  },
  "admin.resourcesTab.running.machine.footnote": {
    "ru": "Ядро на машине держит память машины, а не сервера: здесь оно занимает 0 МБ.",
    "en": "A kernel on a machine holds the machine's memory, not this server's: here it takes 0 MB."
  },
  "admin.resourcesTab.running.onMachines": {
    "ru": {
      "one": "на машинах {count} контейнер",
      "few": "на машинах {count} контейнера",
      "many": "на машинах {count} контейнеров",
      "other": "на машинах {count} контейнера"
    },
    "en": {
      "one": "on machines {count} container",
      "other": "on machines {count} containers"
    }
  },
  "admin.resourcesTab.onMachines": {
    "ru": "На машинах",
    "en": "On machines"
  },
  "admin.resourcesTab.onMachinesDetail": {
    "ru": {
      "one": "{count} контейнер · 0 МБ здесь",
      "few": "{count} контейнера · 0 МБ здесь",
      "many": "{count} контейнеров · 0 МБ здесь",
      "other": "{count} контейнера · 0 МБ здесь"
    },
    "en": {
      "one": "{count} container · 0 MB here",
      "other": "{count} containers · 0 MB here"
    }
  },
  // The class form's bound for a slot set to machines (web/src/admin/ui/Resources.svelte · machineBound): the biggest
  // machine that takes classes, by name; two names when memory and cores are each another machine's biggest; one number
  // alone when the other is held to this server (a class notebook here, personal notebooks on machines).
  "admin.resources.machinesBound": {
    "ru": "На машинах — память до {p0} ГБ, ядер до {p1}: больше не даст самая большая из них, «{p2}».",
    "en": "On machines: memory up to {p0} GB, cores up to {p1}; the biggest of them, {p2}, gives no more."
  },
  "admin.resources.machinesBoundTwo": {
    "ru": "На машинах — память до {p0} ГБ («{p1}»), ядер до {p2} («{p3}»): больше не даёт ни одна из них.",
    "en": "On machines: memory up to {p0} GB ({p1}), cores up to {p2} ({p3}); none of them gives more."
  },
  "admin.resources.machinesBoundMemory": {
    "ru": "На машинах — память до {p0} ГБ: больше не даст самая большая из них, «{p1}».",
    "en": "On machines: memory up to {p0} GB; the biggest of them, {p1}, gives no more."
  },
  "admin.resources.machinesBoundCores": {
    "ru": "На машинах — ядер до {p0}: больше нет у самой большой из них, «{p1}».",
    "en": "On machines: cores up to {p0}; the biggest of them, {p1}, has no more."
  },
  "admin.competitions.kindFileSplitHint": {
    "ru": "Совет: файлы оцениваются за секунду без запуска кода — умеренный лимит (3–5 посылок в день) и закрытая приватная доля (50–70 %) защищают от подгонки под публичный лидерборд.",
    "en": "Tip: files score in a second without code execution — a moderate daily limit (3–5 per day) and a substantial private split (50–70%) prevent overfitting to the public leaderboard."
  },
  "admin.mcp.nav": {
    "ru": "Подключить MCP",
    "en": "Connect MCP"
  },
  "admin.mcp.title": {
    "ru": "Подключить ИИ-ассистента (MCP)",
    "en": "Connect an AI assistant (MCP)"
  },
  "admin.mcp.lede": {
    "ru": "Создавайте занятия, живые тетради, квизы, тесты-тренажёры, соревнования и контесты, управляйте ядром Python и выгружайте ведомости прямо из Claude, Cursor, VS Code или Antigravity.",
    "en": "Create classes, live notebooks, quizzes, trainers, competitions, and contests, drive room Python kernels, and export gradebooks straight from Claude, Cursor, VS Code, or Antigravity."
  },
  "admin.mcp.tab.http": {
    "ru": "Прямой HTTP (/api/mcp)",
    "en": "Streamable HTTP (/api/mcp)"
  },
  "admin.mcp.tab.stdio": {
    "ru": "Локальный CLI (colloq mcp)",
    "en": "Local CLI (colloq mcp)"
  },
  "admin.mcp.httpNote": {
    "ru": "Подключение напрямую к этому серверу без установки CLI. Доступ ограничен вашими курсами и занятиями ({name}).",
    "en": "Connects straight to this server with nothing installed locally. Scoped to your courses and classes ({name})."
  },
  "admin.mcp.stdioNote": {
    "ru": "Запускает локальный мост `colloq mcp`: помимо всех инструментов платформы позволяет загружать `.ipynb`, `.csv`, `.zip` с диска (`localPath`) и сохранять `.xlsx` / `.ipynb` напрямую на компьютер (`saveToPath`).",
    "en": "Runs the local `colloq mcp` bridge: alongside all platform tools, streams `.ipynb`, `.csv`, and `.zip` files from disk (`localPath`) and saves exported `.xlsx` / `.ipynb` straight to your computer (`saveToPath`)."
  },
  "admin.mcp.loopbackWarn": {
    "ru": "Сервер открыт по локальному адресу ({url}): конфигурация подойдёт для ИИ-клиентов на этом же компьютере. Для внешнего доступа откройте панель по публичному адресу.",
    "en": "This server is using a local loopback address ({url}): these configs work for AI clients on this same machine. Open the panel via its public URL for remote access."
  },
  "admin.mcp.label.json": {
    "ru": "JSON для Cursor · VS Code · Antigravity · Windsurf",
    "en": "JSON for Cursor · VS Code · Antigravity · Windsurf"
  },
  "admin.mcp.label.stdioJson": {
    "ru": "JSON для Claude Desktop · Cursor · VS Code · Antigravity",
    "en": "JSON for Claude Desktop · Cursor · VS Code · Antigravity"
  },
  "admin.mcp.label.claudeCli": {
    "ru": "Команда для Claude Code (терминал)",
    "en": "Claude Code terminal command"
  },
  "admin.mcp.label.token": {
    "ru": "Персональный токен Bearer",
    "en": "Personal Bearer token"
  },
  "admin.mcp.showSecret": {
    "ru": "Показать ключ на экране",
    "en": "Show token on screen"
  },
  "admin.mcp.hideSecret": {
    "ru": "Скрыть ключ",
    "en": "Hide token"
  },
  "admin.mcp.revokeHint": {
    "ru": "Кнопка «Копировать» всегда копирует рабочий ключ, даже пока он скрыт для проектора. Перевыпуск вашей ссылки входа мгновенно отзывает все старые ключи MCP.",
    "en": "Copy always places the real token on the clipboard while keeping it masked for projector safety. Rotating your personal sign-in link immediately revokes all previous MCP tokens."
  },
  "admin.mcp.loading": {
    "ru": "Загружаю конфигурацию MCP…",
    "en": "Loading MCP configuration…"
  }
}
