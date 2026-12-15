# Trainers and Tests («Тесты и тренажёры»): design

**Status:** design for 0.34.0, written 14 Dec 2026 against the repo at 0.33.0. Mockups: Paper file «colloq», page **23 · Тесты и тренажёры** (`T1`–`T4` participant, `A1`–`A3` panel).

**The ask.** Give teachers self-paced post-seminar knowledge checks and coding drills — from a 15-minute graded seminar test to a 100-exercise marathon such as **NumPy 100** or **Pandas 100** — where a single set can mix instant questions and Python unit-tested exercises in the seminar's environment, with preliminary test runs («Запустить»), scored submissions («Отправить»), transparent point deductions for wrong attempts, extra runs, hints and time, automatic grading, CSV/XLSX export, and a live leaderboard visible to both staff and students.

**Words.** A *trainer* (`Trainer`, «тест» or «тренажёр» depending on its preset) holds *chapters* (optional sections; a short test has one unnamed chapter) of *items* (*exercises* / *questions*). An *entrant* (the shared `/k` and `/a` participant identity) starts a *session* on a trainer (recording `startedAt` for timed checks). On a Python item, a *preliminary run* (`kind: 'run'`) executes the code on open examples and shows rich output (`stdout`, `ndarray` / `DataFrame` preview, example diff); a *submission* (`kind: 'submit'`) checks AST rules and runs both open and hidden Python unit assertions to award *points*.

## 0. The design in one screen

| Decision | Why |
|---|---|
| One module **`trainers`** beside competitions, contests and quizzes, with two rule presets: **`check` («Тест после семинара»)** and **`trainer` («Тренажёр»)** | Quizzes (`/q`) are synchronous projector games; contests (`/a`) are `stdin → stdout` algorithmic problems; competitions (`/k`) are dataset-level ML leaderboards. Post-seminar tests and NumPy/Pandas-100 drills share the same self-paced item engine, transparent scoring formula and gradebook, differing only in default timer/attempt rules |
| Pages at **`/t/<slug>`**, API at `/api/k/trainers/…`, panel at `/admin/trainers` and `/api/admin/trainers/…`; listed on `/k` and attachable to course rows (`/c/<slug>`) | `/t/` is unused at root; sharing `/api/k/` reuses the `entrant` cookie and three-group key (`K7Q-M2X-9FD`) across competitions, contests and trainers with zero extra sign-in |
| Mixed item kinds in one trainer: **`code` (Python unit-checked)** plus **`single`**, **`multiple`**, **`number`**, **`text`**, **`order`** | A 15-minute check at the end of a Pandas seminar naturally combines 4 conceptual questions («what is the shape after `merge`?») and 3 hands-on `DataFrame` functions |
| Two-process Python sandbox in the seminar's `colloq-kernel:<environment>` image: **`nobody` runs student code on serialized fixtures; `root` runs hidden assertions in `/secret` (`0700`)** | Unlike `stdin/stdout`, NumPy/Pandas exercises pass and return Python objects (`ndarray`, `DataFrame`, `Series`). Running assertions in root after the `nobody` worker exits prevents `sys._getframe()` inspection or monkey-patching `np.testing` while keeping one fast container per run |
| **AST style guards** (`forbidLoops`, `forbidComprehensions`, `forbidImports`, `maxStatements`) checked before container execution | Vectorization drills («solve without `for`/`while`») need an immediate, unambiguous refusal («Найдена конструкция `for` в строке 4 — решите векторизацией NumPy») that never wastes a scored attempt |
| **Preliminary «Запустить» (`Run`)** vs **scored «Отправить» (`Submit`)**, with a live points preview above the buttons | Students explore shapes and edge cases with «Запустить» (free up to `freeRuns`, small configurable step after) and press «Отправить» when ready; the UI always states *before the click* how many points the item currently yields |
| Built-in starter packs (**NumPy 100**, **Pandas 100**, **Python · Векторизация**) + **`.ipynb` and `.json` import/export** | A teacher can spin up a ready NumPy/Pandas trainer in two clicks or import an existing seminar exercise notebook without copying cells by hand |
| Distinct leaderboard places («места на доске разные»): **points ↓ → solved ↓ → effective time ↑ → fewer penalties ↑ → earlier finish ↑** | Consistent with competitions, contests and quizzes across Colloq |

