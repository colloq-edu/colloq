/**
 * End-to-end tests for Colloq MCP:
 * - Streamable HTTP `/api/mcp` JSON-RPC 2.0 protocol, batching, resources, prompts
 * - Teacher auth (`cmcp_...` token, `linkKey`, `/admin/k/...` URL, `setup-token`),
 *   CSRF protection on cookie fallback, instant revocation on link rotation,
 *   and strict teacher scope isolation
 * - Live collaborative Yjs class notebooks, workspace files, room rules, courses
 * - Quizzes + live hall control (`open_lobby` -> `start` -> `reveal` -> `end`) + CSV/XLSX export
 * - Trainers & Post-Class Tests + gradebook + `.trainer.json` / XLSX export
 * - Competitions (`file` & `notebook` modes, metric presets, open/sealed/solution/baseline uploads, `materials.zip`)
 * - Algorithmic Contests (problem + sample/hidden tests + announcements + standings CSV)
 * - Local `colloq mcp` stdio subprocess + `localPath` / `saveToPath` disk streaming bridge
 */
import './_env.mts'
import fs from 'node:fs'
import os from 'node:os'
import http from 'node:http'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import type { Response as ExpressResponse } from 'express'
import { STAFF_COOKIE } from '../shared/admin.js'
import type { AdminMcpConfigResponse, JsonRpcResponse, McpToolResult } from '../shared/mcp.js'
import { app } from '../server/src/app.js'
import {
  createTeacher,
  linkKeyOf,
  rotateLinkKey,
} from '../server/src/admin/store.js'
import { issueStaffCookie, readSetupToken } from '../server/src/admin/auth.js'
import { closeMcpInternalLoopback, mintMcpToken } from '../server/src/mcp/auth.js'

function mintCookie(teacher: Parameters<typeof issueStaffCookie>[1]): string {
  let value = ''
  const res = { cookie: (_n: string, v: string) => (value = v) } as unknown as ExpressResponse
  issueStaffCookie(res, teacher)
  return `${STAFF_COOKIE}=${value}`
}

let server: http.Server
let baseUrl = ''

const owner = (() => {
  const t = createTeacher({ name: 'Ada Owner', email: 'ada.mcp@example.edu', role: 'owner' })
  assert.ok(t)
  rotateLinkKey(t.id)
  return t
})()

const teacherA = (() => {
  const t = createTeacher({ name: 'Teacher Alice', email: 'alice.mcp@example.edu', role: 'teacher' })
  assert.ok(t)
  rotateLinkKey(t.id)
  return t
})()

const teacherB = (() => {
  const t = createTeacher({ name: 'Teacher Bob', email: 'bob.mcp@example.edu', role: 'teacher' })
  assert.ok(t)
  rotateLinkKey(t.id)
  return t
})()

before(async () => {
  server = http.createServer(app)
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      const port = typeof addr === 'object' && addr ? addr.port : 0
      baseUrl = `http://127.0.0.1:${port}`
      resolve()
    })
  })
})

after(async () => {
  await closeMcpInternalLoopback()
  await new Promise<void>((resolve) => server.close(() => resolve()))
})

async function rpcCall(
  token: string | null,
  method: string,
  params?: Record<string, unknown>,
  extraHeaders: Record<string, string> = {},
): Promise<{ status: number; body: JsonRpcResponse }> {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    ...extraHeaders,
  }
  if (token) headers.authorization = `Bearer ${token}`
  const res = await fetch(`${baseUrl}/api/mcp`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method,
      ...(params ? { params } : {}),
    }),
  })
  const body = (await res.json()) as JsonRpcResponse
  return { status: res.status, body }
}

async function callTool(
  token: string,
  name: string,
  args: Record<string, unknown> = {},
): Promise<McpToolResult> {
  const { status, body } = await rpcCall(token, 'tools/call', { name, arguments: args })
  assert.equal(status, 200, `Expected HTTP 200 calling tool ${name}`)
  assert.ok('result' in body, `Expected JSON-RPC result for ${name}: ${JSON.stringify(body)}`)
  return body.result as McpToolResult
}

