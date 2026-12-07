import type { MessageCatalog } from '../i18n-types.js'

/** Explicit display-copy catalog for entry, room, lecture, and public readers. */
export const roomMessages: MessageCatalog = {
  // The course page (web/src/components/reader/CoursePage.svelte, lib/course-now.ts).
  "room.course.top": {"ru": "Курс", "en": "Course"},
  "room.course.labelYears": {"ru": "Курс · {years}", "en": "Course · {years}"},
  "room.course.count": {"ru": {"one": "{count} занятие", "few": "{count} занятия", "many": "{count} занятий", "other": "{count} занятия"}, "en": {"one": "{count} class", "other": "{count} classes"}},
  "room.course.weekly.0": {"ru": "по воскресеньям", "en": "on Sundays"},
  "room.course.weekly.1": {"ru": "по понедельникам", "en": "on Mondays"},
  "room.course.weekly.2": {"ru": "по вторникам", "en": "on Tuesdays"},
  "room.course.weekly.3": {"ru": "по средам", "en": "on Wednesdays"},
  "room.course.weekly.4": {"ru": "по четвергам", "en": "on Thursdays"},
  "room.course.weekly.5": {"ru": "по пятницам", "en": "on Fridays"},
  "room.course.weekly.6": {"ru": "по субботам", "en": "on Saturdays"},
  "room.course.span": {"ru": "{from} — {to}", "en": "{from} – {to}"},
  "room.course.over": {"ru": "курс завершён", "en": "course finished"},
  "room.course.classes": {"ru": "Занятия", "en": "Classes"},
  "room.course.withMaterials": {"ru": "{count} с материалами", "en": "{count} with materials"},
  "room.course.ahead": {"ru": "{count} впереди", "en": "{count} ahead"},
  "room.course.today": {"ru": "сегодня", "en": "today"},
  "room.course.todayAt": {"ru": "Сегодня · {day}", "en": "Today · {day}"},
  "room.course.next": {"ru": "Следующее · {day} · {when}", "en": "Next · {day} · {when}"},
  "room.course.first": {"ru": "Первое занятие · {day} · {when}", "en": "First class · {day} · {when}"},
  "room.course.nextRow": {"ru": "следующее · {when}", "en": "next · {when}"},
  "room.course.inDays": {"ru": {"one": "через {count} день", "few": "через {count} дня", "many": "через {count} дней", "other": "через {count} дня"}, "en": {"one": "in {count} day", "other": "in {count} days"}},
  "room.course.tomorrow": {"ru": "завтра", "en": "tomorrow"},
  "room.course.past": {"ru": "Прошлое занятие · {day}", "en": "Previous class · {day}"},
  "room.course.last": {"ru": "Последнее занятие · {day}", "en": "Last class · {day}"},
  "room.course.afterClass": {"ru": "Материалы появятся здесь после занятия.", "en": "The materials will appear here after the class."},
  "room.course.beforeClass": {"ru": "Материалы до занятия", "en": "Materials before the class"},
  "room.course.noneYet": {"ru": "Материалов пока нет.", "en": "No materials yet."},
  "room.course.none": {"ru": "Материалов нет.", "en": "No materials."},
  "room.course.latest": {"ru": "Последние материалы — {title} →", "en": "Latest materials — {title} →"},
  "room.course.allMaterials": {"ru": "Все материалы · {count} →", "en": "All materials · {count} →"},
  "room.course.zip": {"ru": "Скачать всё · ZIP · {size}", "en": "Download all · ZIP · {size}"},
  "room.course.link": {"ru": "Ссылка на курс", "en": "Course link"},
  "room.course.copy": {"ru": "скопировать", "en": "copy"},
  "room.course.copyFailed": {"ru": "не скопировалось — выделите адрес", "en": "not copied — select the address"},
  "room.course.note": {"ru": "Ссылка не меняется весь год. Материалы появляются здесь в день занятия, после его окончания.", "en": "The link stays the same all year. Materials appear here on the day of the class, after it ends."},
  "room.course.empty": {"ru": "В курсе пока нет занятий. Сохраните ссылку — план появится здесь.", "en": "The course has no classes yet. Save the link — the plan will appear here."},
  "room.course.more": {"ru": {"one": "{range}: ещё {count} занятие", "few": "{range}: ещё {count} занятия", "many": "{range}: ещё {count} занятий", "other": "{range}: ещё {count} занятия"}, "en": {"one": "{range}: {count} more class", "other": "{range}: {count} more classes"}},
  "room.course.showAll": {"ru": "показать весь план", "en": "show the whole plan"},
  "room.course.pause": {"ru": "{title} — занятий нет", "en": "{title} — no classes"},
  "room.course.beforeRow": {"ru": "материалы до занятия: {tags}", "en": "materials before the class: {tags}"},
  "room.course.afterRow": {"ru": "материалы после занятия", "en": "materials after the class"},
  "room.course.noneYetRow": {"ru": "материалов пока нет", "en": "no materials yet"},
  "room.course.noneRow": {"ru": "материалов нет", "en": "no materials"},
  "room.course.notebook": {"ru": "тетрадь", "en": "notebook"},
  "room.course.tag.lecture": {"ru": "лекция", "en": "lecture"},
  "room.course.tag.seminar": {"ru": "семинар", "en": "seminar"},
  "room.course.tag.notebook": {"ru": "тетрадь", "en": "notebook"},
  "room.course.tag.homework": {"ru": "домашнее задание", "en": "homework"},
  "room.course.tag.slides": {"ru": "слайды", "en": "slides"},
  "room.course.tag.pdf": {"ru": "PDF", "en": "PDF"},
  "room.course.tag.data": {"ru": "данные", "en": "data"},
  "room.course.tag.code": {"ru": "код", "en": "code"},
  "room.course.tag.files": {"ru": "файлы", "en": "files"},
  // The class page (web/src/components/reader/ClassPage.svelte and its parts).
  "room.page.class": {"ru": "Занятие {n}", "en": "Class {n}"},
  "room.page.label": {"ru": "Занятие {n} · {day}", "en": "Class {n} · {day}"},
  "room.page.beforeClass": {"ru": "материалы до занятия", "en": "materials before the class"},
  "room.page.hiddenPreview": {"ru": "Скрыто из курса: студенты по этой ссылке видят «Такой страницы здесь нет», пока занятие не показано в курсе", "en": "Hidden from the course: students who open this link see “This page does not exist” until the class is shown in the course"},
  "room.page.updated": {"ru": "обновлено {day}", "en": "updated {day}"},
  "room.page.back": {"ru": "К курсу", "en": "To the course"},
  "room.page.materials": {"ru": "Материалы", "en": "Materials"},
  "room.page.cells": {"ru": {"one": "{count} ячейка", "few": "{count} ячейки", "many": "{count} ячеек", "other": "{count} ячейки"}, "en": {"one": "{count} cell", "other": "{count} cells"}},
  "room.page.withOutputs": {"ru": "с результатами", "en": "with outputs"},
  "room.page.open": {"ru": "открыта", "en": "open"},
  "room.page.inBrowser": {"ru": "откроется в браузере", "en": "opens in the browser"},
  "room.page.kind.notebook": {"ru": "Тетрадь", "en": "Notebook"},
  "room.page.kind.data": {"ru": "Данные", "en": "Data"},
  "room.page.kind.code": {"ru": "Код", "en": "Code"},
  "room.page.kind.text": {"ru": "Текст", "en": "Text"},
  "room.page.kind.image": {"ru": "Картинка", "en": "Image"},
  "room.page.kind.file": {"ru": "Файл", "en": "File"},
  "room.page.download": {"ru": "Скачать «{name}»", "en": "Download “{name}”"},
  "room.page.downloadNotebook": {"ru": "Скачать «{name}» (.ipynb с результатами)", "en": "Download “{name}” (.ipynb with outputs)"},
  "room.page.zipNote": {"ru": "{what}. Пути как в комнате — код запускается после распаковки.", "en": "{what}. Paths as in the room — the code runs after unpacking."},
  "room.page.zipWhat.notebooks": {"ru": "тетради с результатами", "en": "notebooks with outputs"},
  "room.page.zipWhat.slides": {"ru": "слайды", "en": "slides"},
  "room.page.zipWhat.data": {"ru": "данные", "en": "data"},
  "room.page.zipWhat.code": {"ru": "код", "en": "code"},
  "room.page.zipWhat.files": {"ru": "файлы", "en": "files"},
  // A no-break space before the dash: a caption line starting with «— по тем же путям» reads as a reply.
  "room.page.zipNoteFolders": {"ru": "{what}\u00a0— по тем же путям, что в комнате: распакуйте и запускайте.", "en": "{what}\u00a0— at the same paths as in the room: unpack and run."},
  "room.page.files": {"ru": {"one": "{count} файл", "few": "{count} файла", "many": "{count} файлов", "other": "{count} файла"}, "en": {"one": "{count} file", "other": "{count} files"}},
  "room.page.folder.data": {"ru": "Данные", "en": "Data"},
  "room.page.folder.code": {"ru": "Код", "en": "Code"},
  "room.page.folder.image": {"ru": "Картинки", "en": "Images"},
  "room.page.folder.file": {"ru": "Файлы", "en": "Files"},
  "room.page.downloadFolder": {"ru": "Скачать «{name}» одним ZIP", "en": "Download “{name}” as one ZIP"},
  "room.page.contents": {"ru": "Содержание", "en": "Contents"},
  "room.page.contentsOf": {"ru": "Содержание · {name}", "en": "Contents · {name}"},
  "room.page.tabs": {"ru": "Тетради занятия", "en": "Class notebooks"},
  "room.page.ipynb": {"ru": "{file} · с результатами", "en": "{file} · with outputs"},
  "room.page.notebookFailed": {"ru": "Тетрадь не открылась.", "en": "The notebook did not open."},
  "room.page.prev": {"ru": "предыдущее", "en": "previous"},
  "room.page.next": {"ru": "следующее", "en": "next"},
  "room.page.footer": {"ru": "Тетради — в том виде, в каком были при публикации, вместе с результатами запусков. Список участников не публикуется; имена, написанные в ячейках, сохраняются.", "en": "The notebooks are as they were when published, with the results of their runs. The participant list is not published; names written in cells are kept."},
  "room.page.link": {"ru": "Ссылка на занятие", "en": "Class page link"},
  "room.page.withdrawn": {"ru": "Преподаватель снял эту страницу.", "en": "The teacher took this page down."},
  "room.page.toCourse": {"ru": "К курсу «{name}» →", "en": "To the course “{name}” →"},
  "room.page.noMaterial": {"ru": "В этом занятии нет такого материала.", "en": "This class has no such material."},
  "room.page.openFirst": {"ru": "Открыть первый", "en": "Open the first one"},
  "room.page.showMore": {"ru": {"one": "Показать ещё {count} строку", "few": "Показать ещё {count} строки", "many": "Показать ещё {count} строк", "other": "Показать ещё {count} строки"}, "en": {"one": "Show {count} more line", "other": "Show {count} more lines"}},
  "room.page.showLess": {"ru": "Свернуть", "en": "Collapse"},
  // The way back into the room (web/src/components/reader/RoomDoor.svelte, CoursePage.svelte).
  "room.door.title": {"ru": "Комната занятия", "en": "Class room"},
  "room.door.member": {"ru": "Вы были на занятии", "en": "You were in this class"},
  "room.door.staff": {"ru": "Вы преподаватель", "en": "You are the teacher"},
  "room.door.readOnly": {"ru": "Только чтение", "en": "Read only"},
  "room.door.live": {"ru": "Идёт занятие", "en": "Class in progress"},
  "room.door.about": {"ru": "Живая тетрадь, в которой работали все: история правок, отметки и вопросы оракулу с ответами.", "en": "The live notebook everyone worked in: its edit history, marks and questions to the oracle with the answers."},
  "room.door.go": {"ru": "Перейти в комнату", "en": "Go to the room"},
  "room.door.finished": {"ru": "Занятие завершено — комната открыта для чтения. Страница занятия — это публикация: она не меняется от того, что происходит в комнате.", "en": "The class is over — the room is open for reading. The class page is a publication: it does not change with what happens in the room."},
  "room.door.open": {"ru": "Комната ещё открыта — занятие идёт. Страница занятия — это публикация: она не меняется от того, что происходит в комнате.", "en": "The room is still open — the class is on. The class page is a publication: it does not change with what happens in the room."},
  "room.door.names": {"ru": "В комнате видны имена участников и их вопросы оракулу.", "en": "The room shows the participants’ names and their questions to the oracle."},
  "room.door.locked": {"ru": "Комната открыта только тем, кто был на занятии. Если вы были — откройте эту страницу в том браузере, из которого входили.", "en": "The room is open only to those who were in the class. If you were, open this page in the browser you joined from."},
  "room.door.staffMembers": {"ru": "Ученики видят вход, если открывают страницу в браузере, из которого входили в комнату.", "en": "Students see the way in when they open the page in the browser they joined the room from."},
  "room.door.staffAnyone": {"ru": "Вход видят все, у кого есть ссылка: в комнате имена учеников и их вопросы оракулу.", "en": "Everyone with the link sees the way in: the room shows the students’ names and their questions to the oracle."},
  "room.door.staffNone": {"ru": "Ученикам вход со страницы закрыт — его видите только вы.", "en": "Students cannot enter from the page — only you see the way in."},
  "room.door.rowNote": {"ru": "история правок, отметки, вопросы оракулу", "en": "edit history, marks, questions to the oracle"},
  "room.door.rowLocked": {"ru": "только для тех, кто был на занятии", "en": "only for those who were in the class"},
  "room.course.todayLive": {"ru": "Сегодня · {day} · идёт занятие", "en": "Today · {day} · class in progress"},
  "room.course.enter": {"ru": "Войти в комнату", "en": "Enter the room"},
  "room.book.access.menu": {"ru": "Доступ", "en": "Access"},
  "room.book.access.title": {"ru": "Доступ к тетради", "en": "Notebook access"},
  "room.book.access.room": {"ru": "Как в комнате", "en": "As in the room"},
  "room.book.access.roomHint": {"ru": "Правила занятия — как есть", "en": "The class rules, unchanged"},
  "room.book.access.owner": {"ru": "Личная — {name}", "en": "Personal — {name}"},
  "room.book.access.ownerNoAuthor": {"ru": "Личная", "en": "Personal"},
  "room.book.access.ownerHint": {"ru": "Печатает, меняет состав и запускает автор; остальные смотрят", "en": "The author types, rearranges and runs; everyone else watches"},
  "room.book.access.ownerNone": {"ru": "Автор есть только у своей тетради студента — эту заводили не так", "en": "Only a student’s own notebook has an author — this one was started differently"},
  "room.book.access.all": {"ru": "Открыта всем", "en": "Open to everyone"},
  "room.book.access.allHint": {"ru": "Печатает и запускает любой, что бы ни говорили правила комнаты", "en": "Anyone types and runs, whatever the room’s rules say"},
  "room.book.access.host": {"ru": "Только преподаватель", "en": "Teacher only"},
  "room.book.access.hostHint": {"ru": "Печатает и запускает только преподаватель, что бы ни говорили правила комнаты", "en": "Only the teacher types and runs, whatever the room’s rules say"},
  "room.book.mark.mine": {"ru": "моя", "en": "mine"},
  "room.book.mark.personal": {"ru": "личная · {name}", "en": "personal · {name}"},
  "room.book.mark.personalNoName": {"ru": "личная", "en": "personal"},
  "room.book.mark.all": {"ru": "открыта всем", "en": "open to everyone"},
  "room.book.mark.host": {"ru": "только преподаватель", "en": "teacher only"},
  "room.book.busy": {"ru": "Ядро этой тетради считает", "en": "This notebook’s kernel is running"},
  "room.ui.ownBooksOff": {"ru": "Личные тетради в этом занятии не разрешены — их включает преподаватель", "en": "Personal notebooks are not allowed in this class — the teacher turns them on"},
  "room.rules.ownBooks.title": {"ru": "Личные тетради студентов", "en": "Students’ personal notebooks"},
  "room.rules.ownBooks.note": {"ru": "Студент заводит свою тетрадь и работает в ней отдельно от общей: правят и запускают её только он и вы, остальные смотрят. У неё своё ядро. До трёх на человека.", "en": "A student starts a notebook of their own and works apart from the shared one: only they and you edit and run it, everyone else watches. It has a kernel of its own. Up to three per person."},
  "room.rules.ownRes.title": {"ru": "Ресурсы на все личные тетради", "en": "Resources for all personal notebooks"},
  "room.rules.ownRes.memory": {"ru": "Память", "en": "Memory"},
  "room.rules.ownRes.cpu": {"ru": "Процессор", "en": "CPU"},
  "room.rules.ownRes.asClass": {"ru": "как у занятия", "en": "as for the class"},
  "room.rules.ownRes.asClassValue": {"ru": "как у занятия ({p0})", "en": "as for the class ({p0})"},
  "room.rules.ownRes.gb": {"ru": "{p0} ГБ", "en": "{p0} GB"},
  "room.rules.ownRes.cores": {"ru": "{p0} ядр.", "en": "{p0} cores"},
  "room.rules.ownRes.noGpu": {"ru": "без GPU", "en": "no GPU"},
  "room.rules.ownRes.note": {"ru": "Это отдельно от ресурсов занятия: студенты не заберут память у вашей тетради.", "en": "This is separate from the class\u2019s resources: students will not take memory from your notebook."},
  "room.rules.ownBooks.noKernel": {"ru": "На этом инстансе у личных тетрадей пока нет своего ядра — запуск в них недоступен.", "en": "On this instance personal notebooks have no kernel of their own yet — running in them is unavailable."},
  "room.rules.ownBooks.off": {"ru": "Нельзя", "en": "Off"},
  "room.rules.ownBooks.on": {"ru": "Можно", "en": "On"},
  "room.council.nextRun": {"ru": "Запуск через {p0}", "en": "Run in {p0}"},
  "room.council.nextRunWhy": {"ru": "Пауза между запусками — правило преподавателя: ядро у тетради одно на всех", "en": "The pause between runs is the teacher’s rule: everyone shares this notebook’s one kernel"},
  "room.oracle.working": {"ru": "Оракул смотрит эту ячейку", "en": "The oracle is looking at this cell"},
  /*
   * Почему справки нет. Одна строка на причину (protocol.ts · InspectMiss), и
   * каждая говорит, что делать: ждать, запустить ячейку или не ждать вовсе.
   * Отказа по ведру вопросов здесь нет намеренно — о нём не говорят.
   */
  "room.signature.noKernel": {"ru": "Ядро не запущено, а запускать его в этой комнате может только преподаватель", "en": "The kernel is not running, and only the teacher can start it in this room"},
  "room.signature.starting": {"ru": "Ядро запускается — справка появится через несколько секунд", "en": "The kernel is starting — the help will be here in a few seconds"},
  "room.signature.busy": {"ru": "Ядро занято — справка появится, когда ячейка досчитает", "en": "The kernel is busy — the help will be here once the cell finishes"},
  "room.signature.module": {"ru": "модуль", "en": "module"},
  "room.signature.submodule": {"ru": "модуль пакета {p0} {p1}", "en": "module of {p0} {p1}"},
  "room.signature.docs": {"ru": "Документация:", "en": "Documentation:"},
  "room.signature.thinking": {"ru": "Разбираю библиотеку — это бывает долго только в первый раз", "en": "Reading the library — slow only the first time"},
  "room.signature.unknown": {"ru": "Про это имя сказать нечего: выполните ячейку, в которой оно появляется", "en": "Nothing to say about this name: run the cell where it comes from"},
  "room.signature.unreachable": {"ru": "Нет связи с машиной ядра — справка появится, когда она ответит", "en": "No link to the kernel's machine — the help will be here once it answers"},
  "room.goto.unknown": {"ru": "Не нашлось, где определено «{name}» — ни в тетрадях комнаты, ни в файлах занятия", "en": "No definition for “{name}” — not in the room’s notebooks, not in the class files"},
  "room.goto.outsideModule": {"ru": "Модуль {module} лежит не в папке занятия, а в библиотеках — открыть его нечем", "en": "Module {module} lives in the libraries, not in the class folder — there is nothing to open"},
  "room.goto.outside": {"ru": "«{name}» приходит из {module}, а этого модуля нет в папке занятия — открыть нечего", "en": "“{name}” comes from {module}, and that module is not in the class folder — there is nothing to open"},
  "room.goto.opaqueThing": {"ru": "Чей это метод, отсюда не видно: слева выражение, а не имя — переход работает по именам из тетради и по модулям папки занятия", "en": "Whose method this is cannot be told from here: an expression stands to the left, not a name — the jump works for names in the notebook and modules in the class folder"},
  "room.goto.opaque": {"ru": "Что такое «{owner}», отсюда не видно: переход работает по именам из тетради и по модулям папки занятия", "en": "What “{owner}” is cannot be told from here: the jump works for names in the notebook and modules in the class folder"},
  "room.goto.gone": {"ru": "Определение «{name}» было в {path}, но открыть файл не вышло", "en": "“{name}” was defined in {path}, but the file would not open"},
  "room.ban.councilConsequences": {"ru": "Попытки консилиума и заявки на запуск участника будут удалены. Его выполняющаяся попытка будет прервана; работы других участников останутся в очереди.", "en": "The participant’s Council attempts and run requests will be removed. Their running attempt will be interrupted; other participants’ jobs will stay queued."},
  "room.pult.v2.workSavedDraft": {"ru": "Черновик сохранён в {time}", "en": "Draft saved at {time}"},
  "room.pult.v2.workReview": {"ru": "Оценка преподавателя", "en": "Teacher’s review"},
  /*
   * Вывод ячейки: то, что говорит сама тетрадь, а не Python.
   *
   * Строка про интерактивный вывод — ответ на самую частую жалобу «ячейка
   * ничего не выводит»: вывод был, он состоял из скрипта, а скрипты из чужого
   * вывода Colloq не исполняет (SECURITY.md). Перечисление в конце — не
   * список ограничений, а подсказка, куда идти: у plotly всё работает.
   */
  "room.output.interactive": {
    "ru": "Этот вывод интерактивный и требует исполнения скрипта — Colloq такое не исполняет. Поддерживаются картинки, таблицы, Markdown и графики plotly.",
    "en": "This output is interactive and needs a script to run — Colloq does not run scripts. Images, tables, Markdown and plotly figures are supported."
  },
  "room.output.plotlyTitle": {"ru": "Интерактивный график plotly", "en": "Interactive plotly figure"},
  "room.output.plotlyBroken": {"ru": "График не читается", "en": "The figure could not be read"},
  "room.output.plotlyBundle": {
    "ru": "Библиотека графиков не загрузилась — обновите страницу",
    "en": "The plotting library did not load — reload the page"
  },
  "room.output.plotlyFailed": {"ru": "График не нарисовался: {p0}", "en": "The figure could not be drawn: {p0}"},
  "room.pult.v2.workCode": {"ru": "Код решения", "en": "Solution code"},
  "room.pult.v2.workSame": {"ru": "Так же ответили ещё {count}", "en": "{count} others answered the same"},
  "room.pult.v2.workExecution": {"ru": "Запуск", "en": "Execution"},
  "room.pult.v2.workOutput": {"ru": "Результат запуска", "en": "Execution output"},
  "room.pult.v2.workLoadingOutput": {"ru": "Загружаем результат…", "en": "Loading output…"},
  "room.pult.v2.workPosition": {"ru": "Работа {index} из {total}", "en": "Work {index} of {total}"},
  "room.pult.v2.workClear": {"ru": "Убрать с экрана", "en": "Clear the screen"},
  "room.pult.v2.workCorrect": {"ru": "Верно", "en": "Correct"},
  "room.pult.v2.workRevise": {"ru": "Исправить", "en": "Revise"},
  "room.pult.v2.workRunning": {"ru": "Выполняется", "en": "Running"},
  "room.pult.v2.workQueued": {"ru": "В очереди · запуск начнётся автоматически", "en": "Queued · execution will start automatically"},
  "room.pult.v2.workWrite": {"ru": "Написать автору…", "en": "Write to the author…"},
  "room.pult.v2.workFeedback": {"ru": "Обратная связь", "en": "Feedback"},
  "room.pult.v2.workNoFeedback": {"ru": "Писем по этой работе пока нет.", "en": "No feedback on this work yet."},
  "room.pult.v2.workOraclePrivate": {"ru": "Подсказка по просьбе автора", "en": "Hint requested by the author"},
  "room.pult.v2.queue.title": {"ru": "Очередь запусков", "en": "Run queue"},
  "room.pult.v2.queue.scope": {"ru": "Запуски этой ячейки · код выполняется по одному", "en": "Runs for this cell · code executes one at a time"},
  "room.pult.v2.queue.counts": {"ru": "{running} выполняется · {queued} в очереди", "en": "{running} running · {queued} queued"},
  "room.pult.v2.queue.current": {"ru": "Сейчас выполняется", "en": "Running now"},
  "room.pult.v2.queue.interrupt": {"ru": "Прервать", "en": "Interrupt"},
  "room.pult.v2.queue.idle": {"ru": "В этой ячейке сейчас ничего не выполняется", "en": "No code is running in this cell"},
  "room.pult.v2.queue.pendingTitle": {"ru": "Ждут вашего разрешения {count}", "en": "Waiting for your approval · {count}"},
  "room.pult.v2.queue.allowAll": {"ru": "Разрешить все {count}", "en": "Approve all {count}"},
  "room.pult.v2.queue.noRequests": {"ru": "Просьб о запуске пока нет", "en": "No run requests"},
  "room.pult.v2.queue.waiting": {"ru": "Просит запуск · ждёт {duration}", "en": "Run requested · waiting {duration}"},
  "room.pult.v2.queue.allow": {"ru": "Разрешить", "en": "Approve"},
  "room.pult.v2.queue.decline": {"ru": "Отклонить", "en": "Decline"},
  "room.pult.v2.queue.queuedTitle": {"ru": "В очереди {count}", "en": "Queued · {count}"},
  "room.pult.v2.queue.noQueued": {"ru": "В этой ячейке нет запусков в очереди", "en": "No queued runs for this cell"},
  "room.pult.v2.queue.order": {"ru": "Порядком запусков управляет общее ядро комнаты", "en": "The shared room kernel manages the run order"},
  "room.pult.v2.queue.anonymous": {"ru": "Работа без имени", "en": "Anonymous work"},
  "room.pult.v2.queue.limitStops": {"ru": "остановится сам на {duration}", "en": "stops itself at {duration}"},
  "room.pult.v2.queue.limitStuck": {"ru": "не останавливается — прервите или перезапустите ядро", "en": "not stopping — interrupt it or restart the kernel"},
  "room.pult.v2.queue.stoppedTitle": {"ru": "Остановлены сами {count}", "en": "Stopped by the limit · {count}"},
  "room.pult.v2.queue.stoppedNote": {"ru": "считали дольше предела · очередь пошла дальше без вас", "en": "ran past the limit · the queue moved on without them"},
  "room.pult.v2.queue.stoppedOpen": {"ru": "Открыть работу · {name}", "en": "Open the work · {name}"},
  "room.pult.v2.rules.label": {"ru": "Регламент", "en": "Rules"},
  "room.pult.v2.rules.open": {"ru": "Открыть регламент консилиума", "en": "Open the council rules"},
  "room.pult.v2.rules.keys": {"ru": "Регламент ячейки", "en": "Council rules"},
  "room.pult.v2.rules.sec": {"ru": "{count} с", "en": "{count} s"},
  "room.pult.v2.rules.min": {"ru": "{count} мин", "en": "{count} min"},
  "room.pult.v2.rules.minSec": {"ru": "{count} мин {sec} с", "en": "{count} min {sec} s"},
  "room.pult.v2.rules.runLead": {"ru": "Запускают", "en": "Runs"},
  "room.pult.v2.rules.runLeadTeacher": {"ru": "Запускаю", "en": "Runs"},
  "room.pult.v2.rules.runTeacher": {"ru": "только я", "en": "by me only"},
  "room.pult.v2.rules.runEveryone": {"ru": "все по очереди", "en": "by anyone, in turn"},
  "room.pult.v2.rules.runRequest": {"ru": "по просьбе", "en": "on request"},
  "room.pult.v2.rules.limitLead": {"ru": "каждый запуск", "en": "each run"},
  "room.pult.v2.rules.limitValue": {"ru": "до {duration}", "en": "capped at {duration}"},
  "room.pult.v2.rules.limitNone": {"ru": "без предела", "en": "uncapped"},
  "room.pult.v2.rules.pauseLead": {"ru": "повтор", "en": "rerun"},
  "room.pult.v2.rules.pauseValue": {"ru": "через {duration}", "en": "after {duration}"},
  "room.pult.v2.rules.pauseNow": {"ru": "сразу", "en": "right away"},
  "room.pult.v2.rules.pauseShort": {"ru": "повтор через {duration}", "en": "rerun after {duration}"},
  "room.pult.v2.rules.pauseShortNow": {"ru": "повтор сразу", "en": "rerun right away"},
  "room.pult.v2.rules.screenLead": {"ru": "на экране", "en": "on screen"},
  "room.pult.v2.rules.screenNames": {"ru": "с именами", "en": "with names"},
  "room.pult.v2.rules.screenAnon": {"ru": "без имён", "en": "without names"},
  "room.pult.v2.rules.title": {"ru": "Регламент консилиума", "en": "Council rules"},
  "room.pult.v2.rules.subtitle": {"ru": "Правила этой ячейки · действуют сразу, студенты видят их у себя", "en": "Rules for this cell · they take effect at once, and students see them"},
  "room.pult.v2.rules.done": {"ru": "Готово", "en": "Done"},
  "room.pult.v2.rules.whoTitle": {"ru": "Кто запускает", "en": "Who runs code"},
  "room.pult.v2.rules.whoTeacher": {"ru": "Только я", "en": "Only me"},
  "room.pult.v2.rules.whoEveryone": {"ru": "Все по очереди", "en": "Everyone in turn"},
  "room.pult.v2.rules.whoRequest": {"ru": "По просьбе", "en": "On request"},
  "room.pult.v2.rules.whyTeacher": {"ru": "Студенты пишут код, запускаете его вы.", "en": "Students write the code, you run it."},
  "room.pult.v2.rules.whyEveryone": {"ru": "Студент запускает свою попытку сам; ядро одно, поэтому по одному за раз.", "en": "A student runs their own attempt; the kernel is shared, so one at a time."},
  "room.pult.v2.rules.whyRequest": {"ru": "Студент просит — вы разрешаете именно эту версию кода.", "en": "The student asks, and you approve exactly this version of the code."},
  "room.pult.v2.rules.whoPending": {"ru": {"one":"Сейчас ждёт {count} просьба: при смене режима она снимется.","few":"Сейчас ждут {count} просьбы: при смене режима они снимутся.","many":"Сейчас ждут {count} просьб: при смене режима они снимутся.","other":"Сейчас ждут {count} просьбы: при смене режима они снимутся."}, "en": {"one":"{count} request is waiting: changing the mode drops it.","other":"{count} requests are waiting: changing the mode drops them."}},
  "room.pult.v2.rules.limitTitle": {"ru": "Предел запуска", "en": "Run limit"},
  "room.pult.v2.rules.limitWhy": {"ru": "Дольше — запуск останавливается сам, очередь идёт дальше. Ваши запуски тоже.", "en": "Longer than that and the run stops itself, the queue moves on. Your own runs too."},
  "room.pult.v2.rules.limitStats": {"ru": "Последние запуски: обычно {median} · самый долгий {max}", "en": "Latest runs: typically {median} · longest {max}"},
  "room.pult.v2.ranByAuthor": {"ru": "запускал автор", "en": "run by the author"},
  "room.pult.v2.rules.limitNoneOption": {"ru": "Без предела", "en": "No limit"},
  "room.pult.v2.rules.pauseTitle": {"ru": "Повтор запуска", "en": "Rerun pause"},
  "room.pult.v2.rules.pauseWhy": {"ru": "Сколько студент ждёт после своего запуска, прежде чем встать в очередь снова. Вас пауза не касается.", "en": "How long a student waits after their own run before queueing again. The pause does not apply to you."},
  "room.pult.v2.rules.pauseOff": {"ru": "Студенты сейчас не запускают — пауза ни на что не влияет.", "en": "Students do not run code right now, so the pause changes nothing."},
  "room.pult.v2.rules.pauseNowOption": {"ru": "Сразу", "en": "Right away"},
  "room.pult.v2.rules.screenTitle": {"ru": "На экране класса", "en": "On the class screen"},
  "room.pult.v2.rules.screenWhy": {"ru": "Без имён показанное решение подписано «Вариант 12» — одинаково в тетради у всех и на проекторе.", "en": "Without names a shown solution is signed “Variant 12” — the same in everyone’s notebook and on the projector."},
  "room.pult.v2.rules.screenNamesOption": {"ru": "С именами", "en": "With names"},
  "room.pult.v2.rules.screenAnonOption": {"ru": "Без имён", "en": "Without names"},
  "room.pult.v2.rules.workTimedOut": {"ru": "Запуск остановлен сам: считался дольше {duration}", "en": "The run stopped itself: it ran longer than {duration}"},
  "room.pult.v2.rules.limitLink": {"ru": "предел {duration}", "en": "limit {duration}"},
  "room.pult.v2.oracle.title": {"ru": "Оракул о классе", "en": "Oracle on the class"},
  "room.pult.v2.oracle.purpose": {"ru": "Читает задание и весь класс поимённо и помогает выбрать тему разбора.", "en": "Reads the task and the whole class by name, and helps choose what to discuss."},
  "room.pult.v2.oracle.submitted": {"ru": "сдано", "en": "submitted"},
  "room.pult.v2.oracle.evaluated": {"ru": "оценено вами", "en": "evaluated by you"},
  "room.pult.v2.oracle.drafts": {"ru": {"one":"черновик","few":"черновика","many":"черновиков","other":"черновика"}, "en": {"one":"draft","other":"drafts"}},
  "room.pult.v2.oracle.success": {"ru": "Что получилось", "en": "What worked"},
  "room.pult.v2.oracle.discuss": {"ru": "Что стоит разобрать", "en": "What to discuss"},
  "room.pult.v2.oracle.show": {"ru": "Что показать", "en": "What to show"},
  "room.pult.v2.oracle.observation": {"ru": "Наблюдение", "en": "Observation"},
  "room.pult.v2.oracle.error": {"ru": "Не удалось подготовить сводку", "en": "Could not prepare the summary"},
  "room.pult.v2.oracle.reading": {"ru": "Оракул готовит сводку…", "en": "The Oracle is preparing a summary…"},
  "room.pult.v2.oracle.readingScope": {"ru": "Решений в запросе: {count}", "en": "Solutions in this request: {count}"},
  "room.pult.v2.oracle.readingHint": {"ru": "Можно вернуться к работам, пока Оракул читает решения.", "en": "You can return to the work while the Oracle reads the solutions."},
  "room.pult.v2.oracle.basedOn": {"ru": "Сводка по работам: {count}", "en": "Summary based on {count} submissions"},
  "room.pult.v2.oracle.requestedAt": {"ru": "запрошена в {time}", "en": "requested at {time}"},
  "room.pult.v2.oracle.stale": {"ru": "После этого сдали ещё {count}", "en": "{count} more submissions since then"},
  "room.pult.v2.oracle.noSubmissions": {"ru": "Пока нет сданных решений", "en": "No submitted solutions yet"},
  "room.pult.v2.oracle.noSubmissionsHint": {"ru": "Сводка появится после сдачи решений и вашего запроса к Оракулу.", "en": "Once students submit their solutions, ask the Oracle for a summary."},
  "room.pult.v2.oracle.noSummary": {"ru": "Сводки пока нет", "en": "No summary yet"},
  "room.pult.v2.oracle.fewSubmissions": {"ru": "Решений пока мало. Оракул может подготовить сводку, но общая картина станет яснее после новых сдач.", "en": "There are only a few solutions so far. The Oracle can summarize them, but more submissions will give a clearer picture."},
  "room.pult.v2.oracle.emptyHint": {"ru": "Попросите Оракула найти общие подходы, типичные ошибки и примеры для разбора.", "en": "Ask the Oracle to identify common approaches, typical mistakes, and examples to discuss."},
  "room.pult.v2.oracle.private": {"ru": "Сводка видна только преподавателю", "en": "Only the teacher can see this summary"},
  "room.pult.v2.oracle.anonymous": {"ru": "Имена на проекторе скрыты", "en": "Names are hidden on the projector"},
  "room.pult.v2.oracle.stop": {"ru": "Остановить Оракула", "en": "Stop the Oracle"},
  "room.pult.v2.oracle.refresh": {"ru": "Обновить сводку", "en": "Refresh summary"},
  "room.pult.v2.oracle.ask": {"ru": "Подготовить сводку", "en": "Prepare summary"},
  "room.pult.v2.oracle.retry": {"ru": "Попробовать снова", "en": "Try again"},

  /*
   * Вопрос о классе — вторая половина вкладки: лента «вопрос → ответ» и панель
   * ввода под ней. Ключи стоят отдельным блоком, потому что это отдельный
   * разговор: всё, что выше, — про сводку по сданным решениям.
   *
   * `q*` — тексты, которые УЕЗЖАЮТ МОДЕЛИ, а не рисуются на кнопке: чип
   * «Кто застрял» отправляет целое предложение, иначе модель отвечает на два
   * слова двумя словами.
   */
  "room.pult.v2.oracle.ask.title": {"ru": "Вопрос о классе", "en": "Ask about the class"},
  "room.pult.v2.oracle.ask.summaryTitle": {"ru": "Сводка по решениям", "en": "Summary of solutions"},
  "room.pult.v2.oracle.ask.placeholder": {"ru": "Спросить оракула о классе…", "en": "Ask the Oracle about the class…"},
  "room.pult.v2.oracle.ask.send": {"ru": "Спросить", "en": "Ask"},
  "room.pult.v2.oracle.ask.keys": {"ru": "Enter — отправить, Shift+Enter — перенос строки", "en": "Enter sends, Shift+Enter adds a line"},
  "room.pult.v2.oracle.ask.status": {"ru": "Статус класса", "en": "Class status"},
  "room.pult.v2.oracle.ask.stuck": {"ru": "Кто застрял", "en": "Who is stuck"},
  "room.pult.v2.oracle.ask.mistakes": {"ru": "Типичные ошибки", "en": "Common mistakes"},
  "room.pult.v2.oracle.ask.review": {"ru": "Разбор решений", "en": "Review the solutions"},
  "room.pult.v2.oracle.ask.qReview": {"ru": "Разбери решения поимённо: что получилось, у кого типичная ошибка и чьё решение стоит показать классу.", "en": "Go through the solutions by name: what worked, whose mistake is the typical one, and whose solution is worth showing the class."},
  "room.pult.v2.oracle.ask.qStatus": {"ru": "Как идут дела у класса: кто уже сдал, кто ещё пишет, у кого падает запуск?", "en": "How is the class doing: who has submitted, who is still writing, whose run is failing?"},
  "room.pult.v2.oracle.ask.qStuck": {"ru": "Кто застрял и к кому стоит подойти в первую очередь?", "en": "Who is stuck, and who should I go to first?"},
  "room.pult.v2.oracle.ask.qMistakes": {"ru": "Какие ошибки повторяются чаще всего и что сказать о них классу?", "en": "Which mistakes repeat most often, and what should I tell the class about them?"},
  "room.pult.v2.oracle.ask.thinking": {"ru": "Оракул читает класс…", "en": "The Oracle is reading the class…"},
  "room.pult.v2.oracle.ask.question": {"ru": "Ваш вопрос", "en": "Your question"},
  "room.pult.v2.oracle.ask.answer": {"ru": "Ответ оракула", "en": "The Oracle's answer"},
  "room.pult.v2.oracle.ask.answerMeta": {"ru": "по состоянию на {time} · сдали {submitted} · пишут {drafts}", "en": "as of {time} · {submitted} submitted · {drafts} writing"},
  "room.pult.v2.oracle.ask.openWork": {"ru": "Открыть работу: {who}", "en": "Open this work: {who}"},
  "room.pult.v2.oracle.ask.empty": {"ru": "Спросите оракула о классе", "en": "Ask the Oracle about the class"},
  "room.pult.v2.oracle.ask.emptyHint": {"ru": "Он видит задание и все листы: сданные работы, черновики и запуски. Спрашивать можно всегда — хоть до того, как кто-нибудь написал первую строку.", "en": "It sees the task and every sheet: submitted work, drafts and runs. You can ask at any time — even before anybody has written a line."},
  "room.pult.v2.oracle.ask.history": {"ru": "Вопросы о классе", "en": "Questions about the class"},
  "room.pult.v2.oracle.ask.privacy": {"ru": "Видите только вы · модель видит имена учащихся", "en": "Only you see this · the model sees student names"},
  "room.pult.v2.oracle.ask.privacyAnon": {"ru": "Видите только вы · модель видит метки, а не имена", "en": "Only you see this · the model sees labels, not names"},

  "room.pult.v2.projection.title": {"ru": "На экране класса", "en": "On the class screen"},
  "room.pult.v2.projection.since": {"ru": "с {time} · {duration}", "en": "since {time} · {duration}"},
  "room.pult.v2.projection.neighbour": {"ru": "Показать похожую работу", "en": "Show similar work"},
  "room.pult.v2.projection.clear": {"ru": "Убрать с экрана", "en": "Clear class screen"},
  "room.council.adopt": {"ru": "В ячейку", "en": "Put in cell"},
  "room.council.adoptRun": {"ru": "В ячейку и запустить", "en": "Put in cell and run"},
  "room.council.adoptHint": {"ru": "Заменить текст ячейки этим кодом — одной правкой от вашего имени. Отменить можно в течение {p0} мин.", "en": "Replace the cell’s text with this code — one edit under your name. You can undo it for {p0} min."},
  "room.council.adoptRunHint": {"ru": "Заменить текст ячейки этим кодом и запустить её как обычную ячейку: переменные останутся для следующих ячеек.", "en": "Replace the cell’s text with this code and run it as an ordinary cell: its variables stay for the cells below."},
  "room.council.adopted": {"ru": "Код в ячейке", "en": "The code is in the cell"},
  "room.council.adoptedRun": {"ru": "Код в ячейке, запускается", "en": "The code is in the cell, running"},
  "room.council.adoptedLater": {"ru": "вывод увидят все, когда закроете консилиум", "en": "everyone sees the output once you close the council"},
  "room.council.adoptUndo": {"ru": "отменить", "en": "undo"},

  "room.pult.v2.title": {"ru": "Консилиум", "en": "Council"},
  "room.pult.v2.workTab": {"ru": "Работы", "en": "Work"},
  "room.pult.v2.queueTab": {"ru": "Очередь", "en": "Queue"},
  "room.pult.v2.oracleTab": {"ru": "Оракул о классе", "en": "Class Oracle"},
  "room.pult.v2.navigation": {"ru": "Разделы пульта", "en": "Console sections"},
  "room.pult.v2.pending": {"ru": "{count} ждут разрешения →", "en": "{count} awaiting approval →"},
  "room.pult.v2.queueEmpty": {"ru": "Очередь пуста", "en": "Queue is empty"},
  "room.pult.v2.submitted": {"ru": "сдано", "en": "submitted"},
  "room.pult.v2.moreFilters": {"ru": "Ещё", "en": "More"},
  "room.pult.v2.filterLabel": {"ru": "Фильтр работ", "en": "Filter work"},
  "room.pult.v2.noMatches": {"ru": "Нет подходящих работ", "en": "No matching work"},
  "room.pult.v2.changeFilter": {"ru": "Измените фильтр или поисковый запрос.", "en": "Change the filter or search."},
  "room.pult.v2.noAttempts": {"ru": "Работы появятся здесь", "en": "Work will appear here"},
  "room.pult.v2.noAttemptsHint": {"ru": "Участники могут писать свой код и сдавать решения.", "en": "Participants can write code and submit their work."},
  "room.pult.v2.nothingShown": {"ru": "На экране класса пока ничего", "en": "Nothing is shown to the class"},
  "room.pult.v2.keys": {"ru": "Клавиши", "en": "Keyboard shortcuts"},
  "room.pult.v2.review.draft": {"ru": "Черновик", "en": "Draft"},
  "room.pult.v2.review.pending": {"ru": "Не проверено", "en": "Not reviewed"},
  "room.pult.v2.review.correct": {"ru": "Верно", "en": "Correct"},
  "room.pult.v2.review.wrong": {"ru": "На доработку", "en": "Needs revision"},
  "room.pult.v2.execution.running": {"ru": "Выполняется", "en": "Running"},
  "room.pult.v2.execution.queued": {"ru": "В очереди", "en": "Queued"},
  "room.pult.v2.execution.error": {"ru": "Ошибка запуска", "en": "Execution error"},
  "room.pult.v2.execution.timedOut": {"ru": "Остановлен: дольше {duration}", "en": "Stopped: longer than {duration}"},
  "room.pult.v2.execution.request": {"ru": "Просит запуск", "en": "Run requested"},
  "room.pult.v2.execution.ok": {"ru": "Запуск выполнен", "en": "Execution completed"},
  "room.pult.v2.execution.none": {"ru": "Не запускали", "en": "Not run"},

  "room.pult.v3.sections.submitted": {"ru": "Сдали · {count}", "en": "Submitted · {count}"},
  "room.pult.v3.sections.writing": {"ru": "Пишут · {count}", "en": "Writing · {count}"},
  "room.pult.v3.review.waiting": {"ru": "Ждёт оценки", "en": "Awaiting review"},
  "room.pult.v3.runDone": {"ru": "Запуск выполнен · {duration} · {time}", "en": "Execution completed · {duration} · {time}"},
  "room.pult.v3.runDoneAt": {"ru": "Запуск выполнен · {time}", "en": "Execution completed · {time}"},
  "room.pult.v3.runFailed": {"ru": "Ошибка запуска · {duration} · {time}", "en": "Execution error · {duration} · {time}"},
  "room.pult.v3.runFailedAt": {"ru": "Ошибка запуска · {time}", "en": "Execution error · {time}"},
  "room.pult.v3.runRunning": {"ru": "Считает {duration}", "en": "Running {duration}"},
  "room.pult.v3.runStopped": {"ru": "Остановлен пределом {limit} · {time}", "en": "Stopped by the {limit} limit · {time}"},
  "room.pult.v3.runQueued": {"ru": "В очереди с {time}", "en": "Queued since {time}"},
  "room.pult.v3.ranAt": {"ru": "запущен в {time}", "en": "started at {time}"},
  "room.pult.v3.queueSince": {"ru": "ждёт с {time}", "en": "waiting since {time}"},
  "room.pult.v3.queueRunning": {"ru": "запущен в {time} · идёт {duration}", "en": "started at {time} · running for {duration}"},
  "room.pult.v3.codeAll": {"ru": {"one": "Показать весь код · {count} строка", "few": "Показать весь код · {count} строки", "many": "Показать весь код · {count} строк", "other": "Показать весь код · {count} строки"}, "en": {"one": "Show all code · {count} line", "other": "Show all code · {count} lines"}},
  "room.pult.v3.more": {"ru": "Ещё действия", "en": "More actions"},
  "room.pult.v3.place": {"ru": "{index} / {total}", "en": "{index} / {total}"},
  "room.pult.v3.backToList": {"ru": "Работы", "en": "Work"},
  "room.pult.v3.prevWork": {"ru": "Предыдущая работа", "en": "Previous work"},
  "room.pult.v3.nextWork": {"ru": "Следующая работа", "en": "Next work"},
  "room.pult.v3.openSearch": {"ru": "Найти по имени", "en": "Find by name"},
  "room.pult.v3.letters": {"ru": "Переписка с автором", "en": "Conversation with the author"},
  "room.pult.v3.exit": {"ru": "Вернуться в тетрадь", "en": "Back to the notebook"},
  "room.pult.v3.shortShow": {"ru": "Классу", "en": "Show"},
  "room.pult.v3.shortClear": {"ru": "Убрать", "en": "Clear"},
  "room.pult.v3.shortRun": {"ru": "Запуск", "en": "Run"},
  "room.pult.v3.shortCorrect": {"ru": "Верно", "en": "Correct"},
  "room.pult.v3.shortRevise": {"ru": "Правки", "en": "Revise"},

  /* Три вкладки списка и их чипы отбора — Paper 05d, артборды 11 и 12 (C). */
  "room.pult.v3.tabs.label": {"ru": "Какая стопка работ", "en": "Which pile of work"},
  "room.pult.v3.tabs.submitted": {"ru": "Сдали", "en": "Submitted"},
  "room.pult.v3.tabs.writing": {"ru": "Пишут", "en": "Writing"},
  "room.pult.v3.tabs.all": {"ru": "Все", "en": "All"},
  "room.pult.v3.tabs.new": {"ru": "Новые", "en": "New"},
  "room.pult.v3.tabs.ungraded": {"ru": "Без оценки", "en": "Ungraded"},
  "room.pult.v3.tabs.error": {"ru": "С ошибкой", "en": "With an error"},
  "room.pult.v3.tabs.unrun": {"ru": "Не запущены", "en": "Not run"},
  "room.pult.v3.tabs.silent": {"ru": "Молчат", "en": "Silent"},
  "room.pult.v3.tabs.failed": {"ru": "Упало", "en": "Failed"},
  "room.pult.v3.tabs.asking": {"ru": "Просят запуск", "en": "Run requested"},
  "room.pult.v3.tabs.empty": {"ru": "Здесь пока никого", "en": "Nobody here yet"},
  "room.pult.v3.tabs.emptyWriting": {"ru": "Все, кто начал, уже сдали.", "en": "Everyone who started has submitted."},
  "room.pult.v3.tabs.emptySubmitted": {"ru": "Ещё никто не сдал работу по этой ячейке.", "en": "Nobody has submitted work for this cell yet."},

  /* Строка состояния пишущего — вторая строчка строки списка (артборд 12, C). */
  "room.pult.v3.draft.silent": {
    "ru": {"one": "молчит {duration} · {count} строка", "few": "молчит {duration} · {count} строки", "many": "молчит {duration} · {count} строк", "other": "молчит {duration} · {count} строки"},
    "en": {"one": "silent {duration} · {count} line", "other": "silent {duration} · {count} lines"}
  },
  "room.pult.v3.draft.writing": {
    "ru": {"one": "пишет · {count} строка", "few": "пишет · {count} строки", "many": "пишет · {count} строк", "other": "пишет · {count} строки"},
    "en": {"one": "writing · {count} line", "other": "writing · {count} lines"}
  },
  "room.pult.v3.idle.hours": {"ru": "{count} ч", "en": "{count} h"},
  "room.pult.v3.idle.days": {"ru": "{count} дн", "en": "{count} d"},
  "room.pult.v3.draft.asking": {"ru": "просит запуск · ждёт {duration}", "en": "run requested · waiting {duration}"},
  "room.pult.v3.draft.failed": {"ru": "запуск упал", "en": "run failed"},
  "room.pult.v3.draft.failedNamed": {"ru": "запуск упал · {error}", "en": "run failed · {error}"},

  /* Шапка работы: кто · что с работой · где я в стопке (артборды 11 и 12, B). */
  "room.pult.v3.head.submitted": {"ru": "сдано в {time}", "en": "submitted at {time}"},
  "room.pult.v3.head.edited": {"ru": "пишет · правка {duration} назад", "en": "writing · edited {duration} ago"},
  "room.pult.v3.head.editedNow": {"ru": "пишет · правка только что", "en": "writing · just edited"},
  "room.pult.v3.head.state": {"ru": "Состояние работы", "en": "State of the work"},
  "room.pult.v3.head.pager": {"ru": "{index} из {total}", "en": "{index} of {total}"},
  "room.pult.v3.head.place": {"ru": "Место в списке", "en": "Place in the list"},

  /* Меню выбора ячейки (артборд 12, A) и подпись рядом с кнопкой. */
  "room.pult.v3.cells.headCount": {
    "ru": {"one": "{count} ячейка в консилиуме", "few": "{count} ячейки в консилиуме", "many": "{count} ячеек в консилиуме", "other": "{count} ячейки в консилиуме"},
    "en": {"one": "{count} council cell", "other": "{count} council cells"}
  },
  "room.pult.v3.cells.headSubmitted": {"ru": "сдали", "en": "submitted"},
  "room.pult.v3.cells.waiting": {
    "ru": {"one": "{count} ждёт оценки", "few": "{count} ждут оценки", "many": "{count} ждут оценки", "other": "{count} ждут оценки"},
    "en": {"one": "{count} awaiting review", "other": "{count} awaiting review"}
  },
  "room.pult.v3.cells.asking": {
    "ru": {"one": "{count} просит запуск", "few": "{count} просят запуск", "many": "{count} просят запуск", "other": "{count} просят запуск"},
    "en": {"one": "{count} run request", "other": "{count} run requests"}
  },
  "room.pult.v3.cells.queued": {"ru": "{count} в очереди", "en": "{count} queued"},
  "room.pult.v3.cells.closed": {"ru": "консилиум закрыт · только просмотр", "en": "council closed · review only"},
  "room.pult.v3.cells.clear": {"ru": "все сданные оценены", "en": "everything submitted is graded"},
  "room.pult.v3.cells.place": {"ru": "ячейка {index} из {total}", "en": "cell {index} of {total}"},
  "room.pult.v3.cells.othersWaiting": {
    "ru": {"one": "ещё в {count} ячейке ждут оценки", "few": "ещё в {count} ячейках ждут оценки", "many": "ещё в {count} ячейках ждут оценки", "other": "ещё в {count} ячейках ждут оценки"},
    "en": {"one": "{count} more cell awaits review", "other": "{count} more cells await review"}
  },
  "room.pult.v3.keys.cells": {"ru": "соседняя ячейка", "en": "neighbouring cell"},

  /* Пульт ждёт первый кадр стопки — заставка вместо «ячейка не в консилиуме». */
  "room.pult.v3.loading": {"ru": "Загружаем работы класса…", "en": "Loading the class’s work…"},

  "room.pult.v3.toPhone": {"ru": "На телефон", "en": "To phone"},
  "room.pult.v3.toPhoneHint": {"ru": "Ссылка на этот пульт с входом от вашего имени — открыть на телефоне", "en": "A link to this console that signs you in as yourself — open it on your phone"},
  "room.pult.v3.shareTitle": {"ru": "Пульт консилиума", "en": "Council console"},
  "room.pult.v3.shareDanger": {"ru": "За ссылкой — работы всего класса целиком: имена, черновики, ошибки и отметки. Не пересылайте её никому.", "en": "Behind this link is the whole class’s work: names, drafts, errors and marks. Do not forward it to anyone."},
  "room.pult.v3.queue.scopeBook": {"ru": "Очередь ядра этой тетради · код выполняется по одному", "en": "This notebook’s kernel queue · code executes one at a time"},
  "room.pult.v3.queue.countsBook": {"ru": "{running} выполняется · {queued} в очереди тетради", "en": "{running} running · {queued} in the notebook queue"},
  "room.pult.v3.queue.noQueuedBook": {"ru": "Очередь тетради пуста", "en": "The notebook queue is empty"},
  "room.pult.v3.queue.busyCell": {"ru": "Ядро занято ячейкой {index}", "en": "The kernel is busy with cell {index}"},
  "room.pult.v3.queue.busyCellPlain": {"ru": "Ядро занято ячейкой тетради", "en": "The kernel is busy with a cell of the notebook"},
  "room.pult.v3.queue.busyOther": {"ru": "Ядро занято попыткой из ячейки {index}", "en": "The kernel is busy with an attempt from cell {index}"},
  "room.pult.v3.queue.busyOtherPlain": {"ru": "Ядро занято попыткой из другой ячейки", "en": "The kernel is busy with an attempt from another cell"},
  "room.pult.v3.queue.holds": {"ru": "Пока это считается, очередь попыток стоит", "en": "While this runs, the attempt queue waits"},
  "room.pult.v3.queue.idleBook": {"ru": "Ядро этой тетради свободно", "en": "This notebook’s kernel is free"},
  "room.pult.v3.queue.stuck": {"ru": "Ядро не отвечает на прерывание", "en": "The kernel is not answering the interrupt"},
  "room.pult.v3.queue.stuckWhy": {"ru": "Два сигнала остановки ушли, а работа всё считается: Python ушёл в код, который сигнала не видит. Очередь тетради не двинется сама.", "en": "Two stop signals have gone out and the job is still running: Python is inside code that never sees them. The notebook queue will not move on its own."},
  "room.pult.v3.queue.restart": {"ru": "Перезапустить ядро тетради", "en": "Restart the notebook kernel"},
  "room.pult.v3.queue.restartCost": {"ru": "Переменные сбросятся у всех, кто работает в этой тетради, — и у вас.", "en": "Variables reset for everyone working in this notebook — including you."},
  "room.pult.v3.queue.openRow": {"ru": "Открыть работу · {name}", "en": "Open the work · {name}"},
  "room.pult.v3.queue.rowMenu": {"ru": "Что сделать с этим запуском", "en": "What to do with this run"},
  "room.pult.v3.queue.drop": {"ru": "Снять запуск с очереди", "en": "Take the run out of the queue"},
  "room.pult.v3.queue.dropRunning": {"ru": "Запуск уже считается — его прерывают кнопкой «Прервать»", "en": "The run is already going — the Interrupt button stops it"},
  "room.pult.v3.queue.waitingFor": {"ru": "ждёт {duration}", "en": "waiting {duration}"},
  "room.rules.cellLimit.title": {"ru": "Ячейка останавливается сама", "en": "A cell stops itself"},
  "room.rules.cellLimit.note": {"ru": "Через сколько секунд сервер прерывает выполнение ячейки. Пусто — никогда, и так по умолчанию. Ядро у тетради одно, а очередь к нему общая: бесконечный цикл в одной ячейке держит и остальные ячейки, и все попытки консилиума. Предел касается и ваших ячеек.", "en": "After how many seconds the server stops a running cell. Empty means never, and that is the default. A notebook has one kernel and one shared queue: an endless loop in a single cell holds up every other cell and every council attempt. The limit applies to your own cells too."},
  "room.rules.cellLimit.unit": {"ru": "с", "en": "s"},
  "room.rules.danger.title": {"ru": "Опасные команды", "en": "Dangerous commands"},
  "room.rules.danger.note": {"ru": "exit(), os._exit(), os.kill по самому ядру, !kill -9 -1, shutdown, rm -rf корня занятия, %reset и %xdel. В общей тетради одна такая строка роняет ядро или стирает переменные сразу у всех — по умолчанию они не исполняются, и правило касается ваших ячеек тоже. Выключайте, если ведёте курс по самому Python и показываете эти команды в работе. Это лежачий полицейский, а не песочница: знающий его обойдёт, и терминал комнаты он не закрывает. В попытке консилиума такие команды не исполняются в любом случае.", "en": "exit(), os._exit(), os.kill aimed at the kernel itself, !kill -9 -1, shutdown, rm -rf of the class folder, %reset and %xdel. In a shared notebook one such line drops the kernel or wipes everyone’s variables at once — by default they do not run, and the rule applies to your own cells too. Turn it off if you teach Python itself and demonstrate these commands. It is a speed bump, not a sandbox: anyone who knows how will get around it, and it does not close the room’s terminal. Inside a council attempt such commands never run either way."},
  "room.rules.danger.block": {"ru": "Не исполняются", "en": "Blocked"},
  "room.rules.danger.allow": {"ru": "Исполняются", "en": "Allowed"},
  "room.rules.lineNumbers.title": {"ru": "Номера строк в коде", "en": "Line numbers in code"},
  "room.rules.lineNumbers.note": {"ru": "Видны всем в комнате: на строку удобно сослаться вслух, а ошибка Python называет её номер — «line 7».", "en": "Everyone in the room sees them: a line is easy to name aloud, and a Python error names its number (“line 7”)."},
  "room.rules.lineNumbers.off": {"ru": "Скрыты", "en": "Hidden"},
  "room.rules.lineNumbers.on": {"ru": "Видны", "en": "Shown"},
  "room.pult.v3.rules.cellLimitOff": {"ru": "Обычные ячейки этой тетради сейчас без предела: один бесконечный запуск задержит всю очередь попыток. Предел ячейки включается в правилах комнаты.", "en": "Ordinary cells in this notebook have no limit right now: one endless run will hold the whole attempt queue. The cell limit lives in the room rules."},
  "room.pult.v3.rules.cellLimitOn": {"ru": "Обычная ячейка этой тетради останавливается сама через {duration} — по правилам комнаты.", "en": "An ordinary cell in this notebook stops itself after {duration} — by the room rules."},
  "room.pult.v2.rules.pauseWhyEveryone": {"ru": "Сколько студент ждёт после своего запуска, прежде чем встать в очередь снова. При «все по очереди» пауза — единственное, что мешает занять очередь повторными нажатиями после каждой правки. Вас она не касается.", "en": "How long a student waits after their own run before queueing again. With “everyone in turn” the pause is the only thing stopping the queue from filling with repeat presses after every edit. It does not apply to you."},
  "room.pult.v3.cells.open": {"ru": "Выбрать ячейку консилиума", "en": "Choose a council cell"},
  "room.pult.v3.cells.title": {"ru": "Ячейки консилиума", "en": "Council cells"},
  "room.pult.v3.cells.submitted": {"ru": "сдали {submitted} из {total}", "en": "{submitted} of {total} submitted"},
  "room.pult.v3.cells.running": {"ru": "идёт запуск", "en": "running"},
  "room.pult.v3.cells.onScreen": {"ru": "на экране", "en": "on screen"},
  "room.pult.v3.cells.review": {"ru": "просмотр", "en": "review only"},
  "room.pult.v3.keys.clear": {"ru": "убрать с экрана", "en": "take off the screen"},
  "room.pult.v3.keys.adoptRun": {"ru": "показанную работу — в ячейку и запустить", "en": "put the shown work in the cell and run it"},
  "room.pult.v3.letterToGroup": {"ru": "Вы · письмо группе", "en": "You · letter to a group"},
  "room.pult.v3.fullscreen": {"ru": "Браузер во весь экран — пульт откроется вкладкой в этом же окне. Выйдите из полноэкранного режима, и он станет отдельным окном.", "en": "The browser is full-screen, so the console opens as a tab in this same window. Leave full-screen mode and it becomes a window of its own."},

  "room.pult.codeLines": { "ru": "Всего строк: {count} · прокрутите код", "en": "{count} lines total · scroll code" },
  "room.pult.oracleError": { "ru": "Не удалось связаться с Оракулом. Попробуйте снова.", "en": "Could not reach the Oracle. Try again." },
  "room.pult.closeHelp": { "ru": "Закрыть справку", "en": "Close keyboard help" },
  "room.pult.groupReply": { "ru": "Письмо группе", "en": "Group reply" },
  "room.pult.online": { "ru": "в сети", "en": "online" },
  "room.pult.offline": { "ru": "не в сети", "en": "offline" },
  "room.pult.send": { "ru": "Отправить", "en": "Send" },
  "room.pult.replyScope": { "ru": "Личное письмо", "en": "Private reply" },
  "room.pult.closeSearch": { "ru": "Закрыть поиск", "en": "Close search" },
  "room.pult.running": { "ru": "Считает", "en": "Running" },
  "room.pult.queued": { "ru": "В очереди", "en": "Queued" },

  "room.ui.0": {
    "ru": "Вас удалили с занятия",
    "en": "You were removed from the class"
  },
  "room.ui.1": {
    "ru": "Преподаватель закрыл вход в эту комнату до",
    "en": "The teacher has blocked access to this room until"
  },
  "room.ui.2": {
    "ru": ". После этого ограничение перестанет действовать.",
    "en": ". The restriction will expire after that."
  },
  "room.ui.3": {
    "ru": "Преподаватель может снять ограничение раньше. Обратитесь к нему, если это произошло по ошибке.",
    "en": "The teacher can lift the restriction sooner. Contact them if you think this was a mistake."
  },
  "room.ui.5": {
    "ru": "Настройка сервера:",
    "en": "Server setting:"
  },
  "room.ui.6": {
    "ru": "как на сервере",
    "en": "server default"
  },
  "room.ui.7": {
    "ru": "Оракул о решениях",
    "en": "Oracle review of solutions"
  },
  "room.ui.8": {
    "ru": "Оракул о",
    "en": "Oracle review of"
  },
  "room.ui.9": {
    "ru": "решении",
    "en": "solution"
  },
  "room.ui.10": {
    "ru": "решениях",
    "en": "solutions"
  },
  "room.ui.11": {
    "ru": "· сдано на момент запроса:",
    "en": "· submitted when requested:"
  },
  "room.ui.12": {
    "ru": "Готовит сводку…",
    "en": "Preparing a summary…"
  },
  "room.ui.13": {
    "ru": "Стоп",
    "en": "Stop"
  },
  "room.ui.14": {
    "ru": "с тех пор",
    "en": "since then"
  },
  "room.ui.15": {
    "ru": "сдал",
    "en": "submitted"
  },
  "room.ui.16": {
    "ru": "сдали",
    "en": "submitted"
  },
  "room.ui.17": {
    "ru": "ещё",
    "en": "more"
  },
  "room.ui.18": {
    "ru": "Обновить · 1 вопрос",
    "en": "Refresh · 1 question"
  },
  "room.ui.19": {
    "ru": "Спросить · 1 вопрос",
    "en": "Ask · 1 question"
  },
  "room.ui.20": {
    "ru": "Пока никто не сдал решение.",
    "en": "No solutions submitted yet."
  },
  "room.ui.21": {
    "ru": "Оракул предложит разбор решений и примеры для показа. Провайдеру ИИ передаются задание, контекст, решения и — если это разрешено на Colloq — имена учащихся.",
    "en": "The oracle will suggest a review of solutions and examples to show. The AI provider receives the task, the context, the solutions and — if this Colloq allows it — student names."
  },
  "room.ui.22": {
    "ru": "Имена учащихся уезжают провайдеру, если это разрешено на Colloq. Проверьте выводы оракула.",
    "en": "Student names go to the provider when this Colloq allows it. Check the oracle’s conclusions."
  },
  "room.ui.23": {
    "ru": "Что верно",
    "en": "What is correct"
  },
  "room.ui.24": {
    "ru": "Типичная ошибка",
    "en": "Common mistake"
  },
  "room.ui.25": {
    "ru": "Что показать",
    "en": "What to show"
  },
  "room.ui.26": {
    "ru": "Ответ ·",
    "en": "Reply ·"
  },
  "room.ui.27": {
    "ru": "Напишите ответ…",
    "en": "Write a reply…"
  },
  "room.ui.28": {
    "ru": "Отправить",
    "en": "Send"
  },
  "room.ui.29": {
    "ru": "Отмена",
    "en": "Cancel"
  },
  "room.ui.30": {
    "ru": "Черновик оракула. Проверьте перед отправкой от своего имени.",
    "en": "Oracle draft. Review before sending under your name."
  },
  "room.ui.31": {
    "ru": "Ответ получат адресаты · Ctrl/⌘+Enter — отправить",
    "en": "Recipients will receive your reply · Ctrl/⌘+Enter to send"
  },
  "room.ui.34": {
    "ru": "Консилиум",
    "en": "Council"
  },
  "room.ui.35": {
    "ru": "Консилиум закрыт. Попытки доступны для просмотра.",
    "en": "Council is closed. Attempts are available to view."
  },
  "room.ui.36": {
    "ru": "Вид",
    "en": "View"
  },
  "room.ui.37": {
    "ru": "Стопка",
    "en": "Stack"
  },
  "room.ui.38": {
    "ru": "Сводка",
    "en": "Summary"
  },
  "room.ui.39": {
    "ru": "Запросы на запуск ·",
    "en": "Run requests ·"
  },
  "room.ui.40": {
    "ru": "Выберите запрос",
    "en": "Select a request"
  },
  "room.ui.41": {
    "ru": " · черновик",
    "en": " · draft"
  },
  "room.ui.42": {
    "ru": "Первый запрос",
    "en": "First request"
  },
  "room.ui.43": {
    "ru": "ещё никто не сдал —",
    "en": "no submissions yet —"
  },
  "room.ui.44": {
    "ru": "пишет",
    "en": "writing"
  },
  "room.ui.45": {
    "ru": "черновики",
    "en": "drafts"
  },
  "room.ui.46": {
    "ru": "Попыток пока нет. Студенты могут написать свои решения.",
    "en": "No attempts yet. Students can write their solutions."
  },
  "room.ui.47": {
    "ru": "попыток не было",
    "en": "no attempts"
  },
  "room.ui.48": {
    "ru": "Предыдущая попытка",
    "en": "Previous attempt"
  },
  "room.ui.49": {
    "ru": "← предыдущая · Shift+← группа",
    "en": "← previous · Shift+← group"
  },
  "room.ui.50": {
    "ru": "сдано",
    "en": "submitted"
  },
  "room.ui.51": {
    "ru": "пишет ·",
    "en": "writing ·"
  },
  "room.ui.52": {
    "ru": "на экране",
    "en": "on screen"
  },
  "room.ui.53": {
    "ru": "так же ещё",
    "en": "same answer from"
  },
  "room.ui.54": {
    "ru": "группа",
    "en": "group"
  },
  "room.ui.55": {
    "ru": "из",
    "en": "of"
  },
  "room.ui.56": {
    "ru": "Следующая попытка",
    "en": "Next attempt"
  },
  "room.ui.57": {
    "ru": "→ следующая · Shift+→ группа",
    "en": "→ next · Shift+→ group"
  },
  "room.ui.58": {
    "ru": "пустой лист",
    "en": "blank page"
  },
  "room.ui.59": {
    "ru": "В очереди",
    "en": "Queued"
  },
  "room.ui.60": {
    "ru": "Выполняется",
    "en": "Running"
  },
  "room.ui.61": {
    "ru": "запускал преподаватель",
    "en": "run by the teacher"
  },
  "room.ui.62": {
    "ru": "запускал автор",
    "en": "run by the author"
  },
  "room.ui.63": {
    "ru": "Загружается результат…",
    "en": "Loading result…"
  },
  "room.ui.64": {
    "ru": "Результат не загружен.",
    "en": "Result not loaded."
  },
  "room.ui.65": {
    "ru": "Просит запустить ·",
    "en": "Requesting a run ·"
  },
  "room.ui.66": {
    "ru": "Отправляю…",
    "en": "Sending…"
  },
  "room.ui.67": {
    "ru": "Разрешить запуск",
    "en": "Allow run"
  },
  "room.ui.68": {
    "ru": "Отклонить",
    "en": "Decline"
  },
  "room.ui.69": {
    "ru": "Запрос на запуск отклонён",
    "en": "Run request declined"
  },
  "room.ui.70": {
    "ru": "· всей группе",
    "en": "· to the whole group"
  },
  "room.ui.71": {
    "ru": "Показать снова",
    "en": "Show again"
  },
  "room.ui.72": {
    "ru": "Показать классу",
    "en": "Show to class"
  },
  "room.ui.73": {
    "ru": "Запустить",
    "en": "Run"
  },
  "room.ui.74": {
    "ru": "Ответить",
    "en": "Reply"
  },
  "room.ui.75": {
    "ru": "Ответить всем",
    "en": "Reply to all"
  },
  "room.ui.76": {
    "ru": "Верно",
    "en": "Correct"
  },
  "room.ui.77": {
    "ru": "Неверно",
    "en": "Incorrect"
  },
  "room.ui.78": {
    "ru": "Удалить с занятия",
    "en": "Remove from class"
  },
  "room.ui.79": {
    "ru": "← → попытка · Shift+← → группа · Enter — показать классу · когда фокус в стопке",
    "en": "← → attempt · Shift+← → group · Enter to show to class · when the stack has focus"
  },
  "room.ui.86": {
    "ru": "Решение не подтвердилось. Проверьте связь и попробуйте ещё раз.",
    "en": "The decision was not confirmed. Check your connection and try again."
  },
  "room.ui.87": {
    "ru": "— ячейка {p0}",
    "en": "— cell {p0}"
  },
  "room.ui.90": {
    "ru": "Группы решений",
    "en": "Solution groups"
  },
  "room.ui.91": {
    "ru": {
      "one": "{count} ещё пишет",
      "few": "{count} ещё пишут",
      "many": "{count} ещё пишут",
      "other": "{count} ещё пишут"
    },
    "en": {
      "one": "{count} still writing",
      "other": "{count} still writing"
    }
  },
  "room.ui.92": {
    "ru": "человек",
    "en": "people"
  },
  "room.ui.93": {
    "ru": "человека",
    "en": "people"
  },
  "room.ui.94": {
    "ru": "попыток пока нет",
    "en": "no attempts yet"
  },
  "room.ui.95": {
    "ru": "так же",
    "en": "same answer"
  },
  "room.ui.96": {
    "ru": "На экране · показать снова",
    "en": "On screen · show again"
  },
  "room.ui.97": {
    "ru": "Открыть попытку",
    "en": "Open attempt"
  },
  "room.ui.98": {
    "ru": "Малые группы",
    "en": "Small groups"
  },
  "room.ui.99": {
    "ru": "группы",
    "en": "groups"
  },
  "room.ui.100": {
    "ru": "групп",
    "en": "groups"
  },
  "room.ui.104": {
    "ru": "Правка не сохранена. Файл открыт только для чтения",
    "en": "Edit not saved. This file is read-only"
  },
  "room.ui.105": {
    "ru": "сохранено ·",
    "en": "saved ·"
  },
  "room.ui.106": {
    "ru": "здесь",
    "en": "here"
  },
  "room.ui.107": {
    "ru": "Открываю",
    "en": "Opening"
  },
  "room.ui.120": {
    "ru": "лиса, кит, динозавр…",
    "en": "fox, whale, dinosaur…"
  },
  "room.ui.121": {
    "ru": "Поиск меток",
    "en": "Search marks"
  },
  "room.ui.122": {
    "ru": "Случайная метка",
    "en": "Surprise me"
  },
  "room.ui.123": {
    "ru": "Ваша метка",
    "en": "Your mark"
  },
  "room.ui.127": {
    "ru": "Такой метки нет. Попробуйте «сова» или выберите случайную.",
    "en": "No mark by that name. Try \"owl\", or take a surprise."
  },
  "room.ui.128": {
    "ru": "серые метки уже заняты участниками комнаты",
    "en": "greyed out means someone in the room already has it"
  },
  "room.ui.132": {
    "ru": "Открыть пульт на планшете",
    "en": "Open console on a tablet"
  },
  "room.ui.133": {
    "ru": "Пульт",
    "en": "Console"
  },
  "room.ui.134": {
    "ru": "Пульт на планшете",
    "en": "Console on a tablet"
  },
  "room.ui.135": {
    "ru": "Откройте ссылку на своём планшете для входа от вашего имени. Она действует",
    "en": "Open this link on your tablet to sign in as yourself. It is valid for"
  },
  "room.ui.136": {
    "ru": "минут и работает один раз. Не отправляйте её другим людям.",
    "en": "minutes and can only be used once. Do not share it with others."
  },
  "room.ui.137": {
    "ru": "Поделиться",
    "en": "Share"
  },
  "room.ui.138": {
    "ru": "Скопировано",
    "en": "Copied"
  },
  "room.ui.139": {
    "ru": "Скопировать",
    "en": "Copy"
  },
  "room.ui.140": {
    "ru": "Обновить",
    "en": "Refresh"
  },
  "room.ui.141": {
    "ru": "Закрыть",
    "en": "Close"
  },
  "room.ui.142": {
    "ru": "Не удалось создать ссылку.",
    "en": "Could not create the link."
  },
  "room.ui.143": {
    "ru": "Не удалось скопировать ссылку. Выделите её и скопируйте вручную.",
    "en": "Could not copy the link. Select it and copy it manually."
  },
  "room.ui.144": {
    "ru": "Пульт лекции",
    "en": "Lecture console"
  },
  "room.ui.145": {
    "ru": "Это занятие удалено",
    "en": "This class was deleted"
  },
  "room.ui.146": {
    "ru": "Файлы, история и чернила лекции удалены.",
    "en": "The files, history and lecture ink were deleted."
  },
  "room.ui.147": {
    "ru": "Пульт доступен преподавателю",
    "en": "The console is available to the teacher"
  },
  "room.ui.148": {
    "ru": "В комнату",
    "en": "Go to room"
  },
  "room.ui.149": {
    "ru": "Не удалось синхронизировать пульт",
    "en": "Could not sync the console"
  },
  "room.ui.150": {
    "ru": "Перезагрузка вкладки не удаляет страницу и чернила лекции на сервере.",
    "en": "Reloading the tab will not delete the lecture page or ink on the server."
  },
  "room.ui.151": {
    "ru": "Перезагрузить",
    "en": "Reload"
  },
  "room.ui.152": {
    "ru": "Страница лекции",
    "en": "Lecture page"
  },
  "room.ui.153": {
    "ru": "Яркость листа",
    "en": "Page brightness"
  },
  "room.ui.156": {
    "ru": "Выбрать страницу",
    "en": "Choose page"
  },
  "room.ui.158": {
    "ru": "Л{p0}",
    "en": "S{p0}"
  },
  "room.ui.159": {
    "ru": "лист",
    "en": "sheet"
  },
  "room.ui.160": {
    "ru": "подготовка",
    "en": "preparation"
  },
  "room.ui.161": {
    "ru": "Перо",
    "en": "Pen"
  },
  "room.ui.162": {
    "ru": "Маркер",
    "en": "Highlighter"
  },
  "room.ui.164": {
    "ru": "Ластик",
    "en": "Eraser"
  },
  "room.ui.165": {
    "ru": "Указка",
    "en": "Pointer"
  },
  "room.ui.166": {
    "ru": "Отменить последний штрих",
    "en": "Undo last stroke"
  },
  "room.ui.167": {
    "ru": "Слайд",
    "en": "Slide"
  },
  "room.ui.168": {
    "ru": "Лист",
    "en": "Sheet"
  },
  "room.ui.169": {
    "ru": "Вести",
    "en": "Present"
  },
  "room.ui.170": {
    "ru": "Вернуть",
    "en": "Restore"
  },
  "room.ui.171": {
    "ru": "Скрыть",
    "en": "Hide"
  },
  "room.ui.172": {
    "ru": "Взять пульт",
    "en": "Take control"
  },
  "room.ui.173": {
    "ru": "Заметки",
    "en": "Notes"
  },
  "room.ui.174": {
    "ru": "Предыдущая страница",
    "en": "Previous page"
  },
  "room.ui.175": {
    "ru": "Следующая страница",
    "en": "Next page"
  },
  "room.ui.176": {
    "ru": "К слайду",
    "en": "To slide"
  },
  "room.ui.177": {
    "ru": "Вперёд",
    "en": "Next"
  },
  "room.ui.178": {
    "ru": "Ведёт",
    "en": "Presenting"
  },
  "room.ui.180": {
    "ru": "Линия",
    "en": "Line"
  },
  "room.ui.182": {
    "ru": "Точка",
    "en": "Dot"
  },
  "room.ui.183": {
    "ru": "показывать",
    "en": "point"
  },
  "room.ui.184": {
    "ru": "Цвет пера",
    "en": "Pen color"
  },
  "room.ui.186": {
    "ru": "Толщина",
    "en": "Width"
  },
  "room.ui.188": {
    "ru": "Проекция затемнена",
    "en": "Projection dimmed"
  },
  "room.ui.189": {
    "ru": "Нажмите, чтобы вернуть",
    "en": "Tap to restore"
  },
  "room.ui.190": {
    "ru": "Не удалось открыть документ",
    "en": "Could not open document"
  },
  "room.ui.191": {
    "ru": "Попробовать снова",
    "en": "Try again"
  },
  "room.ui.192": {
    "ru": "Сменить документ",
    "en": "Change document"
  },
  "room.ui.193": {
    "ru": "Во весь экран",
    "en": "Fullscreen"
  },
  "room.ui.194": {
    "ru": "заметки",
    "en": "notes"
  },
  "room.ui.195": {
    "ru": "Что сказать на этой странице…",
    "en": "What to say on this page…"
  },
  "room.ui.196": {
    "ru": "Заметки загружаются",
    "en": "Loading notes"
  },
  "room.ui.197": {
    "ru": "дальше",
    "en": "next"
  },
  "room.ui.198": {
    "ru": "В комнате нет PDF для лекции. Загрузите файл с компьютера.",
    "en": "No lecture PDF in this room. Upload a file from your computer."
  },
  "room.ui.199": {
    "ru": "идёт сейчас",
    "en": "presenting now"
  },
  "room.ui.200": {
    "ru": "Выберите документ",
    "en": "Choose document"
  },
  "room.ui.201": {
    "ru": "Левая рука",
    "en": "Left hand"
  },
  "room.ui.202": {
    "ru": "вкл",
    "en": "on"
  },
  "room.ui.203": {
    "ru": "выкл",
    "en": "off"
  },
  "room.ui.204": {
    "ru": "Выйти из полного экрана",
    "en": "Exit fullscreen"
  },
  "room.ui.205": {
    "ru": "Яркость листа меняется под номером страницы.",
    "en": "Adjust page brightness below the page number."
  },
  "room.ui.206": {
    "ru": "Страницы",
    "en": "Pages"
  },
  "room.ui.207": {
    "ru": "Новый лист",
    "en": "New sheet"
  },
  "room.ui.208": {
    "ru": "Взять пульт у",
    "en": "Take control from"
  },
  "room.ui.209": {
    "ru": "? Управление проекцией перейдёт к вам. Страница и чернила сохранятся.",
    "en": "? You will control the projection. The page and ink will be preserved."
  },
  "room.ui.210": {
    "ru": "Начать лекцию по",
    "en": "Start a lecture using"
  },
  "room.ui.211": {
    "ru": "? Чернила текущей лекции сотрутся. Новый документ откроется с первой страницы, таймер начнёт отсчёт заново.",
    "en": "? Current lecture ink will be erased. The new document will open on page one and the timer will restart."
  },
  "room.ui.212": {
    "ru": "Начать заново",
    "en": "Start over"
  },
  "room.ui.213": {
    "ru": "Документ",
    "en": "Document"
  },
  "room.ui.214": {
    "ru": "лекция идёт",
    "en": "lecture in progress"
  },
  "room.ui.215": {
    "ru": "Рисовать пальцем",
    "en": "Draw with your finger"
  },
  "room.ui.218": {
    "ru": "листов:",
    "en": "sheets:"
  },
  "room.ui.219": {
    "ru": "Сменить документ…",
    "en": "Change document…"
  },
  "room.ui.220": {
    "ru": "Стереть чернила с этой страницы?",
    "en": "Erase ink on this page?"
  },
  "room.ui.221": {
    "ru": "Стереть",
    "en": "Erase"
  },
  "room.ui.222": {
    "ru": "Стереть чернила",
    "en": "Erase ink"
  },
  "room.ui.223": {
    "ru": "Автоблокировка экрана",
    "en": "Screen auto-lock"
  },
  "room.ui.224": {
    "ru": "Пульт удерживает экран включённым, пока вкладка видна.",
    "en": "The console keeps the screen on while the tab is visible."
  },
  "room.ui.225": {
    "ru": "Не удалось отключить автоблокировку.",
    "en": "Could not disable auto-lock."
  },
  "room.ui.226": {
    "ru": "Браузер не поддерживает отключение автоблокировки.",
    "en": "This browser cannot disable auto-lock."
  },
  "room.ui.227": {
    "ru": "Защита от случайного выхода",
    "en": "Prevent accidental exit"
  },
  "room.ui.228": {
    "ru": "Закончить лекцию? Проекция погаснет, чернила сотрутся.",
    "en": "End the lecture? The projection will turn off and ink will be erased."
  },
  "room.ui.229": {
    "ru": "Заметки останутся.",
    "en": "Notes will be preserved."
  },
  "room.ui.230": {
    "ru": "Закончить",
    "en": "End"
  },
  "room.ui.231": {
    "ru": "Закончить лекцию",
    "en": "End lecture"
  },
  "room.ui.232": {
    "ru": "Закончить подготовку",
    "en": "End preparation"
  },
  "room.ui.236": {
    "ru": "Очень тонкое",
    "en": "Extra fine"
  },
  "room.ui.237": {
    "ru": "Тонкое",
    "en": "Fine"
  },
  "room.ui.238": {
    "ru": "Среднее",
    "en": "Medium"
  },
  "room.ui.239": {
    "ru": "Толстое",
    "en": "Thick"
  },
  "room.ui.240": {
    "ru": "Очень толстое",
    "en": "Extra thick"
  },
  "room.ui.241": {
    "ru": "Нет связи. Не удалось отменить штрих.",
    "en": "Offline. Could not undo the stroke."
  },
  "room.ui.242": {
    "ru": "Нет связи. Не удалось стереть чернила.",
    "en": "Offline. Could not erase ink."
  },
  "room.ui.243": {
    "ru": "Страница очищена",
    "en": "Page cleared"
  },
  "room.ui.244": {
    "ru": "Рисование пальцем выключено: используется перо.",
    "en": "Finger drawing is off: pen in use."
  },
  "room.ui.245": {
    "ru": "Полный свет",
    "en": "Full light"
  },
  "room.ui.246": {
    "ru": "Свет зала",
    "en": "Room light"
  },
  "room.ui.247": {
    "ru": "Ночь",
    "en": "Night"
  },
  "room.ui.250": {
    "ru": "Настройки → Экран и яркость → Автоблокировка → Никогда.",
    "en": "Settings → Display & Brightness → Auto-Lock → Never."
  },
  "room.ui.251": {
    "ru": "На iPad включите «Гид-доступ» в настройках универсального доступа и запустите его для браузера.",
    "en": "On iPad, enable Guided Access in Accessibility settings and start it for the browser."
  },
  "room.ui.252": {
    "ru": "Нет связи. Команда отправится после подключения.",
    "en": "Offline. The command will be sent when connected."
  },
  "room.ui.253": {
    "ru": "Лекция закончена",
    "en": "Lecture ended"
  },
  "room.ui.254": {
    "ru": "Экран может погаснуть — см. «Ещё»",
    "en": "The screen may lock — see “More”"
  },
  "room.ui.255": {
    "ru": "Нет связи. Не удалось закончить лекцию.",
    "en": "Offline. Could not end the lecture."
  },
  "room.ui.273": {
    "ru": "Лист для рисования",
    "en": "Drawing sheet"
  },
  "room.ui.274": {
    "ru": "Нет связи. Не удалось стереть штрих.",
    "en": "Offline. Could not erase the stroke."
  },
  "room.ui.276": {
    "ru": "пауза",
    "en": "paused"
  },
  "room.ui.277": {
    "ru": "Выйти из проекции — Escape",
    "en": "Exit projection — Escape"
  },
  "room.ui.278": {
    "ru": "Выйти из проекции",
    "en": "Exit projection"
  },
  "room.ui.279": {
    "ru": "← → листать · ",
    "en": "← → turn pages · "
  },
  "room.ui.280": {
    "ru": "щелчок или F — во весь экран",
    "en": "click or F for fullscreen"
  },
  // The projection's first Escape (SessionScreen): a second one within 1.5 s closes it.
  "room.lecture.escapeAgain": {
    "ru": "Esc ещё раз — закрыть проекцию",
    "en": "Esc again to close the projection"
  },
  // The cross on a running lecture's tab (SessionScreen · closeTab, TabStrip · closeTitle).
  "room.lecture.closeAsk.tab": {
    "ru": "Закончить лекцию и закрыть документ",
    "en": "End the lecture and close the document"
  },
  "room.lecture.closeAsk.title": {
    "ru": "Закончить лекцию?",
    "en": "End the lecture?"
  },
  "room.lecture.closeAsk.text": {
    "ru": "Проекция погаснет, пометки на всех страницах сотрутся без возврата, документ уйдёт с общего экрана у всех.",
    "en": "The projection turns off, the ink on every page is erased for good, and the document leaves the shared screen for everyone."
  },
  "room.lecture.closeAsk.other": {
    "ru": "Лекцию ведёт {name}. Проекция погаснет, пометки на всех страницах сотрутся без возврата, документ уйдёт с общего экрана у всех.",
    "en": "{name} is presenting. The projection turns off, the ink on every page is erased for good, and the document leaves the shared screen for everyone."
  },
  "room.lecture.closeAsk.offline": {
    "ru": "Нет связи с сервером. Закончить лекцию можно будет после подключения.",
    "en": "No connection to the server. You can end the lecture once it is back."
  },
  "room.lecture.closeAsk.yes": {
    "ru": "Закончить и закрыть",
    "en": "End and close"
  },
  "room.lecture.closeAsk.no": {
    "ru": "Отмена",
    "en": "Cancel"
  },
  "room.ui.282": {
    "ru": "Указка — ведите пальцем или пером",
    "en": "Pointer — move your finger or pen"
  },
  "room.ui.283": {
    "ru": "Листать страницы пальцем",
    "en": "Turn pages with your finger"
  },
  "room.ui.284": {
    "ru": "Рука",
    "en": "Hand"
  },
  "room.ui.285": {
    "ru": "Убрать последний штрих — Z",
    "en": "Undo last stroke — Z"
  },
  "room.ui.286": {
    "ru": "Отменить",
    "en": "Undo"
  },
  "room.ui.287": {
    "ru": "Стереть чернила с этой страницы — E",
    "en": "Erase ink on this page — E"
  },
  "room.ui.288": {
    "ru": "Стереть всё?",
    "en": "Erase all?"
  },
  "room.ui.290": {
    "ru": "Скрыть от зала: проектор и экраны студентов — B или «.». У вас страница останется",
    "en": "Hide from the audience: the projector and students’ screens — B or “.”. Your page stays visible"
  },
  "room.ui.291": {
    "ru": "Пауза",
    "en": "Pause"
  },
  "room.ui.293": {
    "ru": "Закончить лекцию: проекция погаснет, чернила сотрутся",
    "en": "End lecture: projection turns off and ink is erased"
  },
  "room.ui.294": {
    "ru": "Закончить лекцию?",
    "en": "End lecture?"
  },
  "room.ui.295": {
    "ru": "Занятие закончено. Управлять лекцией может преподаватель. Страница и чернила остаются доступны.",
    "en": "The class has ended. The teacher can control the lecture. The page and ink remain available."
  },
  "room.ui.296": {
    "ru": "чистый лист",
    "en": "blank sheet"
  },
  "room.ui.297": {
    "ru": "Лекцию ведёт",
    "en": "Lecture presented by"
  },
  "room.ui.298": {
    "ru": "Листать документ самостоятельно",
    "en": "Browse the document independently"
  },
  "room.ui.299": {
    "ru": "Читать самому",
    "en": "Read on my own"
  },
  "room.ui.300": {
    "ru": "Открыть проекцию во весь экран",
    "en": "Open projection in fullscreen"
  },
  "room.ui.301": {
    "ru": "На проектор",
    "en": "Project"
  },
  "room.ui.303": {
    "ru": "Не удалось открыть документ лекции.",
    "en": "Could not open the lecture document."
  },
  "room.ui.304": {
    "ru": "Нет связи. Не удалось изменить чернила.",
    "en": "Offline. Could not change ink."
  },
  "room.ui.307": {
    "ru": "У этой страницы есть заметка",
    "en": "This page has a note"
  },
  "room.ui.308": {
    "ru": "Идёт лекция",
    "en": "Lecture in progress"
  },
  "room.ui.309": {
    "ru": "Изменить размер текста заметок",
    "en": "Change note text size"
  },
  "room.ui.310": {
    "ru": "Переключить размер текста заметок",
    "en": "Switch note text size"
  },
  "room.ui.312": {
    "ru": "Ещё",
    "en": "More"
  },
  "room.ui.313": {
    "ru": "Ещё: во весь экран, левая рука, сменить документ, закончить",
    "en": "More: fullscreen, left hand, change document, end"
  },
  "room.ui.314": {
    "ru": "К листам заметок нет.",
    "en": "Sheets have no notes."
  },
  "room.ui.315": {
    "ru": "Заметок к этой странице нет.",
    "en": "No notes for this page."
  },
  "room.ui.316": {
    "ru": "осталось",
    "en": "remaining"
  },
  "room.ui.320": {
    "ru": "Перо, чёрное",
    "en": "Pen, black"
  },
  "room.ui.321": {
    "ru": "чёрный",
    "en": "black"
  },
  "room.ui.322": {
    "ru": "Перо, красное",
    "en": "Pen, red"
  },
  "room.ui.323": {
    "ru": "красный",
    "en": "red"
  },
  "room.ui.324": {
    "ru": "Перо, зелёное",
    "en": "Pen, green"
  },
  "room.ui.325": {
    "ru": "зелёный",
    "en": "green"
  },
  "room.ui.326": {
    "ru": "Перо, оранжевое",
    "en": "Pen, orange"
  },
  "room.ui.327": {
    "ru": "оранжевый",
    "en": "orange"
  },
  "room.ui.329": {
    "ru": "Вывод ячейки",
    "en": "Cell output"
  },
  "room.ui.330": {
    "ru": "Свернуть",
    "en": "Show less"
  },
  "room.ui.331": {
    "ru": "Показать больше",
    "en": "Show more"
  },
  "room.ui.333": {
    "ru": "Открыта для всех",
    "en": "Open to everyone"
  },
  "room.ui.334": {
    "ru": "Текст общей ячейки виден группе. Ответы студентов открываются отдельно.",
    "en": "The shared cell text is visible to the group. Student answers open separately."
  },
  "room.ui.335": {
    "ru": "Запуск студентам",
    "en": "Student runs"
  },
  "room.ui.336": {
    "ru": "Только преподаватель",
    "en": "Teacher only"
  },
  "room.ui.337": {
    "ru": "Студенты запускают сами",
    "en": "Students run independently"
  },
  "room.ui.338": {
    "ru": "По запросу преподавателю",
    "en": "Request teacher permission"
  },
  "room.ui.339": {
    "ru": "Настройка применяется в режиме «Консилиум».",
    "en": "This setting applies in Council mode."
  },
  "room.ui.340": {
    "ru": "Редактировать текстовую ячейку",
    "en": "Edit text cell"
  },
  "room.ui.341": {
    "ru": "Переместить ячейку вверх",
    "en": "Move cell up"
  },
  "room.ui.342": {
    "ru": "Переместить ячейку вниз",
    "en": "Move cell down"
  },
  "room.ui.344": {
    "ru": "Попросить оракула изменить ячейку",
    "en": "Ask the oracle to change this cell"
  },
  "room.ui.345": {
    "ru": "Очистить вывод ячейки",
    "en": "Clear cell output"
  },
  "room.ui.346": {
    "ru": "Удалить ячейку",
    "en": "Delete cell"
  },
  "room.ui.349": {
    "ru": "На экране",
    "en": "On screen"
  },
  "room.ui.350": {
    "ru": "преподаватель показал ваш вариант классу",
    "en": "the teacher showed your answer to the class"
  },
  "room.ui.352": {
    "ru": "· доступно преподавателю",
    "en": "· available to the teacher"
  },
  "room.ui.353": {
    "ru": "ваш черновик отправляется преподавателю",
    "en": "your draft is being sent to the teacher"
  },
  "room.ui.354": {
    "ru": "Ваша версия…",
    "en": "Your version…"
  },
  "room.ui.355": {
    "ru": "превышен лимит символов — сократите ответ",
    "en": "character limit exceeded — shorten your answer"
  },
  "room.ui.356": {
    "ru": "Сдать",
    "en": "Submit"
  },
  "room.ui.357": {
    "ru": "⌘⇧↵ — сдать",
    "en": "⌘⇧↵ to submit"
  },
  "room.ui.358": {
    "ru": "Изменить",
    "en": "Edit"
  },
  "room.ui.360": {
    "ru": "Отменяю…",
    "en": "Cancelling…"
  },
  "room.ui.364": {
    "ru": "Преподаватель не запустил. Можно нажать снова.",
    "en": "The teacher did not run it. You can press again."
  },
  "room.ui.366": {
    "ru": "Пусто — дважды щёлкните, чтобы написать.",
    "en": "Empty — double-click to write."
  },
  "room.ui.367": {
    "ru": "Пусто.",
    "en": "Empty."
  },
  "room.ui.368": {
    "ru": "Консилиум — ячейка",
    "en": "Council — cell"
  },
  "room.ui.369": {
    "ru": "Здесь появятся ответы студентов. Черновики обновляются после паузы в наборе.",
    "en": "Student answers will appear here. Drafts update after a pause in typing."
  },
  "room.ui.370": {
    "ru": "Консилиум закрыт",
    "en": "Council closed"
  },
  "room.ui.371": {
    "ru": "Свернуть черновик",
    "en": "Hide draft"
  },
  "room.ui.372": {
    "ru": "Показать черновик",
    "en": "Show draft"
  },
  "room.ui.1222": {
    "ru": "у каждого свой лист · ваш текст видит только преподаватель",
    "en": "everyone writes their own sheet · only the teacher sees your text"
  },
  "room.ui.1224": {
    "ru": "Сдано {p0} · ждёт разбора",
    "en": "Submitted {p0} · awaiting review"
  },
  "room.ui.1225": {
    "ru": "✓ Верно",
    "en": "✓ Correct"
  },
  "room.ui.1226": {
    "ru": "✗ Есть ошибка",
    "en": "✗ Has an error"
  },
  "room.ui.1227": {
    "ru": "Ваш вариант на экране",
    "en": "Your answer is on screen"
  },
  "room.ui.1228": {
    "ru": "Есть правки",
    "en": "Unsent edits"
  },
  "room.ui.1229": {
    "ru": "Сдать заново",
    "en": "Submit again"
  },
  "room.ui.1230": {
    "ru": "запускает преподаватель",
    "en": "the teacher runs this one"
  },
  "room.ui.1231": {
    "ru": "В этой ячейке запускает преподаватель. Сдать — кнопкой справа.",
    "en": "In this cell the teacher runs the code. To submit, use the button on the right."
  },
  "room.ui.1232": {
    "ru": "Восстановить",
    "en": "Restore"
  },
  "room.ui.1233": {
    "ru": "Вернуть исходную ячейку?",
    "en": "Restore the original cell?"
  },
  "room.ui.1234": {
    "ru": "Вернуть",
    "en": "Restore"
  },
  "room.ui.1235": {
    "ru": "Отмена",
    "en": "Cancel"
  },
  "room.ui.1236": {
    "ru": "В очереди · вы {p0}-й",
    "en": "In queue · you are number {p0}"
  },
  "room.ui.1238": {
    "ru": "отменить",
    "en": "cancel"
  },
  "room.ui.1239": {
    "ru": "Ответ преподавателя",
    "en": "Teacher’s reply"
  },
  "room.ui.1240": {
    "ru": "Вернуть заготовку преподавателя — то, с чего лист начинался",
    "en": "Restore the teacher’s stub — the text this sheet started from"
  },
  "room.ui.1241": {
    "ru": "сдано · текст закрыт для правки",
    "en": "submitted · the text is locked"
  },
  "room.ui.1242": {
    "ru": "сдано {p0} · разобрано {p1}",
    "en": "submitted {p0} · reviewed {p1}"
  },
  "room.ui.1243": {
    "ru": "сдано {p0} · разобрано",
    "en": "submitted {p0} · reviewed"
  },
  "room.ui.1244": {
    "ru": "сдано · отметки пока нет",
    "en": "submitted · no mark yet"
  },
  "room.ui.1245": {
    "ru": "текст изменён после разбора",
    "en": "the text changed after the review"
  },
  "room.ui.1246": {
    "ru": "текст изменён после сдачи",
    "en": "the text changed after submission"
  },
  "room.ui.1247": {
    "ru": "было:",
    "en": "was:"
  },
  "room.ui.1248": {
    "ru": "Исправить",
    "en": "Fix"
  },
  "room.ui.1249": {
    "ru": "— уже исходная",
    "en": "— already the original"
  },
  "room.ui.1250": {
    "ru": "Ваш текст будет заменён заготовкой, вывод очистится.",
    "en": "Your text will be replaced by the stub, and the output cleared."
  },
  "room.ui.1251": {
    "ru": "преподаватель",
    "en": "teacher"
  },
  "room.ui.1252": {
    "ru": "Сдано {p0}",
    "en": "Submitted {p0}"
  },
  "room.ui.1260": {
    "ru": "В очереди",
    "en": "In queue"
  },
  "room.ui.1261": {
    "ru": "подсказка",
    "en": "hint"
  },
  "room.ui.1262": {
    "ru": "Подсказка оракула",
    "en": "Ask the oracle"
  },
  "room.ui.1263": {
    "ru": "Оракул думает…",
    "en": "The oracle is thinking…"
  },
  "room.ui.1264": {
    "ru": "Спросить оракула, почему упал ваш запуск. Ответ увидите вы и преподаватель",
    "en": "Ask the oracle why your run failed. Only you and the teacher see the answer"
  },
  "room.ui.1265": {
    "ru": "· подсказка оракула, попросил студент",
    "en": "· oracle hint, asked by the student"
  },
  "room.ui.1266": {
    "ru": "В этой ячейке оракул только отвечает: менять её может преподаватель",
    "en": "In this cell the oracle only answers: the teacher changes it"
  },
  "room.ui.1267": {
    "ru": "Скопировать",
    "en": "Copy"
  },
  "room.ui.1268": {
    "ru": "Скопировано",
    "en": "Copied"
  },
  "room.ui.1900": {
    "ru": "Скопировать текст ячейки",
    "en": "Copy the cell text"
  },
  "room.ui.373": {
    "ru": "Что должна делать эта ячейка?",
    "en": "What should this cell do instead?"
  },
  "room.ui.374": {
    "ru": "Спрашиваем…",
    "en": "Asking…"
  },
  "room.ui.375": {
    "ru": "Попросить переписать",
    "en": "Ask for a rewrite"
  },
  "room.ui.376": {
    "ru": "Отмена",
    "en": "Cancel"
  },
  "room.ui.377": {
    "ru": "Вопрос и ответ видит вся комната.",
    "en": "The whole room sees the question and the answer."
  },
  "room.ui.378": {
    "ru": "Предложение оракула",
    "en": "Proposed by the oracle"
  },
  "room.ui.379": {
    "ru": "Ячейку изменили после запроса. Применение предложения заменит её текущий текст.",
    "en": "The cell changed after this request. Applying the suggestion will replace its current text."
  },
  "room.ui.380": {
    "ru": "Отклонить",
    "en": "Discard"
  },
  "room.ui.381": {
    "ru": "Всё равно применить",
    "en": "Apply anyway"
  },
  "room.ui.382": {
    "ru": "Принять",
    "en": "Accept"
  },
  "room.ui.383": {
    "ru": "Изменение обновит общую ячейку. Автором будете указаны вы.",
    "en": "Applying updates the shared cell and records you as the author."
  },
  "room.ui.384": {
    "ru": "Сохранённый вывод прошлого запуска. Ядро перезапустилось или ячейку восстановили.",
    "en": "Saved output from an earlier run. The kernel restarted or the cell was restored."
  },
  "room.ui.385": {
    "ru": "Ввод",
    "en": "Input"
  },
  "room.ui.386": {
    "ru": "Отправить",
    "en": "Send"
  },
  "room.ui.387": {
    "ru": "Ядро ждёт вашего ответа.",
    "en": "The kernel is waiting for your answer."
  },
  "room.ui.388": {
    "ru": "Занятие закончено — на ввод отвечает преподаватель.",
    "en": "The class has ended — the teacher provides input."
  },
  "room.ui.389": {
    "ru": "Ядро ждёт —",
    "en": "The kernel is waiting —"
  },
  "room.ui.390": {
    "ru": "отвечает запустивший эту ячейку",
    "en": "whoever started this cell"
  },
  "room.ui.391": {
    "ru": "или преподаватель.",
    "en": "or the teacher answers."
  },
  "room.ui.392": {
    "ru": "Ожидание",
    "en": "Waiting"
  },
  "room.ui.393": {
    "ru": "Выполняется",
    "en": "Running"
  },
  "room.ui.394": {
    "ru": "запустил",
    "en": "started by"
  },
  "room.ui.395": {
    "ru": "Прервать",
    "en": "Interrupt"
  },
  "room.ui.396": {
    "ru": "Ожидает в очереди на запуск",
    "en": "Waiting in the run queue"
  },
  "room.ui.397": {
    "ru": "в очереди",
    "en": "in queue"
  },
  "room.ui.398": {
    "ru": "В очереди",
    "en": "Queued"
  },
  "room.ui.399": {
    "ru": "от",
    "en": "by"
  },
  "room.ui.400": {
    "ru": "Исправить с ИИ",
    "en": "Fix with AI"
  },
  "room.ui.401": {
    "ru": "передаёт ошибку, эту ячейку и тетрадь",
    "en": "sends the traceback, this cell and the notebook"
  },
  "room.ui.407": {
    "ru": "Сдача не подтвердилась — проверьте связь и нажмите ещё раз.",
    "en": "Submission was not confirmed — check your connection and try again."
  },
  "room.ui.408": {
    "ru": "Ответ не пришёл — проверьте связь и нажмите ещё раз.",
    "en": "No reply received — check your connection and try again."
  },
  "room.ui.409": {
    "ru": "Сдать нельзя: в попытке {p0} знаков. Сократите ответ до указанного лимита.",
    "en": "Cannot submit: your attempt has {p0} characters. Shorten it to the indicated limit."
  },
  "room.ui.410": {
    "ru": "Для запуска нужно разрешение преподавателя. Нажмите «Попросить запуск».",
    "en": "Teacher permission is required to run. Click “Request run”."
  },
  "room.ui.411": {
    "ru": "Запускать ответы может только преподаватель. Сдайте решение, чтобы передать его на проверку.",
    "en": "Only the teacher can run answers. Submit your solution for review."
  },
  "room.ui.412": {
    "ru": "Ответ на запрос запуска не пришёл. Проверьте связь и попробуйте ещё раз.",
    "en": "No reply to the run request. Check your connection and try again."
  },
  "room.ui.414": {
    "ru": "Оракул недоступен.",
    "en": "Oracle unavailable."
  },
  "room.ui.415": {
    "ru": "Закрыта",
    "en": "Closed"
  },
  "room.ui.416": {
    "ru": "редактирует и запускает преподаватель",
    "en": "only the teacher can edit and run"
  },
  "room.ui.417": {
    "ru": "Открыта всем",
    "en": "Open to all"
  },
  "room.ui.418": {
    "ru": "все редактируют общую ячейку",
    "en": "everyone edits the shared cell"
  },
  "room.ui.419": {
    "ru": "у каждого свой ответ, доступный преподавателю",
    "en": "each student has an answer available to the teacher"
  },
  "room.ui.421": {
    "ru": "Запустил(а): {p0}",
    "en": "Ran by {p0}"
  },
  "room.ui.422": {
    "ru": "{p0} редактирует здесь",
    "en": "{p0} is editing here"
  },
  "room.ui.423": {
    "ru": "{p0} и {p1} редактируют здесь",
    "en": "{p0} and {p1} are editing here"
  },
  "room.ui.424": {
    "ru": "{p0}, {p1} и ещё {p2} редактируют здесь",
    "en": "{p0}, {p1} and {p2} more are editing here"
  },
  "room.ui.425": {
    "ru": "Оракула на этом занятии нет",
    "en": "The oracle is not enabled for this class"
  },
  "room.ui.426": {
    "ru": "Здесь оракул подсказывает, но ячейку не переписывает",
    "en": "Here the oracle offers hints but does not rewrite cells"
  },
  "room.ui.427": {
    "ru": "Оракул сейчас недоступен",
    "en": "The oracle is currently unavailable"
  },
  "room.ui.428": {
    "ru": "В ячейке остался вывод. Для удаления нажмите корзину или дважды D.",
    "en": "The cell still has output. To delete it, click the trash icon or press D twice."
  },
  "room.ui.429": {
    "ru": "Не удалось связаться с оракулом",
    "en": "The oracle could not be reached"
  },
  "room.ui.435": {
    "ru": "Редактор ячейки загружается",
    "en": "Cell editor, loading"
  },
  "room.ui.440": {
    "ru": "Добавить ячейку с кодом",
    "en": "Insert code cell"
  },
  "room.ui.441": {
    "ru": "Код",
    "en": "Code"
  },
  "room.ui.442": {
    "ru": "Добавить текстовую ячейку — Markdown",
    "en": "Insert a text cell — markdown"
  },
  "room.ui.443": {
    "ru": "Текст",
    "en": "Text"
  },
  "room.ui.444": {
    "ru": "Лекция",
    "en": "Lecture"
  },
  "room.ui.445": {
    "ru": "— ячейки редактирует и запускает преподаватель. Открытые для группы ячейки помечены.",
    "en": "— the teacher edits and runs cells. Cells open to the group are marked."
  },
  "room.ui.446": {
    "ru": "Запустить всё",
    "en": "Run all"
  },
  "room.ui.447": {
    "ru": "Удерживайте, чтобы перезапустить ядро",
    "en": "Hold to restart the kernel"
  },
  "room.ui.448": {
    "ru": "Перезапустить",
    "en": "Restart"
  },
  "room.ui.449": {
    "ru": "Очистить",
    "en": "Clear"
  },
  "room.ui.450": {
    "ru": "Форматировать",
    "en": "Format"
  },
  "room.ui.451": {
    "ru": "ядро остановлено",
    "en": "kernel stopped"
  },
  "room.ui.452": {
    "ru": "Ячейки ожидают ядро",
    "en": "Cells waiting for the kernel"
  },
  "room.ui.453": {
    "ru": "в очереди",
    "en": "queued"
  },
  "room.ui.454": {
    "ru": "Тетрадь загружается…",
    "en": "Loading notebook…"
  },
  "room.ui.455": {
    "ru": "Добавить ячейку с кодом в конец",
    "en": "Add a code cell at the end"
  },
  "room.ui.456": {
    "ru": "Добавить текстовую ячейку в конец — Markdown",
    "en": "Add a text cell at the end — markdown"
  },
  "room.ui.457": {
    "ru": "A / B — добавить · ⇧↵ — запустить и перейти ·",
    "en": "A / B to insert · ⇧↵ run & next ·"
  },
  "room.ui.458": {
    "ru": "↵ — запустить на месте",
    "en": "↵ run in place"
  },
  "room.ui.488": {
    "ru": "Оракул",
    "en": "Oracle"
  },
  "room.ui.489": {
    "ru": "Вопросы и ответы доступны всем участникам",
    "en": "Questions and answers are visible to all participants"
  },
  "room.ui.490": {
    "ru": "общая ·",
    "en": "shared ·"
  },
  "room.ui.492": {
    "ru": "Очистить ленту комнаты",
    "en": "Clear the room feed"
  },
  "room.ui.493": {
    "ru": "Очистить?",
    "en": "Clear?"
  },
  "room.ui.494": {
    "ru": "Вопросов пока нет.",
    "en": "No questions yet."
  },
  "room.ui.495": {
    "ru": "Задайте вопрос по материалам занятия. Ваше имя, вопрос и ответ будут видны всей группе.",
    "en": "Ask about the class materials. Your name, question and answer will be visible to the whole group."
  },
  "room.ui.496": {
    "ru": "Оракул получает контекст тетрадей в пределах заданного лимита. Выделите ячейки, которым нужно уделить внимание.",
    "en": "The oracle receives notebook context within the configured limit. Select cells that need attention."
  },
  "room.ui.497": {
    "ru": "ваш ответ",
    "en": "your reply"
  },
  "room.ui.498": {
    "ru": "ответ · {p0}",
    "en": "reply · {p0}"
  },
  "room.ui.499": {
    "ru": "Убрать",
    "en": "Remove"
  },
  "room.ui.500": {
    "ru": "Не удалось проверить доступность оракула.",
    "en": "Could not check oracle availability."
  },
  "room.ui.501": {
    "ru": "Проверить ещё раз",
    "en": "Check again"
  },
  "room.ui.502": {
    "ru": "режим подсказок — модели задано направлять вас к решению",
    "en": "hint mode — the model is instructed to guide you toward a solution"
  },
  "room.ui.503": {
    "ru": "Оракул выключен на этом Colloq.",
    "en": "The oracle is disabled on this Colloq instance."
  },
  "room.ui.504": {
    "ru": "Оракул выключен на этом занятии.",
    "en": "The oracle is disabled for this class."
  },
  "room.ui.505": {
    "ru": "Проверьте настройки раздела",
    "en": "Check the"
  },
  "room.ui.506": {
    "ru": "в панели преподавателя: подключение к модели и лимит вопросов.",
    "en": "settings in the teacher panel: model connection and question limit."
  },
  "room.ui.507": {
    "ru": "Оракул недоступен. Обратитесь к преподавателю.",
    "en": "The oracle is unavailable. Contact the teacher."
  },
  "room.ui.508": {
    "ru": "Код и выводы ячеек, список файлов, состояние ядра и последние сообщения. Объём контекста ограничен.",
    "en": "Cell code and output, file list, kernel state and recent messages. Context size is limited."
  },
  "room.ui.509": {
    "ru": "Источники",
    "en": "Sources"
  },
  "room.ui.510": {
    "ru": "Выбранные ячейки и открытый файл добавляются к контексту. Остальные материалы из него не исключаются.",
    "en": "Selected cells and the open file are added to context. Other materials are still included."
  },
  "room.ui.511": {
    "ru": "В фокусе",
    "en": "Focus"
  },
  "room.ui.513": {
    "ru": "Спросить",
    "en": "Ask"
  },
  "room.ui.514": {
    "ru": "Сделать",
    "en": "Act"
  },
  "room.ui.515": {
    "ru": "Enter — отправить, Shift+Enter — новая строка",
    "en": "Enter to send, Shift+Enter for a new line"
  },
  "room.ui.516": {
    "ru": "Оракул сам правит ячейки и файлы и запускает код — правки применяются сразу.",
    "en": "The oracle edits cells and files and runs code itself — its edits apply at once."
  },
  "room.ui.517": {
    "ru": "Вопрос и ответ видит вся комната.",
    "en": "The whole room sees the question and answer."
  },
  "room.ui.519": {
    "ru": "{p0} печатает вопрос…",
    "en": "{p0} is typing a question…"
  },
  "room.ui.520": {
    "ru": "{p0} и {p1} печатают вопросы…",
    "en": "{p0} and {p1} are typing questions…"
  },
  "room.ui.521": {
    "ru": {
      "one": "{count} человек печатает вопрос…",
      "few": "{count} человека печатают вопросы…",
      "many": "{count} человек печатают вопросы…",
      "other": "{count} человек печатают вопросы…"
    },
    "en": {
      "one": "{count} person is typing a question…",
      "other": "{count} people are typing questions…"
    }
  },
  "room.ui.522": {
    "ru": "тетрадь",
    "en": "notebook"
  },
  "room.ui.523": {
    "ru": "тетради",
    "en": "notebooks"
  },
  "room.ui.524": {
    "ru": "тетрадей",
    "en": "notebooks"
  },
  "room.ui.525": {
    "ru": "· список файлов: {p0}",
    "en": "· file list: {p0}"
  },
  "room.ui.526": {
    "ru": "ячейка {p0}",
    "en": "cell {p0}"
  },
  "room.ui.527": {
    "ru": "ячейки {p0}",
    "en": "cells {p0}"
  },
  "room.ui.528": {
    "ru": "ячейку {p0}",
    "en": "cell {p0}"
  },
  "room.ui.529": {
    "ru": "Не удалось отправить вопрос. Попробуйте ещё раз.",
    "en": "Could not send the question. Try again."
  },
  "room.ui.530": {
    "ru": "Не удалось остановить ответ.",
    "en": "Could not stop the answer."
  },
  "room.ui.531": {
    "ru": "Не удалось очистить ленту.",
    "en": "Could not clear the feed."
  },
  "room.ui.532": {
    "ru": "Копировать",
    "en": "Copy"
  },
  "room.ui.533": {
    "ru": "Добавить код в новую ячейку",
    "en": "Add code to a new cell"
  },
  "room.ui.534": {
    "ru": "В ячейку",
    "en": "To cell"
  },
  "room.ui.540": {
    "ru": "Что сделать с участником",
    "en": "Participant actions"
  },
  "room.ui.541": {
    "ru": "Удалить с занятия…",
    "en": "Remove from class…"
  },
  "room.ui.542": {
    "ru": "Удаляем…",
    "en": "Removing…"
  },
  "room.ui.543": {
    "ru": "Не получилось удалить с занятия.",
    "en": "Could not remove the participant."
  },
  "room.ui.544": {
    "ru": "вы",
    "en": "you"
  },
  "room.ui.545": {
    "ru": "думает",
    "en": "thinking"
  },
  "room.ui.546": {
    "ru": "думал",
    "en": "thought for"
  },
  "room.ui.547": {
    "ru": "думает…",
    "en": "thinking…"
  },
  "room.ui.549": {
    "ru": "код",
    "en": "code"
  },
  "room.ui.550": {
    "ru": "готовит следующий шаг",
    "en": "preparing the next step"
  },
  "room.ui.551": {
    "ru": "Оракул не ответил.",
    "en": "The oracle did not answer."
  },
  "room.ui.552": {
    "ru": "Повторить",
    "en": "Retry"
  },
  "room.ui.553": {
    "ru": "Отмена вернёт прежний текст файлов, если после этого их не меняли. Созданные файлы останутся пустыми. Последствия запуска кода не отменяются.",
    "en": "Undo restores previous file text if it has not changed since. Created files will remain empty. Code execution effects cannot be undone."
  },
  "room.ui.554": {
    "ru": "Отменить правки файлов",
    "en": "Undo file changes"
  },
  "room.ui.555": {
    "ru": "Отмена завершена",
    "en": "Undo complete"
  },
  "room.ui.556": {
    "ru": ": восстановлены файлы, которые не менялись после действий оракула.",
    "en": ": restored files that have not changed since the oracle’s actions."
  },
  "room.ui.557": {
    "ru": "Применено",
    "en": "Applied"
  },
  "room.ui.558": {
    "ru": "Предложено",
    "en": "Suggested"
  },
  "room.ui.559": {
    "ru": "ячейку с тех пор поменяли",
    "en": "the cell has changed since"
  },
  "room.ui.560": {
    "ru": "применил",
    "en": "applied by"
  },
  "room.ui.561": {
    "ru": "кто-то",
    "en": "someone"
  },
  "room.ui.562": {
    "ru": "Ячейку изменили после запроса. Применение заменит её текущий текст целиком.",
    "en": "The cell changed after the request. Applying will replace its entire current text."
  },
  "room.ui.563": {
    "ru": "Всё равно применить",
    "en": "Apply anyway"
  },
  "room.ui.564": {
    "ru": "Применить",
    "en": "Apply"
  },
  "room.ui.565": {
    "ru": "Изменение увидит вся группа. Автором будете указаны вы.",
    "en": "The whole group will see the change. You will be recorded as the author."
  },
  "room.ui.566": {
    "ru": "отклонил",
    "en": "declined by"
  },
  "room.ui.568": {
    "ru": "прочитал",
    "en": "read"
  },
  "room.ui.569": {
    "ru": "изменил",
    "en": "changed"
  },
  "room.ui.570": {
    "ru": "завёл",
    "en": "created"
  },
  "room.ui.571": {
    "ru": "запустил",
    "en": "ran"
  },
  "room.ui.572": {
    "ru": "не вышло",
    "en": "failed"
  },
  "room.ui.573": {
    "ru": "Объяснить",
    "en": "Explain"
  },
  "room.ui.574": {
    "ru": "Починить",
    "en": "Fix"
  },
  "room.ui.575": {
    "ru": "Разобрать",
    "en": "Review"
  },
  "room.ui.576": {
    "ru": "Улучшить",
    "en": "Improve"
  },
  "room.ui.577": {
    "ru": "Подсказка",
    "en": "Hint"
  },
  "room.ui.578": {
    "ru": "Переписать",
    "en": "Rewrite"
  },
  "room.ui.585": {
    "ru": "Файлы занятия",
    "en": "Class files"
  },
  "room.ui.586": {
    "ru": "Файлы",
    "en": "Files"
  },
  "room.ui.587": {
    "ru": "Новый файл",
    "en": "New file"
  },
  "room.ui.588": {
    "ru": "Новая тетрадь",
    "en": "New notebook"
  },
  "room.ui.589": {
    "ru": "Новая папка",
    "en": "New folder"
  },
  "room.ui.590": {
    "ru": "Загрузить файлы",
    "en": "Upload files"
  },
  "room.ui.598": {
    "ru": "Удалить",
    "en": "Delete"
  },
  "room.ui.599": {
    "ru": "Удалить папку и всё её содержимое?",
    "en": "Delete this folder and everything inside?"
  },
  "room.ui.600": {
    "ru": "Удалить тетрадь и её ячейки для всей группы?",
    "en": "Delete this notebook and its cells for the whole group?"
  },
  "room.ui.601": {
    "ru": "Удалить файл?",
    "en": "Delete this file?"
  },
  "room.ui.602": {
    "ru": "Показаны не все файлы: достигнут лимит списка. Содержимое папок можно посмотреть из ячейки через",
    "en": "Not all files are shown: the list limit was reached. Inspect folder contents from a cell using"
  },
  "room.ui.607": {
    "ru": "Файлы — в папку {p0}",
    "en": "Files — into folder {p0}"
  },
  "room.ui.608": {
    "ru": "Файлы — в комнату",
    "en": "Files — into the room"
  },
  "room.ui.610": {
    "ru": "лимит глубины",
    "en": "depth limit"
  },
  "room.ui.611": {
    "ru": "пусто",
    "en": "empty"
  },
  "room.ui.612": {
    "ru": "Не удалось скачать файл.",
    "en": "Could not download the file."
  },
  "room.ui.613": {
    "ru": "«{p0}» в комнате больше нет.",
    "en": "“{p0}” is no longer in the room."
  },
  "room.ui.614": {
    "ru": "«{p0}» в этой папке уже есть.",
    "en": "“{p0}” already exists in this folder."
  },
  "room.ui.618": {
    "ru": "Не удалось загрузить",
    "en": "Upload failed"
  },
  "room.ui.619": {
    "ru": "Не удалось загрузить {p0}",
    "en": "Could not upload {p0}"
  },
  "room.ui.620": {
    "ru": "{p0} заменил существующий файл.",
    "en": "{p0} replaced an existing file."
  },
  "room.ui.621": {
    "ru": "Заменены существующие файлы: {p0}",
    "en": "Replaced existing files: {p0}"
  },
  "room.ui.622": {
    "ru": "Браузер не дал доступ к буферу обмена",
    "en": "The browser blocked clipboard access"
  },
  "room.ui.623": {
    "ru": "Файлы",
    "en": "Files"
  },
  "room.ui.624": {
    "ru": "Здесь только",
    "en": "Only"
  },
  "room.ui.625": {
    "ru": ": правки в",
    "en": "is shown here: changes in"
  },
  "room.ui.626": {
    "ru": "другой тетради комнаты",
    "en": "another room notebook"
  },
  "room.ui.627": {
    "ru": "других тетрадях комнаты",
    "en": "other room notebooks"
  },
  "room.ui.628": {
    "ru": "не показаны и не изменятся при восстановлении.",
    "en": "are not shown and will not change when restoring."
  },
  "room.ui.629": {
    "ru": "Читаем историю…",
    "en": "Loading history…"
  },
  "room.ui.630": {
    "ru": "У этой тетради пока нет сохранённых версий.",
    "en": "This notebook has no saved versions yet."
  },
  "room.ui.631": {
    "ru": "отметка",
    "en": "checkpoint"
  },
  "room.ui.632": {
    "ru": "комната",
    "en": "room"
  },
  "room.ui.633": {
    "ru": "отметил {p0}",
    "en": "marked by {p0}"
  },
  "room.ui.634": {
    "ru": "Более ранние версии не хранятся: история комнаты ограничена по объёму.",
    "en": "Older versions are not kept: room history has a size limit."
  },
  "room.ui.635": {
    "ru": "Выберите момент слева.",
    "en": "Choose a moment on the left."
  },
  "room.ui.636": {
    "ru": "Собираем эту версию…",
    "en": "Assembling this version…"
  },
  "room.ui.637": {
    "ru": "Начальная версия тетради.",
    "en": "Initial notebook version."
  },
  "room.ui.638": {
    "ru": "Это сохранённая отметка. В этот момент тетрадь не менялась.",
    "en": "This is a saved checkpoint. The notebook did not change at this moment."
  },
  "room.ui.639": {
    "ru": "текст",
    "en": "text"
  },
  "room.ui.640": {
    "ru": "новая ячейка",
    "en": "new cell"
  },
  "room.ui.641": {
    "ru": "удалённая ячейка",
    "en": "deleted cell"
  },
  "room.ui.642": {
    "ru": "ячейка",
    "en": "cell"
  },
  "room.ui.643": {
    "ru": "Вернуть эту ячейку",
    "en": "Restore this cell"
  },
  "room.ui.644": {
    "ru": "перед задачей",
    "en": "before the task"
  },
  "room.ui.645": {
    "ru": "Отметить",
    "en": "Mark"
  },
  "room.ui.646": {
    "ru": "Восстановить выбранную тетрадь. Остальные тетради не изменятся",
    "en": "Restore the selected notebook. Other notebooks will not change"
  },
  "room.ui.647": {
    "ru": "целиком",
    "en": "entire notebook"
  },
  "room.ui.648": {
    "ru": "Отметить момент",
    "en": "Mark a moment"
  },
  "room.ui.649": {
    "ru": "восстановление записывается в историю",
    "en": "restoring is recorded in history"
  },
  "room.ui.650": {
    "ru": "восстанавливать может только преподаватель",
    "en": "only the teacher can restore"
  },
  "room.ui.651": {
    "ru": "тетрадь комнаты",
    "en": "room notebook"
  },
  "room.ui.652": {
    "ru": "Не удалось прочитать историю",
    "en": "Could not read history"
  },
  "room.ui.653": {
    "ru": "Не удалось прочитать эту версию",
    "en": "Could not read this version"
  },
  "room.ui.654": {
    "ru": "Не удалось вернуть",
    "en": "Could not restore"
  },
  "room.ui.655": {
    "ru": "Не удалось поставить отметку",
    "en": "Could not create a checkpoint"
  },
  "room.ui.656": {
    "ru": "{p0} от {p1}",
    "en": "{p0} at {p1}"
  },
  "room.ui.657": {
    "ru": "Кто в комнате",
    "en": "Who is in the room"
  },
  "room.ui.658": {
    "ru": "Люди",
    "en": "People"
  },
  "room.ui.659": {
    "ru": "Подключаемся к комнате…",
    "en": "Connecting to the room…"
  },
  "room.ui.660": {
    "ru": "Свернуть",
    "en": "Collapse"
  },
  "room.ui.661": {
    "ru": "ещё {p0}",
    "en": "{p0} more"
  },
  "room.ui.662": {
    "ru": "Удалённые с занятия",
    "en": "Removed from the class"
  },
  "room.ui.663": {
    "ru": "Удалены",
    "en": "Removed"
  },
  "room.ui.664": {
    "ru": "до",
    "en": "until"
  },
  "room.ui.665": {
    "ru": " · это ваш браузер",
    "en": " · this is your browser"
  },
  "room.ui.666": {
    "ru": "Снимаем…",
    "en": "Lifting…"
  },
  "room.ui.667": {
    "ru": "Снятие ограничения не восстанавливает удалённые вопросы и ответы оракула. История версий хранит только ячейки тетради.",
    "en": "Lifting the restriction does not restore deleted oracle questions and answers. Version history only stores notebook cells."
  },
  "room.ui.668": {
    "ru": "Не удалось снять ограничение доступа.",
    "en": "Could not lift the access restriction."
  },
  "room.ui.669": {
    "ru": "вам",
    "en": "you"
  },
  "room.ui.670": {
    "ru": "К {p0} в терминал",
    "en": "Go to {p0} in the terminal"
  },
  "room.ui.671": {
    "ru": "К {p0} в ленту оракула",
    "en": "Go to {p0} in the oracle feed"
  },
  "room.ui.672": {
    "ru": "К ячейке",
    "en": "Go to cell"
  },
  "room.ui.673": {
    "ru": "К ячейке {p0}",
    "en": "Go to cell {p0}"
  },
  "room.ui.674": {
    "ru": "Преподаватель · вы",
    "en": "Teacher · you"
  },
  "room.ui.675": {
    "ru": "Преподаватель",
    "en": "Teacher"
  },
  "room.ui.676": {
    "ru": "Общий терминал",
    "en": "Shared terminal"
  },
  "room.ui.677": {
    "ru": "Высота терминала",
    "en": "Terminal height"
  },
  "room.ui.678": {
    "ru": "Потяните, чтобы изменить высоту",
    "en": "Drag to resize"
  },
  "room.ui.679": {
    "ru": "Терминал",
    "en": "Terminal"
  },
  "room.ui.680": {
    "ru": "Журнал ядра",
    "en": "Kernel log"
  },
  "room.ui.681": {
    "ru": "История",
    "en": "History"
  },
  "room.ui.682": {
    "ru": "Команды и вывод видят все участники",
    "en": "All participants see commands and output"
  },
  "room.ui.683": {
    "ru": "Общий на комнату",
    "en": "Shared by the room"
  },
  "room.ui.684": {
    "ru": "Очистить",
    "en": "Clear"
  },
  "room.ui.685": {
    "ru": "Свернуть терминал",
    "en": "Collapse terminal"
  },
  "room.ui.686": {
    "ru": "Свернуть терминал. Оболочка продолжит работать (Ctrl+`)",
    "en": "Collapse terminal. The shell will keep running (Ctrl+`)"
  },
  "room.ui.687": {
    "ru": "ядро python ·",
    "en": "python kernel ·"
  },
  "room.ui.688": {
    "ru": "— оболочка ·",
    "en": "— shell ·"
  },
  "room.ui.689": {
    "ru": "Терминал использует окружение занятия. Команда",
    "en": "The terminal uses the class environment. The command"
  },
  "room.ui.691": {
    "ru": "установит пакет для всех участников.",
    "en": "installs a package for all participants."
  },
  "room.ui.693": {
    "ru": "можно выполнить и в ячейке.",
    "en": "can also run in a cell."
  },
  "room.ui.694": {
    "ru": "Здесь появятся сообщения о запуске, перезапуске и ошибках ядра.",
    "en": "Kernel startup, restart and error messages will appear here."
  },
  "room.ui.695": {
    "ru": "Команда в общем терминале",
    "en": "Command in the shared terminal"
  },
  "room.ui.696": {
    "ru": "ctrl-c — прервать",
    "en": "ctrl-c to interrupt"
  },
  "room.ui.697": {
    "ru": "↑ история",
    "en": "↑ history"
  },
  "room.ui.698": {
    "ru": "Перезапустить оболочку",
    "en": "Restart shell"
  },
  "room.ui.699": {
    "ru": "оболочку запускает преподаватель",
    "en": "the teacher starts the shell"
  },
  "room.ui.700": {
    "ru": "оболочка",
    "en": "shell"
  },
  "room.ui.702": {
    "ru": "ждём связи…",
    "en": "waiting for connection…"
  },
  "room.ui.703": {
    "ru": "оболочка запускается…",
    "en": "shell is starting…"
  },
  "room.ui.704": {
    "ru": "оболочка остановилась",
    "en": "shell stopped"
  },
  "room.ui.705": {
    "ru": "оболочка не запущена",
    "en": "shell not started"
  },
  "room.ui.716": {
    "ru": "Загружается",
    "en": "Loading"
  },
  "room.ui.717": {
    "ru": "Не удалось открыть изображение.",
    "en": "Could not open the image."
  },
  "room.ui.720": {
    "ru": "Полоса страниц",
    "en": "Page strip"
  },
  "room.ui.721": {
    "ru": "Уменьшить масштаб",
    "en": "Zoom out"
  },
  "room.ui.722": {
    "ru": "По ширине",
    "en": "Fit width"
  },
  "room.ui.723": {
    "ru": "Увеличить масштаб",
    "en": "Zoom in"
  },
  "room.ui.724": {
    "ru": "Вернуться к странице, на которой ведущий",
    "en": "Return to the presenter’s page"
  },
  "room.ui.725": {
    "ru": "К лекции",
    "en": "To lecture"
  },
  "room.ui.726": {
    "ru": "Начать лекцию по этому документу",
    "en": "Start a lecture with this document"
  },
  "room.ui.727": {
    "ru": "самостоятельный просмотр",
    "en": "independent reading"
  },
  "room.ui.728": {
    "ru": "Открывается",
    "en": "Opening"
  },
  "room.ui.730": {
    "ru": "Не удалось открыть этот файл.",
    "en": "Could not open this file."
  },
  "room.ui.731": {
    "ru": "Не удалось скопировать. Выделите код и скопируйте вручную.",
    "en": "Could not copy. Select the code and copy it manually."
  },
  "room.ui.732": {
    "ru": "Скопировать ячейку",
    "en": "Copy cell"
  },
  "room.ui.737": {
    "ru": "на стр.",
    "en": "on p."
  },
  "room.ui.738": {
    "ru": "Перейти к",
    "en": "Go to"
  },
  "room.ui.739": {
    "ru": "· стр.",
    "en": "· p."
  },
  "room.ui.740": {
    "ru": "Ведущий:",
    "en": "Presenter:"
  },
  "room.ui.741": {
    "ru": "Ведущий отключился. Листайте документ самостоятельно.",
    "en": "The presenter disconnected. Browse the document independently."
  },
  "room.ui.745": {
    "ru": "Убрать документ с общего экрана",
    "en": "Remove document from the shared screen"
  },
  "room.ui.746": {
    "ru": "Вернуться в тетрадь. Общий экран не изменится.",
    "en": "Return to the notebook. The shared screen will not change."
  },
  "room.ui.751": {
    "ru": "Команды комнаты",
    "en": "Room commands"
  },
  "room.ui.752": {
    "ru": "Ячейка, файл или действие…",
    "en": "Cell, file or action…"
  },
  "room.ui.753": {
    "ru": "Что найти или сделать",
    "en": "What to find or do"
  },
  "room.ui.756": {
    "ru": "Ничего не нашлось.",
    "en": "No results."
  },
  "room.ui.820": {
    "ru": "Цветовая тема",
    "en": "Colour theme"
  },
  "room.ui.825": {
    "ru": "Светлая тема",
    "en": "Light theme"
  },
  "room.ui.826": {
    "ru": "Тёмная тема",
    "en": "Dark theme"
  },
  "room.ui.837": {
    "ru": "человек",
    "en": "person is"
  },
  "room.ui.838": {
    "ru": "человек",
    "en": "people are"
  },
  "room.ui.839": {
    "ru": "уже в комнате",
    "en": "already inside"
  },
  "room.ui.840": {
    "ru": "Вы входите в",
    "en": "You’re joining"
  },
  "room.ui.841": {
    "ru": "Входим в комнату",
    "en": "Signing you in"
  },
  "room.ui.842": {
    "ru": "Вы вошли как преподаватель. Открываем занятие…",
    "en": "You are signed in as a teacher. Opening the class…"
  },
  // A staff member in a room they do not teach (web/src/components/StaffGuestStrip.svelte, Paper U5a).
  "room.staffGuest.course": {"ru": "Это комната курса «{course}». Вы здесь как участник.", "en": "This room belongs to the course “{course}”. You are here as a participant."},
  "room.staffGuest.noCourse": {"ru": "Это комната вне курсов, и вы её не ведёте. Вы здесь как участник.", "en": "This room is outside any course, and you do not run it. You are here as a participant."},
  "room.staffGuest.teachers": {"ru": "Вести её могут: {names}. Попросите их добавить вас — или владельца.", "en": "It can be run by: {names}. Ask them to add you — or the owner."},
  "room.staffGuest.ownerOnly": {"ru": "Вести её сейчас может только владелец. Попросите его добавить вас.", "en": "Only the owner can run it right now. Ask the owner to add you."},
  "room.classEnd.title": {"ru": "Занятие завершено", "en": "Class finished"},
  "room.classEnd.offer": {"ru": "Положите материалы на страницу занятия — студенты найдут её в курсе «{course}».", "en": "Put the materials on the class page — students will find it in the course “{course}”."},
  "room.classEnd.pick": {"ru": "Выбрать материалы →", "en": "Choose materials →"},
  "room.classEnd.later": {"ru": "Не сейчас", "en": "Not now"},
  "room.classEnd.publish": {"ru": "Опубликовать материалы →", "en": "Publish materials →"},
  "room.classEnd.page": {"ru": "Страница занятия →", "en": "Class page →"},
  "room.classEnd.updated": {"ru": {"one": "Страница занятия обновлена · {count} материал", "few": "Страница занятия обновлена · {count} материала", "many": "Страница занятия обновлена · {count} материалов", "other": "Страница занятия обновлена · {count} материала"}, "en": {"one": "Class page updated · {count} material", "other": "Class page updated · {count} materials"}},
  "room.classEnd.openPage": {"ru": "Открыть страницу", "en": "Open page"},
  "room.classEnd.waiting": {"ru": "Страница обновится, когда досчитаются ячейки", "en": "The page will update once the cells finish running"},
  "room.classEnd.held": {"ru": "Страница не обновилась: {reason}", "en": "The page was not updated: {reason}"},
  "room.classEnd.check": {"ru": "Проверить", "en": "Review"},
  "room.classEnd.failed": {"ru": "Страница не обновилась — откройте «Страница занятия» в панели", "en": "The page was not updated — open “Class page” in the panel"},
  "room.classEnd.open": {"ru": "Открыть", "en": "Open"},
  "room.join.pageLink": {"ru": "страница занятия", "en": "class page"},
  "room.join.materials": {"ru": {"one": "{count} материал", "few": "{count} материала", "many": "{count} материалов", "other": "{count} материала"}, "en": {"one": "{count} material", "other": "{count} materials"}},
  "room.join.allClasses": {"ru": "Все занятия курса —", "en": "Every class of the course:"},
  "room.ui.843": {
    "ru": "Занятие закончено",
    "en": "Class ended"
  },
  "room.ui.844": {
    "ru": ". Тетрадь, файлы и ответы оракула доступны для чтения.",
    "en": ". The notebook, files and oracle answers are available to read."
  },
  "room.ui.845": {
    "ru": "Есть",
    "en": "There is a"
  },
  "room.ui.847": {
    "ru": ", в курсе",
    "en": ", in the course"
  },
  "room.ui.848": {
    "ru": "Ваше имя",
    "en": "Your name"
  },
  "room.ui.849": {
    "ru": "Александр",
    "en": "Alex"
  },
  "room.ui.850": {
    "ru": "меток",
    "en": "marks"
  },
  "room.ui.851": {
    "ru": "Ваша метка —",
    "en": "The"
  },
  "room.ui.852": {
    "ru": ".",
    "en": "is yours"
  },
  "room.ui.853": {
    "ru": "Эта метка свободна в комнате. Можно выбрать другую.",
    "en": "This mark is available in the room. You can choose another one."
  },
  "room.ui.854": {
    "ru": "Сменить",
    "en": "Change"
  },
  "room.ui.855": {
    "ru": "Входим…",
    "en": "Joining…"
  },
  "room.ui.856": {
    "ru": "Учётная запись не нужна. По этой ссылке можно вернуться на занятие.",
    "en": "No account needed. Use this link to return to the class."
  },
  "room.ui.861": {
    "ru": "Войти как {p0}",
    "en": "Join as {p0}"
  },
  "room.ui.862": {
    "ru": "Войти на занятие",
    "en": "Join the class"
  },
  "room.ui.863": {
    "ru": "Введите имя, которое увидит группа",
    "en": "Enter the name the group will see"
  },
  "room.ui.864": {
    "ru": "Не удалось войти на занятие",
    "en": "Could not join the class"
  },
  "room.ui.865": {
    "ru": "Такой страницы здесь нет",
    "en": "This page does not exist"
  },
  "room.ui.866": {
    "ru": "Ссылка могла устареть или быть набрана с опечаткой.",
    "en": "The link may be outdated or contain a typo."
  },
  "room.ui.874": {
    "ru": "Загружается…",
    "en": "Loading…"
  },
  "room.ui.884": {
    "ru": "Страница не открылась",
    "en": "Could not open page"
  },
  "room.ui.887": {
    "ru": "Страница не открылась.",
    "en": "Could not open the page."
  },
  "room.ui.890": {
    "ru": "Связь восстанавливается",
    "en": "Reconnecting"
  },
  "room.ui.891": {
    "ru": "проекция",
    "en": "projection"
  },
  "room.ui.892": {
    "ru": "Экран готов. Он покажет документ, как только преподаватель начнёт лекцию.",
    "en": "The screen is ready. It will show the document when the teacher starts a lecture."
  },
  "room.ui.893": {
    "ru": "Вернуться в комнату",
    "en": "Return to room"
  },
  "room.ui.894": {
    "ru": "· ячейка {p0}",
    "en": "· cell {p0}"
  },
  "room.ui.895": {
    "ru": "Название занятия",
    "en": "Class title"
  },
  "room.ui.896": {
    "ru": "в комнате",
    "en": "in the room"
  },
  "room.ui.898": {
    "ru": "Нужна синхронизация",
    "en": "Sync required"
  },
  "room.ui.899": {
    "ru": "Восстанавливаем связь",
    "en": "Reconnecting"
  },
  "room.ui.900": {
    "ru": "Что можно делать в комнате",
    "en": "What you can do in this room"
  },
  "room.ui.901": {
    "ru": "Показать или скрыть файлы и участников",
    "en": "Toggle files and people"
  },
  "room.ui.902": {
    "ru": "Терминал, журнал ядра и история",
    "en": "Terminal, kernel log and history"
  },
  "room.ui.903": {
    "ru": "Показать или скрыть оракула",
    "en": "Toggle the AI oracle"
  },
  "room.ui.904": {
    "ru": "Скопировать ссылку на занятие",
    "en": "Copy the class link"
  },
  "room.ui.905": {
    "ru": "Скопировано",
    "en": "Copied"
  },
  "room.ui.906": {
    "ru": "Скопировать",
    "en": "Copy"
  },
  "room.ui.907": {
    "ru": "Участникам доступно только чтение. Вы можете продолжать редактировать и запускать код.",
    "en": "Participants have read-only access. You can continue editing and running code."
  },
  "room.ui.908": {
    "ru": "Вы можете читать тетрадь, файлы, историю терминала и ответы оракула.",
    "en": "You can read the notebook, files, terminal history and oracle answers."
  },
  "room.ui.909": {
    "ru": "Продолжить занятие",
    "en": "Resume class"
  },
  "room.ui.910": {
    "ru": "Ничего не открыто.",
    "en": "Nothing is open."
  },
  "room.ui.911": {
    "ru": "Файлы и тетради комнаты — в панели слева.",
    "en": "Room files and notebooks are in the left panel."
  },
  "room.ui.912": {
    "ru": "Показать этот документ всей комнате — вкладка откроется у каждого",
    "en": "Show this document to the room — the tab will open for everyone"
  },
  "room.ui.913": {
    "ru": "На общий экран",
    "en": "Share screen"
  },
  "room.ui.914": {
    "ru": "Сейчас комната смотрит",
    "en": "The room is viewing"
  },
  "room.ui.915": {
    "ru": "— больше полутора мегабайт.",
    "en": "— larger than one and a half megabytes."
  },
  "room.ui.916": {
    "ru": "Файл превышает лимит редактора. Скачайте его из панели файлов или прочитайте нужные данные из ячейки.",
    "en": "The file exceeds the editor limit. Download it from the files panel or read the data you need from a cell."
  },
  "room.ui.917": {
    "ru": "— этот формат не поддерживается редактором.",
    "en": "— this format is not supported by the editor."
  },
  "room.ui.918": {
    "ru": "Скачайте файл или откройте его из ячейки подходящей библиотекой.",
    "en": "Download the file or open it from a cell with a suitable library."
  },
  "room.ui.919": {
    "ru": "Закрыть панель файлов",
    "en": "Close the files panel"
  },
  "room.ui.920": {
    "ru": "Закрыть панель оракула",
    "en": "Close the AI panel"
  },
  "room.ui.921": {
    "ru": "Занятие удалено, и эта ссылка больше не работает. Запросите у преподавателя другую ссылку.",
    "en": "The class was deleted and this link no longer works. Ask the teacher for another link."
  },
  "room.ui.922": {
    "ru": "Правка не сохранена",
    "en": "Edit not saved"
  },
  "room.ui.923": {
    "ru": "Сервер отклонил правку после завершения занятия. Теперь доступно только чтение. Если ниже показан несохранённый текст, скопируйте его.",
    "en": "The server rejected an edit after the class ended. Access is now read-only. Copy any unsaved text shown below."
  },
  "room.ui.924": {
    "ru": "Проверяем, какой текст не сохранился…",
    "en": "Checking which text was not saved…"
  },
  "room.ui.925": {
    "ru": "Несохранённый текст ячейки",
    "en": "Unsaved cell text"
  },
  "room.ui.926": {
    "ru": "Несохранённый текст",
    "en": "Unsaved text"
  },
  "room.ui.927": {
    "ru": "Ячейка",
    "en": "Cell"
  },
  "room.ui.928": {
    "ru": "Скопировать всё",
    "en": "Copy all"
  },
  "room.ui.929": {
    "ru": "Понятно",
    "en": "Got it"
  },
  "room.ui.930": {
    "ru": "Занятие идёт",
    "en": "Class in progress"
  },
  "room.ui.931": {
    "ru": "Участникам доступно только чтение. При продолжении занятия восстановятся прежние правила доступа.",
    "en": "Participants have read-only access. Resuming the class will restore the previous access rules."
  },
  "room.ui.932": {
    "ru": "Участники смогут читать материалы, но не редактировать, запускать код или задавать вопросы оракулу. Тетрадь и файлы сохранятся.",
    "en": "Participants will be able to read materials, but cannot edit, run code or ask the oracle. The notebook and files will be preserved."
  },
  "room.ui.933": {
    "ru": "Закончить занятие",
    "en": "End class"
  },
  "room.ui.934": {
    "ru": "Новые правила применяются сразу. Если правка участника нарушает их, вкладка загрузит сохранённую версию и предложит скопировать несохранённый текст.",
    "en": "New rules apply immediately. If a participant’s edit violates them, the tab loads the saved version and offers to copy the unsaved text."
  },
  "room.ui.935": {
    "ru": "Пульт закрыт, лекция идёт.",
    "en": "Console closed, lecture continues."
  },
  "room.ui.936": {
    "ru": "Вернуться к пульту",
    "en": "Return to console"
  },
  "room.ui.937": {
    "ru": "Преподаватель изменил, что можно делать в этой комнате.",
    "en": "The teacher changed what you can do in this room."
  },
  "room.ui.938": {
    "ru": "Занятие закончено. Материалы доступны для чтения.",
    "en": "The class has ended. Materials are available to read."
  },
  "room.ui.939": {
    "ru": "Занятие продолжается. Прежние правила доступа восстановлены.",
    "en": "The class has resumed. Previous access rules were restored."
  },
  "room.ui.940": {
    "ru": "Загружена актуальная версия тетради с сервера.",
    "en": "The current notebook version was loaded from the server."
  },
  "room.ui.941": {
    "ru": "Закрыть",
    "en": "Dismiss"
  },
  "room.ui.957": {
    "ru": "Занятие закончено {p0} — комната открыта на чтение",
    "en": "Class ended {p0} — the room is read-only"
  },
  "room.ui.960": {
    "ru": "Комната",
    "en": "Room"
  },
  "room.ui.961": {
    "ru": "Запустить всю тетрадь",
    "en": "Run the whole notebook"
  },
  "room.ui.964": {
    "ru": "Остановить выполнение",
    "en": "Stop execution"
  },
  "room.ui.966": {
    "ru": "Стереть выводы",
    "en": "Clear outputs"
  },
  "room.ui.969": {
    "ru": "Форматировать тетрадь",
    "en": "Format notebook"
  },
  "room.ui.971": {
    "ru": "Панель файлов и людей",
    "en": "Files and people panel"
  },
  "room.ui.973": {
    "ru": "Спросить оракула",
    "en": "Ask the oracle"
  },
  "room.ui.976": {
    "ru": "Скопировать ссылку на занятие",
    "en": "Copy class link"
  },
  "room.ui.979": {
    "ru": "Открыть пульт",
    "en": "Open console"
  },
  "room.ui.982": {
    "ru": "Вкладки",
    "en": "Tabs"
  },
  "room.ui.984": {
    "ru": "Ячейки",
    "en": "Cells"
  },
  "room.ui.985": {
    "ru": "Пустая ячейка",
    "en": "Empty cell"
  },
  "room.ui.991": {
    "ru": "Браузер заблокировал буфер обмена. Ссылка: {p0}/s/{p1}",
    "en": "The browser blocked the clipboard. The link is {p0}/s/{p1}"
  },
  "room.ui.998": {
    "ru": "Преподавательская",
    "en": "Teaching workspace"
  },
  "room.ui.999": {
    "ru": "Создавайте занятия, управляйте доступом преподавателей и настраивайте оракула.",
    "en": "Create classes, manage teaching access and configure the oracle here."
  },
  "room.ui.1000": {
    "ru": "Студенты входят по ссылке на занятие и вводят имя. Учётная запись преподавателя им не нужна.",
    "en": "Students join from a class link and enter their name. They do not need a teacher account."
  },
  "room.ui.1001": {
    "ru": "Первый запуск",
    "en": "Initial setup"
  },
  "room.ui.1002": {
    "ru": "Настройте этот сервер",
    "en": "Set up this instance"
  },
  "room.ui.1003": {
    "ru": "Создайте первую учётную запись владельца с помощью токена настройки.",
    "en": "Use the setup token to create the first owner account for this server."
  },
  "room.ui.1004": {
    "ru": "Токен настройки",
    "en": "Setup token"
  },
  "room.ui.1005": {
    "ru": "вставьте токен настройки",
    "en": "paste the setup token"
  },
  "room.ui.1006": {
    "ru": "Ваша почта",
    "en": "Your email"
  },
  "room.ui.1008": {
    "ru": "Создаём…",
    "en": "Claiming…"
  },
  "room.ui.1009": {
    "ru": "Стать владельцем",
    "en": "Claim this instance"
  },
  "room.ui.1010": {
    "ru": "Выводится в журнал сервера при первом запуске и хранится в",
    "en": "Printed in the server log on first boot, and kept in"
  },
  "room.ui.1012": {
    "ru": "Ссылки для входа передаются вручную. Вход по почте и через университетские учётные записи не поддерживается.",
    "en": "Sign-in links are shared manually. Email sign-in and university accounts are not supported."
  },
  "room.ui.1013": {
    "ru": "После настройки добавьте преподавателей и передайте им личные ссылки для входа.",
    "en": "After setup, add teachers and share their personal sign-in links."
  },
  "room.ui.1014": {
    "ru": "Вход преподавателя",
    "en": "Teacher access"
  },
  "room.ui.1015": {
    "ru": "Войти",
    "en": "Sign in"
  },
  "room.ui.1016": {
    "ru": "Откройте личную ссылку, которую выдал владелец. Сохраните исходную ссылку для повторного входа. Она действует, пока владелец не заменит её или не удалит вашу учётную запись.",
    "en": "Open the personal sign-in link an owner gave you. Save the original link to use it again. It works until an owner replaces it or removes your account."
  },
  "room.ui.1018": {
    "ru": "Пример",
    "en": "Example"
  },
  "room.ui.1019": {
    "ru": "Войти по токену настройки",
    "en": "Sign in with the setup token"
  },
  "room.ui.1020": {
    "ru": "Вход от имени самого первого владельца.",
    "en": "This signs you in as the longest-standing owner."
  },
  "room.ui.1021": {
    "ru": "токен настройки",
    "en": "setup token"
  },
  "room.ui.1022": {
    "ru": "Входим…",
    "en": "Signing in…"
  },
  "room.ui.1023": {
    "ru": "Не удалось открыть панель",
    "en": "Could not reach the panel"
  },
  "room.ui.1024": {
    "ru": "Сервер не ответил.",
    "en": "The server did not answer."
  },
  "room.ui.1025": {
    "ru": "Проверьте подключение и попробуйте ещё раз. Если сервер остаётся недоступен, обратитесь к тому, кто им управляет.",
    "en": "Check your connection and try again. If the server remains unavailable, contact the person who runs it."
  },
  "room.ui.1026": {
    "ru": "Проверяем…",
    "en": "Trying…"
  },
  "room.ui.1027": {
    "ru": "Попробовать снова",
    "en": "Try again"
  },
  "room.ui.1029": {
    "ru": "сегодня в {p0}",
    "en": "today at {p0}"
  },
  "room.ui.1030": {
    "ru": "завтра в {p0}",
    "en": "tomorrow at {p0}"
  },
  "room.ui.1031": {
    "ru": "{p0}.{p1} в {p2}",
    "en": "{p0}.{p1} at {p2}"
  },
  "room.ui.1032": {
    "ru": "Доступ для {p0} будет закрыт на 24 часа.",
    "en": "Access for {p0} will be blocked for 24 hours."
  },
  "room.ui.1033": {
    "ru": "Вопросы участника и ответы оракула будут удалены без возможности восстановления через историю версий.",
    "en": "The participant’s questions and oracle answers will be deleted and cannot be restored through version history."
  },
  "room.ui.1034": {
    "ru": "Ограничение привязано к браузеру. Участник может обойти его через другой браузер или режим инкогнито.",
    "en": "The restriction is tied to the browser. The participant can bypass it using another browser or private mode."
  },
  "room.ui.1035": {
    "ru": "совпадает IP-адрес",
    "en": "matching IP address"
  },
  "room.ui.1036": {
    "ru": "IP-адрес совпадает с адресом заблокированного участника. ",
    "en": "The IP address matches a blocked participant. "
  },
  "room.ui.1037": {
    "ru": "Это не подтверждает, что вернулся тот же человек: общий адрес может быть у ",
    "en": "This does not confirm it is the same person: an address can be shared by "
  },
  "room.ui.1038": {
    "ru": "всей аудитории в одной сети.",
    "en": "the whole class on one network."
  },
  "room.ui.1039": {
    "ru": "браузер без метки",
    "en": "browser without a device mark"
  },
  "room.ui.1040": {
    "ru": "Браузер не сохранил метку устройства. Ограничение доступа может не сохраниться после повторного входа.",
    "en": "The browser did not store a device mark. The access restriction may not persist after signing in again."
  },
  "room.ui.1041": {
    "ru": "недавно вошёл",
    "en": "recently joined"
  },
  "room.ui.1042": {
    "ru": "Первый вход в эту комнату был менее пяти минут назад.",
    "en": "First joined this room less than five minutes ago."
  },
  "room.ui.1043": {
    "ru": "браузер заблокировал буфер обмена",
    "en": "the browser refused the clipboard"
  },
  "room.ui.1044": {
    "ru": "Нет связи с сервером. Повторите запуск после подключения",
    "en": "No connection to the server. Try running again after reconnecting"
  },
  "room.ui.1045": {
    "ru": "ещё пишут",
    "en": "still writing"
  },
  "room.ui.1046": {
    "ru": "верно",
    "en": "correct"
  },
  "room.ui.1047": {
    "ru": "неверно",
    "en": "incorrect"
  },
  "room.ui.1048": {
    "ru": "ошибка запуска",
    "en": "run error"
  },
  "room.ui.1049": {
    "ru": "выполнена",
    "en": "completed"
  },
  "room.ui.1050": {
    "ru": "не запускали",
    "en": "not run"
  },
  "room.ui.1051": {
    "ru": "(пусто)",
    "en": "(empty)"
  },
  "room.ui.1054": {
    "ru": {
      "one": "{count} попытка",
      "few": "{count} попытки",
      "many": "{count} попыток",
      "other": "{count} попыток"
    },
    "en": {
      "one": "{count} attempt",
      "other": "{count} attempts"
    }
  },
  "room.ui.1055": {
    "ru": {
      "one": "{count} сдал",
      "few": "{count} сдали",
      "many": "{count} сдали",
      "other": "{count} сдали"
    },
    "en": {
      "one": "{count} submitted",
      "other": "{count} submitted"
    }
  },
  "room.ui.1056": {
    "ru": { "one": "{count} черновик", "few": "{count} черновика", "many": "{count} черновиков", "other": "{count} черновика" },
    "en": { "one": "{count} draft", "other": "{count} drafts" }
  },
  "room.ui.1057": {
    "ru": {
      "one": "{count} разный ответ",
      "few": "{count} разных ответа",
      "many": "{count} разных ответов",
      "other": "{count} разных ответов"
    },
    "en": {
      "one": "{count} different answer",
      "other": "{count} different answers"
    }
  },
  "room.ui.1058": {
    "ru": {
      "one": "{count} сдал из {total}",
      "few": "{count} сдали из {total}",
      "many": "{count} сдали из {total}",
      "other": "{count} сдали из {total}"
    },
    "en": {
      "one": "{count} submitted out of {total}",
      "other": "{count} submitted out of {total}"
    }
  },
  "room.ui.1059": {
    "ru": "в очереди на запуск",
    "en": "queued to run"
  },
  "room.ui.1060": {
    "ru": "выполняется",
    "en": "running"
  },
  "room.ui.1061": {
    "ru": "запускали вы",
    "en": "run by you"
  },
  "room.ui.1063": {
    "ru": "вы {p0}-й в очереди",
    "en": "you are number {p0} in the queue"
  },
  "room.ui.1064": {
    "ru": "{p0} из {p1}",
    "en": "{p0} of {p1}"
  },
  "room.ui.1067": {
    "ru": "В комнату сейчас заходит много людей — пробую ещё раз…",
    "en": "Many people are joining the room — trying again…"
  },
  "room.ui.1076": {
    "ru": "комната",
    "en": "the room"
  },
  "room.ui.1078": {
    "ru": "Открыть консилиум в этой ячейке",
    "en": "Open council in this cell"
  },
  "room.ui.1079": {
    "ru": "Открыть ячейку: пишут вместе",
    "en": "Open this cell: they write together"
  },
  "room.ui.1080": {
    "ru": "Изменить доступ к ячейке",
    "en": "Change cell access"
  },
  "room.ui.1081": {
    "ru": "Закрыть ячейку",
    "en": "Close cell"
  },
  "room.ui.1082": {
    "ru": "Открыть консилиум в этой ячейке · удержать — выбрать доступ",
    "en": "Open council in this cell · hold to choose access"
  },
  "room.ui.1083": {
    "ru": "Закрыть ячейку · удержать — выбрать доступ",
    "en": "Close cell · hold to choose access"
  },
  "room.ui.1084": {
    "ru": "Открыть ячейку: пишут вместе · удержать — выбрать доступ",
    "en": "Open this cell: they write together · hold to choose access"
  },
  "room.ui.1085": {
    "ru": "Консилиум · щелчок — настроить доступ к ячейке",
    "en": "Council · click to configure cell access"
  },
  "room.ui.1091": {
    "ru": "На этом занятии это делает преподаватель",
    "en": "In this class, the teacher does this"
  },
  "room.ui.1092": {
    "ru": "Печатать в ячейках может только преподаватель",
    "en": "Only the teacher can type in cells"
  },
  "room.ui.1093": {
    "ru": "Запускать ячейки и команды терминала может только преподаватель",
    "en": "Only the teacher can run cells and terminal commands"
  },
  "room.ui.1094": {
    "ru": "Запускайте по одной ячейке",
    "en": "Run one cell at a time"
  },
  "room.ui.1095": {
    "ru": "Запускать всю тетрадь может только преподаватель",
    "en": "Only the teacher can run the whole notebook"
  },
  "room.ui.1096": {
    "ru": "Можно добавлять ячейки. Удалять и переставлять их может только преподаватель",
    "en": "You can add cells. Only the teacher can delete and reorder them"
  },
  "room.ui.1097": {
    "ru": "Добавлять, удалять и переставлять ячейки может только преподаватель",
    "en": "Only the teacher can add, delete and reorder cells"
  },
  "room.ui.1098": {
    "ru": "Очищать весь вывод может только преподаватель",
    "en": "Only the teacher can clear all output"
  },
  "room.ui.1099": {
    "ru": "Перезапускать ядро может только преподаватель",
    "en": "Only the teacher can restart the kernel"
  },
  "room.ui.1100": {
    "ru": "Загружать и править файлы может только преподаватель",
    "en": "Only the teacher can upload and edit files"
  },
  "room.ui.1101": {
    "ru": "Режим работы оракула с файлами отключён",
    "en": "Oracle file editing mode is disabled"
  },
  "room.ui.1102": {
    "ru": "Режим работы оракула с файлами доступен только преподавателю",
    "en": "Oracle file editing mode is available only to the teacher"
  },
  "room.ui.1103": {
    "ru": "Выводить документ на общий экран может только преподаватель",
    "en": "Only the teacher can put a document on the shared screen"
  },
  "room.ui.1104": {
    "ru": "Консилиум ведёт преподаватель",
    "en": "The teacher leads the council"
  },
  "room.ui.1105": {
    "ru": "Эту ячейку редактирует и запускает только преподаватель",
    "en": "Only the teacher can edit and run this cell"
  },
  "room.ui.1106": {
    "ru": "Консилиум закрыт. Ваш текст доступен в черновике",
    "en": "Council is closed. Your text is available in the draft"
  },
  "room.ui.1107": {
    "ru": "На этом занятии можно запускать по одной ячейке. Ваша ячейка уже выполняется или стоит в очереди.",
    "en": "This class allows one cell run at a time. Your cell is already running or queued."
  },
  "room.ui.1112": {
    "ru": "запускает ячейку {p0}",
    "en": "running cell {p0}"
  },
  "room.ui.1113": {
    "ru": "в терминале",
    "en": "in the terminal"
  },
  "room.ui.1114": {
    "ru": "спрашивает оракула",
    "en": "asking the oracle"
  },
  "room.ui.1115": {
    "ru": "правит ячейку {p0}",
    "en": "editing cell {p0}"
  },
  "room.ui.1116": {
    "ru": "вкладка",
    "en": "tab"
  },
  "room.ui.1117": {
    "ru": "вкладки",
    "en": "tabs"
  },
  "room.ui.1118": {
    "ru": "вкладок",
    "en": "tabs"
  },
  "room.ui.1119": {
    "ru": "Не удалось сохранить правило: нет связи с сервером.",
    "en": "Could not save the rule: no connection to the server."
  },
  "room.ui.1120": {
    "ru": "Не удалось сохранить правило: вас удалили с занятия.",
    "en": "Could not save the rule: you were removed from the class."
  },
  "room.ui.1121": {
    "ru": "Не удалось сохранить правило: изменять правила может только преподаватель.",
    "en": "Could not save the rule: only the teacher can change rules."
  },
  "room.ui.1122": {
    "ru": "Не удалось сохранить правило: войдите на занятие заново.",
    "en": "Could not save the rule: sign in to the class again."
  },
  "room.ui.1123": {
    "ru": "Не удалось сохранить правило: занятие не найдено.",
    "en": "Could not save the rule: class not found."
  },
  "room.ui.1124": {
    "ru": "Не удалось сохранить правило. Попробуйте ещё раз.",
    "en": "Could not save the rule. Try again."
  },
  "room.ui.1127": {
    "ru": "Все",
    "en": "Everyone"
  },
  "room.ui.1128": {
    "ru": "Когда открываю ячейку студентам",
    "en": "When I open a cell to students"
  },
  "room.ui.1129": {
    "ru": "Что делает замок на ячейке. «Пишут вместе» — одна общая ячейка на всех. «Каждый отвечает сам» — у каждого свой ответ, а вы видите все ответы в пульте (консилиум).",
    "en": "What the lock on a cell does. “They write together”: one shared cell for everyone. “Each answers alone”: every student gets an answer of their own, and you see them all in the console (Council)."
  },
  "room.ui.1130": {
    "ru": "Пишут вместе",
    "en": "They write together"
  },
  "room.ui.1131": {
    "ru": "Каждый отвечает сам",
    "en": "Each answers alone"
  },
  "room.ui.1132": {
    "ru": "Печатать в ячейках",
    "en": "Type in cells"
  },
  "room.ui.1133": {
    "ru": "Кто может менять текст ячеек. При «Преподаватель» отдельную ячейку всё равно можно открыть студентам замком.",
    "en": "Who can change the text of cells. With “Teacher”, you can still open a single cell to students with its lock."
  },
  "room.ui.1134": {
    "ru": "Запускать код",
    "en": "Run code"
  },
  "room.ui.1135": {
    "ru": "Ячейки, файлы и терминал — одним правилом. «По одной» — у студента в тетради не больше одной ячейки: считающейся или в очереди.",
    "en": "Cells, files and the terminal follow this one rule. “One at a time”: a student has at most one cell per notebook queued or running."
  },
  "room.ui.1136": {
    "ru": "По одной",
    "en": "One at a time"
  },
  "room.ui.1137": {
    "ru": "Добавлять и удалять ячейки",
    "en": "Add and remove cells"
  },
  "room.ui.1138": {
    "ru": "Добавлять, удалять и переставлять ячейки. «Только добавлять» — студенты добавляют, удаляете и переставляете вы.",
    "en": "Adding, deleting and reordering cells. “Add only”: students add; you delete and reorder."
  },
  "room.ui.1139": {
    "ru": "Только добавлять",
    "en": "Add only"
  },
  "room.ui.1140": {
    "ru": "Выводить документ на общий экран",
    "en": "Put a document on the shared screen"
  },
  "room.ui.1141": {
    "ru": "Кто может показать PDF или файл всем на общем экране. Листать у себя студенты могут всегда.",
    "en": "Who can show a PDF or a file to everyone on the shared screen. Students can always browse documents on their own."
  },
  "room.ui.1142": {
    "ru": "Загружать и править файлы",
    "en": "Upload and edit files"
  },
  "room.ui.1143": {
    "ru": "Общая папка занятия: загрузить, создать, изменить файл. Скачивать могут все; удаляете и переименовываете только вы.",
    "en": "The class’s shared folder: upload, create or change a file. Anyone can download; only you delete and rename."
  },
  "room.ui.1144": {
    "ru": "Оракул в режиме «Сделать»",
    "en": "Oracle in Act mode"
  },
  "room.ui.1145": {
    "ru": "Для кого оракул сам читает и меняет файлы и запускает код. Правки ячеек применяются сразу; отмена возвращает файлы, но не последствия запуска.",
    "en": "For whom the oracle reads and changes files and runs code by itself. Cell edits apply at once; undo restores files, not the effects of running code."
  },
  "room.ui.1146": {
    "ru": "Никто",
    "en": "Nobody"
  },
  "room.ui.1147": {
    "ru": "Вопросов оракулу в час",
    "en": "Oracle questions per hour"
  },
  "room.ui.1148": {
    "ru": "На одного студента; вас лимит не касается. Пусто — как на сервере, выше серверного не поднять.",
    "en": "Per student; the limit does not apply to you. Blank: as on the server; it cannot go above the server’s."
  },
  "room.ui.1149": {
    "ru": "в час",
    "en": "per hour"
  },
  "room.ui.1150": {
    "ru": "оракул выключен",
    "en": "oracle disabled"
  },
  "room.ui.1151": {
    "ru": "{p0} в час",
    "en": "{p0} per hour"
  },
  "room.ui.1152": {
    "ru": "Пауза между вопросами оракулу",
    "en": "Pause between oracle questions"
  },
  "room.ui.1153": {
    "ru": "Сколько секунд студент ждёт перед следующим вопросом; вас не касается. Пусто — как на сервере, меньше серверного не поставить.",
    "en": "How many seconds a student waits before the next question; does not apply to you. Blank: as on the server; it cannot go below the server’s."
  },
  "room.ui.1154": {
    "ru": "сек",
    "en": "sec"
  },
  "room.ui.1155": {
    "ru": "без промежутка",
    "en": "no interval"
  },
  "room.ui.1156": {
    "ru": "раз в {p0} сек",
    "en": "every {p0} sec"
  },
  "room.ui.1157": {
    "ru": "Смотреть историю версий",
    "en": "View version history"
  },
  "room.ui.1158": {
    "ru": "Кто видит прошлые версии тетради и авторов правок.",
    "en": "Who can see earlier versions of the notebook and who changed what."
  },
  "room.ui.1159": {
    "ru": "Перезапускать ядро",
    "en": "Restart the kernel"
  },
  "room.ui.1160": {
    "ru": "Перезапуск сбрасывает переменные тетради у всех, кто в ней работает; текст и файлы остаются. В личной тетради ядро перезапускает её автор.",
    "en": "A restart clears the notebook’s variables for everyone working in it; text and files stay. In a personal notebook its author restarts the kernel."
  },
  "room.ui.1161": {
    "ru": "Очищать весь вывод",
    "en": "Clear all output"
  },
  "room.ui.1162": {
    "ru": "Стереть разом вывод всех ячеек тетради, историю терминала и ленту оракула. Вывод одной ячейки чистит тот, кто может её править; в личной тетради — её автор.",
    "en": "Wipe the output of every cell in the notebook, the terminal history and the oracle feed at once. One cell’s output is cleared by whoever may edit it; in a personal notebook, by its author."
  },
  "room.ui.1163": {
    "ru": "Остановить выполняющуюся ячейку",
    "en": "Stop the running cell"
  },
  "room.ui.1164": {
    "ru": "Остановить запуск может преподаватель или запустивший ячейку",
    "en": "Only the host, or whoever started it, can stop a run"
  },
  "room.ui.1165": {
    "ru": "Убрать эту ячейку из очереди на запуск",
    "en": "Take this cell out of the run queue"
  },
  "room.ui.1166": {
    "ru": "Убрать эту ячейку из очереди",
    "en": "Take this cell out of the queue"
  },
  "room.ui.1167": {
    "ru": "Убрать ячейку из очереди может преподаватель или поставивший её в очередь",
    "en": "Only the host, or whoever queued it, can take it out of the queue"
  },
  "room.ui.1168": {
    "ru": "Запустить ячейку",
    "en": "Run cell"
  },
  "room.ui.1169": {
    "ru": "На этом занятии ячейки запускает только преподаватель",
    "en": "This class is set so only the teacher runs cells"
  },
  "room.ui.1172": {
    "ru": "Занятие удалено. Запросите у преподавателя другую ссылку.",
    "en": "This class was deleted. Ask the teacher for another class link."
  },
  "room.ui.1173": {
    "ru": "Сервер не сохранил эту правку.",
    "en": "The server did not save this edit."
  },
  "room.ui.1174": {
    "ru": "Не удалось синхронизировать тетрадь после двух попыток. Закройте другие вкладки этой комнаты и перезагрузите страницу.",
    "en": "Could not sync the notebook after two attempts. Close other tabs for this room and reload the page."
  },
  "room.ui.1175": {
    "ru": "Сервер дважды отклонил изменения из этой вкладки. Закройте другие вкладки этой комнаты и перезагрузите страницу.",
    "en": "The server rejected changes from this tab twice. Close other tabs for this room and reload the page."
  },
  "room.ui.1177": {
    "ru": "«{p0}» нельзя переместить: путь к содержимому превысит {p1} символов.",
    "en": "Cannot move “{p0}”: a nested path would exceed {p1} characters."
  },
  "room.ui.1178": {
    "ru": "«{p0}» в комнате больше нет.",
    "en": "“{p0}” is no longer in the room."
  },
  "room.ui.1179": {
    "ru": "«{p0}» нельзя переместить внутрь себя.",
    "en": "Cannot move “{p0}” inside itself."
  },
  "room.ui.1180": {
    "ru": "«{p0}» в папке «{p1}» уже есть.",
    "en": "“{p0}” already exists in folder “{p1}”."
  },
  "room.ui.1181": {
    "ru": "«{p0}» в корне комнаты уже есть.",
    "en": "“{p0}” already exists in the room root."
  },
  "room.ui.1182": {
    "ru": "Допустимая глубина пути — до {p0} уровней.",
    "en": "Paths can be up to {p0} levels deep."
  },
  "room.ui.1183": {
    "ru": "Путь до «{p0}» длиннее {p1} символов.",
    "en": "The path to “{p0}” exceeds {p1} characters."
  },
  "room.ui.1184": {
    "ru": "{p0} КБ",
    "en": "{p0} KB"
  },
  "room.ui.1185": {
    "ru": "{p0} МБ",
    "en": "{p0} MB"
  },
  "room.ui.1186": {
    "ru": "только что",
    "en": "just now"
  },
  "room.ui.1187": {
    "ru": "{p0} мин назад",
    "en": "{p0}m ago"
  },
  "room.ui.1188": {
    "ru": "{p0} ч назад",
    "en": "{p0}h ago"
  },
  "room.ui.1190": {
    "ru": "{p0} с",
    "en": "{p0}s"
  },
  "room.ui.1191": {
    "ru": "{p0} мин {p1} с",
    "en": "{p0}m {p1}s"
  },
  "room.ui.1192": {
    "ru": "{p0} ч {p1} мин",
    "en": "{p0}h {p1}m"
  },
  "room.ui.1193": {
    "ru": "{p0} мин {p1} с",
    "en": "{p0}m {p1}s"
  },
  "room.ui.1194": {
    "ru": "{p0} ч {p1} мин",
    "en": "{p0}h {p1}m"
  },
  "room.ui.1195": {
    "ru": "{p0} ГБ",
    "en": "{p0} GB"
  },
  "room.ui.1196": {
    "ru": "{p0} МБ",
    "en": "{p0} MB"
  },
  "room.ui.1197": {
    "ru": "ещё не собрано",
    "en": "never built"
  },
  "room.ui.1198": {
    "ru": "собрано {p0} дн. назад",
    "en": "built {p0} days ago"
  },
  "room.ui.1199": {
    "ru": "собрано {p0} ч назад",
    "en": "built {p0}h ago"
  },
  "room.ui.1200": {
    "ru": "собрано только что",
    "en": "built just now"
  },
  "room.ui.1210": {
    "ru": "Недействительная ссылка на занятие",
    "en": "This class link is not valid"
  },
  "room.ui.1211": {
    "ru": "Не удалось открыть занятие",
    "en": "Could not open this class"
  },
  "room.ui.1212": {
    "ru": "Проверьте, что ссылка скопирована целиком, или запросите у преподавателя действующую ссылку.",
    "en": "Check that you copied the full link, or ask the teacher for the current class link."
  },
  "room.ui.1213": {
    "ru": "Вернуться в Colloq",
    "en": "Back to Colloq"
  },
  "room.ui.1214": {
    "ru": "Входим в комнату…",
    "en": "Joining the room…"
  },
  "room.ui.1219": {
    "ru": "Ваш сеанс истёк. Введите имя, чтобы вернуться на занятие.",
    "en": "Your sign-in expired. Enter your name to rejoin the class."
  },
  "room.ui.1220": {
    "ru": "Сервер не ответил",
    "en": "The server did not respond"
  },
  "room.ui.1221": {
    "ru": "Ссылка на пульт недействительна. Создайте новую ссылку в комнате.",
    "en": "The console link is invalid. Create a new link in the room."
  },
  "room.extra.26": {
    "ru": "пишет",
    "en": "writing"
  },
  "room.extra.27": {
    "ru": "черновики",
    "en": "drafts"
  },
  "room.extra.31": {
    "ru": "{p0} {p1} — вывод в терминале",
    "en": "{p0} {p1} — output in the terminal"
  },
  "room.extra.55": {
    "ru": "Вернуть проекцию",
    "en": "Restore projection"
  },
  "room.extra.56": {
    "ru": "Затемнить проекцию",
    "en": "Dim projection"
  },
  "room.extra.83": {
    "ru": "Перо, {p0}",
    "en": "Pen, {p0}"
  },
  "room.extra.89": {
    "ru": "Развернуть заметки",
    "en": "Expand notes"
  },
  "room.extra.90": {
    "ru": "Свернуть заметки",
    "en": "Collapse notes"
  },
  "room.extra.98": {
    "ru": "Ячейка {p0}, выделена",
    "en": "Cell {p0}, selected"
  },
  "room.extra.99": {
    "ru": "Ячейка {p0}",
    "en": "Cell {p0}"
  },
  "room.extra.109": {
    "ru": "Консилиум: у каждого свой ответ. Преподаватель может выбрать ответ для общего разбора.",
    "en": "Council: each student has their own answer. The teacher can choose an answer to discuss with the class."
  },
  "room.extra.110": {
    "ru": "Эта ячейка открыта комнате",
    "en": "This cell is open to the room"
  },
  "room.extra.111": {
    "ru": "Закрыта — открыть её может преподаватель",
    "en": "Closed — the teacher can open it"
  },
  "room.extra.112": {
    "ru": "Ещё не запускалась",
    "en": "Not run yet"
  },
  "room.extra.113": {
    "ru": "Предыдущий запуск. Ядро было перезапущено",
    "en": "Previous run. The kernel was restarted"
  },
  "room.extra.114": {
    "ru": "Запуск {p0}",
    "en": "Run {p0}"
  },
  "room.extra.120": {
    "ru": "Редактировать текстовую ячейку",
    "en": "Edit this text cell"
  },
  "room.extra.121": {
    "ru": "Вверх",
    "en": "Move up"
  },
  "room.extra.122": {
    "ru": "Вниз",
    "en": "Move down"
  },
  "room.extra.124": {
    "ru": "Преобразовать в текст — M",
    "en": "Convert to text — M"
  },
  "room.extra.125": {
    "ru": "Преобразовать в код — Y",
    "en": "Convert to code — Y"
  },
  "room.extra.126": {
    "ru": "Преобразовать в Markdown",
    "en": "Convert to markdown"
  },
  "room.extra.127": {
    "ru": "Преобразовать в код",
    "en": "Convert to code"
  },
  "room.extra.128": {
    "ru": "Попросить оракула изменить ячейку",
    "en": "Ask the oracle to change this cell"
  },
  "room.extra.129": {
    "ru": "Очистить вывод ячейки",
    "en": "Clear this cell’s output"
  },
  "room.extra.131": {
    "ru": "Удалить ячейку",
    "en": "Delete cell"
  },
  "room.extra.132": {
    "ru": "Своя попытка, ячейка {p0}",
    "en": "Your attempt, cell {p0}"
  },
  "room.extra.133": {
    "ru": "Вставка не поместилась: в попытке не больше {p0} знаков, а с ней вышло бы {p1}.",
    "en": "Paste exceeds the limit: an attempt allows {p0} characters, but this would make {p1}."
  },
  "room.extra.135": {
    "ru": "Сдать — ⌘⇧↵",
    "en": "Submit — ⌘⇧↵"
  },
  "room.extra.136": {
    "ru": "Продолжить редактирование и снять отметку о сдаче",
    "en": "Continue editing and undo submission"
  },
  "room.extra.138": {
    "ru": "Запустить свою попытку — в очередь, по одному. {p0}",
    "en": "Run your attempt — queued, one at a time. {p0}"
  },
  "room.extra.139": {
    "ru": "Код",
    "en": "Code"
  },
  "room.extra.140": {
    "ru": "Текст",
    "en": "Text"
  },
  "room.extra.141": {
    "ru": "Пишите в Markdown…",
    "en": "Write in markdown…"
  },
  "room.extra.143": {
    "ru": "Черновик попытки, ячейка {p0}",
    "en": "Attempt draft, cell {p0}"
  },
  "room.extra.150": {
    "ru": "Запуск от {p0}",
    "en": "{p0} started this run"
  },
  "room.extra.151": {
    "ru": "Остановить выполняющуюся ячейку",
    "en": "Stop the running cell"
  },
  "room.extra.152": {
    "ru": "Остановить запуск может преподаватель или запустивший ячейку",
    "en": "Only the host, or whoever started it, can stop a run"
  },
  "room.extra.154": {
    "ru": "Убрать эту ячейку из очереди",
    "en": "Take this cell out of the queue"
  },
  "room.extra.158": {
    "ru": "{p0} в этой ячейке",
    "en": "{p0} is in this cell"
  },
  "room.extra.177": {
    "ru": "Запустить все ячейки с кодом",
    "en": "Run every code cell"
  },
  "room.extra.180": {
    "ru": "Удерживайте, чтобы перезапустить ядро — все переменные будут сброшены",
    "en": "Hold to restart the kernel — every variable is lost"
  },
  "room.extra.181": {
    "ru": "Очистить все выводы",
    "en": "Clear every output"
  },
  "room.extra.182": {
    "ru": "Форматировать ячейки с кодом через Black с длиной строки 100 символов. Ячейки с синтаксическими ошибками пропускаются.",
    "en": "Format code cells with Black, using a 100-character line limit. Cells with syntax errors are skipped."
  },
  "room.extra.184": {
    "ru": "Перезапустить ядро",
    "en": "Restart the kernel"
  },
  "room.extra.217": {
    "ru": "Что сделать с файлами занятия…",
    "en": "What to do with the class files…"
  },
  "room.extra.218": {
    "ru": "Спросить про {p0}…",
    "en": "Ask about {p0}…"
  },
  "room.extra.219": {
    "ru": "Вопрос по материалам занятия…",
    "en": "A question about the class materials…"
  },
  "room.extra.220": {
    "ru": "Ещё {p0} с",
    "en": "{p0} sec remaining"
  },
  "room.extra.221": {
    "ru": "Отправить",
    "en": "Send"
  },
  "room.extra.223": {
    "ru": "человек",
    "en": "person"
  },
  "room.extra.224": {
    "ru": "человека",
    "en": "people"
  },
  "room.extra.232": {
    "ru": "Что сделать с участником: {p0}",
    "en": "Participant actions: {p0}"
  },
  "room.extra.238": {
    "ru": "Перейти к ячейке {p0}",
    "en": "Go to cell {p0}"
  },
  "room.extra.239": {
    "ru": "Спрашивали про ячейки {p0} — перейти к первой",
    "en": "Asked about cells {p0} — go to the first"
  },
  "room.extra.242": {
    "ru": "Вопрос отправляется",
    "en": "Sending question"
  },
  "room.extra.243": {
    "ru": "Остановить чужой вопрос может преподаватель",
    "en": "Only the teacher can stop someone else’s question"
  },
  "room.extra.258": {
    "ru": "Новый файл в {p0}",
    "en": "New file in {p0}"
  },
  "room.extra.259": {
    "ru": "Новый файл",
    "en": "New file"
  },
  "room.extra.260": {
    "ru": "Новая тетрадь в {p0}",
    "en": "New notebook in {p0}"
  },
  "room.extra.261": {
    "ru": "Новая тетрадь",
    "en": "New notebook"
  },
  "room.extra.262": {
    "ru": "Новая папка в {p0}",
    "en": "New folder in {p0}"
  },
  "room.extra.263": {
    "ru": "Новая папка",
    "en": "New folder"
  },
  "room.extra.265": {
    "ru": "Раскрыть",
    "en": "Expand"
  },
  "room.extra.266": {
    "ru": "Свернуть",
    "en": "Collapse"
  },
  "room.extra.269": {
    "ru": "{p0} — открыть",
    "en": "{p0} — open"
  },
  "room.extra.270": {
    "ru": "{p0} — здесь",
    "en": "{p0} — here"
  },
  "room.extra.275": {
    "ru": "Достигнут лимит глубины дерева файлов. Содержимое папки можно посмотреть из ячейки через os.listdir().",
    "en": "The file tree depth limit was reached. Inspect the folder contents from a cell using os.listdir()."
  },
  "room.extra.284": {
    "ru": "кто-то",
    "en": "someone"
  },
  "room.extra.287": {
    "ru": "Удалил {p0}",
    "en": "Removed by {p0}"
  },
  "room.extra.288": {
    "ru": "Очистить историю терминала для всех",
    "en": "Clear terminal history for everyone"
  },
  "room.extra.291": {
    "ru": "Кто-то",
    "en": "Someone"
  },
  "room.extra.296": {
    "ru": "{p0} не удалось открыть как изображение.",
    "en": "Could not open {p0} as an image."
  },
  "room.extra.297": {
    "ru": "Страница {p0}",
    "en": "Page {p0}"
  },
  "room.extra.300": {
    "ru": "{p0} здесь",
    "en": "{p0} is here"
  },
  "room.extra.401": {
    "ru": "Вернуться в Colloq",
    "en": "Back to Colloq"
  },
  "room.extra.402": {
    "ru": "Открыть курс «{p0}»",
    "en": "Open course “{p0}”"
  },
  "room.extra.405": {
    "ru": "Последнее известное состояние — связь прервалась",
    "en": "Last known — the connection dropped"
  },
  "room.extra.407": {
    "ru": "Файлы и участники — {p0}B",
    "en": "Files and people — {p0}B"
  },
  "room.extra.408": {
    "ru": "Терминал, журнал ядра и история — {p0}J или Ctrl+`",
    "en": "Terminal, kernel log and history — {p0}J or Ctrl+`"
  },
  "room.extra.409": {
    "ru": "{p0} непрочитанных сообщений ядра",
    "en": "{p0} unread kernel messages"
  },
  "room.extra.411": {
    "ru": "Продолжить занятие с прежними правилами доступа",
    "en": "Resume the class with previous access rules"
  },
  "room.extra.412": {
    "ru": "Закончить занятие — участникам останется чтение",
    "en": "End class — participants will have read-only access"
  },
  "room.extra.453": {
    "ru": "попытка",
    "en": "attempt"
  },
  "room.extra.454": {
    "ru": "попытки",
    "en": "attempts"
  },
  "room.extra.455": {
    "ru": "попыток",
    "en": "attempts"
  },
  "room.extra.456": {
    "ru": "сдал",
    "en": "submitted"
  },
  "room.extra.457": {
    "ru": "сдали",
    "en": "submitted"
  },
  "room.extra.458": {
    "ru": "разный ответ",
    "en": "different answer"
  },
  "room.extra.459": {
    "ru": "разных ответа",
    "en": "different answers"
  },
  "room.extra.460": {
    "ru": "разных ответов",
    "en": "different answers"
  },
  "room.extra.461": {
    "ru": "Загруженные файлы видит вся группа",
    "en": "Uploaded files are visible to the whole group"
  },
  "room.confirm.showNamed": {
    "ru": "Показать классу вариант {name}? Его код появится подписанной плашкой под ячейкой у всех; текст ячейки не изменится, убрать можно одним нажатием.",
    "en": "Show {name}’s answer to the class? Their code appears as a signed block under the cell for everyone; the cell text does not change, and one press takes it off."
  },
  "room.confirm.showAnswer": {
    "ru": "Показать классу этот вариант? Его код появится подписанной плашкой под ячейкой у всех; текст ячейки не изменится, убрать можно одним нажатием.",
    "en": "Show this answer to the class? The code appears as a signed block under the cell for everyone; the cell text does not change, and one press takes it off."
  },
  "room.duration.seconds": {
    "ru": "{count} с",
    "en": "{count}s"
  },
  "room.oracle.stepAt": {
    "ru": "+{p0}",
    "en": "+{p0}"
  },
  "room.oracle.progress": {
    "ru": "шаг {p0} · {p1}",
    "en": "step {p0} · {p1}"
  },
  "room.oracle.stalled": {
    "ru": "шаг {p0} · ждём ответа модели уже {p1}",
    "en": "step {p0} · waiting for the model for {p1}"
  },
  "room.bytes": {
    "ru": "{count} Б",
    "en": "{count} B"
  },
  "room.mark.fox": {
    "ru": "лиса",
    "en": "fox"
  },
  "room.mark.turtle": {
    "ru": "черепаха",
    "en": "turtle"
  },
  "room.mark.octopus": {
    "ru": "осьминог",
    "en": "octopus"
  },
  "room.mark.owl": {
    "ru": "сова",
    "en": "owl"
  },
  "room.mark.bee": {
    "ru": "пчела",
    "en": "bee"
  },
  "room.mark.dolphin": {
    "ru": "дельфин",
    "en": "dolphin"
  },
  "room.mark.butterfly": {
    "ru": "бабочка",
    "en": "butterfly"
  },
  "room.mark.penguin": {
    "ru": "пингвин",
    "en": "penguin"
  },
  "room.mark.flamingo": {
    "ru": "фламинго",
    "en": "flamingo"
  },
  "room.mark.koala": {
    "ru": "коала",
    "en": "koala"
  },
  "room.mark.hedgehog": {
    "ru": "ёж",
    "en": "hedgehog"
  },
  "room.mark.whale": {
    "ru": "кит",
    "en": "whale"
  },
  "room.mark.parrot": {
    "ru": "попугай",
    "en": "parrot"
  },
  "room.mark.ladybird": {
    "ru": "божья коровка",
    "en": "ladybird"
  },
  "room.mark.shark": {
    "ru": "акула",
    "en": "shark"
  },
  "room.mark.frog": {
    "ru": "лягушка",
    "en": "frog"
  },
  "room.mark.deer": {
    "ru": "олень",
    "en": "deer"
  },
  "room.mark.squirrel": {
    "ru": "белка",
    "en": "squirrel"
  },
  "room.mark.bat": {
    "ru": "летучая мышь",
    "en": "bat"
  },
  "room.mark.wolf": {
    "ru": "волк",
    "en": "wolf"
  },
  "room.mark.eagle": {
    "ru": "орёл",
    "en": "eagle"
  },
  "room.mark.pufferfish": {
    "ru": "рыба-фугу",
    "en": "pufferfish"
  },
  "room.mark.scorpion": {
    "ru": "скорпион",
    "en": "scorpion"
  },
  "room.mark.snail": {
    "ru": "улитка",
    "en": "snail"
  },
  "room.mark.sauropod": {
    "ru": "зауропод",
    "en": "sauropod"
  },
  "room.mark.T. rex": {
    "ru": "тираннозавр",
    "en": "T. rex"
  },
  "room.mark.crocodile": {
    "ru": "крокодил",
    "en": "crocodile"
  },
  "room.mark.peacock": {
    "ru": "павлин",
    "en": "peacock"
  },
  "room.mark.badger": {
    "ru": "барсук",
    "en": "badger"
  },
  "room.mark.camel": {
    "ru": "верблюд",
    "en": "camel"
  },
  "room.mark.sloth": {
    "ru": "ленивец",
    "en": "sloth"
  },
  "room.mark.otter": {
    "ru": "выдра",
    "en": "otter"
  },
  "room.mark.beaver": {
    "ru": "бобр",
    "en": "beaver"
  },
  "room.mark.leopard": {
    "ru": "леопард",
    "en": "leopard"
  },
  "room.mark.zebra": {
    "ru": "зебра",
    "en": "zebra"
  },
  "room.mark.giraffe": {
    "ru": "жираф",
    "en": "giraffe"
  },
  "room.mark.kangaroo": {
    "ru": "кенгуру",
    "en": "kangaroo"
  },
  "room.mark.elephant": {
    "ru": "слон",
    "en": "elephant"
  },
  "room.mark.rhino": {
    "ru": "носорог",
    "en": "rhino"
  },
  "room.mark.hippo": {
    "ru": "бегемот",
    "en": "hippo"
  },
  "room.mark.mark": {
    "ru": "метка",
    "en": "mark"
  },
  "room.mark.taken": {
    "ru": "{name} — занята",
    "en": "{name} — taken"
  },
  "room.mark.takenCount": {
    "ru": "· занято: {count}",
    "en": "· {count} taken"
  },
  "room.mark.owned": {
    "ru": "Ваша метка — {name}",
    "en": "The {name} is yours"
  },
  "room.cell.label": {
    "ru": "{type}, ячейка {count}",
    "en": "{type} cell {count}"
  },
  "room.cell.waitingInput": {
    "ru": "Ячейка ждёт ввода",
    "en": "The cell is waiting for input"
  },
  "room.kernel.starting": {
    "ru": "запускается…",
    "en": "starting…"
  },
  "room.kernel.restarting": {
    "ru": "перезапускается…",
    "en": "restarting…"
  },
  "room.kernel.state.off": {
    "ru": "НЕ ЗАПУЩЕНО",
    "en": "NOT RUNNING"
  },
  "room.kernel.state.offWhy": {
    "ru": "Ядро этой тетради поднимется при первом запуске ячейки — или когда вы наведёте на имя за справкой",
    "en": "This notebook’s kernel starts with the first cell you run — or when you hover a name for help"
  },
  "room.kernel.state.starting": {
    "ru": "ЗАПУСК",
    "en": "STARTING"
  },
  "room.kernel.state.restarting": {
    "ru": "ПЕРЕЗАПУСК",
    "en": "RESTARTING"
  },
  "room.kernel.state.idle": {
    "ru": "ГОТОВО",
    "en": "IDLE"
  },
  "room.kernel.state.busy": {
    "ru": "ВЫПОЛНЯЕТСЯ",
    "en": "RUNNING"
  },
  "room.kernel.state.dead": {
    "ru": "ЯДРО ОСТАНОВЛЕНО",
    "en": "KERNEL STOPPED"
  },
  "room.kernel.unschedulable.memory": {
    "ru": "Сервер не может выделить комнате {gb} ГБ: память узла занята другими комнатами — уменьшите память этой или других комнат или закройте ненужные.",
    "en": "The server can’t give this room {gb} GB: the node’s memory is taken by other rooms — lower the memory of this room or of others, or close rooms you don’t need."
  },
  "room.kernel.unschedulable.memoryAny": {
    "ru": "Серверу не хватает памяти для этой комнаты: память узла занята другими комнатами — уменьшите память этой или других комнат или закройте ненужные.",
    "en": "The server doesn’t have enough memory for this room: the node’s memory is taken by other rooms — lower the memory of this room or of others, or close rooms you don’t need."
  },
  "room.kernel.unschedulable.cpu": {
    "ru": {
      "one": "Сервер не может выделить комнате {count} ядро: процессор узла занят другими комнатами — уменьшите число ядер этой или других комнат или закройте ненужные.",
      "few": "Сервер не может выделить комнате {count} ядра: процессор узла занят другими комнатами — уменьшите число ядер этой или других комнат или закройте ненужные.",
      "many": "Сервер не может выделить комнате {count} ядер: процессор узла занят другими комнатами — уменьшите число ядер этой или других комнат или закройте ненужные.",
      "other": "Сервер не может выделить комнате {count} ядра: процессор узла занят другими комнатами — уменьшите число ядер этой или других комнат или закройте ненужные."
    },
    "en": {
      "one": "The server can’t give this room {count} CPU core: the node’s processor is taken by other rooms — lower the core count of this room or of others, or close rooms you don’t need.",
      "other": "The server can’t give this room {count} CPU cores: the node’s processor is taken by other rooms — lower the core count of this room or of others, or close rooms you don’t need."
    }
  },
  "room.kernel.unschedulable.cpuAny": {
    "ru": "Серверу не хватает процессора для этой комнаты: ядра узла заняты другими комнатами — уменьшите число ядер этой или других комнат или закройте ненужные.",
    "en": "The server doesn’t have enough CPU for this room: the node’s cores are taken by other rooms — lower the core count of this room or of others, or close rooms you don’t need."
  },
  "room.kernel.unschedulable.gpu": {
    "ru": "Сервер не может выделить комнате видеокарту: все видеокарты узла заняты другими комнатами — закройте комнату, которая держит видеокарту, или выберите для этой окружение без GPU.",
    "en": "The server can’t give this room a GPU: every GPU on the node is held by other rooms — close a room that holds one, or pick an environment without a GPU for this room."
  },
  "room.kernel.unschedulable.other": {
    "ru": "Kubernetes не может разместить эту комнату на узле, и дело не в памяти, процессоре или видеокарте. Передайте администратору сервера: причина — в событиях кластера (kubectl get events).",
    "en": "Kubernetes can’t place this room on the node, and it isn’t memory, CPU or a GPU. Pass this on to the server administrator: the reason is in the cluster events (kubectl get events)."
  },
  "room.kernel.memory.title": {
    "ru": "Не хватает памяти на сервере",
    "en": "The server is out of memory"
  },
  "room.kernel.memory.body": {
    "ru": "Другие занятия заняли память под свои ядра. Попробуйте через пару минут — или попросите владельца сервера остановить простаивающие.",
    "en": "Other classes have taken the memory for their kernels. Try again in a couple of minutes — or ask the server owner to stop the idle ones."
  },
  "room.kernel.memory.bodyOwner": {
    "ru": "Другие занятия заняли память под свои ядра. Попробуйте через пару минут — или остановите простаивающие во вкладке «Ресурсы».",
    "en": "Other classes have taken the memory for their kernels. Try again in a couple of minutes — or stop the idle ones on the Resources tab."
  },
  "room.kernel.memory.open": {
    "ru": "Открыть «Ресурсы»",
    "en": "Open Resources"
  },
  "room.head.fold": {
    "ru": "Свернуть шапку",
    "en": "Collapse the header"
  },
  "room.head.unfold": {
    "ru": "Развернуть шапку",
    "en": "Expand the header"
  },
  "room.oracle.shortcut": {
    "ru": "Оракул — {key}I",
    "en": "AI oracle — {key}I"
  },
  "room.person.self": {
    "ru": "{name} (вы)",
    "en": "{name} (you)"
  },
  "room.people.more": {
    "ru": "{names} и ещё {count}",
    "en": "{names} and {count} more"
  },
  "room.join.inside": {
    "ru": {
      "one": "{count} человек уже в комнате",
      "few": "{count} человека уже в комнате",
      "many": "{count} человек уже в комнате",
      "other": "{count} человека уже в комнате"
    },
    "en": {
      "one": "{count} person is already inside",
      "other": "{count} people are already inside"
    }
  },
  "Нет связи с сервером. Повторите запуск после подключения": {
    "ru": "Нет связи с сервером. Повторите запуск после подключения",
    "en": "No connection to the server. Try running again after reconnecting"
  },
  "В комнату сейчас заходит много людей — пробую ещё раз…": {
    "ru": "В комнату сейчас заходит много людей — пробую ещё раз…",
    "en": "Many people are joining the room — trying again…"
  },
  "В этом семинаре это делает преподаватель": {
    "ru": "На этом занятии это делает преподаватель",
    "en": "In this class, the teacher does this"
  },
  "Эту ячейку редактирует и запускает только преподаватель": {
    "ru": "Эту ячейку редактирует и запускает только преподаватель",
    "en": "Only the teacher can edit and run this cell"
  },
  "Консилиум закрыт. Ваш текст доступен в черновике": {
    "ru": "Консилиум закрыт. Ваш текст доступен в черновике",
    "en": "Council is closed. Your text is available in the draft"
  },
  "В этом семинаре можно запускать по одной ячейке. Ваша ячейка уже выполняется или стоит в очереди.": {
    "ru": "На этом занятии можно запускать по одной ячейке. Ваша ячейка уже выполняется или стоит в очереди.",
    "en": "This class allows one cell run at a time. Your cell is already running or queued."
  },
  "the room": {
    "ru": "комната",
    "en": "the room"
  },
  "ещё пишут": {
    "ru": "ещё пишут",
    "en": "still writing"
  },
  "room.council.label": {
    "ru": "Консилиум{cell}",
    "en": "Council{cell}"
  },
  "room.council.attempt": {
    "ru": "Попытка · {name}",
    "en": "Attempt · {name}"
  },
  "room.council.recipients": {
    "ru": "всем {count}",
    "en": "all {count}"
  },
  "room.notes.page": {
    "ru": "Заметки к странице {count}",
    "en": "Notes for page {count}"
  },
  // The notes column beside the slide for a teacher who does not lead (NotesPad · roomColumn).
  "room.notes.slideOf": {"ru": "слайд {page}", "en": "slide {page}"},
  // Not "only you", as the design has it: every teacher of the room sees the notes too.
  "room.notes.onlyYou": {"ru": "студентам не видно", "en": "hidden from students"},
  "room.notes.closeColumn": {"ru": "Скрыть заметки", "en": "Hide notes"},
  // The speaker-notes editor and the script import (web/src/components/lecture/NotesEditor.svelte, NotesImport.svelte).
  "room.notesEditor.open": {
    "ru": "Заметки",
    "en": "Notes"
  },
  "room.notesEditor.openTitle": {
    "ru": "Заметки спикера: написать и подготовить. Видно только вам",
    "en": "Speaker notes: write and prepare them. Only you see them"
  },
  "room.notesEditor.title": {
    "ru": "Заметки спикера",
    "en": "Speaker notes"
  },
  "room.notesEditor.slides": {
    "ru": {
      "one": "{count} слайд",
      "few": "{count} слайда",
      "many": "{count} слайдов",
      "other": "{count} слайда"
    },
    "en": {
      "one": "{count} slide",
      "other": "{count} slides"
    }
  },
  "room.notesEditor.filled": {
    "ru": "{count} с заметками",
    "en": "{count} with notes"
  },
  "room.notesEditor.idle": {
    "ru": "Лекция не идёт — можно готовить до лекции. Зал и студенты заметок не видят.",
    "en": "No lecture running — prepare ahead. The room and students never see notes."
  },
  "room.notesEditor.live": {
    "ru": "Идёт лекция — правки сразу видны на пульте. Зал и студенты заметок не видят.",
    "en": "A lecture is running — edits reach the console at once. The room and students never see notes."
  },
  "room.notesEditor.import": {
    "ru": "Импорт сценария (.md)",
    "en": "Import script (.md)"
  },
  "room.notesEditor.download": {
    "ru": "Скачать .md",
    "en": "Download .md"
  },
  "room.notesEditor.downloading": {
    "ru": "Готовим…",
    "en": "Preparing…"
  },
  "room.notesEditor.close": {
    "ru": "Закрыть",
    "en": "Close"
  },
  "room.notesEditor.closeUnsaved": {
    "ru": "Не сохранено — закрыть?",
    "en": "Not saved — close anyway?"
  },
  "room.notesEditor.closeTitle": {
    "ru": "Закрыть редактор заметок (Esc)",
    "en": "Close the notes editor (Esc)"
  },
  "room.notesEditor.list": {
    "ru": "Слайды",
    "en": "Slides"
  },
  "room.notesEditor.all": {
    "ru": "все {count}",
    "en": "all {count}"
  },
  "room.notesEditor.empty": {
    "ru": "без заметок {count}",
    "en": "no notes {count}"
  },
  "room.notesEditor.noNote": {
    "ru": "Заметки нет",
    "en": "No note"
  },
  "room.notesEditor.allFilled": {
    "ru": "У всех слайдов есть заметки.",
    "en": "Every slide has a note."
  },
  "room.notesEditor.slideTitle": {
    "ru": "Слайд {page}",
    "en": "Slide {page}"
  },
  "room.notesEditor.nearLimit": {
    "ru": "Почти предел: {count} из {max} знаков",
    "en": "Near the limit: {count} of {max} characters"
  },
  "room.notesEditor.overLimit": {
    "ru": "Длиннее предела: {count} из {max} знаков",
    "en": "Over the limit: {count} of {max} characters"
  },
  "room.notesEditor.opening": {
    "ru": "Открываем {file}…",
    "en": "Opening {file}…"
  },
  "room.notesEditor.docFailed": {
    "ru": "Документ не открылся — заметки можно писать и без него.",
    "en": "The document did not open — notes can still be written."
  },
  "room.notesEditor.minutes": {
    "ru": "≈ {minutes} мин",
    "en": "≈ {minutes} min"
  },
  "room.notesEditor.seconds": {"ru": "≈ {seconds} с", "en": "≈ {seconds} s"},
  "room.notesEditor.words": {
    "ru": {
      "one": "{count} слово",
      "few": "{count} слова",
      "many": "{count} слов",
      "other": "{count} слова"
    },
    "en": {
      "one": "{count} word",
      "other": "{count} words"
    }
  },
  "room.notesEditor.next": {
    "ru": "{page} · дальше",
    "en": "{page} · next"
  },
  "room.notesEditor.prev": {
    "ru": "{page} · раньше",
    "en": "{page} · before"
  },
  "room.notesEditor.firstSlide": {
    "ru": "Это первый слайд",
    "en": "This is the first slide"
  },
  "room.notesEditor.lastSlide": {
    "ru": "Это последний слайд",
    "en": "This is the last slide"
  },
  "room.notesEditor.text": {
    "ru": "Текст",
    "en": "Text"
  },
  "room.notesEditor.textFor": {
    "ru": "— что сказать на слайде {page}",
    "en": "— what to say on slide {page}"
  },
  "room.notesEditor.bold": {
    "ru": "Жирный — главная мысль слайда (⌘B)",
    "en": "Bold — the line the slide exists for (⌘B)"
  },
  "room.notesEditor.italic": {
    "ru": "Курсив (⌘I)",
    "en": "Italic (⌘I)"
  },
  "room.notesEditor.remark": {
    "ru": "Ремарка",
    "en": "Remark"
  },
  "room.notesEditor.remarkTitle": {
    "ru": "Ремарка — себе, не вслух: вся строка курсивом",
    "en": "A remark — a cue for yourself, not said aloud: the whole line in italics"
  },
  "room.notesEditor.listForm": {
    "ru": "Список",
    "en": "List"
  },
  "room.notesEditor.quote": {
    "ru": "Цитата",
    "en": "Quote"
  },
  "room.notesEditor.ask": {
    "ru": "Если спросят",
    "en": "If asked"
  },
  "room.notesEditor.askTitle": {
    "ru": "Ответ про запас: на пульте свёрнут до вопроса и раскрывается касанием",
    "en": "An answer in reserve: folded to the question on the console, opened with a tap"
  },
  "room.notesEditor.placeholder": {
    "ru": "Что сказать на этом слайде. **Главное** — жирным, *ремарка себе* — курсивом.",
    "en": "What to say on this slide. **The key line** in bold, *a cue for yourself* in italics."
  },
  "room.notesEditor.field": {
    "ru": "Заметка к слайду {page}",
    "en": "Note for slide {page}"
  },
  "room.notesEditor.tabText": {
    "ru": "Текст",
    "en": "Text"
  },
  "room.notesEditor.tabPreview": {
    "ru": "Как на пульте",
    "en": "As on the console"
  },
  "room.notesEditor.preview": {
    "ru": "Как на пульте",
    "en": "As on the console"
  },
  "room.notesEditor.livePreview": {
    "ru": "Живой просмотр",
    "en": "Live preview"
  },
  "room.notesEditor.small": {
    "ru": "Мелко",
    "en": "Small"
  },
  "room.notesEditor.normal": {
    "ru": "Обычно",
    "en": "Normal"
  },
  "room.notesEditor.large": {
    "ru": "Крупно",
    "en": "Large"
  },
  "room.notesEditor.previewHead": {
    "ru": "Заметки",
    "en": "Notes"
  },
  "room.notesEditor.fits": {
    "ru": "{size} px · помещается на экран iPad",
    "en": "{size} px · fits one iPad screen"
  },
  "room.notesEditor.screens": {
    "ru": "{size} px · {screens} экрана на iPad — листается пальцем",
    "en": "{size} px · {screens} iPad screens — scrolls with a finger"
  },
  "room.notesEditor.askHint": {
    "ru": "«Если спросят» на пульте свёрнуто — раскрывается касанием.",
    "en": "“If asked” is folded on the console — a tap opens it."
  },
  "room.notesEditor.saved": {
    "ru": "Сохранено · {time}",
    "en": "Saved · {time}"
  },
  "room.notesEditor.saving": {
    "ru": "Сохраняем…",
    "en": "Saving…"
  },
  "room.notesEditor.offline": {
    "ru": "Нет связи — сохраним, когда вернётся",
    "en": "Offline — will save when it is back"
  },
  "room.notesEditor.over": {
    "ru": "Длиннее {max} знаков — не сохраняется. Сократите на {count}.",
    "en": "Longer than {max} characters — not saved. Cut {count}."
  },
  "room.notesEditor.untouched": {
    "ru": "Сохраняется само, на каждое изменение",
    "en": "Saves by itself on every change"
  },
  "room.notesEditor.neighbour": {
    "ru": "⌘↑ / ⌘↓ — соседний слайд",
    "en": "⌘↑ / ⌘↓ — neighbouring slide"
  },
  "room.notesEditor.imported": {
    "ru": {
      "one": "Сценарий загружен: {count} заметка",
      "few": "Сценарий загружен: {count} заметки",
      "many": "Сценарий загружен: {count} заметок",
      "other": "Сценарий загружен: {count} заметки"
    },
    "en": {
      "one": "Script loaded: {count} note",
      "other": "Script loaded: {count} notes"
    }
  },
  "room.notesImport.kicker": {
    "ru": "Заметки спикера",
    "en": "Speaker notes"
  },
  "room.notesImport.title": {
    "ru": "Импорт сценария",
    "en": "Import script"
  },
  "room.notesImport.lead": {
    "ru": "Один .md на всю лекцию. Раздел «## 14 · …» станет заметкой к странице 14 — видно только вам.",
    "en": "One .md for the whole lecture. A “## 14 · …” section becomes the note for page 14 — only you see it."
  },
  "room.notesImport.drop": {
    "ru": "Перетащите .md со сценарием или вставьте текст",
    "en": "Drop a .md script here or paste its text"
  },
  "room.notesImport.dropHint": {
    "ru": "Раздел — заголовок «## 01 · Название». ⌘V — из буфера.",
    "en": "A section is a “## 01 · Title” heading. ⌘V pastes."
  },
  "room.notesImport.choose": {
    "ru": "Выбрать файл",
    "en": "Choose file"
  },
  "room.notesImport.read": {
    "ru": "{size} КБ · прочитан целиком",
    "en": "{size} KB · read in full"
  },
  "room.notesImport.pasted": {
    "ru": "из буфера",
    "en": "from the clipboard"
  },
  "room.notesImport.other": {
    "ru": "другой файл",
    "en": "another file"
  },
  "room.notesImport.tooBig": {
    "ru": "Файл больше 1 МБ: столько текста в заметки не войдёт.",
    "en": "The file is over 1 MB: that much text will not fit into notes."
  },
  "room.notesImport.unreadable": {
    "ru": "Файл не прочитался.",
    "en": "The file could not be read."
  },
  "room.notesImport.noSections": {
    "ru": "Разделов «## …» не нашли. Каждый слайд начинается с заголовка «## 01 · Название».",
    "en": "No “## …” sections found. Start each slide with a “## 01 · Title” heading."
  },
  "room.notesImport.breakdown": {
    "ru": "Разбор",
    "en": "Breakdown"
  },
  "room.notesImport.mapping": {
    "ru": "Раздел → страница PDF",
    "en": "Section → PDF page"
  },
  "room.notesImport.sections": {
    "ru": {
      "one": "{count} раздел",
      "few": "{count} раздела",
      "many": "{count} разделов",
      "other": "{count} раздела"
    },
    "en": {
      "one": "{count} section",
      "other": "{count} sections"
    }
  },
  "room.notesImport.pages": {
    "ru": {
      "one": "{count} страница",
      "few": "{count} страницы",
      "many": "{count} страниц",
      "other": "{count} страницы"
    },
    "en": {
      "one": "{count} page",
      "other": "{count} pages"
    }
  },
  "room.notesImport.found": {
    "ru": "Нашли {sections} — в PDF {pages}",
    "en": "Found {sections} — the PDF has {pages}"
  },
  "room.notesImport.unchecked": {
    "ru": "Документ не открылся: номера страниц не проверены.",
    "en": "The document did not open: page numbers are not checked."
  },
  "room.notesImport.countNew": {
    "ru": {
      "one": "{count} новая",
      "few": "{count} новые",
      "many": "{count} новых",
      "other": "{count} новые"
    },
    "en": {
      "one": "{count} new",
      "other": "{count} new"
    }
  },
  "room.notesImport.countReplace": {
    "ru": {
      "one": "{count} заменит заметку",
      "few": "{count} заменят заметку",
      "many": "{count} заменят заметку",
      "other": "{count} заменят заметку"
    },
    "en": {
      "one": "{count} replaces a note",
      "other": "{count} replace notes"
    }
  },
  "room.notesImport.countSame": {
    "ru": {
      "one": "{count} без изменений",
      "few": "{count} без изменений",
      "many": "{count} без изменений",
      "other": "{count} без изменений"
    },
    "en": {
      "one": "{count} unchanged",
      "other": "{count} unchanged"
    }
  },
  "room.notesImport.countTooLong": {
    "ru": {
      "one": "{count} длиннее {max} знаков",
      "few": "{count} длиннее {max} знаков",
      "many": "{count} длиннее {max} знаков",
      "other": "{count} длиннее {max} знаков"
    },
    "en": {
      "one": "{count} over {max} characters",
      "other": "{count} over {max} characters"
    }
  },
  "room.notesImport.countNoSlide": {
    "ru": {
      "one": "{count} без слайда",
      "few": "{count} без слайда",
      "many": "{count} без слайда",
      "other": "{count} без слайда"
    },
    "en": {
      "one": "{count} without a slide",
      "other": "{count} without a slide"
    }
  },
  "room.notesImport.countEmpty": {
    "ru": {
      "one": "{count} пустой",
      "few": "{count} пустых",
      "many": "{count} пустых",
      "other": "{count} пустых"
    },
    "en": {
      "one": "{count} empty",
      "other": "{count} empty"
    }
  },
  "room.notesImport.countDuplicate": {
    "ru": {
      "one": "{count} повтор",
      "few": "{count} повтора",
      "many": "{count} повторов",
      "other": "{count} повтора"
    },
    "en": {
      "one": "{count} repeat",
      "other": "{count} repeats"
    }
  },
  "room.notesImport.slide": {
    "ru": "слайд {page}",
    "en": "slide {page}"
  },
  "room.notesImport.statusNew": {
    "ru": "новая",
    "en": "new"
  },
  "room.notesImport.statusReplace": {
    "ru": "заменит заметку",
    "en": "replaces note"
  },
  "room.notesImport.statusSame": {
    "ru": "без изменений",
    "en": "unchanged"
  },
  "room.notesImport.statusChars": {
    "ru": "{count} знаков",
    "en": "{count} characters"
  },
  "room.notesImport.statusEmpty": {
    "ru": "пусто — пропустим",
    "en": "empty — skipped"
  },
  "room.notesImport.statusDuplicate": {
    "ru": "повтор — пропустим",
    "en": "repeat — skipped"
  },
  "room.notesImport.statusNoSlide": {
    "ru": "слайда нет",
    "en": "no slide"
  },
  "room.notesImport.untitled": {
    "ru": "без названия",
    "en": "untitled"
  },
  "room.notesImport.run": {
    "ru": "{range} · {what}",
    "en": "{range} · {what}"
  },
  "room.notesImport.show": {
    "ru": "показать",
    "en": "show"
  },
  "room.notesImport.hide": {
    "ru": "скрыть",
    "en": "hide"
  },
  "room.notesImport.tooLongTitle": {
    "ru": "Раздел {index} длиннее {max} знаков — {count}",
    "en": "Section {index} is over {max} characters — {count}"
  },
  "room.notesImport.tooLongBody": {
    "ru": "Не обрежем молча: раздел пропустим, заметка к слайду {page} останется прежней. Сократите его в файле и загрузите снова.",
    "en": "We won't cut it silently: the section is skipped and slide {page} keeps its note. Shorten it in the file and load again."
  },
  "room.notesImport.showText": {
    "ru": "Показать текст",
    "en": "Show text"
  },
  "room.notesImport.hideText": {
    "ru": "Скрыть текст",
    "en": "Hide text"
  },
  "room.notesImport.noSlideTitle": {
    "ru": "Раздел {index} — слайда нет",
    "en": "Section {index} — no such slide"
  },
  "room.notesImport.noSlideBody": {
    "ru": "«{title}» не войдёт: в PDF {pages}",
    "en": "“{title}” will not go in: the PDF has {pages}"
  },
  "room.notesImport.into": {
    "ru": {
      "one": "Войдёт {count} из {total}",
      "few": "Войдут {count} из {total}",
      "many": "Войдут {count} из {total}",
      "other": "Войдут {count} из {total}"
    },
    "en": {
      "one": "{count} of {total} goes in",
      "other": "{count} of {total} go in"
    }
  },
  "room.notesImport.overwrite": {
    "ru": "Перезапишем {count}",
    "en": "Overwrites {count}"
  },
  "room.notesImport.skip": {
    "ru": "пропустим {list}",
    "en": "skips {list}"
  },
  "room.notesImport.applyReplace": {
    "ru": "Заменить заметки",
    "en": "Replace notes"
  },
  "room.notesImport.applyAdd": {
    "ru": "Добавить заметки",
    "en": "Add notes"
  },
  "room.notesImport.applying": {
    "ru": "Записываем…",
    "en": "Writing…"
  },
  "room.notesImport.nothing": {
    "ru": "Записывать нечего: всё уже так или пропущено.",
    "en": "Nothing to write: everything is already so or skipped."
  },
  "room.notesImport.cancel": {
    "ru": "Отмена",
    "en": "Cancel"
  },
  // The lecture console's notes reader, strip and teleprompter (ConsoleView, NotesReader).
  "room.prompter.slideNo": {"ru": "Слайд {n}", "en": "Slide {n}"},
  "room.prompter.sheetNo": {"ru": "Лист {n}", "en": "Sheet {n}"},
  "room.prompter.smaller": {"ru": "Заметки мельче", "en": "Smaller notes"},
  "room.prompter.bigger": {"ru": "Заметки крупнее", "en": "Larger notes"},
  "room.prompter.size": {"ru": "Кегль", "en": "Size"},
  "room.prompter.minutes": {"ru": "≈ {n} мин", "en": "≈ {n} min"},
  "room.prompter.next": {"ru": "Дальше", "en": "Next"},
  "room.prompter.nextNo": {"ru": "Дальше · {n}", "en": "Next · {n}"},
  "room.prompter.thenNo": {"ru": "Затем · {n}", "en": "Then · {n}"},
  "room.prompter.thenLine": {"ru": "затем {n} · {title}", "en": "then {n} · {title}"},
  "room.prompter.last": {"ru": "Последний слайд", "en": "Last slide"},
  "room.prompter.slide": {"ru": "слайд", "en": "slide"},
  "room.prompter.time": {"ru": "время", "en": "time"},
  "room.prompter.plan": {"ru": "по плану {time}", "en": "planned {time}"},
  "room.prompter.now": {"ru": "сейчас {time}", "en": "now {time}"},
  "room.prompter.onSlide": {"ru": "на этом слайде", "en": "on this slide"},
  "room.prompter.onSlideShort": {"ru": "на слайде {spent}", "en": "on slide {spent}"},
  "room.prompter.ask": {"ru": "Если спросят", "en": "If asked"},
  "room.prompter.tele": {"ru": "Суфлёр", "en": "Prompter"},
  "room.prompter.teleAria": {"ru": "Суфлёр: только заметки", "en": "Prompter: notes only"},
  "room.prompter.slideAria": {"ru": "Показать слайд и перо", "en": "Show the slide and the pen"},
  "room.prompter.divider": {"ru": "Граница слайда и заметок", "en": "Divider between the slide and the notes"},
  "room.prompter.up": {"ru": "вверх — заметкам", "en": "up — more notes"},
  "room.prompter.down": {"ru": "вниз — слайду", "en": "down — more slide"},
  // Devices in the lecture's words (web/src/components/lecture/takeover.ts): the name, and "on …".
  "room.device.ipad": {"ru": "iPad", "en": "iPad"},
  "room.device.iphone": {"ru": "iPhone", "en": "iPhone"},
  "room.device.android-tablet": {"ru": "планшет Android", "en": "Android tablet"},
  "room.device.android": {"ru": "телефон Android", "en": "Android phone"},
  "room.device.mac": {"ru": "Mac", "en": "Mac"},
  "room.device.windows": {"ru": "компьютер с Windows", "en": "Windows PC"},
  "room.device.linux": {"ru": "компьютер с Linux", "en": "Linux PC"},
  "room.device.chromebook": {"ru": "Chromebook", "en": "Chromebook"},
  "room.device.other": {"ru": "другое устройство", "en": "another device"},
  "room.device.ipad.on": {"ru": "на iPad", "en": "on the iPad"},
  "room.device.iphone.on": {"ru": "на iPhone", "en": "on the iPhone"},
  "room.device.android-tablet.on": {"ru": "на планшете Android", "en": "on the Android tablet"},
  "room.device.android.on": {"ru": "на телефоне Android", "en": "on the Android phone"},
  "room.device.mac.on": {"ru": "на Mac", "en": "on the Mac"},
  "room.device.windows.on": {"ru": "на компьютере с Windows", "en": "on the Windows PC"},
  "room.device.linux.on": {"ru": "на компьютере с Linux", "en": "on the Linux PC"},
  "room.device.chromebook.on": {"ru": "на Chromebook", "en": "on the Chromebook"},
  "room.device.other.on": {"ru": "на другом устройстве", "en": "on the other device"},
  "room.device.unknown.on": {"ru": "на другом устройстве", "en": "on the other device"},
  // Taking the lecture over (LectureView's banner, ConsoleView's notice, takeover.ts).
  "room.takeover.onConsole": {"ru": "{device}, пульт", "en": "{device}, console"},
  "room.takeover.seconds": {"ru": "{n} с", "en": "{n} s"},
  "room.takeover.minutes": {"ru": "{n} мин", "en": "{n} min"},
  "room.takeover.hours": {"ru": "{n} ч", "en": "{n} h"},
  "room.takeover.leadsSelfFrom": {"ru": "Лекцию ведёт {name} — с другого устройства ({device})", "en": "{name} is presenting — from another device ({device})"},
  "room.takeover.leadsSelf": {"ru": "Лекцию ведёт {name} — с другого устройства", "en": "{name} is presenting — from another device"},
  "room.takeover.leadsFrom": {"ru": "Лекцию ведёт {name} · {device}", "en": "{name} is presenting · {device}"},
  "room.takeover.leads": {"ru": "Лекцию ведёт {name}", "en": "{name} is presenting"},
  "room.takeover.online": {"ru": "в сети", "en": "online"},
  "room.takeover.away": {"ru": "не в сети {ago}", "en": "offline for {ago}"},
  "room.takeover.acted": {"ru": "последнее действие {ago} назад", "en": "last action {ago} ago"},
  "room.takeover.page": {"ru": "страница {n}", "en": "page {n}"},
  "room.takeover.sheet": {"ru": "чистый лист", "en": "blank sheet"},
  "room.takeover.take": {"ru": "Перехватить лекцию", "en": "Take over the lecture"},
  "room.takeover.takeShort": {"ru": "Перехватить", "en": "Take over"},
  "room.takeover.takeSure": {"ru": "Да, перехватить", "en": "Yes, take over"},
  "room.takeover.watch": {"ru": "Смотреть как зал", "en": "Watch as the hall"},
  "room.takeover.unwatch": {"ru": "Показать, кто ведёт", "en": "Show who is presenting"},
  "room.takeover.hintSelf": {"ru": "Пульт {on} перестанет управлять страницами; ручка и заметки переедут сюда.", "en": "The console {on} will stop turning pages; the pen and the notes move here."},
  "room.takeover.hintOther": {"ru": "{name} перестанет управлять страницами и увидит, что лекцию перехватили. Нажмите ещё раз, чтобы перехватить.", "en": "{name} will stop turning pages and will see the lecture was taken over. Press again to take over."},
  "room.takeover.hintOtherIdle": {"ru": "{name} перестанет управлять страницами и увидит, что лекцию перехватили.", "en": "{name} will stop turning pages and will see the lecture was taken over."},
  "room.takeover.hintAway": {"ru": "Ведущий не в сети — пульт перейдёт сразу, ждать не нужно.", "en": "The presenter is offline — the console moves at once, no waiting."},
  "room.takeover.offline": {"ru": "Нет связи. Перехватить можно, когда связь вернётся.", "en": "Offline. You can take over once the connection is back."},
  "room.takeover.turnedBy": {"ru": "страницы листают {on}", "en": "pages turned {on}"},
  "room.takeover.turnedByName": {"ru": "страницы листает {name}", "en": "pages turned by {name}"},
  "room.takeover.next": {"ru": "дальше {n}", "en": "next {n}"},
  "room.takeover.taken": {"ru": "Лекцию перехватили", "en": "The lecture was taken over"},
  "room.takeover.takenBody": {"ru": "Вы можете смотреть или вернуть пульт себе", "en": "You can watch, or take the console back"},
  "room.takeover.giveBack": {"ru": "Вернуть пульт", "en": "Take it back"},
  "room.takeover.watchOnly": {"ru": "Смотреть", "en": "Watch"},
  "room.takeover.takenInk": {"ru": "Линию, которую вы вели, сохранили до момента передачи.", "en": "The line you were drawing was kept up to the moment of the hand-over."},
  "room.takeover.leadsRail": {"ru": "Ведёт", "en": "Presenting"},
  "room.takeover.grabSelf": {"ru": "Лекцию сейчас ведёте вы — {on}. Вести отсюда? Страница и чернила сохранятся.", "en": "You are presenting this lecture {on}. Present from here instead? The page and the ink stay."},
  "room.takeover.grabAway": {"ru": "{name} не в сети {ago}. Взять пульт? Страница и чернила сохранятся.", "en": "{name} has been offline for {ago}. Take the console? The page and the ink stay."},
  "room.takeover.grabHere": {"ru": "Вести отсюда", "en": "Present from here"},
  "room.takeover.youElsewhere": {"ru": "Вы · другое устройство", "en": "You · another device"},
  "room.oracle.asker": {
    "ru": "спрашивает {name}",
    "en": "asked by {name}"
  },
  "room.oracle.filter": {
    "ru": "Чьи вопросы показывать",
    "en": "Whose questions to show"
  },
  "room.oracle.all": {
    "ru": "Все вопросы",
    "en": "All questions"
  },
  "room.oracle.mine": {
    "ru": "Мои",
    "en": "Mine"
  },
  "room.oracle.shared": {
    "ru": "лента общая",
    "en": "shared thread"
  },
  "room.oracle.foldedOthers": {
    "ru": {
      "one": "ещё {count} вопрос другого",
      "few": "ещё {count} вопроса других",
      "many": "ещё {count} вопросов других",
      "other": "ещё {count} вопроса других"
    },
    "en": {
      "one": "{count} more question from others",
      "other": "{count} more questions from others"
    }
  },
  "room.oracle.reveal": {
    "ru": "показать",
    "en": "show"
  },
  "room.oracle.mineEmpty": {
    "ru": "Вы ещё ничего не спрашивали.",
    "en": "You have not asked anything yet."
  },
  "room.oracle.mineEmptyNote": {
    "ru": "Ваши вопросы появятся здесь; их, как и ответы, видит вся комната.",
    "en": "Your questions will appear here; the whole room sees them, and the answers, too."
  },
  "room.oracle.showAllCount": {
    "ru": {
      "one": "Показать {count} вопрос комнаты",
      "few": "Показать все {count} вопроса комнаты",
      "many": "Показать все {count} вопросов комнаты",
      "other": "Показать все {count} вопроса комнаты"
    },
    "en": {
      "one": "Show the room's {count} question",
      "other": "Show all {count} of the room's questions"
    }
  },
  "room.oracle.modeLabel": {
    "ru": "Режим",
    "en": "Mode"
  },
  "room.oracle.modeAskHint": {
    "ru": "отвечает словами",
    "en": "answers in words"
  },
  "room.oracle.modeDoHint": {
    "ru": "правит файлы и запускает",
    "en": "edits files and runs them"
  },
  "room.oracle.effortLabel": {
    "ru": "Думать",
    "en": "Think"
  },
  "room.oracle.effortDefault": {
    "ru": "по умолч.",
    "en": "default"
  },
  "room.oracle.effortLocked": {
    "ru": "Уровень выше выбирает только преподаватель",
    "en": "Only the teacher can pick a higher level"
  },
  "room.oracle.quotaLeft": {
    "ru": "{left} из {count} в час",
    "en": "{left} of {count} an hour"
  },
  "room.files.loading": {
    "ru": "Загружается {name}",
    "en": "Loading {name}"
  },
  /*
   * Меню строки в панели файлов — всё, что со строкой можно сделать.
   *
   * Глаголы, а не существительные: пункт меню — это то, что случится по
   * нажатию. Многоточие там, где следом спросят ещё раз («Удалить…» ведёт в
   * подтверждение строкой ниже, «Загрузить…» открывает выбор файла) — общая
   * договорённость интерфейсов, и здесь она держится.
   */
  "room.files.menu.file": {
    "ru": "Действия с файлом",
    "en": "File actions"
  },
  "room.files.menu.folder": {
    "ru": "Действия с папкой",
    "en": "Folder actions"
  },
  "room.files.menu.panel": {
    "ru": "Действия с файлами занятия",
    "en": "Class file actions"
  },
  "room.files.menu.more": {
    "ru": "Действия",
    "en": "Actions"
  },
  "room.files.menu.moreFor": {
    "ru": "Действия: {p0}",
    "en": "Actions: {p0}"
  },
  "room.files.menu.open": {
    "ru": "Открыть",
    "en": "Open"
  },
  "room.files.menu.run": {
    "ru": "Запустить",
    "en": "Run"
  },
  "room.files.menu.copyPath": {
    "ru": "Скопировать путь",
    "en": "Copy path"
  },
  "room.files.menu.copyName": {
    "ru": "Скопировать имя",
    "en": "Copy name"
  },
  "room.files.menu.download": {
    "ru": "Скачать",
    "en": "Download"
  },
  "room.files.menu.duplicate": {
    "ru": "Дублировать",
    "en": "Duplicate"
  },
  "room.files.menu.rename": {
    "ru": "Переименовать",
    "en": "Rename"
  },
  "room.files.menu.remove": {
    "ru": "Удалить…",
    "en": "Delete…"
  },
  "room.files.menu.expand": {
    "ru": "Развернуть",
    "en": "Expand"
  },
  "room.files.menu.collapse": {
    "ru": "Свернуть",
    "en": "Collapse"
  },
  "room.files.menu.newFileHere": {
    "ru": "Новый файл здесь",
    "en": "New file here"
  },
  "room.files.menu.newDirHere": {
    "ru": "Новая папка здесь",
    "en": "New folder here"
  },
  "room.files.menu.newBookHere": {
    "ru": "Новая тетрадь здесь",
    "en": "New notebook here"
  },
  "room.files.menu.uploadHere": {
    "ru": "Загрузить сюда…",
    "en": "Upload here…"
  },
  "room.files.menu.newFile": {
    "ru": "Новый файл",
    "en": "New file"
  },
  "room.files.menu.newDir": {
    "ru": "Новая папка",
    "en": "New folder"
  },
  "room.files.menu.newBook": {
    "ru": "Новая тетрадь",
    "en": "New notebook"
  },
  "room.files.menu.upload": {
    "ru": "Загрузить…",
    "en": "Upload…"
  },
  /*
   * Одна фраза на «переименовать» и «удалить»: правило у них одно и то же —
   * преподавательское, потому что оба УБИРАЮТ прежний путь (control.ts ·
   * tree:move, tree:remove). После звонка её место занимает «Занятие
   * закончено»: человеку важно не правило, а то, что пара кончилась.
   */
  "room.files.menu.hostOnly": {
    "ru": "Переименовывать и удалять файлы может только преподаватель",
    "en": "Only the teacher can rename and delete files"
  },
  "room.files.menu.tip": {
    "ru": "Правая кнопка — действия с файлом",
    "en": "Right-click a file for its actions"
  },
  "room.files.menu.close": {
    "ru": "Закрыть меню",
    "en": "Close the menu"
  },
  /*
   * Отклик копирования — строкой под деревом, а не отметкой в строке файла.
   * В строке помещается одно слово, а положить в буфер можно и путь, и имя:
   * «скопировано» без того, ЧТО скопировано, оставляет гадать. Под деревом
   * место есть, и туда влезает сам путь.
   */
  "room.files.menu.copied": {
    "ru": "Скопировано:",
    "en": "Copied:"
  },
  "room.terminal.author": {
    "ru": "запустил {name}",
    "en": "started by {name}"
  },
  "room.person.you": {
    "ru": "{name} — это вы",
    "en": "{name} — you"
  },
  "room.editor.Find": {
    "ru": "Найти",
    "en": "Find"
  },
  "room.editor.Replace": {
    "ru": "Заменить",
    "en": "Replace"
  },
  "room.editor.next": {
    "ru": "дальше",
    "en": "next"
  },
  "room.editor.previous": {
    "ru": "назад",
    "en": "previous"
  },
  "room.editor.all": {
    "ru": "все",
    "en": "all"
  },
  "room.editor.match case": {
    "ru": "учитывать регистр",
    "en": "match case"
  },
  "room.editor.regexp": {
    "ru": "регулярное выражение",
    "en": "regexp"
  },
  "room.editor.by word": {
    "ru": "слово целиком",
    "en": "by word"
  },
  "room.editor.replace": {
    "ru": "заменить",
    "en": "replace"
  },
  "room.editor.replace all": {
    "ru": "заменить все",
    "en": "replace all"
  },
  "room.editor.close": {
    "ru": "закрыть",
    "en": "close"
  },
  "room.editor.Go to line": {
    "ru": "Перейти к строке",
    "en": "Go to line"
  },
  "room.editor.go": {
    "ru": "перейти",
    "en": "go"
  },
  "room.editor.current match": {
    "ru": "текущее совпадение",
    "en": "current match"
  },
  "room.editor.on line": {
    "ru": "в строке",
    "en": "on line"
  },
  "room.editor.replaced $ matches": {
    "ru": "заменено совпадений: $",
    "en": "replaced $ matches"
  },
  "room.editor.replaced match on line $": {
    "ru": "заменено совпадение в строке $",
    "en": "replaced match on line $"
  },
  "room.editor.Completions": {
    "ru": "Подсказки",
    "en": "Completions"
  },
  "room.editor.Selection deleted": {
    "ru": "Выделенное удалено",
    "en": "Selection deleted"
  },
  "room.editor.Diagnostics": {
    "ru": "Диагностика",
    "en": "Diagnostics"
  },
  "room.editor.No diagnostics": {
    "ru": "Нет сообщений",
    "en": "No diagnostics"
  },
  "room.editor.Control character": {
    "ru": "Управляющий символ",
    "en": "Control character"
  },
  "room.editor.Fold line": {
    "ru": "Свернуть строку",
    "en": "Fold line"
  },
  "room.editor.Unfold line": {
    "ru": "Развернуть строку",
    "en": "Unfold line"
  },
  "session not found": {
    "ru": "Занятие не найдено",
    "en": "Class not found"
  },
  "publication not found": {
    "ru": "Публикация не найдена",
    "en": "Publication not found"
  },
  "step not found": {
    "ru": "Шаг не найден",
    "en": "Step not found"
  },
  "room.notebook.cellCount": {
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
  "room.ui.1254": {
    "ru": "убрать с экрана",
    "en": "take off screen"
  },
  "room.ui.1255": {
    "ru": "Вариант {p0}",
    "en": "Answer {p0}"
  },
  "room.ui.1256": {
    "ru": "показал преподаватель",
    "en": "shown by the teacher"
  },
  "room.ui.1258": {
    "ru": "Имена на проекторе",
    "en": "Names on the projector"
  },
  "room.ui.1259": {
    "ru": "Выключено — показанное подписано «Вариант N»",
    "en": "Off — a shown answer is signed “Answer N”"
  },
  "room.ui.1257": {
    "ru": {
      "one": "так же написал ещё {count}",
      "few": "так же написали ещё {count}",
      "many": "так же написали ещё {count}",
      "other": "так же написали ещё {count}"
    },
    "en": {
      "one": "{count} more wrote the same",
      "other": "{count} more wrote the same"
    }
  },
  "room.ui.1269": {
    "ru": "Пульт консилиума",
    "en": "Council console"
  },
  "room.ui.1270": {
    "ru": "окно преподавателя · зал этого не видит",
    "en": "the teacher’s window · the room cannot see it"
  },
  "room.ui.1271": {
    "ru": "В тетрадь",
    "en": "To the notebook"
  },
  "room.ui.1272": {
    "ru": "ячейка {p0}",
    "en": "cell {p0}"
  },
  "room.ui.1273": {
    "ru": "Ядро",
    "en": "Kernel"
  },
  "room.ui.1274": {
    "ru": "свободно",
    "en": "free"
  },
  "room.ui.1275": {
    "ru": "Считает",
    "en": "Running"
  },
  "room.ui.1276": {
    "ru": "никто",
    "en": "nobody"
  },
  "room.ui.1277": {
    "ru": "в очереди никого",
    "en": "nobody in the queue"
  },
  "room.ui.1278": {
    "ru": "в очереди {p0}",
    "en": "{p0} in the queue"
  },
  "room.ui.1279": {
    "ru": "ждут разрешения {p0}",
    "en": "{p0} waiting for permission"
  },
  "room.ui.1280": {
    "ru": "запуск: {p0}",
    "en": "runs: {p0}"
  },
  "room.ui.1281": {
    "ru": "только я",
    "en": "only me"
  },
  "room.ui.1282": {
    "ru": "все по очереди",
    "en": "everyone, in turn"
  },
  "room.ui.1283": {
    "ru": "по просьбе",
    "en": "on request"
  },
  "room.ui.1284": {
    "ru": "Прервать",
    "en": "Interrupt"
  },
  "room.ui.1285": {
    "ru": "Разрешить всех",
    "en": "Allow all"
  },
  "room.ui.1286": {
    "ru": "Кто может запускать эту ячейку",
    "en": "Who may run this cell"
  },
  "room.ui.1287": {
    "ru": "Только я",
    "en": "Only me"
  },
  "room.ui.1288": {
    "ru": "Кнопка запуска у студента не показывается вовсе",
    "en": "The student sees no run button at all"
  },
  "room.ui.1289": {
    "ru": "Все, по очереди",
    "en": "Everyone, in turn"
  },
  "room.ui.1290": {
    "ru": "Запускают сами, ядро берёт по одному",
    "en": "They run it themselves, the kernel takes one at a time"
  },
  "room.ui.1291": {
    "ru": "По просьбе — разрешаю я",
    "en": "On request — I allow it"
  },
  "room.ui.1292": {
    "ru": "Просьба приходит сюда, в список ниже",
    "en": "The request arrives here, in the list below"
  },
  "room.ui.1293": {
    "ru": "Ждут разрешения",
    "en": "Waiting for permission"
  },
  "room.ui.1294": {
    "ru": "пока не разрешите, их код никуда не идёт",
    "en": "until you allow it, their code goes nowhere"
  },
  "room.ui.1295": {
    "ru": "Разрешить всех по очереди",
    "en": "Allow everyone, in turn"
  },
  "room.ui.1296": {
    "ru": "Пустить",
    "en": "Let through"
  },
  "room.ui.1297": {
    "ru": "Отклонить",
    "en": "Decline"
  },
  "room.ui.1298": {
    "ru": "попросил в {p0}",
    "en": "asked at {p0}"
  },
  "room.ui.1299": {
    "ru": "ждёт {p0}",
    "en": "waiting {p0}"
  },
  "room.ui.1302": {
    "ru": "{p0} в прошлый раз",
    "en": "{p0} last time"
  },
  "room.ui.1300": {
    "ru": "В очереди",
    "en": "In the queue"
  },
  "room.ui.1301": {
    "ru": "разрешены, ждут ядра · порядок решает ядро",
    "en": "allowed, waiting for the kernel · the kernel decides the order"
  },
  "room.ui.1303": {
    "ru": "кнопки запуска у студентов нет",
    "en": "students have no run button"
  },
  "room.ui.1304": {
    "ru": "все",
    "en": "all"
  },
  "room.ui.1305": {
    "ru": "новые",
    "en": "new"
  },
  "room.ui.1306": {
    "ru": "с ошибкой",
    "en": "with an error"
  },
  "room.ui.1307": {
    "ru": "не запущены",
    "en": "not run"
  },
  "room.ui.1308": {
    "ru": "группы",
    "en": "groups"
  },
  "room.ui.1309": {
    "ru": "черновики",
    "en": "drafts"
  },
  "room.ui.1310": {
    "ru": "Поиск по имени",
    "en": "Search by name"
  },
  "room.ui.1311": {
    "ru": "черновик",
    "en": "draft"
  },
  "room.ui.1312": {
    "ru": "сейчас",
    "en": "now"
  },
  "room.ui.1313": {
    "ru": "на экране",
    "en": "on screen"
  },
  "room.ui.1315": {
    "ru": "Раскрыть",
    "en": "Expand"
  },
  "room.ui.1316": {
    "ru": "Свернуть",
    "en": "Collapse"
  },
  "room.ui.1318": {
    "ru": "Группа {p0} · {p1} одинаковых",
    "en": "Group {p0} · {p1} identical"
  },
  "room.ui.1319": {
    "ru": "та же строка",
    "en": "the same line"
  },
  "room.ui.1321": {
    "ru": "упало на запуске",
    "en": "failed on the run"
  },
  "room.ui.1322": {
    "ru": "сдано {p0}",
    "en": "submitted {p0}"
  },
  "room.ui.1323": {
    "ru": "группа {p0} из {p1}",
    "en": "group {p0} of {p1}"
  },
  "room.ui.1324": {
    "ru": "Письма по этой работе",
    "en": "Letters about this work"
  },
  "room.ui.1325": {
    "ru": "Оракул · подсказка",
    "en": "Oracle · hint"
  },
  "room.ui.1326": {
    "ru": "попросил студент",
    "en": "the student asked"
  },
  "room.ui.1327": {
    "ru": "только вам",
    "en": "only you see it"
  },
  "room.ui.1328": {
    "ru": "Вы",
    "en": "You"
  },
  "room.ui.1329": {
    "ru": "Вы · всем {p0}",
    "en": "You · to all {p0}"
  },
  "room.ui.1330": {
    "ru": "прочитано",
    "en": "read"
  },
  "room.ui.1331": {
    "ru": "Написать — письмо придёт под ячейку автора",
    "en": "Write — the letter arrives under the author’s cell"
  },
  "room.ui.1332": {
    "ru": "Написать всем, кто ответил так же",
    "en": "Write to everyone who answered the same"
  },
  "room.ui.1333": {
    "ru": "Всем {p0}",
    "en": "All {p0}"
  },
  "room.ui.1335": {
    "ru": "не запускали",
    "en": "not run yet"
  },
  "room.ui.1336": {
    "ru": "Показать классу",
    "en": "Show the class"
  },
  "room.ui.1337": {
    "ru": "Запустить",
    "en": "Run"
  },
  "room.ui.1338": {
    "ru": "Запустить снова",
    "en": "Run again"
  },
  "room.ui.1339": {
    "ru": "Соседнюю",
    "en": "The next one"
  },
  "room.ui.1340": {
    "ru": "сосед",
    "en": "neighbour"
  },
  "room.ui.1341": {
    "ru": "в кадре {p0}",
    "en": "on screen for {p0}"
  },
  "room.ui.1342": {
    "ru": "отмечено {p0}",
    "en": "marked at {p0}"
  },
  "room.ui.1343": {
    "ru": "Работа",
    "en": "The work"
  },
  "room.ui.1344": {
    "ru": "Оракул о классе",
    "en": "Oracle about the class"
  },
  "room.ui.1345": {
    "ru": "На экране сейчас",
    "en": "On screen now"
  },
  "room.ui.1346": {
    "ru": "с {p0}",
    "en": "since {p0}"
  },
  "room.ui.1347": {
    "ru": "Показать соседнюю",
    "en": "Show the next one"
  },
  "room.ui.1348": {
    "ru": "Убрать",
    "en": "Take off"
  },
  "room.ui.1349": {
    "ru": "Имена на проекторе — включены",
    "en": "Names on the projector — on"
  },
  "room.ui.1350": {
    "ru": "Имена на проекторе — выключены",
    "en": "Names on the projector — off"
  },
  "room.ui.1351": {
    "ru": "выключить — и в зале будет «Вариант N»; автор у себя всё равно видит свой вариант на экране",
    "en": "turn it off and the room sees “Answer N”; the author still sees their answer on screen"
  },
  "room.ui.1352": {
    "ru": "на экране: {p0}",
    "en": "on screen: {p0}"
  },
  "room.ui.1353": {
    "ru": "имена в зале включены",
    "en": "names in the room are on"
  },
  "room.ui.1354": {
    "ru": "имена в зале выключены",
    "en": "names in the room are off"
  },
  "room.ui.1355": {
    "ru": "? — клавиши",
    "en": "? — keys"
  },
  "room.ui.1356": {
    "ru": "Клавиши пульта",
    "en": "Console keys"
  },
  "room.ui.1357": {
    "ru": "Пульт консилиума — для преподавателя",
    "en": "The council console is for the teacher"
  },
  "room.ui.1358": {
    "ru": "Эта ссылка открывает чужие работы. Откройте комнату обычной ссылкой.",
    "en": "This link opens other people’s work. Open the room with the usual link."
  },
  "room.ui.1359": {
    "ru": "Ячейка не в консилиуме",
    "en": "This cell is not in council mode"
  },
  "room.ui.1360": {
    "ru": "Замок этой ячейки в другом положении — показывать в пульте нечего.",
    "en": "The cell’s lock is in another position — the console has nothing to show."
  },
  "room.ui.1361": {
    "ru": "Пока никто не сдал",
    "en": "Nobody has submitted yet"
  },
  "room.ui.1362": {
    "ru": "Как только кто-то нажмёт «Сдать», он появится слева.",
    "en": "The moment somebody presses “Submit”, they appear on the left."
  },
  "room.ui.1363": {
    "ru": "Выберите работу слева",
    "en": "Pick a work on the left"
  },
  "room.ui.1364": {
    "ru": "Пульт открыт в отдельном окне",
    "en": "The console is open in a separate window"
  },
  "room.ui.1365": {
    "ru": "Перевести сюда",
    "en": "Bring it back here"
  },
  "room.ui.1366": {
    "ru": "Открыть пульт",
    "en": "Open the console"
  },
  "room.ui.1367": {
    "ru": "окно 900×700 · помнит место",
    "en": "a 900×700 window · remembers where it stood"
  },
  "room.ui.1368": {
    "ru": "Спросить, когда сдадут хотя бы десять",
    "en": "Ask once at least ten have submitted"
  },
  "room.ui.1369": {
    "ru": "Спросить всё равно",
    "en": "Ask anyway"
  },
  "room.ui.1370": {
    "ru": "Читает {p0} решений",
    "en": "Reading {p0} answers"
  },
  "room.ui.1371": {
    "ru": "Обновить",
    "en": "Refresh"
  },
  "room.ui.1372": {
    "ru": "Весь класс одной строкой",
    "en": "The whole class in one line"
  },
  "room.ui.1373": {
    "ru": "Списком слева можно пользоваться как обычно",
    "en": "The list on the left keeps working as usual"
  },
  "room.ui.1374": {
    "ru": "следующая и прежняя",
    "en": "next and previous"
  },
  "room.ui.1375": {
    "ru": "раскрыть группу",
    "en": "expand a group"
  },
  "room.ui.1376": {
    "ru": "поиск по имени",
    "en": "search by name"
  },
  "room.ui.1377": {
    "ru": "в работу и обратно",
    "en": "into the work and back"
  },
  "room.ui.1378": {
    "ru": "показать классу",
    "en": "show the class"
  },
  "room.ui.1379": {
    "ru": "запустить и отметить",
    "en": "run and mark"
  },
  "room.ui.1380": {
    "ru": "убрать и соседняя",
    "en": "take off and the next one"
  },
  "room.ui.1381": {
    "ru": "выйти и закрыть",
    "en": "leave and close"
  },
  "room.ui.1382": {
    "ru": "просит запуск",
    "en": "asking to run"
  },
  "room.ui.1383": {
    "ru": "ещё пишет",
    "en": "still writing"
  },
  "room.ui.1384": {
    "ru": "верно · неверно · ошибка запуска · черновики",
    "en": "correct · incorrect · run error · drafts"
  },
  "room.ui.1400": {
    "ru": "Пульт",
    "en": "Console"
  },
  "room.ui.1401": {
    "ru": "Пульт открыт",
    "en": "Console is open"
  },
  "room.ui.1402": {
    "ru": "Браузер не дал открыть окно. Разрешите всплывающие окна для этой страницы — или нажмите кнопку ещё раз.",
    "en": "The browser blocked the window. Allow pop-ups for this page — or press the button again."
  },
  "room.ui.1385": {
    "ru": "Пульт открыт в отдельном окне — стопка и сводка живут там, чтобы их не увидел зал.",
    "en": "The console is open in a separate window — the stack and the summary live there so the room cannot see them."
  },
  "room.ui.1314": {
    "ru": {
      "one": "так же ещё {count}",
      "few": "так же ещё {count}",
      "many": "так же ещё {count}",
      "other": "так же ещё {count}"
    },
    "en": {
      "one": "{count} more the same",
      "other": "{count} more the same"
    }
  },
  "room.ui.1317": {
    "ru": {
      "one": "ещё {count} с тем же ответом",
      "few": "ещё {count} с тем же ответом",
      "many": "ещё {count} с тем же ответом",
      "other": "ещё {count} с тем же ответом"
    },
    "en": {
      "one": "{count} more with the same answer",
      "other": "{count} more with the same answer"
    }
  },
  "room.ui.1320": {
    "ru": {
      "one": "ещё {count} сдал — показать",
      "few": "ещё {count} сдали — показать",
      "many": "ещё {count} сдали — показать",
      "other": "ещё {count} сдали — показать"
    },
    "en": {
      "one": "{count} more submitted — show",
      "other": "{count} more submitted — show"
    }
  },
  "room.ui.1334": {
    "ru": {
      "one": "ещё {count} строка — прокрутить",
      "few": "ещё {count} строки — прокрутить",
      "many": "ещё {count} строк — прокрутить",
      "other": "ещё {count} строк — прокрутить"
    },
    "en": {
      "one": "{count} more line — scroll",
      "other": "{count} more lines — scroll"
    }
  },
  // Lecture console v4, the hall's screens (web/src/components/lecture/LectureView.svelte, walk.ts):
  // a blank sheet named by its place among the lecture's sheets.
  "room.lecture4.sheetOf": {"ru": "лист {n} из {total}", "en": "sheet {n} of {total}"},
  // Lecture console v4, the console itself (web/src/components/lecture/ConsoleView.svelte,
  // ToolPalette.svelte, pult.ts): the new pens and highlighters, their palettes, the magnifier.
  // The pens' `name` is the control's aria-label (a contract with the stands), `…Short` is the
  // adjective the laptop bar builds "Pen, blue" from.
  "room.pult4.penBlue": {"ru": "Перо, синее", "en": "Pen, blue"},
  "room.pult4.penBlueShort": {"ru": "синий", "en": "blue"},
  "room.pult4.penPurple": {"ru": "Перо, фиолетовое", "en": "Pen, purple"},
  "room.pult4.penPurpleShort": {"ru": "фиолетовый", "en": "purple"},
  "room.pult4.penYellow": {"ru": "Перо, жёлтое", "en": "Pen, yellow"},
  "room.pult4.penYellowShort": {"ru": "жёлтый", "en": "yellow"},
  "room.pult4.penWhite": {"ru": "Перо, белое", "en": "Pen, white"},
  "room.pult4.penWhiteShort": {"ru": "белый", "en": "white"},
  "room.pult4.markerYellow": {"ru": "Маркер, жёлтый", "en": "Highlighter, yellow"},
  "room.pult4.markerGreen": {"ru": "Маркер, зелёный", "en": "Highlighter, green"},
  "room.pult4.markerBlue": {"ru": "Маркер, голубой", "en": "Highlighter, blue"},
  "room.pult4.markerPink": {"ru": "Маркер, розовый", "en": "Highlighter, pink"},
  "room.pult4.markerOrange": {"ru": "Маркер, оранжевый", "en": "Highlighter, orange"},
  "room.pult4.markerNarrow": {"ru": "узкий", "en": "narrow"},
  "room.pult4.markerRegular": {"ru": "обычный", "en": "regular"},
  "room.pult4.markerWide": {"ru": "широкий", "en": "wide"},
  "room.pult4.color": {"ru": "Цвет", "en": "Color"},
  "room.pult4.markerColor": {"ru": "Цвет маркера", "en": "Highlighter color"},
  "room.pult4.markerWidthLabel": {"ru": "Ширина", "en": "Width"},
  "room.pult4.markerWidth": {"ru": "Ширина маркера", "en": "Highlighter width"},
  "room.pult4.forDark": {"ru": "для тёмных слайдов", "en": "for dark slides"},
  "room.pult4.markerSample": {"ru": "вероятность", "en": "probability"},
  "room.pult4.penHold": {"ru": "Задержите перо в конце —\nлиния и рамка выпрямятся", "en": "Hold the pen still at the end —\nlines and boxes straighten"},
  "room.pult4.markerHold": {"ru": "Задержите маркер в конце —\nлиния и рамка выпрямятся", "en": "Hold the highlighter still at the end —\nlines and boxes straighten"},
  "room.pult4.lineSays": {"ru": "обводить и писать", "en": "trace and write"},
  "room.pult4.laserNote": {"ru": "Пока пишете — слово держится. {s} с без касания — гаснет целиком.", "en": "While you write, the word stays lit. After {s} s without a touch it fades whole."},
  "room.pult4.zoom": {"ru": "Лупа", "en": "Magnifier"},
  "room.pult4.zoomWhole": {"ru": "Весь слайд", "en": "Whole slide"},
  "room.pult4.zoomArm": {"ru": "обвести участок", "en": "frame an area"},
  "room.pult4.zoomBack": {"ru": "{n} · весь слайд", "en": "{n} · whole slide"},
  "room.pult4.hallSees": {"ru": "Зал видит {n}", "en": "Hall sees {n}"},
  // Sheets on the console (ConsoleView.svelte, SheetMenu.svelte, film.ts): the "＋ Лист" key, the
  // strip under the slide, the portrait ribbon, the "Pages" grid and the sheet menu. A sheet is
  // named by its place among the lecture's sheets ("Лист 2"), never by its page number.
  // `newSheetHere` is the name of every "＋" slot, kept apart from the rail key's "Новый лист"
  // (room.ui.207): the stands press a control by the first element with its name.
  "room.pult4.newSheetHere": {"ru": "Новый лист сюда", "en": "New sheet here"},
  "room.pult4.sheetHere": {"ru": "Лист сюда", "en": "Sheet here"},
  "room.pult4.sheetHereShort": {"ru": "лист сюда", "en": "sheet here"},
  "room.pult4.sheetNeedsLecture": {"ru": "Листы появятся, когда начнётся лекция", "en": "Sheets come with a running lecture"},
  "room.pult4.sheetsOffline": {"ru": "Нет связи — листы сейчас не меняются.", "en": "No connection — sheets cannot change right now."},
  "room.pult4.afterSlide": {"ru": "после слайда {n}", "en": "after slide {n}"},
  "room.pult4.beforeFirst": {"ru": "перед первым слайдом", "en": "before the first slide"},
  "room.pult4.nextMark": {"ru": "{n} · дальше", "en": "{n} · next"},
  "room.pult4.then": {"ru": "затем {n}", "en": "then {n}"},
  "room.pult4.film": {"ru": "Лента", "en": "Strip"},
  "room.pult4.sheetsCount": {
    "ru": {"one": "{count} лист", "few": "{count} листа", "many": "{count} листов", "other": "{count} листа"},
    "en": {"one": "{count} sheet", "other": "{count} sheets"}
  },
  "room.pult4.sheetOf": {"ru": "Лист {n} из {total}", "en": "Sheet {n} of {total}"},
  "room.pult4.paper": {"ru": "Бумага", "en": "Paper"},
  "room.pult4.paperPlain": {"ru": "Чистая", "en": "Plain"},
  "room.pult4.paperGrid": {"ru": "Клетка", "en": "Grid"},
  "room.pult4.paperLines": {"ru": "Линейка", "en": "Lined"},
  "room.pult4.paperDots": {"ru": "Точки", "en": "Dots"},
  "room.pult4.dropSheet": {"ru": "Удалить лист", "en": "Delete sheet"},
  "room.pult4.dropAsk": {
    "ru": {
      "one": "Удалить лист {n} и его {count} штрих?",
      "few": "Удалить лист {n} и его {count} штриха?",
      "many": "Удалить лист {n} и его {count} штрихов?",
      "other": "Удалить лист {n} и его {count} штриха?"
    },
    "en": {"one": "Delete sheet {n} and its {count} stroke?", "other": "Delete sheet {n} and its {count} strokes?"}
  },
  "room.pult4.dropEmpty": {"ru": "Удалить пустой лист {n}?", "en": "Delete empty sheet {n}?"},
  "room.pult4.drop": {"ru": "Удалить", "en": "Delete"},
  "room.pult4.onSheetShort": {"ru": "на листе {spent}", "en": "on sheet {spent}"},
  // Lecture console v4, the room's laptop bar (web/src/components/lecture/LectureView.svelte):
  // the way back from a zoomed hall. `zoomBack` is the key's tooltip, with the zoom as
  // pult.ts · `zoomTimes` writes it ("×2,5") and the key that does the same, 0.
  "room.lecture5.zoomBack": {"ru": "Зал видит {n}. Вернуть весь слайд — 0", "en": "The hall sees {n}. Back to the whole slide — 0"},
  "room.lecture5.zoomOffline": {"ru": "Нет связи. Зал по-прежнему видит часть слайда.", "en": "Offline. The hall still sees part of the slide."},
  "room.machine.chip.named": {
    "ru": "Ядро · {name} · {ms} мс",
    "en": "Kernel · {name} · {ms} ms"
  },
  "room.machine.chip.namedNoRtt": {
    "ru": "Ядро · {name}",
    "en": "Kernel · {name}"
  },
  "room.machine.chip.machine": {
    "ru": "Ядро на машине",
    "en": "Kernel on a machine"
  },
  "room.machine.chip.lost": {
    "ru": "Нет связи с машиной",
    "en": "No link to the machine"
  },
  "room.machine.chip.lostShort": {
    "ru": "Нет связи",
    "en": "No link"
  },
  "room.machine.chip.lostTitle": {
    "ru": "Нет связи с машиной · {elapsed}. Ядро и переменные на машине целы — ждём связь. Новые запуски подождут.",
    "en": "No link to the machine · {elapsed}. The kernel and its variables on the machine are intact — waiting for the link. New runs will wait."
  },
  "room.machine.chip.moving": {
    "ru": "Переносим ядро…",
    "en": "Moving the kernel…"
  },
  "room.machine.chip.moved": {
    "ru": "На сервере · переехало в {time}",
    "en": "On this server · moved at {time}"
  },
  "room.machine.waiting": {
    "ru": "ждёт машину",
    "en": "waiting for the machine"
  },
  "room.machine.moveNow": {
    "ru": "Перенести сейчас",
    "en": "Move now"
  },
  "room.machine.wait": {
    "ru": "Ждать машину",
    "en": "Wait for the machine"
  },
  "room.machine.banner.lost": {
    "ru": "Нет связи с машиной · {elapsed}. Ядро и переменные на ней целы. Перенести ядро можно сейчас (переменные пропадут) — или ждать машину.",
    "en": "No link to the machine · {elapsed}. The kernel and its variables on it are intact. You can move the kernel now (the variables will be lost) — or wait for the machine."
  },
  "room.machine.banner.waiting": {
    "ru": "Ждём машину: ядро не переедет само, пока вы не нажмёте «Перенести сейчас».",
    "en": "Waiting for the machine: the kernel will not move by itself until you press “Move now”."
  },
  "room.machine.restartRefused": {
    "ru": "Нет связи с машиной — перезапуск сейчас не дойдёт. Нажмите, когда связь вернётся.",
    "en": "No link to the machine — a restart cannot reach it now. Press again when the link is back."
  },
  "room.machine.interruptRefused": {
    "ru": "Нет связи с машиной — остановить ячейку сейчас нельзя. Предел времени сработает, когда связь вернётся.",
    "en": "No link to the machine — the cell cannot be stopped now. The time limit will take effect once the link is back."
  },
  "room.machine.close": {
    "ru": "Закрыть",
    "en": "Close"
  },
  "room.files.machine.incoming": {
    "ru": {
      "one": "С машины едет {count} файл",
      "few": "С машины едут {count} файла",
      "many": "С машины едут {count} файлов",
      "other": "С машины едут {count} файла"
    },
    "en": {
      "one": "{count} file coming from the machine",
      "other": "{count} files coming from the machine"
    }
  },
  "room.files.machine.onMachine": {
    "ru": "на машине",
    "en": "on the machine"
  },
  "room.files.machine.fetch": {
    "ru": "Привезти",
    "en": "Fetch"
  },
  "room.files.machine.fetchTitle": {
    "ru": "Привезти {name} с машины на сервер",
    "en": "Bring {name} from the machine to this server"
  },
  "room.files.machine.fetching": {
    "ru": "Везём {name} с машины…",
    "en": "Bringing {name} from the machine…"
  },
  "room.files.machine.notHere": {
    "ru": "Файл пока на машине: открыть, скачать или скопировать его можно, когда он будет здесь.",
    "en": "The file is still on the machine: it can be opened, downloaded or copied once it is here."
  },
  "room.files.machine.packages": {
    "ru": "пакеты (pip -t) — на машине, {size}",
    "en": "packages (pip -t) — on the machine, {size}"
  },
  "room.files.machine.packagesTitle": {
    "ru": {
      "one": "{count} файл пакетов остаётся на машине: пакеты сюда не едут",
      "few": "{count} файла пакетов остаются на машине: пакеты сюда не едут",
      "many": "{count} файлов пакетов остаются на машине: пакеты сюда не едут",
      "other": "{count} файла пакетов остаются на машине: пакеты сюда не едут"
    },
    "en": {
      "one": "{count} package file stays on the machine: packages never come here",
      "other": "{count} package files stay on the machine: packages never come here"
    }
  },
  "room.files.machine.overCap": {
    "ru": "{name} ({size}) больше предела и остаётся на машине. Если машина пропадёт, файл пропадёт тоже.",
    "en": "{name} ({size}) is over the cap and stays on the machine. If the machine disappears, so does the file."
  },
  "room.files.machine.overRoom": {
    "ru": "{name} ({size}) не помещается в предел занятия и остаётся на машине. Если машина пропадёт, файл пропадёт тоже.",
    "en": "{name} ({size}) does not fit the class limit and stays on the machine. If the machine disappears, so does the file."
  },
  "room.files.machine.overProxy": {
    "ru": "{name} ({size}) остаётся на машине: прокси перед сервером не принимает файлы такого размера. Если машина пропадёт, файл пропадёт тоже.",
    "en": "{name} ({size}) stays on the machine: the proxy in front of the server takes no file this large. If the machine disappears, so does the file."
  },
  "room.files.machine.overCount": {
    "ru": "{name} остаётся на машине: файлов там больше, чем сервер сверяет за раз. Если машина пропадёт, файл пропадёт тоже.",
    "en": "{name} stays on the machine: it has more files than the server checks at once. If the machine disappears, so does the file."
  },
  "room.files.machine.conflict": {
    "ru": "{name} изменили одновременно здесь и на машине. Оставлена версия сервера, версия с машины — «{copy}».",
    "en": "{name} was changed here and on the machine at the same time. The server’s version was kept; the machine’s is “{copy}”."
  },
  "room.files.machine.pendingTitle": {
    "ru": "Новая версия едет с машины",
    "en": "A newer version is on its way from the machine"
  },
  "room.files.machine.dismiss": {
    "ru": "Скрыть",
    "en": "Dismiss"
  },
  "room.files.machine.gb": {
    "ru": "{value} ГБ",
    "en": "{value} GB"
  },
  // The council's pool in the console (docs/architecture/remote-classes.md §9, Paper 18 · Z8, Z8b): the strip under
  // the header, the left names of a snapshot, the queue tab while one is taken, and the two rules of the sheet.
  "room.pult.pool.label": {
    "ru": "Пул консилиума",
    "en": "Council pool"
  },
  "room.pult.pool.ready": {
    "ru": {
      "one": "{count} готов",
      "few": "{count} готовы",
      "many": "{count} готовы",
      "other": "{count} готовы"
    },
    "en": {
      "one": "{count} ready",
      "other": "{count} ready"
    }
  },
  "room.pult.pool.busy": {
    "ru": {
      "one": "{count} считает",
      "few": "{count} считают",
      "many": "{count} считают",
      "other": "{count} считают"
    },
    "en": {
      "one": "{count} computing",
      "other": "{count} computing"
    }
  },
  "room.pult.pool.queued": {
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
  "room.pult.pool.state": {
    "ru": "состояние {time}",
    "en": "state as of {time}"
  },
  "room.pult.pool.snapshot": {
    "ru": "снимок состояния",
    "en": "taking a snapshot"
  },
  "room.pult.pool.refreshAuto": {
    "ru": "следует за ядром",
    "en": "follows the kernel"
  },
  "room.pult.pool.refreshManual": {
    "ru": "по кнопке",
    "en": "on Refresh only"
  },
  "room.pult.pool.refresh": {
    "ru": "Обновить",
    "en": "Refresh"
  },
  "room.pult.pool.refreshTitle": {
    "ru": "Снять состояние тетради для попыток заново",
    "en": "Take the notebook’s state for the attempts anew"
  },
  "room.pult.pool.starting": {
    "ru": "Пул поднимается",
    "en": "The pool is starting"
  },
  "room.pult.pool.readyOf": {
    "ru": {
      "one": "готов {count} из {size}",
      "few": "готовы {count} из {size}",
      "many": "готовы {count} из {size}",
      "other": "готовы {count} из {size}"
    },
    "en": {
      "one": "{count} of {size} ready",
      "other": "{count} of {size} ready"
    }
  },
  "room.pult.pool.recycled": {
    "ru": "исполнитель перезапущен",
    "en": "worker restarted"
  },
  "room.pult.pool.recycledTitle": {
    "ru": "Попытка оставила исполнителя в негодном виде — не остановилась, оставила потоки или память, или его Python упал, — и пул его перезапустил. Следующие попытки идут на чистом.",
    "en": "An attempt left a worker unfit — it would not stop, it left threads or memory behind, or its Python died — and the pool restarted it. The next attempts get a clean one."
  },
  "room.pult.pool.seedHide": {
    "ru": "Скрыть",
    "en": "Hide"
  },
  "room.pult.pool.meanwhile": {
    "ru": "пока попытки — в общем ядре",
    "en": "attempts run in the shared kernel meanwhile"
  },
  "room.pult.pool.inShared": {
    "ru": "попытки — в общем ядре",
    "en": "attempts run in the shared kernel"
  },
  "room.pult.pool.laneLead": {
    "ru": "Попытки —",
    "en": "Attempts:"
  },
  "room.pult.pool.laneValue": {
    "ru": "в общем ядре, по очереди",
    "en": "in the shared kernel, in turn"
  },
  "room.pult.pool.laneNote": {
    "ru": "вместе с вашими ячейками, по одной",
    "en": "together with your cells, one at a time"
  },
  "room.pult.pool.left": {
    "ru": "Не переносится: {names}.",
    "en": "Not carried over: {names}."
  },
  "room.pult.pool.leftNote": {
    "ru": "такие попытки — в общем ядре",
    "en": "such attempts run in the shared kernel"
  },
  "room.pult.pool.leftHide": {
    "ru": "Скрыть, пока в списке не появится новое",
    "en": "Hide until something new is on the list"
  },
  "room.pult.pool.queue.scope": {
    "ru": "Очередь тетради · ячейки и попытки в общем ядре — по одной",
    "en": "The notebook’s queue · cells and shared-kernel attempts, one at a time"
  },
  "room.pult.pool.queue.snapshotWaits": {
    "ru": "следующие попытки ждут его, до 5 с",
    "en": "the next attempts wait for it, up to 5 s"
  },
  "room.pult.pool.queue.snapshotFor": {
    "ru": "снимок состояния · {duration}",
    "en": "taking a snapshot · {duration}"
  },
  "room.pult.pool.queue.after": {
    "ru": "после вашей ячейки {cell}",
    "en": "after your cell {cell}"
  },
  "room.pult.pool.queue.restartKeeps": {
    "ru": "Пул консилиума это не трогает: попытки считаются на прежнем снимке, пока вы снова не выполните ячейки.",
    "en": "The council’s pool is left alone: attempts compute on the snapshot they have until you run the cells again."
  },
  "room.pult.pool.rules.whyEveryone": {
    "ru": "Студент запускает свою попытку сам; в пуле попытки считаются одновременно, каждая в своём исполнителе.",
    "en": "A student runs their own attempt; in the pool attempts run at the same time, each in a worker of its own."
  },
  "room.pult.pool.rules.laneTitle": {
    "ru": "Попытки считаются",
    "en": "Attempts run"
  },
  "room.pult.pool.rules.lanePool": {
    "ru": "Отдельно, параллельно",
    "en": "Apart, in parallel"
  },
  "room.pult.pool.rules.laneShared": {
    "ru": "В общем ядре по очереди",
    "en": "In the shared kernel, in turn"
  },
  "room.pult.pool.rules.laneWhy": {
    "ru": "Каждая попытка — в своём исполнителе на снимке тетради: {count} одновременно на {machine}, ваши ячейки их не держат. «В общем ядре» — как раньше: по одной, в очереди тетради.",
    "en": "Each attempt runs in a worker of its own, on the notebook’s snapshot: {count} at once on {machine}, and your cells do not hold them up. “In the shared kernel” is the old way: one at a time, in the notebook’s queue."
  },
  "room.pult.pool.rules.laneWhyPlain": {
    "ru": "Каждая попытка — в своём исполнителе на снимке тетради, ваши ячейки их не держат. «В общем ядре» — как раньше: по одной, в очереди тетради.",
    "en": "Each attempt runs in a worker of its own, on the notebook’s snapshot, and your cells do not hold them up. “In the shared kernel” is the old way: one at a time, in the notebook’s queue."
  },
  "room.pult.pool.rules.attempts": {
    "ru": {
      "one": "{count} попытка",
      "few": "{count} попытки",
      "many": "{count} попыток",
      "other": "{count} попытки"
    },
    "en": {
      "one": "{count} attempt",
      "other": "{count} attempts"
    }
  },
  "room.pult.pool.rules.today": {
    "ru": "Сегодня: {apart} отдельно · {shared} в общем ядре",
    "en": "Today: {apart} apart · {shared} in the shared kernel"
  },
  "room.pult.pool.rules.todayNames": {
    "ru": "Сегодня: {apart} отдельно · {shared} в общем ядре ({names})",
    "en": "Today: {apart} apart · {shared} in the shared kernel ({names})"
  },
  "room.pult.pool.rules.refreshTitle": {
    "ru": "Состояние для попыток",
    "en": "State for attempts"
  },
  "room.pult.pool.rules.refreshAuto": {
    "ru": "Следует за ядром",
    "en": "Follows the kernel"
  },
  "room.pult.pool.rules.refreshManual": {
    "ru": "По кнопке",
    "en": "On Refresh only"
  },
  "room.pult.pool.rules.refreshWhy": {
    "ru": "Вы выполнили ячейку — следующая попытка сначала ждёт новый снимок, до 5 с. «По кнопке» — ваши ячейки снимок не меняют: его меняют «Обновить», открытие консилиума и другие ячейки тетради, которые следуют за ядром.",
    "en": "You run a cell, and the next attempt first waits for a new snapshot, up to 5 s. With “On Refresh only” your cells leave the snapshot as it is: Refresh changes it, and so do opening a council and the notebook’s other council cells that follow the kernel."
  },
  "room.pult.pool.rules.refreshNow": {
    "ru": "Сейчас: состояние {time}",
    "en": "Now: state as of {time}"
  },
  "room.pult.pool.rules.refreshNowSize": {
    "ru": "Сейчас: состояние {time} · снимок {size}",
    "en": "Now: state as of {time} · snapshot {size}"
  },
  "room.pult.pool.rules.refreshNowTook": {
    "ru": "Сейчас: состояние {time} · снимок {size}, переснимается за {took}",
    "en": "Now: state as of {time} · snapshot {size}, retaken in {took}"
  },
  "room.pult.pool.rules.sees": {
    "ru": "Попытка видит переменные снимка и файлы занятия только для чтения; свои файлы она пишет в личную папку. Общее состояние меняет только «В ячейку и запустить».",
    "en": "An attempt sees the snapshot’s variables and the class files, the files read-only; it writes its own files into a folder of its own. Only “Put in cell and run” changes the shared state."
  },
  // A council card's footnote (Paper 18 · Z9): where and on what state the attempt computed, the same on the student's
  // sheet and in the console's work; the server's whole sentence stays for a hover and the phone.
  "room.council.pool.apart": {
    "ru": "посчитано отдельно · состояние {time}",
    "en": "computed apart · state as of {time}"
  },
  "room.council.pool.apartFull": {
    "ru": "Посчитано отдельно от тетради, на её состоянии в {time}.",
    "en": "Computed apart from the notebook, on its state as of {time}."
  },
  "room.council.pool.uses": {
    "ru": "в общем ядре: использует {name}",
    "en": "in the shared kernel: uses {name}"
  },
  "room.council.pool.lost": {
    "ru": "пересчитано в общем ядре: машина пропала",
    "en": "run again in the shared kernel: the machine was lost"
  },
  "room.council.pool.starting": {
    "ru": "в общем ядре: пул поднимается",
    "en": "in the shared kernel: the pool was starting"
  },
  "room.council.pool.files": {
    "ru": "файлы попытки:",
    "en": "attempt files:"
  },
  "room.council.pool.coming": {
    "ru": "в пути",
    "en": "on its way"
  },
  "room.council.pool.take": {
    "ru": "Скачать {name}",
    "en": "Download {name}"
  },
  "room.council.pool.dropped": {
    "ru": {
      "one": "{count} файл не сохранён",
      "few": "{count} файла не сохранены",
      "many": "{count} файлов не сохранены",
      "other": "{count} файла не сохранены"
    },
    "en": {
      "one": "{count} file not kept",
      "other": "{count} files not kept"
    }
  },
  "room.council.pool.droppedMore": {
    "ru": {
      "one": "ещё {count} файл не сохранён",
      "few": "ещё {count} файла не сохранены",
      "many": "ещё {count} файлов не сохранены",
      "other": "ещё {count} файла не сохранены"
    },
    "en": {
      "one": "{count} more file not kept",
      "other": "{count} more files not kept"
    }
  },
  "room.council.pool.droppedBig": {
    "ru": "{line}: больше 1 МБ",
    "en": "{line}: over 1 MB"
  }
}