## 1. Items and scoring

### Item kinds (`TrainerItemKind` in `shared/trainers.ts`)

| Kind | Student input | Graded how | Rich media & feedback |
|---|---|---|---|
| `code` | Python 3 code in CodeMirror (`starterCode`) | AST check → `nobody` worker on open `samples` (`Run`) or `samples + hiddenChecks` (`Submit`) → root checker (`assert_allclose`, `assert_frame_equal`, or custom `check(result, expected, ns)`) | Renders `stdout`, structured preview of `np.ndarray` (`shape`, `dtype`, slice) and `pd.DataFrame` (HTML table preview of head/columns/dtypes), and assertion diff on open cases |
| `single` | 1 of 2–6 options (`A`–`F`) | Exact match | Markdown + `$…$` KaTeX + code block / table / image |
| `multiple` | Subset of 2–6 options | Exact match or proportional share `max(0, (hits − falsePicks) / rights)` (configurable) | Same |
| `number` | Numeric literal | `\|value − answer\| ≤ tolerance` | Same |
| `text` | Short text / expression (`≤ 120` chars) | Normalized match against `1..10` accepted variants | Same |
| `order` | Permutation of 3–8 lines/steps | Exact order (or share in place) | Great for ordering ML pipeline steps without leaking data |

Every item belongs to an optional `chapterId` (e.g. `1 · Создание массивов`, `2 · Индексация и маски`), carries `difficulty: 1 | 2 | 3` (`★` / `★★` / `★★★`), base points `points` (default `10`, `20`, `30`), an optional `hint` (`hintText`), and an optional `explanation` shown according to the trainer's `revealPolicy` (`'after_solve' | 'after_close' | 'immediately'`).

### Transparent scoring formula (`shared/trainers.ts · itemPoints`)

Each trainer configures `scoring: TrainerScoringRules` (initialized from the chosen preset, editable per field):

| Rule | `check` («Тест после семинара») default | `trainer` («Тренажёр») default | Meaning |
|---|---|---|---|
| `wrongSubmitPenaltyPct` | `15` (%) | `10` (%) | Deducted per wrong «Отправить» before the item is solved |
| `maxSubmits` | `5` | `null` (unlimited) | Cap on scored «Отправить» attempts per item (`code` or test question; `single`/`truefalse` normally default to `1` or `2` per item override) |
| `freeRuns` | `3` | `null` (unlimited) | Free preliminary «Запустить» runs per `code` item before extra runs affect points |
| `extraRunPenaltyPct` | `5` (%) | `0` (%) | Deducted per preliminary «Запустить» beyond `freeRuns` |
| `hintPenaltyPct` | `20` (%) | `15` (%) | Deducted if the student opens the item's hint before solving |
| `floorPct` | `40` (%) | `50` (%) | Minimum share of `points` a correct solution always earns |
| `durationMinutes` | `20` (personal timer) or `null` | `null` | Personal timer from pressing «Начать» (clamped by `endsAt` when a hard deadline exists) |
| `speedBonusPct` | `0` (or `20` optional) | `0` | Optional linear speed bonus `+speedBonusPct%` at `t = 0` down to `+0%` at `durationMinutes` (or item target time) |

For an item with base $B$, $W$ prior wrong submissions, $R$ preliminary runs, and $H \in \{0, 1\}$ opened hint:

$$\text{rawShare} = 1 - \frac{p_{\text{submit}}}{100} \cdot W - \frac{p_{\text{run}}}{100} \cdot \max(0, R - R_{\text{free}}) - \frac{p_{\text{hint}}}{100} \cdot H$$

$$\text{baseEarned} = \max\!\left(\text{round}\!\left(B \cdot \frac{\text{floorPct}}{100}\right),\; \text{round}\!\left(B \cdot \text{rawShare}\right)\right)$$