test('MCP protocol handshake, discovery, notifications, and batching over /api/mcp', async () => {
  const token = mintMcpToken(owner)

  // 1. initialize negotiates protocolVersion
  const initRes = await rpcCall(token, 'initialize', {
    protocolVersion: '2025-03-26',
    capabilities: {},
    clientInfo: { name: 'test-client', version: '1.0.0' },
  })
  assert.equal(initRes.status, 200)
  assert.ok('result' in initRes.body)
  const initResult = initRes.body.result as {
    protocolVersion: string
    serverInfo: { name: string }
    capabilities: Record<string, unknown>
  }
  assert.equal(initResult.protocolVersion, '2025-03-26')
  assert.equal(initResult.serverInfo.name, 'colloq-mcp')
  assert.ok(initResult.capabilities.tools)
  assert.ok(initResult.capabilities.resources)
  assert.ok(initResult.capabilities.prompts)

  // 2. Notification returns HTTP 202 with empty body
  const notifRes = await fetch(`${baseUrl}/api/mcp`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
  })
  assert.equal(notifRes.status, 202)

  // 3. GET /api/mcp returns 405 for authenticated client (stateless JSON Streamable HTTP)
  const getRes = await fetch(`${baseUrl}/api/mcp`, {
    headers: { authorization: `Bearer ${token}` },
  })
  assert.equal(getRes.status, 405)

  // 4. tools/list, resources/list, resources/templates/list, prompts/list via JSON-RPC batch
  const batchRes = await fetch(`${baseUrl}/api/mcp`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify([
      { jsonrpc: '2.0', id: 'a', method: 'tools/list' },
      { jsonrpc: '2.0', id: 'b', method: 'resources/list' },
      { jsonrpc: '2.0', id: 'c', method: 'resources/templates/list' },
      { jsonrpc: '2.0', id: 'd', method: 'prompts/list' },
    ]),
  })
  assert.equal(batchRes.status, 200)
  const batch = (await batchRes.json()) as { id: string; result: Record<string, unknown> }[]
  assert.equal(batch.length, 4)

  const tools = batch.find((x) => x.id === 'a')?.result.tools as { name: string }[]
  assert.ok(tools.length >= 38, `Expected >= 38 tools, got ${tools.length}`)
  for (const mustHave of [
    'colloq_overview',
    'courses_list',
    'class_create',
    'class_notebook_read',
    'class_notebook_edit',
    'class_kernel_control',
    'class_council_manage',
    'quiz_save',
    'quiz_live_control',
    'trainer_create',
    'trainer_item_save',
    'competition_save',
    'competition_upload_asset',
    'contest_save',
    'contest_problem_save',
  ]) {
    assert.ok(tools.some((t) => t.name === mustHave), `Missing tool ${mustHave}`)
  }

  const prompts = batch.find((x) => x.id === 'd')?.result.prompts as { name: string }[]
  assert.ok(prompts.some((p) => p.name === 'prepare_class'))
  assert.ok(prompts.some((p) => p.name === 'create_post_class_test'))

  const promptDetail = await rpcCall(token, 'prompts/get', {
    name: 'create_post_class_test',
    arguments: { topicOrSessionId: 'Pandas indexing & groupby', itemCount: '6' },
  })
  assert.equal(promptDetail.status, 200)
  assert.ok('result' in promptDetail.body)
})

