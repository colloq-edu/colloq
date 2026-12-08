# Quizzes («Квизы»): design

**Status:** design for 0.32.0, written 7 Dec 2026 against the repo at 0.31.0 (`d313cf4`). Mockups: Paper file «colloq», page **22 · Квизы** (P1–P5 projector, S1–S7 phone, Q1–Q3 and R1 panel).

**The ask.** Timed quizzes for a whole hall, of the kind people know from Kahoot, but free, entirely on the instance, with questions that carry visualizations (charts, code, formulas, pictures), a time limit per question, joining by PIN or QR code, and the final statistics as a download.

**Words.** A *quiz* is a list of *questions*. A *run* is one playing of a quiz in front of a hall: it has a *PIN* while it lives, *players* who joined it by name, and their *answers*. The *host screen* is the projector page the teacher drives; the *player screen* is the student's phone.

## 0. The design in one screen

| Decision | Why |
|---|---|
| A module of its own (`server/src/quizzes/`), beside contests and competitions | A quiz shares nothing with judging; it shares the panel's scope rule and the export manners |
| Players are **per run, by name**, with no account and no key | A quiz is joined in ten seconds from a phone in a lecture hall; a returning identity buys nothing here. Reconnection rides on a token kept in the phone's localStorage |
| **PIN of six digits**, unique among the runs that live; QR = `<public url>/q/<PIN>` | The PIN is what is read off the projector; the QR is for those who would rather not type. A click on the lobby's QR copies the same link, for a group chat. A PIN dies with its run |
| A run **freezes a copy** of the questions when it starts | The teacher may edit the quiz while a class plays it, and the results of a run must keep meaning what was asked |
| The **server owns time**: it opens and closes each question, measures each answer from its own clock, and closes early once everyone answered | A phone's clock is not evidence; latency costs a player tens of milliseconds, not the question |
| One WebSocket per screen, `/quiz/<runId>`; every change sends each socket **its own view** of the phase | Thirty to a few hundred sockets, a handful of changes per question: whole views are cheaper to get right than deltas |
| Letters A–F mark options, never coloured shapes; **the phone shows the whole question and the option texts** | The back row reads its own screen, not the projector; letters let the projector and the phone talk about the same option |
| Visualizations are **data, rendered by the product**: a chart from a small table, code with highlighting, a KaTeX formula, or an uploaded picture | A chart drawn from data stays crisp on a projector and a phone alike, and a teacher pastes `df.to_csv()` instead of making screenshots |
| Export: **CSV** (one row per player) and **Excel** (three sheets: players, questions, every answer) | CSV opens anywhere; Excel is what a teacher hands on. The xlsx is written by our own tiny writer, no dependency |
| QR codes are encoded by **our own encoder** (`shared/qr.ts`) | No dependency for 300 lines of well-known algorithm; a test decodes the output with `zbarimg` where it exists |

## 1. Questions

Kinds (`QuizQuestionKind` in `shared/quizzes.ts`):

| Kind | The player gives | Correct when | Points |
|---|---|---|---|
| `single` | one option (2–6) | it is the right one | full |
| `multiple` | a set of options (2–6, at least one right) | the set equals the right set | share `max(0, (hits − false picks) / rights)` |
| `truefalse` | «Верно» or «Неверно» | it matches | full |
| `number` | a number | `|value − answer| ≤ tolerance` | full |
| `text` | a short text (≤ 80) | normalized, it equals one of the accepted variants (≤ 10) | full |
| `order` | a permutation of 3–6 items | it is the right order | share of items in their place |
| `poll` | one option | — (no right answer) | none |

Normalization for `text`: trim, lower case, `ё → е`, inner whitespace collapsed, a trailing period dropped.

**Points.** Every question has a mode: `standard` (1000), `double` (2000) or `none` (0). With **speed** on (the default) a fully or partly right answer earns `round(base × share × (1 − t / (2T)))`, where `t` is the answer's time from the opening and `T` the limit: an instant answer earns the whole base, one at the last moment half of it. With speed off it earns `round(base × share)`. A wrong answer earns 0; a missing one too. There is no streak bonus: the streak is shown («3 подряд»), not paid.