With optional speed bonus $s \in [0, 1]$: $\text{earned} = \text{baseEarned} + \text{round}\!\left(B \cdot \frac{\text{speedBonusPct}}{100} \cdot s\right)$.

Once an item is solved, its earned score is **locked** — subsequent practice runs in `'trainer'` mode never reduce an already earned score.

## 2. Data and storage

All tables live in SQLite under `server/src/trainers/schema.ts` (`CREATE TABLE IF NOT EXISTS`, additive, no `DATA_SCHEMA_VERSION` bump; registered in `competitions/store.ts` entrant-cleanup check alongside `contests`):

```sql
trainers             (id PK, slug UNIQUE, title, blurb, description, preset, state,
                      environment, chapters_json, scoring_json, starts_at, ends_at,
                      upsolving, board_visibility, reveal_policy, course_id,
                      created_by, hidden_at, revision, created_at, updated_at)

trainer_items        (id PK, trainer_id, chapter_id, position, kind, title, difficulty,
                      points, max_submits, prompt, media_json, config_json,
                      secret_json, hint, explanation, verified_revision,
                      item_revision, created_at, updated_at)

trainer_sessions     (trainer_id, entrant_id, name_key, joined_at, started_at,
                      finished_at, total_points, solved_count, effective_time_ms,
                      penalty_count, last_solved_at,
                      PK(trainer_id, entrant_id), UNIQUE(trainer_id, name_key))

trainer_item_states  (trainer_id, item_id, entrant_id, solved, earned_points,
                      wrong_submits, runs_used, hint_opened, draft_code,
                      last_answer_json, first_opened_at, solved_at,
                      PK(item_id, entrant_id))

trainer_attempts     (id PK, trainer_id, item_id, entrant_id NULL, kind, -- 'run' | 'submit' | 'verify'
                      number, answer_json, code, state, verdict, passed, total,
                      points_delta, time_ms, memory_kb, preview_json, report_json,
                      system_detail, created_at, judged_at, boot)
```

`secret_json` on `trainer_items` (holding answer keys for question items, and `referenceCode` + `hiddenChecks` for `code` items) **never leaves the server** on any participant route. Before «Открыть тест / тренажёр», every `code` item's `referenceCode` must pass its own AST rules, open samples and hidden checks (`verified_revision === item_revision`), matching the reference gate of `contests` and `competitions`.

Backups: `DATA_DIR/trainers/` (for uploaded question images and temporary run workspaces) joins `scripts/backup-local.sh` and `scripts/restore.sh`.

## 3. The Python unit-check runner (`server/src/trainers/runner/`)

One disposable container per `run`, `submit` or `verify` on a `code` item, using the selected seminar image (`colloq-kernel:<environment>` where `numpy`, `pandas`, `scipy`, `scikit-learn`, etc. are already installed):

```
--pull=never --name colloq-trainer-<aid> --network none --read-only
--user 0:0 --cap-drop ALL --cap-add SETUID --cap-add SETGID --cap-add KILL
--security-opt no-new-privileges --pids-limit 128
--memory <M>m --memory-swap <M>m --cpus 1
--tmpfs /tmp:rw,nosuid,nodev,noexec,size=64m,mode=1777
--tmpfs /work:rw,nosuid,nodev,noexec,size=64m,mode=1777
--tmpfs /secret:rw,nosuid,nodev,noexec,size=64m,mode=700
-v <harnessDir>:/harness:ro -v <jobDir>:/job:ro
--label colloq.kind=trainer-runner …
--entrypoint python3 colloq-kernel:<environment> -I /harness/trainer_harness.py
```