test('MCP authentication modes, Admin config endpoint, CSRF guard, and instant link-rotation revocation', async () => {
  // 1. Missing or invalid token -> 401
  const unauth = await rpcCall(null, 'ping')
  assert.equal(unauth.status, 401)
  const badBearer = await rpcCall('cmcp_invalid.token', 'ping')
  assert.equal(badBearer.status, 401)

  // 2. GET /api/admin/mcp/config mints a valid masked + real cmcp_ token
  const cfgRes = await fetch(`${baseUrl}/api/admin/mcp/config`, {
    headers: { cookie: mintCookie(teacherA) },
  })
  assert.equal(cfgRes.status, 200)
  const cfg = (await cfgRes.json()) as AdminMcpConfigResponse
  assert.ok(cfg.token.startsWith('cmcp_'))
  assert.ok(cfg.maskedToken.includes('••••'))
  assert.equal(cfg.teacher.id, teacherA.id)

  // 3. Cross-origin Origin header WITH Bearer token succeeds (e.g. MCP Inspector)
  const inspectorPing = await rpcCall(cfg.token, 'ping', undefined, {
    origin: 'http://localhost:6274',
  })
  assert.equal(inspectorPing.status, 200)

  // 4. Cross-origin Origin header WITHOUT Bearer token (cookie-only) is blocked with 403
  const csrfAttempt = await fetch(`${baseUrl}/api/mcp`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: mintCookie(teacherA),
      origin: 'https://evil.example.org',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }),
  })
  assert.equal(csrfAttempt.status, 403)

  // 5. Raw linkKey, full /admin/k/<key> URL, and local setup-token all authenticate properly
  const rawKey = linkKeyOf(teacherA.id)!
  assert.equal((await rpcCall(rawKey, 'ping')).status, 200)
  assert.equal((await rpcCall(`${baseUrl}/admin/k/${rawKey}`, 'ping')).status, 200)
  const setupTok = readSetupToken()
  if (setupTok) {
    assert.equal((await rpcCall(setupTok, 'ping')).status, 200)
  }

  // 6. Rotating teacher's personal sign-in link IMMEDIATELY revokes old cmcp_ token
  rotateLinkKey(teacherA.id)
  const afterRotate = await rpcCall(cfg.token, 'ping')
  assert.equal(afterRotate.status, 401)
})