**Time.** Each question has a limit of 5–300 s (presets 10, 20, 30, 60, 90) and a reading pause of 0–10 s (default 3): during the pause the question and its visualization are shown without the options, then the options appear and the clock starts.

**Text.** The prompt (≤ 500 characters), the options (≤ 160 each) and the explanation (≤ 1000) are plain text with two inline marks: `$…$` is a KaTeX formula, `` `…` `` is code. Nothing else is markup.

**Visualization** (`QuizMedia`, at most one per question):

```ts
type QuizMedia =
  | { kind: 'chart'; chart: QuizChart }
  | { kind: 'code'; language: 'python' | 'text' | 'sql' | 'cpp'; text: string }   // ≤ 4000
  | { kind: 'formula'; tex: string }                                               // ≤ 1000, display mode
  | { kind: 'image'; id: string; alt: string }                                     // an uploaded file of the quiz

interface QuizChart {
  type: 'scatter' | 'line' | 'bar'
  x: string                     // axis caption (≤ 40)
  y: string
  points: [number, number][]    // scatter, line; ≤ 500, finite numbers
  bars: { label: string; value: number }[]   // bar; ≤ 30
  phones: boolean               // show the chart on the phones too (default true)
}
```

Pictures: PNG, JPEG, WebP or GIF, ≤ 2 MB, kept in `DATA_DIR/quizzes/<quizId>/media/<sha256>.<ext>` (content-addressed, written through `secure-files.ts`). A run's copy names the same files; they are removed only with the quiz.

**Limits:** 100 questions per quiz, 1000 players per run, names ≤ 24 characters and unique in a run (case-insensitive).

## 2. Data

All in SQLite; `server/src/quizzes/schema.ts` owns the tables (`CREATE TABLE IF NOT EXISTS` at import; new tables only, no `DATA_SCHEMA_VERSION` bump).

```
quizzes        (id PK, title, description, course_id NULL, created_by NULL, questions JSON,
                settings JSON, revision, created_at, updated_at)
quiz_runs      (id PK, quiz_id, pin NULL, title, questions JSON, settings JSON, host_by,
                phase, current, phase_at, opens_at NULL, closes_at NULL, locked,
                started_at, ended_at NULL)
quiz_players   (run_id, id, name, name_key, token_hash, joined_at, kicked_at NULL, address NULL,
                PK(run_id, id), UNIQUE(run_id, name_key))
quiz_answers   (run_id, question, player_id, answer JSON, correct, share, points, time_ms,
                answered_at, PK(run_id, question, player_id))
```

`questions` is a JSON array of `QuizQuestion` (each with a stable `id`); the editor saves the whole quiz with its `revision` and the server refuses a stale one (409). `quiz_runs.pin` is NULL once the run ended; a partial unique index keeps live PINs unique. Settings: `{ board: 'every' | 'end', shuffle: boolean }` (`board`: the top five after every question or only at the end; `shuffle`: the phones show options in a per-player order — the letters stay with the texts).

Backups: `data/quizzes` joins the allowlists in `scripts/backup-local.sh` and `scripts/restore.sh`.

## 3. A run

```
lobby ──start──▶ reading ──(pause)──▶ open ──(time | everyone answered | host)──▶ reveal
                    ▲                                                              │ next
                    └────────────── next ◀── board ◀── next ──────────────────────┘
                                                (or reveal ─next─▶ next question when board = 'end')
the last reveal ─next─▶ board ─next─▶ final            end (any phase) ─▶ final
```

The phase, the question number, `opens_at` and `closes_at` are written to `quiz_runs` on every change, so a restart finds the run where it was: an `open` question whose time ran out meanwhile is revealed, one with time left goes on. The server keeps one timer per live run for the next automatic step.

