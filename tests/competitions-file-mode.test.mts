/**
 * File-submission competitions (`submissionKind: 'file'`):
 *
 * 1. Format & intake rules (`parseAnswerFile`, `intakeAnswerFile`, 3-stage strip,
 *    `filePresetCode`).
 * 2. Real Python execution of `score_metric.py` & `colloq_metric.py` (`score_files`
 *    and `split_ids` matching `@shared/competitions · splitRows` bit-for-bit).
 * 3. Full HTTP lifecycle for a non-CSV (`.json`) file competition: draft setup,
 *    mandatory baseline check, currency after open-file edits, format lock on
 *    open, participant uploads with Cyrillic/spaced names, pause & queue
 *    replacement, free rejected attempts, downloads, rescore, materials.zip,
 *    and `sealed` / `bundleId` / `rerun` refusals.
 * 4. Participant SSR rendering (`PageHeader`, `Conditions`, `DataFiles`,
 *    `SubmissionRow`, `SubmissionCard`) in `'file'` mode.
 */
import './_env.mts'
import http from 'node:http'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import type { Response as ExpressResponse } from 'express'
import { compile } from 'svelte/compiler'
import { render } from 'svelte/server'
import type { Component } from 'svelte'
import { STAFF_COOKIE } from '../shared/admin.js'
import {
  answerExtension,
  competitionAnswerFile,
  isCsvAnswer,
  isFileCompetition,
  parseAnswerFile,
  splitRows,
  stagesForCompetition,
} from '../shared/competitions.js'
import type { CompetitionView, SubmissionFeed } from '../shared/competitions-api.js'
import type {
  EntrantCompetitionView,
  EntrantLeaderboard,
  EntrantSubmissions,
  SubmissionAccepted,
} from '../shared/competitions-entrant.js'
import { createTeacher, rotateLinkKey } from '../server/src/admin/store.js'
import { issueStaffCookie } from '../server/src/admin/auth.js'
import { app } from '../server/src/app.js'
import { FakeCompetitionRunner } from '../server/src/competitions/fake-runner.js'
import { harnessDir } from '../server/src/competitions/harness.js'
import { intakeAnswerFile } from '../server/src/competitions/intake.js'
import { useCompetitionRunner } from '../server/src/competitions/runner-port.js'
import {
  drainCompetitionQueue,
  pauseCompetitionQueue,
  settleCompetitionWork,
} from '../server/src/competitions/runner.js'
import { listRuns, queueRow, setQueuePaused } from '../server/src/competitions/store.js'
import { filePresetCode, isUntouchedPreset, presetCode } from '../web/src/admin/competitions.js'

const runner = new FakeCompetitionRunner()
useCompetitionRunner(runner)

const enc = (value: string) => Buffer.from(value, 'utf8')

/* --------------------------------------------------- 1 · pure rules & intake */

test('parseAnswerFile accepts valid answer filenames with extensions and rejects notebooks or paths', () => {
  assert.equal(parseAnswerFile('submission.csv'), 'submission.csv')
  assert.equal(parseAnswerFile('  predictions.json '), 'predictions.json')
  assert.equal(parseAnswerFile('masks_v2.zip'), 'masks_v2.zip')
  assert.equal(parseAnswerFile('answers.parquet'), 'answers.parquet')
  assert.equal(parseAnswerFile('.json'), 'submission.json')

  for (const bad of ['', '   ', 'notebook.ipynb', '.ipynb', 'RUN.IPYNB', 'noext', '..', '../sub.csv', 'dir/sub.csv', 'прогноз.csv']) {
    assert.equal(parseAnswerFile(bad), null, `expected ${JSON.stringify(bad)} to be rejected`)
  }

  assert.equal(isFileCompetition({ submissionKind: 'file' }), true)
  assert.equal(isFileCompetition({ submissionKind: 'notebook' }), false)
  assert.equal(isFileCompetition({}), false)
  assert.equal(competitionAnswerFile({ answerFile: 'preds.json' }), 'preds.json')
  assert.equal(competitionAnswerFile({}), 'submission.csv')
  assert.equal(answerExtension({ answerFile: 'Masks.ZIP' }), '.zip')
  assert.equal(isCsvAnswer({ answerFile: 'submission.csv' }), true)
  assert.equal(isCsvAnswer({ answerFile: 'preds.json' }), false)
  assert.deepEqual(stagesForCompetition({ submissionKind: 'file' }), ['accepted', 'queue', 'score'])
  assert.equal(stagesForCompetition({ submissionKind: 'notebook' }).length, 6)
})

