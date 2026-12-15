/**
 * Local stdio Model Context Protocol (MCP) server for Colloq (`colloq mcp`).
 *
 * Bridges any MCP host (Claude Desktop, Claude Code, Cursor, VS Code,
 * Antigravity) to a local `colloq start` instance or a remote Colloq server
 * over `/api/mcp`, and adds direct local filesystem streaming (`localPath`
 * for uploading notebooks, datasets, trainers, and archives; `saveToPath` for
 * saving exported `.ipynb`, `.csv`, `.xlsx`, `.zip`, and `.json` files straight
 * to disk without flooding the model context window).
 *
 * Zero external npm dependencies so `cli/mcp.mjs` runs inside the universal
 * pip wheel with plain Node.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { parseArgs } from 'node:util'
import {
  JSON_RPC_ERRORS,
  MCP_LATEST_PROTOCOL_VERSION,
  negotiateMcpProtocolVersion,
  type JsonRpcId,
  type JsonRpcRequest,
  type JsonRpcResponse,
  type McpToolDefinition,
  type McpToolResult,
} from '../../shared/mcp.js'
import { SESSION_FILE, homeDir } from './launch-state.js'

interface ResolvedTarget {
  serverUrl: string
  credential: string | null
  source: string
}

function expandTilde(filePath: string): string {
  if (filePath === '~') return os.homedir()
  if (filePath.startsWith('~/') || filePath.startsWith('~\\')) {
    return path.join(os.homedir(), filePath.slice(2))
  }
  return filePath
}

function resolveDiskPath(rawPath: string): string {
  return path.resolve(process.cwd(), expandTilde(rawPath.trim()))
}

function readEnvValue(envFile: string, key: string): string | null {
  let content: string
  try {
    content = fs.readFileSync(envFile, 'utf8')
  } catch {
    return null
  }
  let found: string | null = null
  for (const rawLine of content.split(/\r?\n/)) {
    const trimmed = rawLine.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq <= 0) continue
    const k = trimmed.slice(0, eq).trim()
    if (k !== key) continue
    let val = trimmed.slice(eq + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    found = val
  }
  return found
}

function readRunningLocalUrl(home: string): string | null {
  try {
    const raw = fs.readFileSync(path.join(home, SESSION_FILE), 'utf8')
    const parsed = JSON.parse(raw) as { url?: unknown; pid?: unknown }
    if (typeof parsed.url !== 'string' || !parsed.url.trim()) return null
    if (typeof parsed.pid === 'number' && parsed.pid > 1) {
      try {
        process.kill(parsed.pid, 0)
      } catch {
        return null
      }
    }
    return parsed.url.replace(/\/+$/, '')
  } catch {
    return null
  }
}

function isLoopbackTarget(urlStr: string): boolean {
  try {
    const u = new URL(urlStr)
    return ['127.0.0.1', 'localhost', '[::1]', '0.0.0.0'].includes(u.hostname.toLowerCase())
  } catch {
    return false
  }
}

function readLocalSetupToken(home: string, envFile: string): string | null {
  const configuredDataDir = process.env.DATA_DIR?.trim() || readEnvValue(envFile, 'DATA_DIR')
  const dataDir = configuredDataDir
    ? path.resolve(home, expandTilde(configuredDataDir))
    : path.join(home, 'data')
  try {
    const token = fs.readFileSync(path.join(dataDir, 'setup-token'), 'utf8').trim()
    return token || null
  } catch {
    return null
  }
}

export function resolveMcpTarget(flags: { url?: string; key?: string }): ResolvedTarget {
  const home = homeDir()
  const envFile = path.join(home, '.env')

  let serverUrl = ''
  let source = ''
  if (flags.url?.trim()) {
    serverUrl = flags.url.trim()
    source = '--url'
  } else if (process.env.COLLOQ_URL?.trim()) {
    serverUrl = process.env.COLLOQ_URL.trim()
    source = 'COLLOQ_URL'
  } else {
    const runningLocal = readRunningLocalUrl(home)
    if (runningLocal) {
      serverUrl = runningLocal
      source = 'local-session'
    } else {
      const envPublic = readEnvValue(envFile, 'PUBLIC_URL')?.trim()
      if (envPublic) {
        serverUrl = envPublic
        source = '.env PUBLIC_URL'
      } else {
        const port = process.env.PORT?.trim() || readEnvValue(envFile, 'PORT')?.trim() || '3000'
        serverUrl = `http://127.0.0.1:${port}`
        source = 'default loopback'
      }
    }
  }
  serverUrl = serverUrl.replace(/\/+$/, '')

  let credential: string | null = null
  if (flags.key?.trim()) {
    credential = flags.key.trim()
  } else if (process.env.COLLOQ_KEY?.trim()) {
    credential = process.env.COLLOQ_KEY.trim()
  } else if (process.env.COLLOQ_TOKEN?.trim()) {
    credential = process.env.COLLOQ_TOKEN.trim()
  } else if (isLoopbackTarget(serverUrl) || source === 'local-session' || source === '.env PUBLIC_URL') {
    credential = readLocalSetupToken(home, envFile)
  }

  return { serverUrl, credential, source }
}

/* ------------------------------------ Local filesystem tool augmentation */