An answer is taken once per question per player, between `opens_at` and `closes_at + 300 ms`; its time is the server's receipt minus `opens_at`, clamped to the limit. It is written and scored at once (`quiz_answers`: the score depends only on the answer and its time); no view shows it before the reveal. The reveal waits for the 300 ms of grace after `closes_at`, not for `closes_at` itself.

A player may join at any phase until the host **locks** the run (a button on the host screen); a late player starts from 0. The host may **remove** a player: their answers stay in their own row of the results (and count nowhere else), their token opens nothing again, and they cannot come back from the same phone's stored seat — a join that carries it as `previous` is refused `removed`. Clearing the browser gets round that; **lock** is the real lock. The name is free again for someone else.

A run ends by the last «next» or by «Завершить»; its PIN is released, its results stay. A run left in the lobby for 6 hours, or in any phase for 24 hours without a move, is ended by the minute sweep.

## 4. Doors

Player (`server/src/routes/quizzes.ts`, no cookie; the player token goes as `Authorization: Bearer` or `?token=` on the socket):

| Door | Answer |
|---|---|
| `GET /api/q/:pin` | `QuizRunEntry` `{runId, title, phase, locked, players}`; 404 `{reason:'no_run'}` |
| `POST /api/q/:pin/join` `{name, previous?}` | 201 `QuizJoined` `{runId, playerId, token, name}`; refuses `name_taken`, `name_bad`, `locked`, `full`, `ended`, `removed` (409: `previous` is a seat the host removed), `too_often` (300 joins and 600 PIN lookups a minute per address: a whole hall behind one NAT must get in) |
| `GET /api/q/runs/:runId/media/:file` | a picture of the run's questions (immutable, `nosniff`) |
| WS `/quiz/:runId?token=…` | the player's live view |

Staff (`server/src/routes/admin-quizzes.ts`, `requireStaff`, scope = `canSeeQuiz`, the contests' rule: owner, creator, a teacher of the quiz's course):

| Door | Answer |
|---|---|
| `GET /api/admin/quizzes` | `QuizList` — rows with question count, runs, last run, average accuracy; and the live runs |
| `POST /api/admin/quizzes` `{title}` | 201 `QuizFull` |
| `GET /api/admin/quizzes/:id` | `QuizFull` |
| `PUT /api/admin/quizzes/:id` `QuizSave` (with `revision`) | `QuizFull`; 409 `{reason:'stale', revision}` |
| `POST /api/admin/quizzes/:id/duplicate` · `DELETE /api/admin/quizzes/:id` | `QuizFull` · 204 (creator or owner) |
| `POST /api/admin/quizzes/:id/media` (raw image body) | 201 `{id, mime, bytes}` |
| `GET /api/admin/quizzes/:id/media/:file` | the picture |
| `POST /api/admin/quizzes/:id/runs` | 201 `{runId, pin}` — a run in the lobby; refuses an empty quiz or an invalid question (`{reason:'invalid', problems}`) |
| `GET /api/admin/quizzes/:id/runs` | `QuizRunsList` — the quiz's runs, the newest first |
| `GET /api/admin/quiz-runs/:runId` | `QuizRunResults` (R1) |
| `GET /api/admin/quiz-runs/:runId/results.csv` · `…/results.xlsx` | the downloads |
| `DELETE /api/admin/quiz-runs/:runId` | 204 |
| WS `/quiz/:runId?host=1` (staff cookie) | the host's live view and controls |

## 5. The live wire

Client → server (`QuizClientFrame` in `shared/quiz-protocol.ts`):

```
player: { t: 'answer', question: number, answer: QuizAnswer }
host:   { t: 'start' } | { t: 'next', from: { phase, index } } | { t: 'close' } | { t: 'end' }
        { t: 'lock', on: boolean } | { t: 'kick', player: string }
both:   { t: 'ping' }
```

Server → client (`QuizServerFrame`):

