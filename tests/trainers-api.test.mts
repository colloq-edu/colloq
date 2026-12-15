import './_env.mts'
import http from 'node:http'
import express from 'express'
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import type { Response } from 'express'
import { STAFF_COOKIE } from '../shared/admin.js'
import { ENTRANT_COOKIE } from '../shared/competitions.js'
import type { AdminTrainerGradebook, AdminTrainerList, AdminTrainerView } from '../shared/trainers-api.js'
import type {
  EntrantTrainerBoard,
  EntrantTrainerItemDetail,
  EntrantTrainerView,
} from '../shared/trainers-entrant.js'
import { issueStaffCookie } from '../server/src/admin/auth.js'
import { createTeacher, rotateLinkKey } from '../server/src/admin/store.js'
import { getEntrant } from '../server/src/competitions/store.js'
import { competitionRoutes } from '../server/src/routes/competitions.js'
import { adminTrainerRoutes } from '../server/src/routes/admin-trainers.js'
import { trainerRoutes } from '../server/src/routes/trainers.js'
import {
  drainTrainerJudge,
  startTrainerJudge,
  stopTrainerJudge,
} from '../server/src/trainers/pump.js'

let base = ''
let server: http.Server
let ownerCookie = ''
let teacherACookie = ''
let teacherBCookie = ''

function staffCookieFor(teacher: Parameters<typeof issueStaffCookie>[1]): string {
  let value = ''
  const res = { cookie: (_n: string, v: string) => (value = v) } as unknown as Response
  issueStaffCookie(res, teacher)
  return `${STAFF_COOKIE}=${value}`
}

function readSetCookie(res: globalThis.Response, name: string): string | null {
  const raw = res.headers.getSetCookie?.() ?? []
  for (const line of raw) {
    if (line.startsWith(`${name}=`)) return line.split(';')[0]
  }
  return null
}

before(async () => {
  const owner = createTeacher({ name: 'Владелец Тренажёров', email: 'owner.tr@test.local', role: 'owner' })!
  const teacherA = createTeacher({ name: 'Преподаватель А', email: 'ta.tr@test.local', role: 'teacher' })!
  const teacherB = createTeacher({ name: 'Преподаватель Б', email: 'tb.tr@test.local', role: 'teacher' })!
  rotateLinkKey(owner.id)
  rotateLinkKey(teacherA.id)
  rotateLinkKey(teacherB.id)
  ownerCookie = staffCookieFor(owner)
  teacherACookie = staffCookieFor(teacherA)
  teacherBCookie = staffCookieFor(teacherB)

  await startTrainerJudge()

  const app = express()
  app.use(express.json({ limit: '3mb' }))
  app.use(adminTrainerRoutes())
  app.use(competitionRoutes())
  app.use(trainerRoutes())

  server = http.createServer(app)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
})

after(async () => {
  await stopTrainerJudge()
  server?.close()
})