Execution flow inside `trainer_harness.py`:
1. **AST style check** (pure `ast.parse`, zero execution): checks syntax (`CE`) and optional vectorization/style constraints (`forbidLoops`, `forbidComprehensions`, `forbidImports`, `requiredNames`, `maxStatements`). If violated, exits at once with `verdict: 'STYLE'` and exact line/construct details; the host neither increments `wrong_submits` nor deducts points.
2. **Case execution (`nobody`, uid `65534`, seccomp single-process)**:
   - For `'run'`: executes only `openCases` (plus an optional custom scratch input if `allowCustomInput` is enabled).
   - For `'submit'` / `'verify'`: executes `openCases` followed by `hiddenCases` (received by root over stdin into `/secret`).
   - Each case runs its `setup` in root (or deterministic seed), serializes inputs to `/work/in.pkl`, drops privileges to `nobody` (`RLIMIT_CPU`, `oom_score_adj`), runs the student's function/snippet, captures `stdout` (capped at 16 KB) and serializes the target result (`return` value of entry function or named variable such as `ans` / `Z` / `df_out`) + rich preview metadata (`ndarray` shape, dtype, compact formatted values; `DataFrame` columns, dtypes, row count and first 8 rows) to `/work/out.pkl`.
3. **Verification (`root` in `/secret`)**:
   - Unpickles `/work/out.pkl` (restricted safe unpickler accepting only primitives, `numpy.ndarray` / scalars, `pandas.DataFrame` / `Series` / `Index`) and runs the case's assertion (`np.testing.assert_allclose` with `rtol`/`atol`, `pd.testing.assert_frame_equal` with `check_dtype`/`check_like`, or teacher's `assert` block).
   - Open cases return expected vs actual previews on mismatch; hidden cases return only pass/fail and high-level shape/dtype hints (`Ожидался массив формы (10, 10), получен (10,)`), never leaking hidden values.

## 4. Built-in packs and `.ipynb` / `.json` import

`server/src/trainers/packs/`:
1. **`numpy-100`** — structured chapters of classic NumPy vectorization drills (creation & dtypes, indexing & slicing, boolean masks & `np.where`, broadcasting & distances, sliding windows & linear algebra), pre-configured with `forbidLoops: true`, starter code, hints, reference solutions and unit assertions.
2. **`pandas-100`** — structured Pandas drills (`Series` & index alignment, filtering & `.loc`, `groupby` & aggregations, `merge` / `concat`, `pivot_table` & window functions, dates & strings).
3. **`seminar-check-template`** — a balanced 15-minute post-seminar check template mixing 4 quick concept questions (`single`, `multiple`, `number`) and 2 Python vectorization tasks.

**`.ipynb` importer (`server/src/trainers/ipynb-import.ts`)**: parses a Jupyter notebook where `## Chapter` headings start chapters, `### Task` markdown cells define prompts (`[points: 20]`, `[no-loops]`), and tagged/commented code cells (`# --- starter ---`, `# --- solution ---`, `# --- tests ---`, `# --- hidden ---`) populate `starterCode`, `referenceCode`, `openCases` and `hiddenCases`.

## 5. Doors

Participant (`server/src/routes/trainers.ts`, entrant cookie):

| Door | Answer |
|---|---|
| `GET /api/k/trainers` | `EntrantTrainerList` (also included on `/k` hub) |
| `GET /api/k/trainers/:slug` | `EntrantTrainerView` (chapters, item summaries, own session/timer, current scoring rules; item prompts hidden until `start` when `durationMinutes !== null`) |
| `POST /api/k/trainers/:slug/join` `{name}` | `EntrantMe` (same entrant identity & key as `/k` and `/a`) |
| `POST /api/k/trainers/:slug/start` | Starts personal timer (`startedAt`) on timed tests; idempotent |
| `POST /api/k/trainers/:slug/finish` | Finishes personal attempt early on a timed test |
| `GET /api/k/trainers/:slug/items/:itemId` | `EntrantTrainerItemView` (prompt, starter/draft code, open samples, current potential points, free runs left, past attempts on this item) |
| `PUT /api/k/trainers/:slug/items/:itemId/draft` `{code}` | Saves draft code on server (alongside instant `localStorage` draft) |
| `POST /api/k/trainers/:slug/items/:itemId/hint` | Reveals hint and records `hint_opened = 1` |
| `POST /api/k/trainers/:slug/items/:itemId/run` `{code}` | Preliminary run on open cases (`code` items only) → `TrainerAttemptView` with preview |
| `POST /api/k/trainers/:slug/items/:itemId/submit` `{code \| answer}` | Scored submission (instant for question kinds, queued container for `code`) → `TrainerSubmitResult` |
| `GET /api/k/trainers/:slug/leaderboard` | `EntrantTrainerBoard` (distinct places, points, solved, effective time, per-item/per-chapter cells) |
| `GET /api/k/trainers/:slug/stream` | SSE live updates for running code checks, timer and leaderboard |