```
{ t: 'hello', now, role, run, me }      // first on every socket: the run's header (title, PIN, join URL, quiz id) and who you are
{ t: 'view', now, view: QuizView }      // on connect and on every phase change: the socket's own view
{ t: 'count', answered, players }       // during `open`, throttled to 4 a second
{ t: 'lobby', players, names? }         // lobby changes; names only to the host
{ t: 'accepted', question }             // the player's answer was taken
{ t: 'refused', reason }                // late, twice, not a player, removed …
{ t: 'kicked' }
{ t: 'pong', now }
```

A socket whose run ended and was deleted, or vanished, is closed with code 4404 (`QUIZ_CLOSE_GONE`); a removed player's with 4403 (`QUIZ_CLOSE_KICKED`) after `{t:'kicked'}`. An ended run still answers its sockets with the final view.

`next` names the screen it was pressed on (`from`: the phase and the question, `index` null in the lobby and the final). One pressed on a screen the run has left — everyone answered and the reveal came by itself a moment before — is dropped, and that host socket gets the current view; otherwise the press meant for the open question would skip the reveal. A run's sockets are capped per role: the players' (the most players a run holds, and some room for reconnecting phones) and the host's 20, so a full hall never keeps the projector out.

`QuizView` is a union over the phase; while a question is `reading` or `open` it carries the question **without** its answer key, and the player's shuffle applied. `now` lets the client correct its clock (`skew = now − Date.now()`), so every timer counts down from the server's `opensAt` / `closesAt`.

## 6. Results and export

`QuizRunResults`: the summary (players, average accuracy, median time, finished), per question (kind, prompt, answered, right, average time, the distribution over options or the top answers for `number`/`text`), and per player (place, name, score, right count, average time, a cell per question). Places are distinct, ties broken by the sum of answer times, a question asked and left unanswered counted at its whole limit so that skipping never beats answering (the owner's rule for every board, «места на доске разные»).

One denominator everywhere — the projector's facts, R1, the «Вопросы» sheet, the list: a question's share is the fully right answers of the players still in the run over those players; a run's accuracy is the mean share over the questions it asked (polls aside); the list's accuracy is the mean over the quiz's ended runs. A removed player's answers stay in their own row and count in no question's figures. A question the run never got to (it ended early) has `asked: false`, a null share, and blank figures.

- `results.csv` — UTF-8 with BOM: place, name, score, right, answered, average time (s), then the points of each question.
- `results.xlsx` — sheets «Итоги» (the CSV's table), «Вопросы» (one row per question with its statistics), «Ответы» (one row per answer: player, question, the answer as text, right, points, time). Written as an Office Open XML package with stored zip entries (`server/src/quizzes/xlsx.ts`).

## 7. Screens

| Address | Screen | Mockup |
|---|---|---|
| `/q` | PIN entry | S1 |
| `/q/<PIN>` | name entry, then the player's game | S1–S7 |
| `/q/host/<runId>` | the host screen for the projector: lobby, question, reveal, board, final, with a control strip (space = next, F = full screen) | P1–P5 |
| `/admin/quizzes` | the list and the live runs | Q1 |
| `/admin/quizzes/<id>` | the editor | Q2, Q3 |
| `/admin/quizzes/<id>/runs/<runId>` | the results and the downloads | R1 |

Shared rendering lives in `web/src/components/quizzes/`: `QuizText` (text with `$…$` and `` `…` ``), `QuizMedia` (chart SVG, code, formula, picture), `QuizChart`, `QrCode`, `OptionLetter`.

The phone and the projector are two chunks behind `/q`, each with its own word catalog (area `quizzes`); none of it is in the room. Their utility classes stay in the one `index.css`, however. In 0.32.0 they were built into a second Tailwind sheet loaded with the quiz screens, to keep 1.25 KiB out of a cold room. That sheet repeated ordinary classes (`hidden`, `w-14`) after `index.css`, so they beat the panel's own responsive variants (`md:block`, `md:w-[236px]`). The admin menu collapsed and lost its logo on every page opened after a quiz, until the next reload. `tests/tailwind-one-sheet.test.mts` keeps the build at one sheet.