const LOCAL_INPUT_AUGMENTATIONS: Record<string, Record<string, unknown>> = {
  class_create: {
    localPath: {
      type: 'string',
      description:
        'Local `.ipynb` notebook path on this computer to seed the class notebook (automatically fills `notebookJson` and defaults `name` from the file name).',
    },
  },
  class_notebook_edit: {
    localPath: {
      type: 'string',
      description:
        'Optional local `.ipynb` file path on this computer to use as `ipynbJson` for a `replace_all` operation.',
    },
  },
  class_files_manage: {
    localPath: {
      type: 'string',
      description:
        'For `action: "write"`: local file path on this computer to upload into the room workspace (supports both text and binary files of any format).',
    },
    saveToPath: {
      type: 'string',
      description:
        'For `action: "read"`: local destination file path on this computer where the room file will be saved directly.',
    },
  },
  trainer_create: {
    localPath: {
      type: 'string',
      description:
        'Local `.ipynb` or `.trainer.json` file path on this computer to import directly as a Trainer or Post-Class Test.',
    },
  },
  competition_upload_asset: {
    localPath: {
      type: 'string',
      description:
        'Local file path on this computer (`train.csv`, `test.csv`, `solution.csv`, `baseline.ipynb`, `.json`, `.zip`) to upload directly.',
    },
  },
  contest_problem_save: {
    localZipPath: {
      type: 'string',
      description:
        'Local `.zip` archive path on this computer (uploaded as a full problem archive when creating without `problem`, or as a test cases archive otherwise).',
    },
  },
}

const SAVE_TO_PATH_TOOLS = new Set<string>([
  'class_export_notebook',
  'quiz_results',
  'trainer_export',
  'competition_submissions',
  'competition_leaderboard_export',
  'contest_standings',
])

function augmentToolDefinitions(tools: McpToolDefinition[]): McpToolDefinition[] {
  return tools.map((tool) => {
    const extraInput = LOCAL_INPUT_AUGMENTATIONS[tool.name]
    const hasSave = SAVE_TO_PATH_TOOLS.has(tool.name)
    if (!extraInput && !hasSave) return tool
    const nextProps: Record<string, unknown> = {
      ...(tool.inputSchema.properties ?? {}),
      ...(extraInput ?? {}),
      ...(hasSave
        ? {
            saveToPath: {
              type: 'string',
              description:
                'Optional local file path on this computer where the exported file (`.ipynb`, `.csv`, `.xlsx`, `.zip`, `.json`) will be written directly to disk.',
            },
          }
        : {}),
    }
    return {
      ...tool,
      inputSchema: {
        ...tool.inputSchema,
        properties: nextProps,
      },
    }
  })
}