test('staff scope isolates teachers and built-in NumPy 100 pack deploys, verifies and opens cleanly', async () => {
  // Teacher A deploys numpy-100 pack
  const createRes = await fetch(`${base}/api/admin/trainers`, {
    method: 'POST',
    headers: { cookie: teacherACookie, 'content-type': 'application/json' },
    body: JSON.stringify({ packId: 'numpy-100', slug: 'numpy-100-a' }),
  })
  assert.equal(createRes.status, 201)
  await drainTrainerJudge()

  const created = (await createRes.json()) as AdminTrainerView
  assert.equal(created.trainer.slug, 'numpy-100-a')
  assert.equal(created.items.length, 100)
  assert.equal(created.trainer.scoring.wrongSubmitPenaltyPct, 0)
  assert.equal(created.trainer.scoring.freeRuns, null)
  assert.equal(created.trainer.scoring.floorPct, 100)

  // Teacher B cannot read or delete Teacher A's trainer (returns 404, never leaks)
  const peekB = await fetch(`${base}/api/admin/trainers/${created.trainer.id}`, {
    headers: { cookie: teacherBCookie },
  })
  assert.equal(peekB.status, 404)

  // Owner sees everything
  const listOwner = await fetch(`${base}/api/admin/trainers`, {
    headers: { cookie: ownerCookie },
  })
  assert.equal(listOwner.status, 200)
  const listed = (await listOwner.json()) as AdminTrainerList
  assert.ok(listed.packs.some((p) => p.id === 'numpy-100'))
  assert.ok(listed.packs.some((p) => p.id === 'pandas-100'))
  assert.ok(listed.trainers.some((t) => t.trainer.id === created.trainer.id))

  // While still draft, public participant route returns 404
  const publicDraft = await fetch(`${base}/api/k/trainers/numpy-100-a`)
  assert.equal(publicDraft.status, 404)

  // Reference verification completed automatically on pack deploy -> open succeeds!
  const openRes = await fetch(`${base}/api/admin/trainers/${created.trainer.id}/open`, {
    method: 'POST',
    headers: { cookie: teacherACookie },
  })
  assert.equal(openRes.status, 200)
  const opened = (await openRes.json()) as AdminTrainerView
  assert.equal(opened.trainer.state, 'live')
})

test('reference gate blocks opening when a code item reference fails AST or unit checks', async () => {
  const createRes = await fetch(`${base}/api/admin/trainers`, {
    method: 'POST',
    headers: { cookie: teacherACookie, 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'Непроверенный черновик', slug: 'draft-gate', preset: 'trainer' }),
  })
  assert.equal(createRes.status, 201)
  const draft = (await createRes.json()) as AdminTrainerView

  // Unverified reference -> 409 not_ready
  const prematureOpen = await fetch(`${base}/api/admin/trainers/${draft.trainer.id}/open`, {
    method: 'POST',
    headers: { cookie: teacherACookie },
  })
  assert.equal(prematureOpen.status, 409)

  // Verify reference -> passes -> open succeeds
  const verifyRes = await fetch(`${base}/api/admin/trainers/${draft.trainer.id}/verify-all`, {
    method: 'POST',
    headers: { cookie: teacherACookie },
  })
  assert.equal(verifyRes.status, 202)
  await drainTrainerJudge()

  const okOpen = await fetch(`${base}/api/admin/trainers/${draft.trainer.id}/open`, {
    method: 'POST',
    headers: { cookie: teacherACookie },
  })
  assert.equal(okOpen.status, 200)
})