test('intakeAnswerFile validates extension, emptiness and format sanity before the queue', () => {
  // Wrong extension
  const wrongExt = intakeAnswerFile('model.ipynb', enc('{}'), 'submission.csv')
  assert.ok(wrongExt.refusal)
  assert.match(wrongExt.refusal, /\.csv/)

  // Empty file
  const empty = intakeAnswerFile('my.csv', Buffer.alloc(0), 'submission.csv')
  assert.ok(empty.refusal)

  // CSV: strips BOM, rejects ZIP/XLSX magic bytes and header-only files
  const bomCsv = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), enc('id,y\n1,0.5\n')])
  const okCsv = intakeAnswerFile('моя попытка.CSV', bomCsv, 'submission.csv')
  assert.equal(okCsv.refusal, null)
  assert.equal(okCsv.body.toString('utf8'), 'id,y\n1,0.5\n')

  const xlsxAsCsv = intakeAnswerFile('sub.csv', Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00, 0x01]), 'submission.csv')
  assert.ok(xlsxAsCsv.refusal)

  const headerOnlyCsv = intakeAnswerFile('sub.csv', enc('id,y\n'), 'submission.csv')
  assert.ok(headerOnlyCsv.refusal)

  // JSON: strips BOM and checks syntax
  const bomJson = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), enc('{"a": 1}')])
  const okJson = intakeAnswerFile('run1.json', bomJson, 'predictions.json')
  assert.equal(okJson.refusal, null)
  assert.equal(okJson.body.toString('utf8'), '{"a": 1}')
  assert.ok(intakeAnswerFile('run1.json', enc('{broken'), 'predictions.json').refusal)

  // ZIP: checks magic bytes
  const emptyZip = Buffer.from([0x50, 0x4b, 0x05, 0x06, ...new Array(18).fill(0)])
  assert.equal(intakeAnswerFile('masks.zip', emptyZip, 'masks.zip').refusal, null)
  assert.ok(intakeAnswerFile('masks.zip', enc('not a zip'), 'masks.zip').refusal)

  // Arbitrary binary format (.parquet): passed untouched
  const parquetBytes = Buffer.from([0x50, 0x41, 0x52, 0x31, 0x00, 0xff, 0x10, 0x50, 0x41, 0x52, 0x31])
  const okParquet = intakeAnswerFile('preds.parquet', parquetBytes, 'submission.parquet')
  assert.equal(okParquet.refusal, null)
  assert.deepEqual(okParquet.body, parquetBytes)
})

test('filePresetCode is recognized as an untouched template alongside tabular presets', () => {
  const cols = { id: 'item_id', target: 'price' }
  const raw = filePresetCode()
  assert.match(raw, /def score_files\(solution: Path, submission: Path\)/)
  assert.match(raw, /split_ids/)
  assert.equal(isUntouchedPreset(raw, cols), true)
  assert.equal(isUntouchedPreset(`${raw}\n# custom`, cols), false)
  assert.equal(isUntouchedPreset(presetCode('RMSE', cols), cols), true)
})

/* --------------------------- 2 · real Python score_metric.py + colloq_metric */

test('score_metric.py executes score_files() and colloq_metric.split_ids() identically to @shared/competitions', async () => {
  const work = await mkdtemp(path.join(tmpdir(), 'colloq-score-files-'))
  try {
    const solutionPath = path.join(work, 'solution.json')
    const submissionPath = path.join(work, 'predictions.json')
    const metricPath = path.join(work, 'metric.py')
    const outDir = path.join(work, 'out')

    const ids = Array.from({ length: 20 }, (_, i) => `item_${i + 1}`)
    const truth: Record<string, number> = {}
    const preds: Record<string, number> = {}
    const seed = 'seed-file-mode-42'
    const percent = 35
    const expectedParts = splitRows(ids, percent, seed)

    // Make public items 100% accurate and private items 50% accurate so we can verify exact split alignment.
    let privSeen = 0
    ids.forEach((id, idx) => {
      truth[id] = 1
      if (expectedParts[idx] === 'public') {
        preds[id] = 1
      } else {
        preds[id] = privSeen % 2 === 0 ? 1 : 0
        privSeen += 1
      }
    })
    const expectedPrivateAcc =
      ids.filter((_, idx) => expectedParts[idx] === 'private' && preds[ids[idx]] === 1).length /
      ids.filter((_, idx) => expectedParts[idx] === 'private').length

    await writeFile(solutionPath, JSON.stringify(truth))
    await writeFile(submissionPath, JSON.stringify(preds))
    await writeFile(metricPath, filePresetCode())

    const script = path.join(harnessDir(), 'score_metric.py')
    const runScorer = (envOver: Record<string, string> = {}) =>
      spawnSync('python3', [script], {
        encoding: 'utf8',
        env: {
          ...process.env,
          COMP_SOLUTION: solutionPath,
          COMP_SUBMISSION: submissionPath,
          COMP_METRIC: metricPath,
          COMP_OUT: outDir,
          COMP_PUBLIC_PERCENT: String(percent),
          COMP_SPLIT_SEED: seed,
          COMP_ATTEMPT_ID: 'att-1',
          ...envOver,
        },
      })

    const ok = runScorer()
    assert.equal(ok.status, 0, ok.stderr)
    const scored = JSON.parse(await readFile(path.join(outDir, 'score.json'), 'utf8'))
    assert.equal(scored.status, 'ok')
    assert.equal(scored.public, 1.0)
    assert.ok(Math.abs(scored.private - expectedPrivateAcc) < 1e-9)

    // ParticipantVisibleError reaches the entrant verbatim
    await writeFile(submissionPath, JSON.stringify({ item_1: 1 }))
    const rejected = runScorer()
    assert.equal(rejected.status, 1)
    const rejJson = JSON.parse(await readFile(path.join(outDir, 'score.json'), 'utf8'))
    assert.equal(rejJson.status, 'participant_error')
    assert.match(rejJson.message, /Missing predictions for 19 ids/)

    // Non-CSV files with only `def score(a, b)` produce a clear teacher-only metric_error
    await writeFile(metricPath, 'def score(a, b):\n    return 0.5\n')
    const wrongEntry = runScorer()
    assert.equal(wrongEntry.status, 1)
    const errJson = JSON.parse(await readFile(path.join(outDir, 'score.json'), 'utf8'))
    assert.equal(errJson.status, 'metric_error')
    assert.match(errJson.teacherOnly, /require def score_files/)

    // CSV path uses module-level `pd` without UnboundLocalError (both without pandas and when pandas is importable)
    const csvSol = path.join(work, 'solution.csv')
    const csvSub = path.join(work, 'submission.csv')
    await writeFile(csvSol, 'id,target\n1,10\n2,20\n')
    await writeFile(csvSub, 'id,target\n1,10\n2,22\n')
    await writeFile(metricPath, 'def score(sol, sub):\n    return 1.0\n')
    const csvRes = runScorer({ COMP_SOLUTION: csvSol, COMP_SUBMISSION: csvSub })
    const csvJson = JSON.parse(await readFile(path.join(outDir, 'score.json'), 'utf8'))
    if (csvRes.status !== 0) {
      assert.doesNotMatch(String(csvJson.teacherOnly ?? ''), /UnboundLocalError/)
      assert.match(String(csvJson.teacherOnly ?? ''), /pandas is required/)
    } else {
      assert.equal(csvJson.status, 'ok')
    }
  } finally {
    await rm(work, { recursive: true, force: true })
  }
})