function prepareLocalToolArguments(
  toolName: string,
  rawArgs: Record<string, unknown>,
): { forwardArgs: Record<string, unknown>; saveToPath: string | null } {
  const args: Record<string, unknown> = { ...rawArgs }
  const saveToPath =
    typeof args.saveToPath === 'string' && args.saveToPath.trim()
      ? resolveDiskPath(args.saveToPath)
      : null
  delete args.saveToPath

  if (typeof args.localPath === 'string' && args.localPath.trim()) {
    const diskPath = resolveDiskPath(args.localPath)
    delete args.localPath
    if (!fs.existsSync(diskPath)) {
      throw new Error(`Local file not found: ${diskPath}`)
    }

    if (toolName === 'class_create') {
      args.notebookJson = fs.readFileSync(diskPath, 'utf8')
      if (typeof args.name !== 'string' || !args.name.trim()) {
        args.name = path.basename(diskPath, path.extname(diskPath))
      }
    } else if (toolName === 'class_notebook_edit') {
      const ipynbText = fs.readFileSync(diskPath, 'utf8')
      if (Array.isArray(args.operations)) {
        args.operations = args.operations.map((op) => {
          if (op && typeof op === 'object' && (op as { op?: string }).op === 'replace_all') {
            return { ...(op as Record<string, unknown>), ipynbJson: ipynbText }
          }
          return op
        })
      } else {
        args.operations = [{ op: 'replace_all', ipynbJson: ipynbText }]
      }
    } else if (toolName === 'class_files_manage') {
      const bytes = fs.readFileSync(diskPath)
      args.content = bytes.toString('base64')
      args.encoding = 'base64'
      if (typeof args.path !== 'string' || !args.path.trim()) {
        args.path = path.basename(diskPath)
      }
    } else if (toolName === 'trainer_create') {
      args.importContent = fs.readFileSync(diskPath, 'utf8')
      if (typeof args.importFormat !== 'string' || !args.importFormat.trim()) {
        args.importFormat = diskPath.toLowerCase().endsWith('.ipynb') ? 'ipynb' : 'json'
      }
      if (typeof args.title !== 'string' || !args.title.trim()) {
        args.title = path.basename(diskPath).replace(/\.(trainer\.json|ipynb|json)$/i, '')
      }
    } else if (toolName === 'competition_upload_asset') {
      const bytes = fs.readFileSync(diskPath)
      args.content = bytes.toString('base64')
      args.encoding = 'base64'
      if (typeof args.fileName !== 'string' || !args.fileName.trim()) {
        args.fileName = path.basename(diskPath)
      }
    }
  }

  if (
    toolName === 'contest_problem_save' &&
    typeof args.localZipPath === 'string' &&
    args.localZipPath.trim()
  ) {
    const zipPath = resolveDiskPath(args.localZipPath)
    delete args.localZipPath
    if (!fs.existsSync(zipPath)) {
      throw new Error(`Local archive not found: ${zipPath}`)
    }
    const b64 = fs.readFileSync(zipPath).toString('base64')
    const hasProblemTarget =
      (typeof args.problemId === 'string' && args.problemId.trim() !== '') ||
      (args.problem !== undefined && args.problem !== null)
    if (hasProblemTarget) {
      args.testsZipBase64 = b64
    } else {
      args.problemZipBase64 = b64
    }
  }

  return { forwardArgs: args, saveToPath }
}

