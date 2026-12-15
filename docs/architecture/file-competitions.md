# File-Submission Competitions («Посылки-файлы»): design

**Status:** design against the repo at 0.33.0 (`e0ce3ea3`), written 14 Dec 2026. Mockups: Paper file «colloq», page **07 · Соревнования** (A2 editor, A3 live console, P2 desktop submissions, P4 phone submissions).

**The ask.** Let a competition accept prediction files directly — `.csv` tables as well as arbitrary files such as `.json`, `.txt`, `.parquet` or `.zip` — instead of only `.ipynb` notebooks run on the server. Each competition picks one mode (`notebook` or `file`), requires a verified teacher baseline that stands on the leaderboard, and scores both tabular answers and raw files with a public/private split.

**Words.** A *competition's submission kind* (`submissionKind`) is `'notebook'` (the participant sends `.ipynb`, the server runs it from scratch and scores the file it wrote) or `'file'` (the participant computes locally and sends the answer file itself; the server runs only the metric). The *answer file* (`answerFile`, default `'submission.csv'`) names the canonical file and extension expected in `'file'` mode (`predictions.json`, `masks.zip`, `answers.txt`, `submission.csv`).

## 0. The design in one screen

| Decision | Why |
|---|---|
| One switch per competition: **`submissionKind: 'notebook' \| 'file'`**, locked once the competition leaves `draft` | Mixing `.ipynb` and pre-computed files in one competition splits the rules (hidden test, compute limits, packages) across rows of one leaderboard; locking at `draft → live` prevents changing the contract under existing submissions |
| **`answerFile`** (default `'submission.csv'`) defines the required extension in `'file'` mode; participants keep their own file names (`lgbm_v4.csv`, `run3.zip`) in the feed | Students name experiments to tell ten attempts apart in «Мои посылки»; theupload door checks the extension (`path.extname(answerFile)`) and places the bytes at `out/<answerFile>` (`COMP_SUBMISSION=/submission/<answerFile>`) for the scorer |
| File submissions enter **`competition_queue` directly on the `metric` lane (`fresh = 0`, no prior `submission_runs`)** | `fresh = 1` is reserved for finished notebooks already running at stage `score`; keeping `fresh = 0` lets brand-new file uploads respect queue pause and replacement while `selectNextScore` / `scoreOrder` rank rows with no prior `submission_runs` ahead of bulk rescores |
| Two metric entry points in `score_metric.py`: **`score(solution_df, submission_df)`** (tabular `.csv`) and **`score_files(solution_path, submission_path)`** (any file format) | Existing `.csv` competitions keep zero-boilerplate DataFrame alignment, localized `ParticipantVisibleError` codes (`noIdColumn`, `missingRows`, `emptyPredictions`, `decimalComma`…) and `Usage`/seed splitting; arbitrary files (`.json`, `.txt`, `.zip`, `.parquet`) get `pathlib.Path` handles plus `colloq_metric.split_ids(ids)` for deterministic FNV-1a public/private splits |
| Hidden answers (`secret/`) accept **any extension** when `submissionKind === 'file'` (`solutionFile`, default `'solution.csv'`) | A `.zip` of masks or `.json` of annotations has a `.zip` or `.json` key; both Docker and the k3s broker mount `attempt/secret` as `/secret:ro` and read the file name through `COMP_SOLUTION` / `/config/request.json` without changing the broker Pod template |
| Teacher **baseline is mandatory** in both modes (`OpenRefusal`: `noBaseline`, `baselineNotChecked`) | In `'file'` mode the teacher uploads a sample answer file of the competition's extension, checks it through the exact metric queue, and it stands on the leaderboard as the `бейзлайн` row |
| Hidden test (`sealed`), «Пакеты» (`dependencies`), and notebook compute limits (`wallSeconds`, `memoryMb`, `cpus`, `gpu`) are **omitted in `'file'` mode** | No participant code runs on the server: there is no `/data` mount to swap `sealed` files into, no `pip` bundle to install, and no notebook container to size |
| Single-gesture upload in `SendBox` for `'file'` mode | `SendBox` only opened a second confirmation card to pick a dependency bundle; with no bundles in `'file'` mode, picking or dropping a valid file sends it at once |