test('End-to-end courses, live Yjs class notebooks, files, rules, and teacher scope isolation', async () => {
  const aliceToken = mintMcpToken(teacherA)
  const bobToken = mintMcpToken(teacherB)

  // 1. Alice creates a course
  const courseRes = await callTool(aliceToken, 'course_save', {
    name: 'Анализ данных на Python',
    blurb: 'Весенний поток',
    slug: 'python-da-mcp',
  })
  assert.ok(!courseRes.isError)
  const courseId = String((courseRes.structuredContent?.course as { id: string }).id)

  // 2. Alice creates a class seeded with cells inside the course
  const classRes = await callTool(aliceToken, 'class_create', {
    name: 'Занятие 1 · Pandas DataFrame',
    mode: 'lab',
    courseId,
    week: 1,
    cells: [
      { type: 'markdown', source: '# Введение в Pandas' },
      { type: 'code', source: 'import pandas as pd\ndf = pd.DataFrame({"x": [1, 2, 3]})' },
    ],
  })
  assert.ok(!classRes.isError, JSON.stringify(classRes))
  const sessionId = String(classRes.structuredContent?.id)
  assert.ok(sessionId)

  // 3. Bob (another teacher outside Alice's course) CANNOT read or edit Alice's class
  const bobRead = await callTool(bobToken, 'class_notebook_read', { sessionId })
  assert.equal(bobRead.isError, true)
  const bobEdit = await callTool(bobToken, 'class_notebook_edit', {
    sessionId,
    operations: [{ op: 'insert', type: 'code', source: 'print("intruder")' }],
  })
  assert.equal(bobEdit.isError, true)

  // 4. Alice edits the live Yjs notebook (insert Council cell + update existing cell via replaceText)
  const initialNb = await callTool(aliceToken, 'class_notebook_read', { sessionId })
  assert.ok(!initialNb.isError)
  const initialCells = initialNb.structuredContent?.cells as { cellId: string; source: string }[]
  assert.equal(initialCells.length, 2)

  const editRes = await callTool(aliceToken, 'class_notebook_edit', {
    sessionId,
    operations: [
      {
        op: 'update',
        cellId: initialCells[1].cellId,
        source: 'import pandas as pd\ndf = pd.DataFrame({"x": [10, 20, 30]})\ndf.shape',
      },
      {
        op: 'insert',
        type: 'code',
        source: '# Найдите среднее по столбцу x\nmean_x = ...',
        lock: 'council',
      },
    ],
  })
  assert.ok(!editRes.isError, JSON.stringify(editRes))
  const createdCouncilId = (editRes.structuredContent?.createdCellIds as string[])[0]
  assert.ok(createdCouncilId)

  // Verify Council cell state & board inspection
  const councilBoard = await callTool(aliceToken, 'class_council_manage', {
    sessionId,
    cellId: createdCouncilId,
    action: 'inspect',
  })
  assert.ok(!councilBoard.isError)

  // 5. Alice writes & reads a CSV dataset in the room workspace
  const writeFileRes = await callTool(aliceToken, 'class_files_manage', {
    sessionId,
    action: 'write',
    path: 'data/sales.csv',
    content: 'id,amount\n1,150\n2,320\n',
  })
  assert.ok(!writeFileRes.isError)

  const readFileRes = await callTool(aliceToken, 'class_files_manage', {
    sessionId,
    action: 'read',
    path: 'data/sales.csv',
  })
  assert.ok(!readFileRes.isError)
  assert.match(String(readFileRes.structuredContent?.content), /1,150/)

  // 6. Alice switches classroom rules to lecture mode and creates a version history checkpoint
  const rulesRes = await callTool(aliceToken, 'class_set_rules', {
    sessionId,
    preset: 'lecture',
  })
  assert.ok(!rulesRes.isError)

  const ckptRes = await callTool(aliceToken, 'class_history_manage', {
    sessionId,
    action: 'checkpoint',
    label: 'Before live practice',
  })
  assert.ok(!ckptRes.isError)

  // 7. Export `.ipynb` via tool and via MCP Resource URI
  const exported = await callTool(aliceToken, 'class_export_notebook', { sessionId })
  assert.ok(!exported.isError)
  const parsedNb = JSON.parse(String(exported.structuredContent?.ipynb)) as {
    cells: { source: string[] | string }[]
  }
  assert.equal(parsedNb.cells.length, 3)

  const resourceRes = await rpcCall(aliceToken, 'resources/read', {
    uri: `colloq://classes/${sessionId}/notebook`,
  })
  assert.equal(resourceRes.status, 200)
  assert.ok('result' in resourceRes.body)
})