function writeExportedToolOutput(saveToPath: string, result: McpToolResult): McpToolResult {
  if (result.isError) return result
  const data = (result.structuredContent ?? {}) as Record<string, unknown>
  let bytes: Buffer | null = null

  if (typeof data.ipynb === 'string') {
    bytes = Buffer.from(data.ipynb, 'utf8')
  } else if (typeof data.contentBase64 === 'string') {
    bytes = Buffer.from(data.contentBase64, 'base64')
  } else if (typeof data.content === 'string') {
    bytes =
      data.encoding === 'base64'
        ? Buffer.from(data.content, 'base64')
        : Buffer.from(data.content, 'utf8')
  } else {
    const firstText = result.content.find((c) => c.type === 'text')
    if (firstText && firstText.type === 'text') {
      bytes = Buffer.from(firstText.text, 'utf8')
    }
  }

  if (!bytes) return result

  fs.mkdirSync(path.dirname(saveToPath), { recursive: true })
  const tmp = `${saveToPath}.tmp-${process.pid}-${Date.now()}`
  fs.writeFileSync(tmp, bytes)
  fs.renameSync(tmp, saveToPath)

  const compactMeta: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(data)) {
    if (k === 'ipynb' || k === 'contentBase64' || k === 'content') continue
    compactMeta[k] = v
  }
  compactMeta.savedTo = saveToPath
  compactMeta.bytesWritten = bytes.length

  return {
    content: [{ type: 'text', text: JSON.stringify(compactMeta, null, 2) }],
    structuredContent: compactMeta,
  }
}

/* ------------------------------------------- Remote /api/mcp HTTP bridge */

async function forwardToServerMcp(
  flags: { url?: string; key?: string },
  rpcPayload: JsonRpcRequest,
): Promise<JsonRpcResponse | null> {
  // Re-resolve on every call so starting `colloq start` AFTER the IDE launched
  // picks up the fresh `.colloq/local-session.json` and `setup-token` automatically!
  const target = resolveMcpTarget(flags)
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    accept: 'application/json',
  }
  if (target.credential) {
    headers.authorization = `Bearer ${target.credential}`
  }

  let res: Response
  try {
    res = await fetch(`${target.serverUrl}/api/mcp`, {
      method: 'POST',
      headers,
      body: JSON.stringify(rpcPayload),
    })
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    return {
      jsonrpc: '2.0',
      id: rpcPayload.id ?? null,
      error: {
        code: JSON_RPC_ERRORS.INTERNAL_ERROR,
        message: `Could not reach Colloq server at ${target.serverUrl} (${detail}). Start a local session with "colloq start" or pass --url / COLLOQ_URL.`,
      },
    }
  }

  if (res.status === 202 || res.status === 204) return null
  const text = await res.text()
  try {
    return JSON.parse(text) as JsonRpcResponse
  } catch {
    return {
      jsonrpc: '2.0',
      id: rpcPayload.id ?? null,
      error: {
        code: JSON_RPC_ERRORS.INTERNAL_ERROR,
        message: `Unexpected HTTP ${res.status} from ${target.serverUrl}/api/mcp: ${text.slice(0, 240)}`,
      },
    }
  }
}