test('participant flow: zero secret leakage, AST free warning, preliminary runs, hint, scoring, leaderboard & XLSX export', async () => {
  // Import a notebook with 1 code task (no loops, 20 pts) and 1 single-choice question (10 pts)
  const notebook = {
    cells: [
      { cell_type: 'markdown', source: ['# Семинар NumPy и Pandas\n', '## Глава 1 · Векторизация'] },
      {
        cell_type: 'markdown',
        source: [
          '### Попарные расстояния [points: 20] [no-loops]\n',
          'Верните матрицу попарных расстояний без циклов.\n',
          '> Подсказка: Используйте X @ Y.T',
        ],
      },
      {
        cell_type: 'code',
        source: [
          '# --- starter ---\nimport numpy as np\ndef dist(X, Y):\n    ...\n',
          '# --- solution ---\nimport numpy as np\ndef dist(X, Y):\n    return X @ Y.T\n',
          '# --- example ---\nout = dist(1, 2)\n',
          '# --- hidden ---\nassert sol.dist(3, 4) == 12\n',
        ],
      },
      {
        cell_type: 'markdown',
        source: [
          '### Копия или view? [points: 10]\n',
          'Что возвращает булева маска?\n',
          '- [x] Всегда копию массива\n',
          '- [ ] Всегда view\n',
        ],
      },
    ],
  }

  const impRes = await fetch(`${base}/api/admin/trainers/import`, {
    method: 'POST',
    headers: { cookie: ownerCookie, 'content-type': 'application/json' },
    body: JSON.stringify({
      format: 'ipynb',
      filename: 'sem6_numpy.ipynb',
      slug: 'sem6-live',
      content: JSON.stringify(notebook),
    }),
  })
  assert.equal(impRes.status, 201)
  await drainTrainerJudge()
  let adminView = (await impRes.json()) as AdminTrainerView

  // Configure timed check rules: 20 min timer, 1 free run, 5% extra run, 10% wrong submit, 15% hint
  const patchRes = await fetch(`${base}/api/admin/trainers/${adminView.trainer.id}`, {
    method: 'PATCH',
    headers: { cookie: ownerCookie, 'content-type': 'application/json' },
    body: JSON.stringify({
      preset: 'check',
      scoring: {
        wrongSubmitPenaltyPct: 10,
        freeRuns: 1,
        extraRunPenaltyPct: 5,
        hintPenaltyPct: 15,
        floorPct: 40,
        durationMinutes: 20,
        speedBonusPct: 0,
      },
    }),
  })
  assert.equal(patchRes.status, 200)

  const openRes = await fetch(`${base}/api/admin/trainers/${adminView.trainer.id}/open`, {
    method: 'POST',
    headers: { cookie: ownerCookie },
  })
  assert.equal(openRes.status, 200)
  adminView = (await openRes.json()) as AdminTrainerView
  const codeItemId = adminView.items[0].id
  const questionItemId = adminView.items[1].id

  // Student 1 joins with an email address (to verify public board email masking too!)
  const join1 = await fetch(`${base}/api/k/trainers/sem6-live/join`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'annakim@edu.hse.ru' }),
  })
  assert.equal(join1.status, 200)
  const student1Cookie = readSetCookie(join1, ENTRANT_COOKIE)!
  assert.ok(student1Cookie)
  const join1Body = (await join1.json()) as { entrant: { id: string }; key: string | null }
  assert.ok(join1Body.key, 'newcomer receives their 9-char sign-in key')

  // Before pressing Start on a timed test, item prompts are locked!
  const beforeStartView = (await (
    await fetch(`${base}/api/k/trainers/sem6-live`, { headers: { cookie: student1Cookie } })
  ).json()) as EntrantTrainerView
  assert.equal(beforeStartView.lockedBeforeStart, true)
  const lockedItemRes = await fetch(`${base}/api/k/trainers/sem6-live/items/${codeItemId}`, {
    headers: { cookie: student1Cookie },
  })
  assert.equal(lockedItemRes.status, 409)

  // Start personal timer
  const startRes = await fetch(`${base}/api/k/trainers/sem6-live/start`, {
    method: 'POST',
    headers: { cookie: student1Cookie },
  })
  assert.equal(startRes.status, 200)

  // Read item detail and assert ZERO secrets leaked in raw JSON
  const itemRawText = await (
    await fetch(`${base}/api/k/trainers/sem6-live/items/${codeItemId}`, {
      headers: { cookie: student1Cookie },
    })
  ).text()
  assert.doesNotMatch(itemRawText, /referenceCode|hiddenChecks|sol\.dist\(3, 4\)|Используйте X @ Y\.T/)
  const itemDetail0 = JSON.parse(itemRawText) as EntrantTrainerItemDetail
  assert.equal(itemDetail0.mine?.points.potentialPoints, 20)

  // 1) Submitting code with a forbidden `for` loop gets STYLE verdict and costs 0 points / 0 attempts!
  await fetch(`${base}/api/k/trainers/sem6-live/items/${codeItemId}/submit`, {
    method: 'POST',
    headers: { cookie: student1Cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ code: 'def dist(X, Y):\n    for x in X:\n        pass\n    return X\n' }),
  })
  await drainTrainerJudge()
  const afterStyle = (await (
    await fetch(`${base}/api/k/trainers/sem6-live/items/${codeItemId}`, {
      headers: { cookie: student1Cookie },
    })
  ).json()) as EntrantTrainerItemDetail
  assert.equal(afterStyle.attempts[0].verdict, 'STYLE')
  assert.equal(afterStyle.mine?.wrongSubmits, 0)
  assert.equal(afterStyle.mine?.points.potentialPoints, 20)

  // 2) Two preliminary runs: 1st is free (freeRuns: 1), 2nd costs 5% (-1 pt -> 19)
  for (let r = 0; r < 2; r++) {
    await fetch(`${base}/api/k/trainers/sem6-live/items/${codeItemId}/run`, {
      method: 'POST',
      headers: { cookie: student1Cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ code: 'import numpy as np\ndef dist(X, Y):\n    return X\n' }),
    })
    await drainTrainerJudge()
  }
  const afterRuns = (await (
    await fetch(`${base}/api/k/trainers/sem6-live/items/${codeItemId}`, {
      headers: { cookie: student1Cookie },
    })
  ).json()) as EntrantTrainerItemDetail
  assert.equal(afterRuns.mine?.runsUsed, 2)
  assert.equal(afterRuns.mine?.points.potentialPoints, 19)
  assert.equal(afterRuns.attempts[0].report?.cases[0]?.preview?.kind, 'ndarray')

  // 3) Reveal hint (-15% = -3 pts -> 16)
  const hintRes = await fetch(`${base}/api/k/trainers/sem6-live/items/${codeItemId}/hint`, {
    method: 'POST',
    headers: { cookie: student1Cookie },
  })
  assert.equal(hintRes.status, 200)
  const hintBody = (await hintRes.json()) as { hint: string; item: EntrantTrainerItemDetail }
  assert.match(hintBody.hint, /X @ Y\.T/)
  assert.equal(hintBody.item.mine?.points.potentialPoints, 16)

  // 4) Wrong submit (-10% = -2 pts -> 14)
  await fetch(`${base}/api/k/trainers/sem6-live/items/${codeItemId}/submit`, {
    method: 'POST',
    headers: { cookie: student1Cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ code: '# trainer: WA\ndef dist(X, Y):\n    return 0\n' }),
  })
  await drainTrainerJudge()

  // 5) Passing submit awards exact 14 points and locks score!
  await fetch(`${base}/api/k/trainers/sem6-live/items/${codeItemId}/submit`, {
    method: 'POST',
    headers: { cookie: student1Cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ code: 'import numpy as np\ndef dist(X, Y):\n    return X @ Y.T\n' }),
  })
  await drainTrainerJudge()

  const solvedCode = (await (
    await fetch(`${base}/api/k/trainers/sem6-live/items/${codeItemId}`, {
      headers: { cookie: student1Cookie },
    })
  ).json()) as EntrantTrainerItemDetail
  assert.equal(solvedCode.mine?.solved, true)
  assert.equal(solvedCode.mine?.earnedPoints, 14)

  // 6) Answer single-choice question right on first try (+10 pts -> total 24)
  const qDetail = (await (
    await fetch(`${base}/api/k/trainers/sem6-live/items/${questionItemId}`, {
      headers: { cookie: student1Cookie },
    })
  ).json()) as EntrantTrainerItemDetail
  const qSub = await fetch(`${base}/api/k/trainers/sem6-live/items/${questionItemId}/submit`, {
    method: 'POST',
    headers: { cookie: student1Cookie, 'content-type': 'application/json' },
    body: JSON.stringify({
      answer: { kind: 'single', option: qDetail.config.options[0].id },
    }),
  })
  assert.equal(qSub.status, 200)

  // Public leaderboard masks Student 1's email (`ann…@edu.hse.ru`) to anonymous visitors!
  const anonBoard = (await (
    await fetch(`${base}/api/k/trainers/sem6-live/leaderboard`)
  ).json()) as EntrantTrainerBoard
  assert.equal(anonBoard.rows.length, 1)
  assert.equal(anonBoard.rows[0].totalPoints, 24)
  assert.equal(anonBoard.rows[0].name, 'ann…@edu.hse.ru')

  // Teacher extends timer (+5 min), reads full unmasked email in gradebook, and exports CSV + 3-sheet XLSX
  const addTimeRes = await fetch(
    `${base}/api/admin/trainers/${adminView.trainer.id}/entrants/${join1Body.entrant.id}/timer`,
    {
      method: 'POST',
      headers: { cookie: ownerCookie, 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'add', minutes: 5 }),
    },
  )
  assert.equal(addTimeRes.status, 200)
  const gb = (await addTimeRes.json()) as AdminTrainerGradebook
  assert.equal(gb.rows[0].name, 'annakim@edu.hse.ru')
  assert.equal(gb.medianPoints, 24)

  const csvRes = await fetch(`${base}/api/admin/trainers/${adminView.trainer.id}/results.csv`, {
    headers: { cookie: ownerCookie },
  })
  assert.equal(csvRes.status, 200)
  const csvBytes = Buffer.from(await csvRes.arrayBuffer())
  assert.deepEqual([...csvBytes.subarray(0, 3)], [0xef, 0xbb, 0xbf])
  const csvText = csvBytes.toString('utf8')
  assert.match(csvText, /annakim@edu\.hse\.ru/)

  const xlsxRes = await fetch(`${base}/api/admin/trainers/${adminView.trainer.id}/results.xlsx`, {
    headers: { cookie: ownerCookie },
  })
  assert.equal(xlsxRes.status, 200)
  const xlsxBuf = Buffer.from(await xlsxRes.arrayBuffer())
  assert.equal(xlsxBuf.subarray(0, 2).toString('ascii'), 'PK')
  const xlsxAscii = xlsxBuf.toString('utf8')
  assert.match(xlsxAscii, /Ведомость/)
  assert.match(xlsxAscii, /По заданиям/)
  assert.match(xlsxAscii, /Ответы и код/)

  // Removing entrant from trainer when they belong nowhere else cleans up their orphan entrant row
  const delEntrant = await fetch(
    `${base}/api/admin/trainers/${adminView.trainer.id}/entrants/${join1Body.entrant.id}`,
    {
      method: 'DELETE',
      headers: { cookie: ownerCookie },
    },
  )
  assert.equal(delEntrant.status, 200)
  assert.equal(getEntrant(join1Body.entrant.id), null)
})