test('End-to-end quizzes & live hall control + trainers + competitions + contests via MCP', async () => {
  const token = mintMcpToken(owner)

  // --- A. Quizzes & Live Hall Control ---
  const quizSaved = await callTool(token, 'quiz_save', {
    title: 'Блиц по Pandas',
    questions: [
      {
        kind: 'single',
        prompt: 'Какой атрибут возвращает кортеж (строки, столбцы)?',
        options: ['df.shape', 'df.size()', 'df.dim', 'df.count'],
        correctIndex: 0,
        code: 'df = pd.DataFrame({"a": [1, 2]})',
        timeLimit: 15,
      },
      {
        kind: 'truefalse',
        prompt: 'Метод df.head() по умолчанию возвращает 5 строк.',
        truth: true,
        timeLimit: 10,
      },
    ],
  })
  assert.ok(!quizSaved.isError, JSON.stringify(quizSaved))
  const quizId = String(quizSaved.structuredContent?.id)

  const lobby = await callTool(token, 'quiz_live_control', {
    action: 'open_lobby',
    quizId,
  })
  assert.ok(!lobby.isError, JSON.stringify(lobby))
  const runId = String(lobby.structuredContent?.runId)
  const pin = String(lobby.structuredContent?.pin)
  assert.match(pin, /^\d{6}$/)

  const q1 = await callTool(token, 'quiz_live_control', { action: 'start', runId })
  assert.ok(!q1.isError)
  assert.equal((q1.structuredContent?.live as { phase: string }).phase, 'open')

  const revealed = await callTool(token, 'quiz_live_control', { action: 'reveal', runId })
  assert.ok(!revealed.isError)
  assert.equal((revealed.structuredContent?.live as { phase: string }).phase, 'reveal')

  const ended = await callTool(token, 'quiz_live_control', { action: 'end', runId })
  assert.ok(!ended.isError, JSON.stringify(ended))
  assert.equal((ended.structuredContent?.live as { phase: string }).phase, 'final')

  const quizCsv = await callTool(token, 'quiz_results', { runId, format: 'csv' })
  assert.ok(!quizCsv.isError)
  assert.ok(typeof quizCsv.structuredContent?.content === 'string')

  const quizXlsx = await callTool(token, 'quiz_results', { runId, format: 'xlsx' })
  assert.ok(!quizXlsx.isError)
  assert.ok(String(quizXlsx.structuredContent?.contentBase64).length > 40)

  // --- B. Trainers & Post-Class Tests ---
  const trainerCreated = await callTool(token, 'trainer_create', {
    title: 'Проверка после занятия · Pandas',
    slug: 'pandas-post-check-mcp',
    preset: 'post_class',
  })
  assert.ok(!trainerCreated.isError, JSON.stringify(trainerCreated))
  const trainerId = String((trainerCreated.structuredContent?.trainer as { id: string }).id)

  const trainerItems = await callTool(token, 'trainer_item_save', {
    trainerId,
    action: 'add',
    items: [
      {
        kind: 'single',
        title: 'Индексация по метке',
        prompt: 'Что выбирает строки по метке индекса?',
        points: 100,
        options: [
          { id: 'a', text: 'df.loc' },
          { id: 'b', text: 'df.iloc' },
        ],
        correct: ['a'],
      },
      {
        kind: 'expr',
        title: 'Число строк DataFrame',
        prompt: 'Напишите выражение, возвращающее количество строк `df`.',
        points: 100,
        setupCode: 'import pandas as pd\ndf = pd.DataFrame({"a": [10, 20, 30]})',
        starterCode: 'len(df)',
        referenceCode: 'len(df)',
        visibleTests: [{ label: '3 rows', setup: '' }],
      },
    ],
  })
  assert.ok(!trainerItems.isError, JSON.stringify(trainerItems))

  const exportedSpec = await callTool(token, 'trainer_export', {
    trainerId,
    format: 'json',
  })
  assert.ok(!exportedSpec.isError)
  assert.match(String(exportedSpec.structuredContent?.content), /Индексация по метке/)

  // --- C. Competitions (File Submission Mode) ---
  const compSaved = await callTool(token, 'competition_save', {
    title: 'Прогноз спроса (файлами)',
    slug: 'demand-file-mcp',
    patch: {
      submissionKind: 'file',
      answerFile: 'predictions.csv',
      blurb: 'Отправьте готовый CSV с прогнозами',
      publicPercent: 50,
    },
    metricPreset: 'MAE',
    metricColumns: { idColumn: 'id', targetColumn: 'y' },
  })
  assert.ok(!compSaved.isError, JSON.stringify(compSaved))
  const competitionId = String((compSaved.structuredContent?.competition as { id: string }).id)

  const upOpen = await callTool(token, 'competition_upload_asset', {
    competitionId,
    kind: 'open_data',
    fileName: 'sample_predictions.csv',
    content: 'id,y\n1,10\n2,20\n3,30\n4,40\n',
  })
  assert.ok(!upOpen.isError, JSON.stringify(upOpen))

  const upSol = await callTool(token, 'competition_upload_asset', {
    competitionId,
    kind: 'solution',
    fileName: 'solution.csv',
    content: 'id,y\n1,12\n2,18\n3,33\n4,39\n',
  })
  assert.ok(!upSol.isError, JSON.stringify(upSol))

  const upBase = await callTool(token, 'competition_upload_asset', {
    competitionId,
    kind: 'baseline',
    fileName: 'predictions.csv',
    content: 'id,y\n1,10\n2,20\n3,30\n4,40\n',
  })
  assert.ok(!upBase.isError, JSON.stringify(upBase))

  const compZip = await callTool(token, 'competition_leaderboard_export', {
    competitionId,
    format: 'materials_zip',
  })
  assert.ok(!compZip.isError)
  const zipBuf = Buffer.from(String(compZip.structuredContent?.contentBase64), 'base64')
  assert.equal(zipBuf.subarray(0, 2).toString('utf8'), 'PK')

  // --- D. Algorithmic Contests ---
  const contestSaved = await callTool(token, 'contest_save', {
    title: 'Алгоритмический контест 1',
    slug: 'algo-mcp-1',
    patch: { rules: 'icpc' },
  })
  assert.ok(!contestSaved.isError, JSON.stringify(contestSaved))
  const contestId = String((contestSaved.structuredContent?.contest as { id: string }).id)

  const probSaved = await callTool(token, 'contest_problem_save', {
    contestId,
    problem: {
      title: 'Сумма двух чисел',
      statement: 'Даны два целых числа A и B. Выведите A + B.',
      timeLimitMs: 1000,
      memoryMb: 256,
    },
    tests: [
      { input: '2 3\n', answer: '5\n', sample: true },
      { input: '100 -42\n', answer: '58\n', sample: false },
    ],
  })
  assert.ok(!probSaved.isError, JSON.stringify(probSaved))

  const standingsCsv = await callTool(token, 'contest_standings', {
    contestId,
    format: 'csv',
  })
  assert.ok(!standingsCsv.isError)
  assert.equal(standingsCsv.structuredContent?.format, 'csv')
})