async function handleStdioMessage(
  raw: unknown,
  flags: { url?: string; key?: string },
): Promise<JsonRpcResponse | null> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      jsonrpc: '2.0',
      id: null,
      error: { code: JSON_RPC_ERRORS.INVALID_REQUEST, message: 'Invalid JSON-RPC request' },
    }
  }

  const req = raw as JsonRpcRequest
  const isNotification = req.id === undefined
  const id: JsonRpcId = req.id ?? null

  if (req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
    return {
      jsonrpc: '2.0',
      id,
      error: { code: JSON_RPC_ERRORS.INVALID_REQUEST, message: 'Invalid JSON-RPC 2.0 envelope' },
    }
  }

  if (isNotification || req.method.startsWith('notifications/')) {
    return null
  }

  // Handle `initialize` and `ping` locally if the server is not up yet so the
  // editor/IDE keeps the MCP connection alive even before `colloq start` runs.
  if (req.method === 'initialize') {
    const forwarded = await forwardToServerMcp(flags, req)
    if (forwarded && 'result' in forwarded) return forwarded
    const protocolVersion = negotiateMcpProtocolVersion(req.params?.protocolVersion)
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: protocolVersion || MCP_LATEST_PROTOCOL_VERSION,
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
          prompts: { listChanged: false },
        },
        serverInfo: {
          name: 'colloq-mcp',
          version: 'local-stdio',
        },
        instructions:
          'Colloq MCP stdio bridge. Supports local disk paths (`localPath`, `localZipPath`, `saveToPath`) in addition to all remote Colloq teaching tools.',
      },
    }
  }

  if (req.method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} }
  }

  if (req.method === 'tools/list') {
    const forwarded = await forwardToServerMcp(flags, req)
    if (forwarded && 'result' in forwarded && forwarded.result && typeof forwarded.result === 'object') {
      const resObj = forwarded.result as { tools?: McpToolDefinition[] }
      if (Array.isArray(resObj.tools)) {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            ...resObj,
            tools: augmentToolDefinitions(resObj.tools),
          },
        }
      }
    }
    return forwarded
  }

  if (req.method === 'tools/call') {
    const params = (req.params ?? {}) as Record<string, unknown>
    const toolName = typeof params.name === 'string' ? params.name.trim() : ''
    const rawArgs =
      params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments)
        ? (params.arguments as Record<string, unknown>)
        : {}

    let prepared: { forwardArgs: Record<string, unknown>; saveToPath: string | null }
    try {
      prepared = prepareLocalToolArguments(toolName, rawArgs)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: JSON.stringify({ error: msg }, null, 2) }],
          structuredContent: { error: msg },
        } satisfies McpToolResult,
      }
    }

    const forwarded = await forwardToServerMcp(flags, {
      jsonrpc: '2.0',
      id,
      method: 'tools/call',
      params: {
        ...params,
        name: toolName,
        arguments: prepared.forwardArgs,
      },
    })

    if (
      prepared.saveToPath &&
      forwarded &&
      'result' in forwarded &&
      forwarded.result &&
      typeof forwarded.result === 'object'
    ) {
      try {
        const savedResult = writeExportedToolOutput(
          prepared.saveToPath,
          forwarded.result as McpToolResult,
        )
        return { jsonrpc: '2.0', id, result: savedResult }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        return {
          jsonrpc: '2.0',
          id,
          result: {
            isError: true,
            content: [{ type: 'text', text: JSON.stringify({ error: `Failed writing saveToPath: ${msg}` }, null, 2) }],
            structuredContent: { error: `Failed writing saveToPath: ${msg}` },
          } satisfies McpToolResult,
        }
      }
    }

    return forwarded
  }

  return forwardToServerMcp(flags, req)
}

/* ----------------------------------------------------- Stdio framing loop */

function printClientConfig(flags: { url?: string; key?: string }): void {
  const target = resolveMcpTarget(flags)
  const env: Record<string, string> = {}
  if (flags.url?.trim()) env.COLLOQ_URL = target.serverUrl
  if (flags.key?.trim()) env.COLLOQ_KEY = flags.key.trim()

  const snippet = {
    mcpServers: {
      colloq: {
        command: 'colloq',
        args: ['mcp'],
        ...(Object.keys(env).length > 0 ? { env } : {}),
      },
    },
  }
  process.stdout.write(JSON.stringify(snippet, null, 2) + '\n')
}

