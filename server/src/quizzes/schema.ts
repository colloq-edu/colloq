/**
 * Quizzes: the tables (docs/architecture/quizzes.md §2), created when this
 * module loads.
 *
 * New tables only, `CREATE TABLE IF NOT EXISTS`, and no data schema bump
 * (data-schema.ts): an older server never reads them and keeps working on a
 * database that has them, exactly as the contests' tables were born
 * (contests/schema.ts). Nothing here is a trigger or a column on another
 * module's table, so a rollback finds every other table as its release left
 * it.
 *
 * The questions are one JSON column, not a table of rows: the editor saves
 * the whole quiz against its revision (a stale save is refused), and a run
 * freezes a copy of the whole list. Neither ever reads or writes one question
 * alone, so rows would only be a join to undo on every read.
 */
import { db } from '../db.js'

db.exec(`
  /* A quiz: a list of questions, edited as a whole against \`revision\`. */
  CREATE TABLE IF NOT EXISTS quizzes (
    id          TEXT PRIMARY KEY,
    title       TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    course_id   TEXT,
    created_by  TEXT,
    /* A JSON array of QuizQuestion (@shared/quizzes), each with its stable id. */
    questions   TEXT NOT NULL DEFAULT '[]',
    /* QuizSettings as JSON. */
    settings    TEXT NOT NULL DEFAULT '{}',
    revision    INTEGER NOT NULL DEFAULT 1,
    created_at  INTEGER NOT NULL,
    updated_at  INTEGER NOT NULL
  );

  /*
   * One playing of a quiz in front of a hall. \`questions\` and \`settings\`
   * are a copy frozen at the start: the teacher may edit the quiz while a
   * class plays it, and the results must keep meaning what was asked.
   *
   * The phase, the question number and the two moments are written on every
   * change (quizzes/live.ts), so a restart finds the run where it was.
   * \`current\` is the 0-based question number, -1 before the first.
   * \`phase_at\` is the last move: the sweep ends a run that has not moved for
   * a day. \`pin\` lives while the run does and is NULL once it ended.
   */
  CREATE TABLE IF NOT EXISTS quiz_runs (
    id          TEXT PRIMARY KEY,
    quiz_id     TEXT NOT NULL,
    pin         TEXT,
    title       TEXT NOT NULL,
    questions   TEXT NOT NULL,
    settings    TEXT NOT NULL,
    host_by     TEXT,
    phase       TEXT NOT NULL DEFAULT 'lobby',
    current     INTEGER NOT NULL DEFAULT -1,
    phase_at    INTEGER NOT NULL,
    opens_at    INTEGER,
    closes_at   INTEGER,
    locked      INTEGER NOT NULL DEFAULT 0,
    started_at  INTEGER NOT NULL,
    ended_at    INTEGER
  );
  /* The PIN is what a hall types: unique among the runs that live, free again once one ends. */
  CREATE UNIQUE INDEX IF NOT EXISTS quiz_runs_pin ON quiz_runs(pin) WHERE pin IS NOT NULL;
  CREATE INDEX IF NOT EXISTS quiz_runs_of ON quiz_runs(quiz_id, started_at);
  CREATE INDEX IF NOT EXISTS quiz_runs_live ON quiz_runs(ended_at);

  /*
   * A player: a name in one run, no account. The token is kept as its
   * SHA-256 only (the phone holds the token itself). \`name_key\` is the name
   * in the form two names collide on (@shared/quizzes · playerNameKey); a
   * removed player's key is rewritten so the name is free for another device,
   * while the row and its answers stay for the results.
   */
  CREATE TABLE IF NOT EXISTS quiz_players (
    run_id     TEXT NOT NULL,
    id         TEXT NOT NULL,
    name       TEXT NOT NULL,
    name_key   TEXT NOT NULL,
    token_hash TEXT NOT NULL,
    joined_at  INTEGER NOT NULL,
    kicked_at  INTEGER,
    address    TEXT,
    PRIMARY KEY (run_id, id),
    UNIQUE (run_id, name_key)
  );
  CREATE INDEX IF NOT EXISTS quiz_players_token ON quiz_players(run_id, token_hash);

  /*
   * An answer, once per question per player — the primary key says so, not
   * a SELECT before the INSERT. \`question\` is the 0-based number in the run's
   * frozen list. \`correct\` is NULL for a poll; \`time_ms\` is the server's
   * receipt minus the opening, clamped to the limit.
   */
  CREATE TABLE IF NOT EXISTS quiz_answers (
    run_id      TEXT NOT NULL,
    question    INTEGER NOT NULL,
    player_id   TEXT NOT NULL,
    answer      TEXT NOT NULL,
    correct     INTEGER,
    share       REAL NOT NULL DEFAULT 0,
    points      INTEGER NOT NULL DEFAULT 0,
    time_ms     INTEGER NOT NULL,
    answered_at INTEGER NOT NULL,
    PRIMARY KEY (run_id, question, player_id)
  );
`)

export {}