/* ------------------------------------------- 3 · full HTTP & queue lifecycle */

let base = ''
let server: http.Server
let ownerCookie = ''
let teacherCookie = ''

function mintStaff(name: string, email: string, role: 'owner' | 'teacher'): string {
  const t = createTeacher({ name, email, role })
  assert.ok(t)
  rotateLinkKey(t.id)
  let value = ''
  const res = { cookie: (_n: string, v: string) => (value = v) } as unknown as ExpressResponse
  issueStaffCookie(res, t)
  return `${STAFF_COOKIE}=${value}`
}

before(async () => {
  server = http.createServer(app)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
  ownerCookie = mintStaff('Владелец Файлов', 'owner.files@example.edu', 'owner')
  teacherCookie = mintStaff('Автор Файлов', 'teacher.files@example.edu', 'teacher')
})

after(() => {
  setQueuePaused(false)
  server?.close()
})

function apiCall(
  method: string,
  urlPath: string,
  init: { cookie?: string; body?: unknown } = {},
): Promise<globalThis.Response> {
  return fetch(`${base}${urlPath}`, {
    method,
    headers: {
      ...(init.body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(init.cookie ? { cookie: init.cookie } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })
}

function uploadMultipart(
  urlPath: string,
  cookie: string,
  files: { name: string; body: Uint8Array }[],
  fields: Record<string, string> = {},
): Promise<globalThis.Response> {
  const form = new FormData()
  for (const [k, v] of Object.entries(fields)) form.append(k, v)
  for (const file of files) form.append('file', new Blob([file.body]), file.name)
  return fetch(`${base}${urlPath}`, { method: 'POST', headers: { cookie }, body: form })
}

test('end-to-end JSON file competition: baseline gate, open-file currency, entrant uploads, replacement, quota and downloads', async () => {
  // 1. Create draft in file mode (.json)
  const createdRes = await apiCall('POST', '/api/admin/competitions', {
    cookie: teacherCookie,
    body: {
      slug: 'json-ner-eval',
      title: 'Разметка сущностей (JSON)',
      submissionKind: 'file',
      answerFile: 'predictions.json',
      privateRelease: 'manual',
      limits: { perDay: 3 },
      metric: {
        name: 'F1',
        direction: 'higher',
        code: filePresetCode(),
      },
    },
  })
  assert.equal(createdRes.status, 201)
  let view = (await createdRes.json()) as CompetitionView
  const cid = view.competition.id
  assert.equal(view.competition.submissionKind, 'file')
  assert.equal(view.competition.answerFile, 'predictions.json')
  assert.equal(view.ready, 'noData')

  // 2. Hidden test (`sealed`) is refused in file mode
  const sealedRes = await uploadMultipart(`/api/admin/competitions/${cid}/sealed`, teacherCookie, [
    { name: 'test.json', body: enc('{"x": 1}') },
  ])
  assert.equal(sealedRes.status, 409)

  // 3. Upload open data and non-CSV hidden solution
  const dataRes = await uploadMultipart(`/api/admin/competitions/${cid}/files`, teacherCookie, [
    { name: 'train.json', body: enc('[{"id": "1", "label": "ORG"}]') },
    { name: 'test.json', body: enc('[{"id": "2"}, {"id": "3"}]') },
  ])
  assert.equal(dataRes.status, 200)
  view = (await dataRes.json()) as CompetitionView
  assert.equal(view.ready, 'noSolution')

  const solRes = await uploadMultipart(`/api/admin/competitions/${cid}/solution`, teacherCookie, [
    { name: 'ground_truth.json', body: enc('{"2": "PER", "3": "LOC"}') },
  ])
  assert.equal(solRes.status, 200)
  view = (await solRes.json()) as CompetitionView
  assert.equal(view.hiddenFiles[0]?.name, 'solution.json')
  assert.equal(view.ready, 'noBaseline')

  // Opening without a baseline is refused
  assert.equal((await apiCall('POST', `/api/admin/competitions/${cid}/open`, { cookie: teacherCookie })).status, 409)

  // 4. Upload baseline (wrong extension refused, matching .json accepted)
  const badBaseRes = await uploadMultipart(`/api/admin/competitions/${cid}/baseline`, teacherCookie, [
    { name: 'baseline.ipynb', body: enc('{"cells": [], "nbformat": 4}') },
  ])
  assert.equal(badBaseRes.status, 400)

  const baselineBytes = enc('{"2": "PER", "3": "PER"}')
  const baseRes = await uploadMultipart(`/api/admin/competitions/${cid}/baseline`, teacherCookie, [
    { name: 'sample_predictions.json', body: baselineBytes },
  ])
  assert.equal(baseRes.status, 200)
  view = (await baseRes.json()) as CompetitionView
  assert.equal(view.baseline?.fileName, 'predictions.json')
  assert.equal(view.baseline?.cells, null)
  assert.equal(view.ready, 'baselineNotChecked')

  // Opening before checking baseline is still refused
  assert.equal((await apiCall('POST', `/api/admin/competitions/${cid}/open`, { cookie: teacherCookie })).status, 409)

  // Download baseline back
  const dlBase = await fetch(`${base}/api/admin/competitions/${cid}/baseline`, {
    headers: { cookie: teacherCookie },
  })
  assert.equal(dlBase.status, 200)
  assert.equal(await dlBase.text(), baselineBytes.toString('utf8'))

  // 5. Check baseline via metric queue — runs 0 notebooks, 1 metric run
  const checkRes = await apiCall('POST', `/api/admin/competitions/${cid}/baseline/check`, { cookie: teacherCookie })
  assert.equal(checkRes.status, 202)
  const { submissionId: baseSubId } = (await checkRes.json()) as { submissionId: string }
  await drainCompetitionQueue()
  await settleCompetitionWork()

  const runs = listRuns(baseSubId)
  assert.equal(runs.length, 1)
  assert.equal(runs[0]?.kind, 'metric')

  view = (await (await apiCall('GET', `/api/admin/competitions/${cid}`, { cookie: teacherCookie })).json()) as CompetitionView
  assert.equal(view.baseline?.state, 'scored')
  assert.equal(view.baseline?.inputsCurrent, true)
  assert.equal(view.ready, null)

  // 6. Uploading another open file marks baseline stale until metric/check runs
  const extraData = await uploadMultipart(`/api/admin/competitions/${cid}/files`, teacherCookie, [
    { name: 'sample_format.json', body: enc('{"2": "ORG", "3": "ORG"}') },
  ])
  assert.equal(extraData.status, 200)
  view = (await extraData.json()) as CompetitionView
  assert.equal(view.baseline?.inputsCurrent, false)
  assert.equal(view.ready, 'baselineNotChecked')

  const recheckRes = await apiCall('POST', `/api/admin/competitions/${cid}/metric/check`, { cookie: teacherCookie })
  assert.equal(recheckRes.status, 202)
  await drainCompetitionQueue()
  await settleCompetitionWork()

  view = (await (await apiCall('GET', `/api/admin/competitions/${cid}`, { cookie: teacherCookie })).json()) as CompetitionView
  assert.equal(view.baseline?.inputsCurrent, true)
  assert.equal(view.ready, null)

  // 7. Open the competition — format and answerFile are now locked
  const openRes = await apiCall('POST', `/api/admin/competitions/${cid}/open`, { cookie: teacherCookie })
  assert.equal(openRes.status, 200)

  const changeKindRes = await apiCall('PATCH', `/api/admin/competitions/${cid}`, {
    cookie: teacherCookie,
    body: { submissionKind: 'notebook' },
  })
  assert.equal(changeKindRes.status, 409)

  const changeFileRes = await apiCall('PATCH', `/api/admin/competitions/${cid}`, {
    cookie: teacherCookie,
    body: { answerFile: 'other.csv' },
  })
  assert.equal(changeFileRes.status, 409)

  // 8. Participant joins and sees baseline on the leaderboard
  const joinRes = await apiCall('POST', '/api/k/competitions/json-ner-eval/join', {
    body: { name: '@ivan_petrov' },
  })
  assert.equal(joinRes.status, 200)
  const rawSetCookie = joinRes.headers.get('set-cookie')
  assert.ok(rawSetCookie)
  const entrantCookie = rawSetCookie.split(';')[0]!

  const boardRes = await fetch(`${base}/api/k/competitions/json-ner-eval/leaderboard`, {
    headers: { cookie: entrantCookie },
  })
  assert.equal(boardRes.status, 200)
  const board = (await boardRes.json()) as EntrantLeaderboard
  assert.equal(typeof board.baselinePublic, 'number')
  assert.ok(board.public.some((row) => row.baseline === true))

  // 9. Refusals at the upload door: wrong extension & bundleId spend nothing
  const wrongUpload = await uploadMultipart('/api/k/competitions/json-ner-eval/submissions', entrantCookie, [
    { name: 'attempt.ipynb', body: enc('{"cells":[],"nbformat":4}') },
  ])
  assert.equal(wrongUpload.status, 400)

  const bundleUpload = await uploadMultipart(
    '/api/k/competitions/json-ner-eval/submissions',
    entrantCookie,
    [{ name: 'attempt.json', body: enc('{"2": "PER", "3": "LOC"}') }],
    { bundleId: 'bundle-123' },
  )
  assert.equal(bundleUpload.status, 400)

  // 10. Rejected answer (`ParticipantVisibleError`) does NOT spend daily quota
  const rejUpload = await uploadMultipart('/api/k/competitions/json-ner-eval/submissions', entrantCookie, [
    {
      name: 'bad_keys.json',
      body: enc('{"_colloqTest": {"metric": "participant_error", "message": "Отсутствует ключ id=3"}}'),
    },
  ])
  assert.equal(rejUpload.status, 200)
  await drainCompetitionQueue()
  await settleCompetitionWork()

  let mine = (await (
    await fetch(`${base}/api/k/competitions/json-ner-eval/submissions`, { headers: { cookie: entrantCookie } })
  ).json()) as EntrantSubmissions
  assert.equal(mine.leftToday, 3, 'rejected file submission must not spend daily quota')
  assert.equal(mine.failedAttempts?.used, 1)
  assert.equal(mine.submissions[0]?.state, 'rejected')
  assert.equal(mine.submissions[0]?.participantError, 'Отсутствует ключ id=3')

  // 11. Pause & queue replacement with non-ASCII / spaced user filenames
  pauseCompetitionQueue(true, 'owner')
  try {
    const sub1Res = await uploadMultipart('/api/k/competitions/json-ner-eval/submissions', entrantCookie, [
      { name: 'моя модель (1).json', body: enc('{"2": "PER", "3": "ORG"}') },
    ])
    assert.equal(sub1Res.status, 200)
    const sub1 = ((await sub1Res.json()) as SubmissionAccepted).submission
    assert.equal(sub1.state, 'queued')
    assert.equal(queueRow(sub1.id)?.fresh, false, 'brand-new file submission waits under queue pause')

    const finalPayload = '{"2": "PER", "3": "LOC", "run": 2}'
    const sub2Res = await uploadMultipart('/api/k/competitions/json-ner-eval/submissions', entrantCookie, [
      { name: 'моя модель (2).json', body: enc(finalPayload) },
    ])
    assert.equal(sub2Res.status, 200)
    const accepted2 = (await sub2Res.json()) as SubmissionAccepted
    assert.equal(accepted2.replacedNumber, sub1.number)
  } finally {
    pauseCompetitionQueue(false, 'owner')
  }
  await drainCompetitionQueue()
  await settleCompetitionWork()

  mine = (await (
    await fetch(`${base}/api/k/competitions/json-ner-eval/submissions`, { headers: { cookie: entrantCookie } })
  ).json()) as EntrantSubmissions
  assert.equal(mine.leftToday, 2, 'only the scored submission spent 1 of 3 daily quota')
  const scoredSub = mine.submissions.find((s) => s.fileName === 'моя модель (2).json')!
  assert.ok(scoredSub)
  assert.equal(scoredSub.state, 'scored')
  assert.equal(scoredSub.notebook, 'sent')
  const replacedSub = mine.submissions.find((s) => s.fileName === 'моя модель (1).json')!
  assert.equal(replacedSub.state, 'cancelled')
  assert.equal(replacedSub.replacedBy, scoredSub.number)

  // 12. Entrant & teacher can download the submitted file, and `rerun` is refused while `rescore` works
  const entrantDl = await fetch(`${base}/api/k/competitions/json-ner-eval/submissions/${scoredSub.id}/notebook`, {
    headers: { cookie: entrantCookie },
  })
  assert.equal(entrantDl.status, 200)
  assert.equal(await entrantDl.text(), '{"2": "PER", "3": "LOC", "run": 2}')

  const adminDl = await fetch(`${base}/api/admin/competitions/${cid}/submissions/${scoredSub.id}/answer`, {
    headers: { cookie: teacherCookie },
  })
  assert.equal(adminDl.status, 200)
  assert.equal(await adminDl.text(), '{"2": "PER", "3": "LOC", "run": 2}')

  const rerunRes = await apiCall('POST', `/api/admin/competitions/${cid}/submissions/${scoredSub.id}/rerun`, {
    cookie: teacherCookie,
  })
  assert.equal(rerunRes.status, 409)

  const rescoreRes = await apiCall('POST', `/api/admin/competitions/${cid}/submissions/${scoredSub.id}/rescore`, {
    cookie: teacherCookie,
  })
  assert.equal(rescoreRes.status, 202)
  await drainCompetitionQueue()
  await settleCompetitionWork()

  const feed = (await (
    await apiCall('GET', `/api/admin/competitions/${cid}/submissions`, { cookie: teacherCookie })
  ).json()) as SubmissionFeed
  assert.equal(feed.rows.find((r) => r.submission.id === scoredSub.id)?.submission.state, 'scored')

  // 13. materials.zip packs competition.json with submissionKind & answerFile + baseline.json, never solution.json
  const zipRes = await fetch(`${base}/api/admin/competitions/${cid}/materials.zip`, {
    headers: { cookie: teacherCookie },
  })
  assert.equal(zipRes.status, 200)
  const zipText = Buffer.from(await zipRes.arrayBuffer()).toString('latin1')
  assert.match(zipText, /competition\.json/)
  assert.match(zipText, /"submissionKind":\s*"file"/)
  assert.match(zipText, /"answerFile":\s*"predictions\.json"/)
  assert.match(zipText, /solution\/predictions\.json/)
  assert.doesNotMatch(zipText, /secret\/solution\.json/)
})

test('end-to-end tabular CSV file competition: solution.csv split, baseline CSV and custom participant CSV filename', async () => {
  const createdRes = await apiCall('POST', '/api/admin/competitions', {
    cookie: teacherCookie,
    body: {
      slug: 'csv-demand-file',
      title: 'Прогноз спроса (CSV-файлы)',
      submissionKind: 'file',
      answerFile: 'submission.csv',
      privateRelease: 'manual',
      metric: {
        name: 'MAE',
        direction: 'lower',
        code: presetCode('MAE', { id: 'id', target: 'y' }),
      },
    },
  })
  assert.equal(createdRes.status, 201)
  const cid = ((await createdRes.json()) as CompetitionView).competition.id

  await uploadMultipart(`/api/admin/competitions/${cid}/files`, teacherCookie, [
    { name: 'test.csv', body: enc('id\n1\n2\n3\n4\n') },
  ])
  const solRes = await uploadMultipart(`/api/admin/competitions/${cid}/solution`, teacherCookie, [
    { name: 'solution.csv', body: enc('id,y,Usage\n1,10,Public\n2,20,Public\n3,30,Private\n4,40,Private\n') },
  ])
  assert.equal(solRes.status, 200)
  const solView = (await solRes.json()) as CompetitionView
  assert.deepEqual(solView.split, { total: 4, publicRows: 2, privateRows: 2, byUsage: true })

  const baseRes = await uploadMultipart(`/api/admin/competitions/${cid}/baseline`, teacherCookie, [
    { name: 'sample_submission.csv', body: enc('id,y\n1,15\n2,15\n3,35\n4,35\n') },
  ])
  assert.equal(baseRes.status, 200)

  assert.equal((await apiCall('POST', `/api/admin/competitions/${cid}/baseline/check`, { cookie: teacherCookie })).status, 202)
  await drainCompetitionQueue()
  await settleCompetitionWork()

  const openRes = await apiCall('POST', `/api/admin/competitions/${cid}/open`, { cookie: teacherCookie })
  assert.equal(openRes.status, 200)

  const joinRes = await apiCall('POST', '/api/k/competitions/csv-demand-file/join', {
    body: { name: '@maria_s' },
  })
  assert.equal(joinRes.status, 200)
  const cookie = joinRes.headers.get('set-cookie')!.split(';')[0]!

  const subRes = await uploadMultipart('/api/k/competitions/csv-demand-file/submissions', cookie, [
    { name: 'lgbm_lags_v4.csv', body: enc('id,y\n1,10\n2,20\n3,30\n4,40\n') },
  ])
  assert.equal(subRes.status, 200)
  await drainCompetitionQueue()
  await settleCompetitionWork()

  const mine = (await (
    await fetch(`${base}/api/k/competitions/csv-demand-file/submissions`, { headers: { cookie } })
  ).json()) as EntrantSubmissions
  assert.equal(mine.submissions[0]?.fileName, 'lgbm_lags_v4.csv')
  assert.equal(mine.submissions[0]?.state, 'scored')
  assert.equal(typeof mine.submissions[0]?.publicScore, 'number')

  // Default daily limit for file competitions is 5/day when omitted
  const compView = (await (
    await fetch(`${base}/api/k/competitions/csv-demand-file`, { headers: { cookie } })
  ).json()) as EntrantCompetitionView
  assert.equal(compView.competition.limits.perDay, 5)

  // Synchronous pre-queue CSV validation refuses extra `Unnamed: 0` pandas index, wrong columns, and wrong row count with 400!
  const unnamedRes = await uploadMultipart('/api/k/competitions/csv-demand-file/submissions', cookie, [
    { name: 'with_index.csv', body: enc(',id,y\n0,1,10\n1,2,20\n2,3,30\n3,4,40\n') },
  ])
  assert.equal(unnamedRes.status, 400)
  assert.match(((await unnamedRes.json()) as { error: string }).error, /index=False/i)

  const badColsRes = await uploadMultipart('/api/k/competitions/csv-demand-file/submissions', cookie, [
    { name: 'wrong_cols.csv', body: enc('id,pred\n1,10\n2,20\n3,30\n4,40\n') },
  ])
  assert.equal(badColsRes.status, 400)

  const badRowsRes = await uploadMultipart('/api/k/competitions/csv-demand-file/submissions', cookie, [
    { name: 'short.csv', body: enc('id,y\n1,10\n2,20\n') },
  ])
  assert.equal(badRowsRes.status, 400)

  // None of those 400 pre-queue refusals consumed daily quota or failedAttempts!
  const afterRefusals = (await (
    await fetch(`${base}/api/k/competitions/csv-demand-file/submissions`, { headers: { cookie } })
  ).json()) as EntrantSubmissions
  assert.equal(afterRefusals.leftToday, 4)
  assert.equal(afterRefusals.failedAttempts?.used ?? 0, 0)
})

/* ------------------------------------ 4 · participant UI SSR in 'file' mode */

let ssrDir = ''
const ssrComponents = new Map<string, Component<any>>()

before(async () => {
  ssrDir = await mkdtemp(path.join(tmpdir(), 'colloq-file-mode-ssr-'))
  const local = (name: string) => pathToFileURL(path.join(ssrDir, `${name}.mjs`)).href
  const sources: [string, string][] = [
    ['Skeleton', '../web/src/components/ui/Skeleton.svelte'],
    ['EnvironmentDetails', '../web/src/components/ui/EnvironmentDetails.svelte'],
    ['EnvironmentLink', '../web/src/components/ui/EnvironmentLink.svelte'],
    ...[
      'Badge',
      'StageStrip',
      'DependencyBundleCard',
      'SubmissionEnvironment',
      'SubmissionRow',
      'SubmissionCard',
      'DataFiles',
      'Conditions',
      'PageHeader',
    ].map((name) => [name, `../web/src/components/competitions/${name}.svelte`] as [string, string]),
  ]
  for (const [name, at] of sources) {
    const source = await readFile(new URL(at, import.meta.url), 'utf8')
    let code = compile(source, { filename: `${name}.svelte`, generate: 'server' }).js.code
    for (const [from, to] of [
      ['svelte/internal/server', import.meta.resolve('svelte/internal/server')],
      ['svelte', import.meta.resolve('svelte')],
      ['@/lib/entrantApi', new URL('../web/src/lib/entrantApi.ts', import.meta.url).href],
      ['@/lib/routes', new URL('../web/src/lib/routes.ts', import.meta.url).href],
      ['@shared/i18n', new URL('../shared/i18n.ts', import.meta.url).href],
      ['@shared/competitions', new URL('../shared/competitions.ts', import.meta.url).href],
      ['@shared/dependencies', new URL('../shared/dependencies.ts', import.meta.url).href],
      ['@/lib/competition-words', new URL('../web/src/lib/competition-words.ts', import.meta.url).href],
      ['@/components/ui/EnvironmentLink.svelte', local('EnvironmentLink')],
      ['./EnvironmentDetails.svelte', local('EnvironmentDetails')],
      ['./Skeleton.svelte', local('Skeleton')],
      ['./DependencyBundleCard.svelte', local('DependencyBundleCard')],
      ['./Badge.svelte', local('Badge')],
      ['./StageStrip.svelte', local('StageStrip')],
      ['./SubmissionEnvironment.svelte', local('SubmissionEnvironment')],
    ]) code = code.replaceAll(`'${from}'`, JSON.stringify(to))
    await writeFile(path.join(ssrDir, `${name}.mjs`), code)
    ssrComponents.set(name, (await import(local(name))).default)
  }
})

after(async () => {
  if (ssrDir) await rm(ssrDir, { recursive: true, force: true })
})

const plainText = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/[ \u00a0\u202f]/g, ' ')
const renderText = (name: string, props: Record<string, unknown>) =>
  plainText(render(ssrComponents.get(name)!, { props }).body)

test('participant components adapt cleanly to file-submission mode (no Packages tab, file Conditions, 3-stage strip, file download)', () => {
  const fileComp = {
    slug: 'json-ner',
    title: 'Разметка сущностей',
    blurb: '',
    description: '',
    state: 'live',
    submissionKind: 'file',
    answerFile: 'predictions.json',
    metric: { name: 'F1', direction: 'higher' },
    publicPercent: 40,
    limits: { wallSeconds: 600, memoryMb: 4096, cpus: 2, perDay: 5 },
    environment: 'base',
    startsAt: null,
    deadlineAt: null,
    privateRelease: 'manual',
    scoring: 'bestPublic',
    boardVisibility: 'public',
    lateSubmissions: false,
    outputPolicy: 'brief',
  }
  const view = {
    competition: fileComp,
    capabilities: { execution: { available: true } },
    files: [{ name: 'test.json', bytes: 2048, rows: null }],
    sealedFiles: [],
    entrants: 4,
    submissions: 10,
    bestPublic: 0.91,
    baselinePublic: 0.75,
    privateOpen: false,
    privatePending: 0,
    accepting: 'open',
    mine: { joined: true, place: 1, publicScore: 0.91, submissions: 2 },
  } as unknown as EntrantCompetitionView

  // 1. PageHeader omits «Пакеты» in file mode, shows 3 tabs
  const headerText = renderText('PageHeader', {
    view,
    tab: 'submissions',
    submissionCount: 2,
    phone: false,
    now: Date.now(),
    ontab: () => {},
  })
  assert.match(headerText, /Задача и данные/)
  assert.match(headerText, /Посылки/)
  assert.match(headerText, /Лидерборд/)
  assert.doesNotMatch(headerText, /Пакеты/)

  // 2. Conditions renders file-mode rows and omits notebook container limits
  const condText = renderText('Conditions', { competition: fileComp })
  assert.match(condText, /Формат файла predictions\.json/)
  assert.match(condText, /Размер файла до 64 МБ/)
  assert.match(condText, /Публичная часть 40 % теста/)
  assert.match(condText, /В зачёт идёт лучший публичный/)
  assert.match(condText, /Лимит в день 5/)
  assert.doesNotMatch(condText, /Память · процессор/)
  assert.doesNotMatch(condText, /Окружение/)
  assert.doesNotMatch(condText, /Интернет/)

  // 3. DataFiles omits container `data/` prefix and explains local download -> upload workflow
  const dataText = renderText('DataFiles', {
    files: view.files,
    fileUrl: (n: string) => `/f/${n}`,
    fileMode: true,
    answerExt: '.json',
  })
  assert.doesNotMatch(dataText, /data\/test\.json/)
  assert.match(dataText, /test\.json/)
  assert.match(dataText, /отправьте готовый файл \.json во вкладке «Посылки»/)

  // 4. StageStrip shows 3 stages instead of 5
  const stripText = renderText('StageStrip', { state: 'running', stage: 'score', fileMode: true })
  assert.match(stripText, /ПРИНЯТА/)
  assert.match(stripText, /ОЧЕРЕДЬ/)
  assert.match(stripText, /ОЦЕНКА/)
  assert.doesNotMatch(stripText, /ЗАПУСК ТЕТРАДИ/)
  assert.doesNotMatch(stripText, /ПРОВЕРКА CSV/)

  // 5. SubmissionRow & SubmissionCard show file size, omit environment line, and offer «Скачать отправленный файл»
  const now = Date.now()
  const scoredSubmission = {
    id: 'sub-1',
    number: 4,
    fileName: 'bert_ner_v3.json',
    bytes: 1536 * 1024,
    state: 'scored',
    stage: 'score',
    acceptedAt: now - 15_000,
    publicScore: 0.9123,
    privateScore: null,
    chosen: true,
    cellsDone: 0,
    cellsTotal: 0,
    durationMs: 1200,
    participantError: null,
    notebook: 'sent',
    execution: { kind: 'base', environment: 'base' },
  }
  for (const compName of ['SubmissionRow', 'SubmissionCard']) {
    const row = renderText(compName, {
      submission: scoredSubmission,
      live: null,
      best: true,
      counted: true,
      ordinal: 1,
      offQuota: false,
      paused: false,
      now,
      busy: false,
      limitMs: 60_000,
      notebookUrl: '/dl/sub-1',
      frozen: false,
      fileMode: true,
      oncancel: () => {},
      onchoose: () => {},
    })
    assert.match(row, /bert_ner_v3\.json/)
    assert.match(row, /1[.,]5 МБ/)
    assert.match(row, /Скачать отправленный файл/)
    assert.doesNotMatch(row, /Скачать тетрадь/)
  }
})