export async function runStdioMcpServer(argv = process.argv.slice(2)): Promise<void> {
  const { values } = parseArgs({
    args: argv,
    options: {
      url: { type: 'string' },
      key: { type: 'string' },
      'print-config': { type: 'boolean', default: false },
    },
    strict: false,
  })

  const flags = {
    url: typeof values.url === 'string' ? values.url : undefined,
    key: typeof values.key === 'string' ? values.key : undefined,
  }

  if (values['print-config'] === true) {
    printClientConfig(flags)
    return
  }

  let useContentLengthFraming = false
  let buffer = Buffer.alloc(0)

  const writeResponse = (payload: JsonRpcResponse | JsonRpcResponse[]) => {
    const json = JSON.stringify(payload)
    if (useContentLengthFraming) {
      const byteLen = Buffer.byteLength(json, 'utf8')
      process.stdout.write(`Content-Length: ${byteLen}\r\n\r\n${json}`)
    } else {
      process.stdout.write(json + '\n')
    }
  }

  const dispatchParsed = async (parsed: unknown) => {
    if (Array.isArray(parsed)) {
      const replies = (
        await Promise.all(parsed.map((item) => handleStdioMessage(item, flags)))
      ).filter((r): r is JsonRpcResponse => r !== null)
      if (replies.length > 0) writeResponse(replies)
      return
    }
    const reply = await handleStdioMessage(parsed, flags)
    if (reply !== null) writeResponse(reply)
  }

  let processing = Promise.resolve()

  const enqueueRawJson = (rawText: string) => {
    const trimmed = rawText.trim()
    if (!trimmed) return
    processing = processing.then(async () => {
      let parsed: unknown
      try {
        parsed = JSON.parse(trimmed)
      } catch {
        writeResponse({
          jsonrpc: '2.0',
          id: null,
          error: { code: JSON_RPC_ERRORS.PARSE_ERROR, message: 'Invalid JSON on stdin' },
        })
        return
      }
      await dispatchParsed(parsed)
    })
  }

  const drainBuffer = () => {
    while (buffer.length > 0) {
      // Detect optional Content-Length header framing
      const preview = buffer.subarray(0, Math.min(buffer.length, 64)).toString('utf8')
      if (/^Content-Length:/i.test(preview)) {
        useContentLengthFraming = true
        const sepIdx = buffer.indexOf('\r\n\r\n')
        if (sepIdx < 0) return
        const headerText = buffer.subarray(0, sepIdx).toString('utf8')
        const match = /Content-Length:\s*(\d+)/i.exec(headerText)
        if (!match) {
          buffer = buffer.subarray(sepIdx + 4)
          continue
        }
        const bodyLen = Number(match[1])
        const totalLen = sepIdx + 4 + bodyLen
        if (buffer.length < totalLen) return
        const bodyText = buffer.subarray(sepIdx + 4, totalLen).toString('utf8')
        buffer = buffer.subarray(totalLen)
        enqueueRawJson(bodyText)
        continue
      }

      // Standard MCP newline-delimited JSON framing
      const nlIdx = buffer.indexOf(0x0a)
      if (nlIdx < 0) return
      const lineText = buffer.subarray(0, nlIdx).toString('utf8')
      buffer = buffer.subarray(nlIdx + 1)
      enqueueRawJson(lineText)
    }
  }

  process.stdin.on('data', (chunk: Buffer | string) => {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk
    buffer = Buffer.concat([buffer, buf])
    drainBuffer()
  })

  await new Promise<void>((resolve) => {
    process.stdin.on('end', () => {
      if (buffer.length > 0) {
        const trailing = buffer.toString('utf8').trim()
        buffer = Buffer.alloc(0)
        if (trailing) enqueueRawJson(trailing)
      }
      void processing.finally(() => resolve())
    })
  })
}

const invokedDirectly =
  typeof process.argv[1] === 'string' &&
  (process.argv[1].endsWith('/mcp.ts') ||
    process.argv[1].endsWith('\\mcp.ts') ||
    process.argv[1].endsWith('/mcp.mjs') ||
    process.argv[1].endsWith('\\mcp.mjs'))

if (invokedDirectly) {
  runStdioMcpServer().catch((err) => {
    process.stderr.write(
      `[colloq mcp] fatal error: ${err instanceof Error ? err.message : String(err)}\n`,
    )
    process.exit(1)
  })
}
