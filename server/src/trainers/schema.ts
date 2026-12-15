/**
 * Trainers & Tests («Тесты и тренажёры»): SQLite tables, created on load.
 *
 * Additive `CREATE TABLE IF NOT EXISTS` only, no `DATA_SCHEMA_VERSION` bump.
 * Imported by `competitions/store.ts` alongside `contests/schema.ts` so entrant
 * deletion checks trainer sessions and attempts too.
 */
import { db } from '../db.js'

db.exec(`
  CREATE TABLE IF NOT EXISTS trainers (
    id               TEXT PRIMARY KEY,
    slug             TEXT NOT NULL,
    title            TEXT NOT NULL,
    blurb            TEXT NOT NULL DEFAULT '',
    description      TEXT NOT NULL DEFAULT '',
    preset           TEXT NOT NULL DEFAULT 'trainer',
    state            TEXT NOT NULL DEFAULT 'draft',
    environment      TEXT NOT NULL DEFAULT 'base',
    chapters_json    TEXT NOT NULL DEFAULT '[]',
    scoring_json     TEXT NOT NULL DEFAULT '{}',
    starts_at        INTEGER,
    ends_at          INTEGER,
    upsolving        INTEGER NOT NULL DEFAULT 0,
    board_visibility TEXT NOT NULL DEFAULT 'public',
    reveal_policy    TEXT NOT NULL DEFAULT 'after_solve',
    course_id        TEXT,
    created_by       TEXT,
    hidden_at        INTEGER,
    revision         INTEGER NOT NULL DEFAULT 0,
    created_at       INTEGER NOT NULL,
    updated_at       INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS trainers_slug ON trainers(slug);

  CREATE TABLE IF NOT EXISTS trainer_items (
    id                TEXT PRIMARY KEY,
    trainer_id        TEXT NOT NULL,
    chapter_id        TEXT,
    position          INTEGER NOT NULL,
    kind              TEXT NOT NULL DEFAULT 'code',
    title             TEXT NOT NULL,
    difficulty        INTEGER NOT NULL DEFAULT 1,
    points            INTEGER NOT NULL DEFAULT 10,
    max_submits       INTEGER,
    prompt            TEXT NOT NULL DEFAULT '',
    media_json        TEXT,
    config_json       TEXT NOT NULL DEFAULT '{}',
    secret_json       TEXT NOT NULL DEFAULT '{}',
    hint              TEXT NOT NULL DEFAULT '',
    explanation       TEXT NOT NULL DEFAULT '',
    verified_revision INTEGER,
    item_revision     INTEGER NOT NULL DEFAULT 1,
    created_at        INTEGER NOT NULL,
    updated_at        INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS trainer_items_of ON trainer_items(trainer_id, position);

  CREATE TABLE IF NOT EXISTS trainer_sessions (
    trainer_id        TEXT NOT NULL,
    entrant_id        TEXT NOT NULL,
    name_key          TEXT NOT NULL,
    joined_at         INTEGER NOT NULL,
    started_at        INTEGER,
    finished_at       INTEGER,
    extra_minutes     INTEGER NOT NULL DEFAULT 0,
    total_points      INTEGER NOT NULL DEFAULT 0,
    solved_count      INTEGER NOT NULL DEFAULT 0,
    effective_time_ms INTEGER NOT NULL DEFAULT 0,
    penalty_count     INTEGER NOT NULL DEFAULT 0,
    last_solved_at    INTEGER,
    PRIMARY KEY (trainer_id, entrant_id)
  );
  CREATE UNIQUE INDEX IF NOT EXISTS trainer_sessions_namesake
    ON trainer_sessions(trainer_id, name_key);
  CREATE INDEX IF NOT EXISTS trainer_sessions_entrant
    ON trainer_sessions(entrant_id);

  CREATE TABLE IF NOT EXISTS trainer_item_states (
    trainer_id       TEXT NOT NULL,
    item_id          TEXT NOT NULL,
    entrant_id       TEXT NOT NULL,
    solved           INTEGER NOT NULL DEFAULT 0,
    earned_points    INTEGER NOT NULL DEFAULT 0,
    wrong_submits    INTEGER NOT NULL DEFAULT 0,
    runs_used        INTEGER NOT NULL DEFAULT 0,
    hint_opened      INTEGER NOT NULL DEFAULT 0,
    draft_code       TEXT,
    last_answer_json TEXT,
    first_opened_at  INTEGER,
    solved_at        INTEGER,
    PRIMARY KEY (item_id, entrant_id)
  );
  CREATE INDEX IF NOT EXISTS trainer_item_states_session
    ON trainer_item_states(trainer_id, entrant_id);

  CREATE TABLE IF NOT EXISTS trainer_attempts (
    id            TEXT PRIMARY KEY,
    trainer_id    TEXT NOT NULL,
    item_id       TEXT NOT NULL,
    entrant_id    TEXT,
    kind          TEXT NOT NULL,
    number        INTEGER NOT NULL DEFAULT 1,
    answer_json   TEXT,
    code          TEXT,
    state         TEXT NOT NULL DEFAULT 'done',
    verdict       TEXT,
    passed        INTEGER,
    total         INTEGER,
    points_delta  INTEGER,
    time_ms       INTEGER,
    memory_kb     INTEGER,
    report_json   TEXT,
    system_detail TEXT,
    created_at    INTEGER NOT NULL,
    judged_at     INTEGER,
    boot          TEXT
  );
  CREATE INDEX IF NOT EXISTS trainer_attempts_item
    ON trainer_attempts(item_id, entrant_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS trainer_attempts_trainer
    ON trainer_attempts(trainer_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS trainer_attempts_queue
    ON trainer_attempts(state, created_at ASC);
`)

function ensureTrainerColumn(table: string, column: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]
  if (cols.some((c) => c.name === column)) return
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${definition}`)
}

ensureTrainerColumn('trainer_item_states', 'practice_started_at', 'practice_started_at INTEGER')
ensureTrainerColumn('trainer_item_states', 'last_solve_ms', 'last_solve_ms INTEGER')
ensureTrainerColumn('trainer_item_states', 'best_solve_ms', 'best_solve_ms INTEGER')
ensureTrainerColumn('trainer_item_states', 'previous_solve_ms', 'previous_solve_ms INTEGER')
ensureTrainerColumn(
  'trainer_item_states',
  'practice_count',
  'practice_count INTEGER NOT NULL DEFAULT 0',
)
ensureTrainerColumn(
  'trainer_item_states',
  'solved_first_try',
  'solved_first_try INTEGER NOT NULL DEFAULT 0',
)