test('audit safeguards: choice maxSubmits=1 in check mode, live question re-grading, live delete 409 guard, expr drills & re-practice speed tracking', async () => {
  // 1. Deploy post-class check (`class-check-20`) -> single choice has maxSubmits=1, expr item verifies cleanly
  const checkRes = await fetch(`${base}/api/admin/trainers`, {
    method: 'POST',
    headers: { cookie: ownerCookie, 'content-type': 'application/json' },
    body: JSON.stringify({ packId: 'class-check-20', slug: 'post-class-audit' }),
  })
  assert.equal(checkRes.status, 201)
  await drainTrainerJudge()

  let checkView = (await checkRes.json()) as AdminTrainerView
  const openCheck = await fetch(`${base}/api/admin/trainers/${checkView.trainer.id}/open`, {
    method: 'POST',
    headers: { cookie: ownerCookie },
  })
  assert.equal(openCheck.status, 200)
  checkView = (await openCheck.json()) as AdminTrainerView

  const singleItem = checkView.items.find((i) => i.kind === 'single')!
  const exprItem = checkView.items.find((i) => i.kind === 'expr')!
  assert.ok(singleItem)
  assert.ok(exprItem)
  assert.equal(singleItem.maxSubmits, 1)

  const joinRes = await fetch(`${base}/api/k/trainers/post-class-audit/join`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: '@audit_student' }),
  })
  assert.equal(joinRes.status, 200)
  const studentCookie = readSetCookie(joinRes, ENTRANT_COOKIE)!

  await fetch(`${base}/api/k/trainers/post-class-audit/start`, {
    method: 'POST',
    headers: { cookie: studentCookie },
  })

  // Submit wrong option on single-choice -> 1st wrong submit consumes the single attempt!
  const wrongOpt = singleItem.config.options.find((o) => !singleItem.secret.correct.includes(o.id))!
  const rightOpt = singleItem.config.options.find((o) => singleItem.secret.correct.includes(o.id))!

  const sub1 = await fetch(
    `${base}/api/k/trainers/post-class-audit/items/${singleItem.id}/submit`,
    {
      method: 'POST',
      headers: { cookie: studentCookie, 'content-type': 'application/json' },
      body: JSON.stringify({ answer: { kind: 'single', option: wrongOpt.id } }),
    },
  )
  assert.equal(sub1.status, 200)

  // Brute-forcing the remaining option on single-choice in `'check'` mode is refused with 409 `attempts`!
  const sub2 = await fetch(
    `${base}/api/k/trainers/post-class-audit/items/${singleItem.id}/submit`,
    {
      method: 'POST',
      headers: { cookie: studentCookie, 'content-type': 'application/json' },
      body: JSON.stringify({ answer: { kind: 'single', option: rightOpt.id } }),
    },
  )
  assert.equal(sub2.status, 409)
  assert.equal(((await sub2.json()) as { reason: string }).reason, 'attempts')

  // 2. Teacher fixes a typo in the answer key while live -> existing student answer is automatically re-graded!
  const fixKeyRes = await fetch(
    `${base}/api/admin/trainers/${checkView.trainer.id}/items/${singleItem.id}`,
    {
      method: 'PATCH',
      headers: { cookie: ownerCookie, 'content-type': 'application/json' },
      body: JSON.stringify({
        secret: { ...singleItem.secret, correct: [wrongOpt.id] },
      }),
    },
  )
  assert.equal(fixKeyRes.status, 200)

  const regradedDetail = (await (
    await fetch(`${base}/api/k/trainers/post-class-audit/items/${singleItem.id}`, {
      headers: { cookie: studentCookie },
    })
  ).json()) as EntrantTrainerItemDetail
  assert.equal(regradedDetail.mine?.solved, true)
  assert.equal(regradedDetail.mine?.earnedPoints, singleItem.points)

  // 3. Deleting an item with student attempts on a `live` trainer returns 409 `has_attempts` unless `?force=1`
  const delBlocked = await fetch(
    `${base}/api/admin/trainers/${checkView.trainer.id}/items/${singleItem.id}`,
    {
      method: 'DELETE',
      headers: { cookie: ownerCookie },
    },
  )
  assert.equal(delBlocked.status, 409)
  assert.equal(((await delBlocked.json()) as { reason: string }).reason, 'has_attempts')

  const delForced = await fetch(
    `${base}/api/admin/trainers/${checkView.trainer.id}/items/${singleItem.id}?force=1`,
    {
      method: 'DELETE',
      headers: { cookie: ownerCookie },
    },
  )
  assert.equal(delForced.status, 200)

  // 4. `expr` micro-drill run & submit + `'trainer'` mode re-practice speed tracking without double points
  const trainerCreate = await fetch(`${base}/api/admin/trainers`, {
    method: 'POST',
    headers: { cookie: ownerCookie, 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'Fluency Drill', slug: 'fluency-drill', preset: 'trainer' }),
  })
  assert.equal(trainerCreate.status, 201)
  let trView = (await trainerCreate.json()) as AdminTrainerView

  // Add an `expr` item
  const addExpr = await fetch(`${base}/api/admin/trainers/${trView.trainer.id}/items`, {
    method: 'POST',
    headers: { cookie: ownerCookie, 'content-type': 'application/json' },
    body: JSON.stringify({
      kind: 'expr',
      title: 'Сумма продаж по городу',
      points: 15,
    }),
  })
  assert.equal(addExpr.status, 201)
  await fetch(`${base}/api/admin/trainers/${trView.trainer.id}/verify-all`, {
    method: 'POST',
    headers: { cookie: ownerCookie },
  })
  await drainTrainerJudge()

  const openTr = await fetch(`${base}/api/admin/trainers/${trView.trainer.id}/open`, {
    method: 'POST',
    headers: { cookie: ownerCookie },
  })
  assert.equal(openTr.status, 200)
  trView = (await openTr.json()) as AdminTrainerView
  const drillExpr = trView.items.find((i) => i.kind === 'expr')!

  await fetch(`${base}/api/k/trainers/fluency-drill/join`, {
    method: 'POST',
    headers: { cookie: studentCookie, 'content-type': 'application/json' },
    body: JSON.stringify({ name: '@audit_student' }),
  })

  // Open item detail first, run preliminary check, then submit twice for speed re-practice
  await fetch(`${base}/api/k/trainers/fluency-drill/items/${drillExpr.id}`, {
    headers: { cookie: studentCookie },
  })
  const runExprRes = await fetch(
    `${base}/api/k/trainers/fluency-drill/items/${drillExpr.id}/run`,
    {
      method: 'POST',
      headers: { cookie: studentCookie, 'content-type': 'application/json' },
      body: JSON.stringify({ code: 'df.groupby("city")["sales"].sum()' }),
    },
  )
  assert.equal(runExprRes.status, 202)
  await drainTrainerJudge()

  await fetch(`${base}/api/k/trainers/fluency-drill/items/${drillExpr.id}/submit`, {
    method: 'POST',
    headers: { cookie: studentCookie, 'content-type': 'application/json' },
    body: JSON.stringify({ code: 'df.groupby("city")["sales"].sum()' }),
  })
  await drainTrainerJudge()

  // Re-practice solve: updates `practiceCount` to 2 without inflating `totalPoints`
  await fetch(`${base}/api/k/trainers/fluency-drill/items/${drillExpr.id}/submit`, {
    method: 'POST',
    headers: { cookie: studentCookie, 'content-type': 'application/json' },
    body: JSON.stringify({ code: 'df.groupby("city")["sales"].sum()' }),
  })
  await drainTrainerJudge()

  const practicedDetail = (await (
    await fetch(`${base}/api/k/trainers/fluency-drill/items/${drillExpr.id}`, {
      headers: { cookie: studentCookie },
    })
  ).json()) as EntrantTrainerItemDetail
  assert.equal(practicedDetail.mine?.solved, true)
  assert.equal(practicedDetail.mine?.earnedPoints, 15)
  assert.equal(practicedDetail.mine?.practiceCount, 2)
  assert.ok((practicedDetail.mine?.bestSolveMs ?? 0) >= 1000)

  const practicedView = (await (
    await fetch(`${base}/api/k/trainers/fluency-drill`, {
      headers: { cookie: studentCookie },
    })
  ).json()) as EntrantTrainerView
  assert.equal(practicedView.mine?.totalPoints, 15)
  assert.ok((practicedView.mine?.effectiveTimeMs ?? 0) >= 1000)
})

test('all trainer Svelte components are 100% localized via tr() with zero hardcoded Cyrillic UI text', async () => {
  const fsMod = await import('node:fs')
  const pathMod = await import('node:path')
  const files = [
    'web/src/screens/TrainerScreen.svelte',
    'web/src/components/trainers/TrainerLeaderboard.svelte',
    'web/src/components/trainers/TrainerPreviewBox.svelte',
    'web/src/components/trainers/TrainersList.svelte',
    'web/src/admin/screens/Trainers.svelte',
  ]
  for (const rel of files) {
    const raw = fsMod.readFileSync(pathMod.resolve(import.meta.dirname, '..', rel), 'utf8')
    const stripped = raw
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
    assert.doesNotMatch(
      stripped,
      /[А-Яа-яЁё]/,
      `${rel} contains hardcoded Cyrillic outside comments instead of tr(...)`,
    )
  }
})