Panel (`server/src/routes/admin-trainers.ts`, staff cookie, course-scoped like contests & quizzes):

| Door | Answer |
|---|---|
| `GET /api/admin/trainers` · `POST /api/admin/trainers` `{title, preset, packId?}` | `AdminTrainerList` · `AdminTrainerView` |
| `POST /api/admin/trainers/import` (`.ipynb` or `.json`) | `AdminTrainerView` |
| `GET/PATCH/DELETE /api/admin/trainers/:id` | `AdminTrainerView` |
| `GET /api/admin/trainers/:id/export.json` | Portable trainer archive (with reference solutions & hidden checks) |
| `POST …/:id/open` · `finish` · `reopen` · `hide` · `show` | `AdminTrainerView` (`open` checks every item's validity and `code` reference verification) |
| `POST …/:id/items` · `PATCH/DELETE …/items/:iid` · `PUT …/items/order` | `AdminTrainerItemView` / `AdminTrainerView` |
| `POST …/items/:iid/verify` · `POST …/:id/verify-all` | Verifies reference code against AST + open + hidden checks |
| `GET …/:id/results` · `…/results.csv` · `…/results.xlsx` | Live gradebook, per-item statistics, CSV & 3-sheet XLSX export |
| `GET …/:id/attempts` · `POST …/:id/entrants/:eid/reset-timer` | Attempt log with student code & previews; timer/attempt reset for an entrant |

## 6. Paper «23 · Тесты и тренажёры» artboards

| Artboard | Width | Screen |
|---|---|---|
| **T1 · Участник · тренажёр NumPy 100: код и предварительный запуск** | `1440px` | Chapter & task rail with progress bar, task statement with `БЕЗ ЦИКЛОВ FOR / WHILE` badge & hint button, Python editor, live points calculator strip (`Сейчас задача даст 18 из 20 б. · запусков бесплатно: 2 из 3`), dual `ЗАПУСТИТЬ` / `ОТПРАВИТЬ` buttons, and rich `ndarray` / `DataFrame` output preview |
| **T2 · Участник · тест после семинара: таймер и смешанные задания** | `1440px` | Post-seminar 20-minute check with personal countdown (`11:42`), mixed question + code task strip, DataFrame output question with KaTeX/code options, attempt counter and score breakdown |
| **T3 · Участник · лидерборд и матрица баллов** | `1440px` | Standings with distinct places, points, solved count, elapsed time, penalties, chapter/item cells (`20`, `17 · -1`, `16 · +2 зап.`, `0`), and `ВЫ` highlight |
| **T4 · Участник · телефон · тест и запуск кода** | `390px` | Mobile layout with sticky countdown & score strip, horizontally scrollable task pills, code/question view, and compact run output |
| **A1 · Админка · тесты и тренажёры** | `1440px` | Staff list with `Тренажёры` in the left rail, quick-create templates (`NumPy 100`, `Pandas 100`, `Импорт .ipynb`), runner status strip, and active/trainer/draft rows |
| **A2 · Админка · конструктор: задачи, unit-тесты и формула очков** | `1440px` | 3-pane editor: chapters & items rail on the left, Python exercise editor in the center (starter code, AST rules, open samples, hidden `assert` checks + verified reference badge), and interactive scoring/time formula panel on the right |
| **A3 · Админка · живая ведомость и статистика задач** | `1440px` | Teacher gradebook: summary metrics, hardest-items bar, student × item matrix with attempt/run/time details, and `Скачать CSV` / `Скачать XLSX` |