test('Local `colloq mcp` stdio server bridges localPath uploads and saveToPath exports directly on disk', async () => {
  const token = mintMcpToken(owner)
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'colloq-mcp-stdio-'))

  try {
    // Prepare a real local .ipynb file and a local .csv dataset on disk
    const localNotebookPath = path.join(tmpDir, 'Pandas_Local_Workshop.ipynb')
    fs.writeFileSync(
      localNotebookPath,
      JSON.stringify({
        nbformat: 4,
        nbformat_minor: 5,
        metadata: {},
        cells: [
          { cell_type: 'markdown', metadata: {}, source: ['# Local Notebook via colloq mcp'] },
          { cell_type: 'code', metadata: {}, outputs: [], execution_count: null, source: ['x = 42\nprint(x)'] },
        ],
      }),
      'utf8',
    )

    const localCsvPath = path.join(tmpDir, 'students.csv')
    fs.writeFileSync(localCsvPath, 'name,score\nIra,98\nMax,91\n', 'utf8')

    // Spawn `cli/src/mcp.ts` speaking JSON-RPC over stdin/stdout
    const child = spawn(
      process.execPath,
      ['--import', 'tsx', 'cli/src/mcp.ts', '--url', baseUrl, '--key', token],
      {
        cwd: path.resolve(import.meta.dirname, '..'),
        stdio: ['pipe', 'pipe', 'pipe'],
      },
    )

    const pending = new Map<number, (msg: JsonRpcResponse) => void>()
    let stdoutBuf = ''
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (chunk: string) => {
      stdoutBuf += chunk
      let nl = stdoutBuf.indexOf('\n')
      while (nl >= 0) {
        const line = stdoutBuf.slice(0, nl).trim()
        stdoutBuf = stdoutBuf.slice(nl + 1)
        if (line) {
          const parsed = JSON.parse(line) as JsonRpcResponse
          if (typeof parsed.id === 'number') {
            pending.get(parsed.id)?.(parsed)
            pending.delete(parsed.id)
          }
        }
        nl = stdoutBuf.indexOf('\n')
      }
    })

    let nextId = 1
    const sendStdio = (method: string, params?: Record<string, unknown>) =>
      new Promise<JsonRpcResponse>((resolve, reject) => {
        const id = nextId++
        const timer = setTimeout(() => reject(new Error(`Timeout waiting for stdio RPC ${method}`)), 10_000)
        pending.set(id, (msg) => {
          clearTimeout(timer)
          resolve(msg)
        })
        child.stdin.write(
          JSON.stringify({ jsonrpc: '2.0', id, method, ...(params ? { params } : {}) }) + '\n',
        )
      })

    // 1. initialize over stdio
    const init = await sendStdio('initialize', { protocolVersion: '2025-03-26' })
    assert.ok('result' in init)

    // 2. tools/list over stdio includes augmented `localPath` and `saveToPath` schemas
    const listed = await sendStdio('tools/list')
    assert.ok('result' in listed)
    const tools = (listed.result as { tools: { name: string; inputSchema: { properties: Record<string, unknown> } }[] }).tools
    const createClassDef = tools.find((t) => t.name === 'class_create')
    const exportNbDef = tools.find((t) => t.name === 'class_export_notebook')
    assert.ok(createClassDef?.inputSchema.properties.localPath, 'class_create should expose localPath in stdio mode')
    assert.ok(exportNbDef?.inputSchema.properties.saveToPath, 'class_export_notebook should expose saveToPath in stdio mode')

    // 3. Create a class directly from `localPath` on disk (auto-derives name from filename)
    const createdClass = await sendStdio('tools/call', {
      name: 'class_create',
      arguments: { localPath: localNotebookPath },
    })
    assert.ok('result' in createdClass)
    const createdRes = createdClass.result as McpToolResult
    assert.ok(!createdRes.isError, JSON.stringify(createdRes))
    const sessionId = String(createdRes.structuredContent?.id)
    assert.ok(sessionId)

    // 4. Upload local CSV into room workspace via `localPath`, then download to disk via `saveToPath`
    const uploadedCsv = await sendStdio('tools/call', {
      name: 'class_files_manage',
      arguments: {
        sessionId,
        action: 'write',
        localPath: localCsvPath,
      },
    })
    assert.ok('result' in uploadedCsv)
    assert.ok(!(uploadedCsv.result as McpToolResult).isError)

    const savedCsvPath = path.join(tmpDir, 'downloaded', 'students_copy.csv')
    const downloadedCsv = await sendStdio('tools/call', {
      name: 'class_files_manage',
      arguments: {
        sessionId,
        action: 'read',
        path: 'students.csv',
        saveToPath: savedCsvPath,
      },
    })
    assert.ok('result' in downloadedCsv)
    assert.equal(fs.readFileSync(savedCsvPath, 'utf8'), 'name,score\nIra,98\nMax,91\n')

    // 5. Export live class notebook directly to disk via `saveToPath` (no `ipynb` blob in LLM context!)
    const exportedNbPath = path.join(tmpDir, 'exports', 'lesson_out.ipynb')
    const exportedNb = await sendStdio('tools/call', {
      name: 'class_export_notebook',
      arguments: {
        sessionId,
        saveToPath: exportedNbPath,
      },
    })
    assert.ok('result' in exportedNb)
    const exportPayload = (exportedNb.result as McpToolResult).structuredContent!
    assert.equal(exportPayload.savedTo, exportedNbPath)
    assert.equal(exportPayload.ipynb, undefined, 'Large ipynb string should be omitted when saved to disk')
    const diskNb = JSON.parse(fs.readFileSync(exportedNbPath, 'utf8')) as { cells: unknown[] }
    assert.equal(diskNb.cells.length, 2)

    child.stdin.end()
    await new Promise<void>((resolve) => child.once('close', () => resolve()))
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
})