## 1. Data and storage

### SQLite (`server/src/competitions/store.ts`)

Additive columns via `ensureColumn` (no `DATA_SCHEMA_VERSION` bump; every existing row defaults to `'notebook'` / `'submission.csv'` / `'solution.csv'`):

```sql
competitions.submission_kind  TEXT NOT NULL DEFAULT 'notebook'       -- 'notebook' | 'file'
competitions.answer_file      TEXT NOT NULL DEFAULT 'submission.csv' -- validated by NAME_OK + non-empty extension (not .ipynb in file mode)
competitions.solution_file    TEXT NOT NULL DEFAULT 'solution.csv'   -- actual hidden answer file name in secret/
```

Shared types (`shared/competitions.ts`):

```ts
export type SubmissionKind = 'notebook' | 'file'

export interface Competition {
  // …existing fields…
  /** What participants upload; absent or 'notebook' — a Jupyter notebook run from scratch. */
  submissionKind?: SubmissionKind
  /** Canonical target file name and extension ('submission.csv', 'predictions.json', 'masks.zip'). */
  answerFile?: string
}
```

(`solutionFile` stays server/admin-side via `hiddenFiles[0]?.name`; participants never need the hidden answer file's name.)

### Rules of the format (`shared/competitions.ts`)

- `isFileCompetition(c)` → `c.submissionKind === 'file'`.
- `competitionAnswerFile(c)` → `c.answerFile || 'submission.csv'`.
- `answerExtension(c)` → lowercase extension with dot (`.csv`, `.json`, `.txt`, `.zip`, …).
- Allowed `answerFile` in `'file'` mode: passes `NAME_OK` (`^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$`, no `..`), has an extension of 1–16 ASCII letters/digits, and is **not** `.ipynb` (notebooks belong to `'notebook'` mode).
- Size ceiling for an uploaded answer file (both participant submission and teacher baseline in `'file'` mode): `LIMITS.submissionBytes` (**64 MB**, matching the existing target export ceiling).
- Switching `submissionKind` or `answerFile` on `PATCH /api/admin/competitions/:id`:
  - Allowed only while `competition.state === 'draft'` and the competition has no participant submissions.
  - Switching between `'notebook'` and `'file'` clears `baselineSubmissionId` and removes any incompatible baseline file on disk so a stale `ПРОХОДИТ` badge from the other mode can never open the competition.
  - If `submissionKind === 'file'` and `sealedFiles` exist on the draft, `whatBlocksOpening` (or the switch itself) clears/refuses until `sealedFiles` is empty, so a teacher is never misled into thinking a hidden test swaps anything when no notebook runs.

### On disk (`server/src/competitions/storage.ts`)

```
<DATA_DIR>/competitions/<id>/
  data/                         open files downloadable on the task tab
  secret/<solutionFile>         hidden answer key (solution.csv, solution.json, solution.zip, …)
  baseline/<baselineFile>       notebook.ipynb in notebook mode; baseline<ext> in file mode
  s/<submissionId>/in/<sent>    the uploaded file as received (kept for download under submission.fileName)
  s/<submissionId>/out/<answerFile>
                                hard-linked (or streamed copy) from in/<sent> at accept time in file mode,
                                so the scorer, rescore, housekeeping and artifacts see the exact layout
                                a finished notebook run produces
```

Because `s/<sid>/out/<answerFile>` is populated upon acceptance in `'file'` mode:
- `hasPromotedAnswer(competition, submissionId)` returns `true` immediately;
- «Пересчитать все» (`rescoreCompetition`) and per-row «Пересчитать метрику» (`rescoreSubmission`) work identically without special cases;
- `GET /api/k/competitions/:slug/submissions/:id/notebook` (and the admin download route) serves the participant's uploaded file (`in/<sent>`, falling back to `out/<answerFile>`) with `Content-Disposition: attachment; filename="<submission.fileName>"`.

## 2. Intake and the queue

### Pre-queue validation (`server/src/competitions/intake.ts`)

`intakeAnswerFile(fileName: string, bytes: Buffer, expectedAnswerFile: string): { body: Buffer; refusal: string | null }`:

1. **Extension match** (case-insensitive against `path.extname(expectedAnswerFile)`): refuses before reading into the queue (`competitions.refusal.wrongExtension`, naming the expected `.ext`).
2. **Non-empty**: `bytes.length === 0` → `competitions.refusal.emptyFile` (400; spends neither daily quota nor failed-attempt ceiling).
3. **Format sanity** (cheap, synchronous, O(sniff)):
   - `.csv` / `.tsv`: strips leading UTF-8 BOM if present, refuses NUL bytes in the first 8 KB (catches `.xlsx` / `.numbers` / `.zip` renamed to `.csv` with a clear message before spinning up a container) and checks `csvShape(body)` has a header and at least one data row.
   - `.json`: strips UTF-8 BOM, checks top-level JSON syntax (`JSON.parse`) when `bytes.length <= 20 MB` and NUL-free UTF-8 header above that.
   - `.jsonl` / `.txt`: strips UTF-8 BOM if `.jsonl`, refuses NUL bytes in the first 8 KB.
   - `.zip`: checks ZIP magic bytes (`PK\x03\x04` or `PK\x05\x06`).
   - Any other extension (`.parquet`, `.npy`, `.npz`, …): passes raw bytes untouched to `score_files`.

### Enqueueing (`store.ts`, `runner.ts`)

When `isFileCompetition(competition)`:
- `acceptPinnedSubmission` pins `metricScoringImage(competition)` (the competition's light/base environment image, never requiring a GPU card or participant bundle). `bundleId` on the upload form is rejected if non-empty.
- The submission row starts with `state: 'queued'`, `stage: 'queue'`, `cellsDone: 0`, `cellsTotal: 0`.
- `competition_queue` receives `{ kind: 'metric', fresh: 0, late }`:
  - `fresh = 1` stays reserved for the metric half of a notebook that has already finished running (its state stays `'running'` and runs even while the queue is paused). Keeping `fresh = 0` ensures a new file submission stays `'queued'` until taken, waits when the queue is paused, and can be cancelled or replaced.
  - `selectNextScore` and `panel.ts · scoreOrder` rank `NOT EXISTS (SELECT 1 FROM submission_runs r WHERE r.submission_id = q.submission_id)` ahead of bulk rescores (`on-time → fresh = 1 → firstScore → fair per-entrant round-robin → arrival`).
  - Waiting replacement (`replaceable`): if the entrant already has a `queued` un-run metric row (`!fresh`) that has not started yet, uploading a new file replaces it in place without spending an attempt, identical to notebook mode.
  - When taken by the metric pump, `stage` becomes `'score'`, `state` becomes `'running'`, one `SubmissionRun` (`kind: 'metric'`) is recorded, and `runner.score(...)` runs on home (Docker, k3s broker, or `fake-runner`).
  - Quotas and ceilings are unchanged: **only `scored` spends `perDay`**; `rejected` (`ParticipantVisibleError`) is free and increments `failedAttempts` (`3 × perDay`, min 10); `metricFailed` (teacher traceback or infra error) is free and never increments `failedAttempts`.

## 3. Scoring tabular and arbitrary files (`server/src/competitions/harness.ts`)

### `colloq_metric.py`

Extended with deterministic split helpers pre-wired to `COMP_PUBLIC_PERCENT` and `COMP_SPLIT_SEED` (using `colloq_split.py`, the verified twin of `@shared/competitions`):

```python
class ParticipantVisibleError(Exception):
    """An error whose text is shown to the participant verbatim."""

def split_parts(ids: list[str]) -> list[str]:
    """Return ['public' | 'private', ...] aligned with ids, by COMP_PUBLIC_PERCENT and COMP_SPLIT_SEED."""

def split_ids(ids) -> tuple[set[str], set[str]]:
    """Return (public_ids, private_ids) as sets of strings for arbitrary file metrics."""
```

### `score_metric.py` dispatch

`score_metric.py` loads `/secret/metric.py` and checks its entry point:

1. **`def score_files(solution: Path, submission: Path)`** (raw-file contract — works for `.json`, `.txt`, `.zip`, `.parquet`, and also `.csv` when a teacher explicitly defines `score_files`):
   - Called once with `(SOLUTION, SUBMISSION)` as `pathlib.Path` objects on read-only mounts.
   - Return value may be:
     - `{"public": float, "private": float}` (with optional `"rows": {"public": int, "private": int}`), or
     - a 2-tuple `(public_score, private_score)`.
   - Both numbers must be finite (`NaN` / `±inf` → `metric_error` for the teacher).
   - Raising `ParticipantVisibleError("...")` produces `status: "participant_error"` → submission state `rejected`, message shown verbatim to the entrant.
   - Any other exception produces `status: "metric_error"` with `teacherOnly` traceback (never shown to entrants).

2. **`def score(solution: pd.DataFrame, submission: pd.DataFrame) -> float`** (tabular CSV contract — default when both `SOLUTION` and `SUBMISSION` are `.csv`):
   - Exact existing pipeline: `pd.read_csv(..., converters={ID_COLUMN: str})`, `align(solution, submission)` with localized error codes, `plan_split(solution)` (`Usage` column or FNV-1a seed), two calls to `score()` for `'public'` and `'private'`.
   - If `SOLUTION` or `SUBMISSION` is not `.csv` while `metric.py` defines only `score()` and no `score_files()`, `score_metric.py` raises a clear `RuntimeError("Non-CSV files require def score_files(solution, submission) in metric.py")` so the teacher sees it immediately when checking the baseline in the editor.

### Broker compatibility (`broker-runner.ts`, `broker_score.py`, `fake-runner.ts`)

- `ScoreRequest` gains optional `solutionFile?: string` and `submissionFile?: string` (defaulting to `'solution.csv'` and `'submission.csv'`).
- `docker-runner.ts` already passes `COMP_SOLUTION=/secret/${solutionFile}` and now passes `COMP_SUBMISSION=/submission/${submissionFile}`.
- `broker-runner.ts` writes `solutionFile` and `submissionFile` into `/config/request.json`; `broker_score.py` validates both against `NAME_OK` and sets `COMP_SOLUTION` and `COMP_SUBMISSION` before running `score_metric.py`. Zero changes to `runtime/src/competition-jobs.ts` or Pod RBAC/mounts.
- `fake-runner.ts`: in `'file'` mode (or on `score()`), reads `submissionFile` — CSV via its existing table scorer, non-CSV via deterministic test numbers / magic markers (`"participant_error:..."`, `"metric_error"`), so the full node test suite exercises both tabular and raw-file competitions without Docker.

## 4. Doors

Existing endpoints are reused; no new base URL is introduced:

| Door | Change in `'file'` mode |
|---|---|
| `PATCH /api/admin/competitions/:id` | Accepts `submissionKind?: 'notebook' \| 'file'` and `answerFile?: string` while `state === 'draft'` and `submissions === 0` |
| `POST /api/admin/competitions/:id/solution` | Accepts `.csv` when `answerFile` is `.csv` (or any single file up to `LIMITS.dataBytes` in `'file'` mode), storing as `solution<ext>` and recording `solution_file` |
| `POST /api/admin/competitions/:id/sealed` | Refuses `409` in `'file'` mode («В соревновании с загрузкой файлов скрытый тест не используется») |
| `POST /api/admin/competitions/:id/baseline` | Validates with `intakeAnswerFile(..., competition.answerFile)` up to `LIMITS.submissionBytes` (64 MB), stores in `baseline/` |
| `POST /api/admin/competitions/:id/baseline/check` | Checks `metricExecutionAvailable`, creates baseline submission directly on the `metric` lane (`fresh = 0`) with `out/<answerFile>` populated |
| `POST /api/k/competitions/:slug/submissions` | Validates with `intakeAnswerFile` up to `LIMITS.submissionBytes` (64 MB), rejects non-empty `bundleId`, writes `in/<answerFile>` + `out/<answerFile>`, enqueues `{ kind: 'metric', fresh: 0 }` |
| `GET /api/k/competitions/:slug/submissions/:id/notebook` | Serves the uploaded answer file (`in/<sent>` / `out/<answerFile>`) with `submission.fileName` |
| `POST /api/admin/competitions/:id/submissions/:sid/rerun` | Refuses `409` in `'file'` mode (use `rescore`, which re-runs the entire check) |

## 5. UI and Paper «07 · Соревнования»

As expected, the visual system and layout of **Paper «07 · Соревнования»** barely change — `'file'` mode removes notebook-only chrome rather than adding new chrome:

| Artboard / Screen | Component | What changes in `'file'` mode |
|---|---|---|
| **A2 · Редактор соревнования** | `admin/screens/competitions/Editor.svelte` | **1 · Основное**: a segmented switch **«Что сдают участники»** (`Тетрадь .ipynb` \| `Файл с ответами`); when `Файл с ответами` is active, a compact monospace input **«Файл ответа»** (`submission.csv` by default, quick chips `.csv`, `.json`, `.txt`, `.zip`, `.parquet`) stands beside it (locked after `draft`).<br>**2 · Данные**: «Скрытые ответы» accepts non-CSV keys when `answerFile` is non-CSV.<br>**2½ · Скрытый тест**: hidden.<br>**3 · Образцовая тетрадь → Образцовый ответ**: accepts `answerExtension`, shows file size (and row count for CSV) instead of cell count, checks via the metric.<br>**4 · Метрика**: adds a **«Файлы (`score_files`)»** preset alongside `MAPE`/`RMSE`/`ROC AUC`, auto-selected when switching to a non-CSV extension while code is still a unmodified preset.<br>**5 · Запуск посылки → Проверка и лимит**: keeps the metric environment row and the **«Посылок в день»** tile + daily-quota rule grid (worded without cell/OOM/timeout); hides Time, Memory, CPU, GPU and `DependencySettings` |
| **A3 · Консоль соревнования** | `admin/screens/competitions/Live.svelte` | Summary strip omits the three notebook-crash counters (`Ошибка тетради`, `Время`, `Память`) when `isFileCompetition` and all three are 0; row menu omits «Запустить тетрадь заново», keeping «Пересчитать метрику» and «Скачать файл» |
| **P2 · Шапка соревнования** | `components/competitions/PageHeader.svelte` | Omits the **«Пакеты»** (`dependencies`) tab — 3 tabs (`Задача и данные`, `Посылки`, `Лидерборд`); `/k/<slug>/dependencies` redirects to `/k/<slug>/submissions` |
| **P2 · Зона отправки (десктоп)** | `components/competitions/SendBox.svelte` | Title: **«Перетащите файл {ext}»** (e.g. `Перетащите файл .csv`); subtitle: **«Файл ответов до 64 МБ…»** (plus `lastNote` inline when `scoring === 'last'`). Picking/dropping sends at once without the package-bundle card. Free-attempts line names rejected format/empty values/check error instead of notebook crash/time/memory |
| **P4 · Отправка (телефон)** | `components/competitions/SendBox.svelte` | Button **«ВЫБРАТЬ ФАЙЛ {EXT}»** (`ВЫБРАТЬ ФАЙЛ .CSV`); caption names `{ext} · до 64 МБ` without `до N мин · без интернета` |
| **P2 · Условия проверки** | `components/competitions/Conditions.svelte` | Replaces container rows (`Время`, `Память · процессор`, `Видеокарта`, `Интернет`, `Окружение`, `Данные`) with file-check rows: **«Формат файла»** (`submission.csv` / `{ext}`), **«Размер файла»** (`до 64 МБ`), **«В зачёт идёт»** (scoring rule), **«Публичная часть»** (`{publicPercent} %`), and **«Лимит в день»** |
| **P2 / P4 · Мои посылки** | `SubmissionRow.svelte`, `SubmissionCard.svelte` | Row caption shows file size and check status (`1,4 МБ · проверена за 1 с`) instead of cell count; stage strip uses 3 stages (`Принята → Очередь → Оценка`); download link reads **«Скачать файл»** |

### What to add on Paper page «07 · Соревнования»

Only **two compact states** need to be placed next to existing boards A2 and P2 on page `07 · Соревнования`:
1. **A2f (fragment beside A2)**: Section 1 with «Что сдают участники: `Тетрадь .ipynb` | **`Файл с ответами`**» + `Файл ответа: submission.csv`, shortened Section 3 («Образцовый ответ») and Section 5 («Проверка и лимит» — environment + `Посылок в день`).
2. **P2f (variant beside P2)**: Header with 3 tabs (no «Пакеты»), drop zone «Перетащите файл .csv», and the 5-row «Условия проверки» sidebar (`Формат файла`, `Размер файла`, `В зачёт идёт`, `Публичная часть`, `Лимит в день`).

## 6. Implementation & verification plan

1. **Shared rules & locales** (`shared/competitions.ts`, `shared/competitions-api.ts`, `shared/locales/{competitions,admin}.ts`): `SubmissionKind`, `answerFile`, `isFileCompetition`, `competitionAnswerFile`, `answerExtension`, file-mode stage list and words.
2. **Intake & storage** (`server/src/competitions/{intake,storage,store,materials-zip}.ts`): `ensureColumn` migrations, `intakeAnswerFile`, `baseline` and `out/<answerFile>` placement, draft-only format switching.
3. **Scorer harness & runners** (`server/src/competitions/{harness,runner-port,docker-runner,broker-runner,fake-runner,runner}.ts`): `colloq_metric.split_ids` / `split_parts`, `score_files(solution, submission)` dispatch, `COMP_SUBMISSION` / `request.json` file names, direct `metric` (`fresh = 1`) enqueueing.
4. **HTTP doors** (`server/src/routes/{competitions,admin-competitions}.ts`): participant & baseline file upload/download, `sealed` and `rerun` guards in `'file'` mode.
5. **Web UI** (`Editor.svelte`, `Live.svelte`, `PageHeader.svelte`, `CompetitionsScreen.svelte`, `SendBox.svelte`, `Conditions.svelte`, `SubmissionRow.svelte`, `SubmissionCard.svelte`, `competition-words.ts`).
6. **Tests**:
   - `tests/competitions-file-mode.test.mts`: end-to-end draft creation in `'file'` mode (both `.csv` with `score()` and `.json`/`.zip` with `score_files()` + `split_ids()`), baseline check requirement before opening, participant upload with custom filename (`my_preds.csv`), immediate rescore after metric edit, rejected format not spending daily quota, replacement in queue, `sealed`/`bundleId`/`rerun` refusals.
   - `tests/competitions-sendbox-render.test.mts` & `tests/competitions-editor-render.test.mts`: SSR checks for 3-tab header, single-step `SendBox`, 5-row `Conditions`, and editor sections in `'file'` mode.
