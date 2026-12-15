/**
 * Teacher authentication & internal Express loopback dispatch for Colloq MCP.
 *
 * Credentials accepted on `/api/mcp` (`Authorization: Bearer <credential>`):
 * 1. `cmcp_<body>.<sig>` — stateless HMAC-SHA256 token minted for a signed-in
 *    teacher (`GET /api/admin/mcp/config`). Uses `<bodyB64>.<linkKey>` under
 *    `config.sessionSecret`, so rotating the teacher's sign-in link or removing
 *    the teacher immediately revokes all previously copied MCP tokens with zero
 *    extra SQLite tables.
 * 2. `<linkKey>` or full personal sign-in URL `https://.../admin/k/<linkKey>` —
 *    resolves via `getTeacherByLinkKey`.
 * 3. `<setupToken>` or `https://.../admin/t/<setupToken>` — resolves
 *    `oldestOwner()` when `verifySetupToken` passes (enables zero-config local
 *    `colloq mcp` right beside `colloq start`).
 * 4. Standard `Cookie: colloq_staff=...` session (`currentStaff(req)`).
 */
import crypto from 'node:crypto'
import http from 'node:http'
import type { Express, Request } from 'express'
import { STAFF_COOKIE, SIGN_IN_PATH, type Teacher } from '@shared/admin'
import { config } from '../config.js'
import { signToken } from '../auth.js'
import {
  currentStaff,
  staffCookieValue,
  verifySetupToken,
} from '../admin/auth.js'
import {
  getTeacher,
  getTeacherByLinkKey,
  linkKeyOf,
  oldestOwner,
} from '../admin/store.js'

const MCP_TOKEN_PREFIX = 'cmcp_'

interface McpTokenPayload {
  v: 1
  tid: string
  iat: number
}

function signMcpBody(bodyB64: string, linkKey: string): string {
  return crypto
    .createHmac('sha256', config.sessionSecret)
    .update(`mcp:${bodyB64}.${linkKey}`)
    .digest('base64url')
}

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a, 'utf8')
  const y = Buffer.from(b, 'utf8')
  if (x.length !== y.length) return false
  return crypto.timingSafeEqual(x, y)
}

/** Mint a stateless revocable `cmcp_...` Bearer token for an authenticated teacher. */
export function mintMcpToken(teacher: Teacher, now = Date.now()): string {
  const payload: McpTokenPayload = { v: 1, tid: teacher.id, iat: now }
  const bodyB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = signMcpBody(bodyB64, linkKeyOf(teacher.id) ?? '')
  return `${MCP_TOKEN_PREFIX}${bodyB64}.${sig}`
}

export function maskMcpToken(token: string): string {
  if (token.length <= 16) return 'cmcp_••••••••'
  return `${token.slice(0, 10)}••••••••${token.slice(-6)}`
}

/** Extract a raw credential from `Bearer ...`, a `/admin/k/...` link, or `/admin/t/...` link. */
export function extractRawCredential(raw: string): { kind: 'cmcp' | 'key_or_setup'; value: string } | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (trimmed.startsWith(MCP_TOKEN_PREFIX)) {
    return { kind: 'cmcp', value: trimmed }
  }
  // Accept full sign-in URLs pasted directly from the teacher's clipboard
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const u = new URL(trimmed)
      if (u.pathname.startsWith(SIGN_IN_PATH)) {
        const k = decodeURIComponent(u.pathname.slice(SIGN_IN_PATH.length)).replace(/\/+$/, '')
        return k ? { kind: 'key_or_setup', value: k } : null
      }
      if (u.pathname.startsWith('/admin/t/')) {
        const t = decodeURIComponent(u.pathname.slice('/admin/t/'.length)).replace(/\/+$/, '')
        return t ? { kind: 'key_or_setup', value: t } : null
      }
    } catch {
      return null
    }
  }
  return { kind: 'key_or_setup', value: trimmed }
}

export function verifyMcpCredential(rawCredential: string): Teacher | null {
  const extracted = extractRawCredential(rawCredential)
  if (!extracted) return null

  if (extracted.kind === 'cmcp') {
    const rest = extracted.value.slice(MCP_TOKEN_PREFIX.length)
    const dot = rest.lastIndexOf('.')
    if (dot <= 0) return null
    const bodyB64 = rest.slice(0, dot)
    const sig = rest.slice(dot + 1)
    let parsed: McpTokenPayload
    try {
      parsed = JSON.parse(Buffer.from(bodyB64, 'base64url').toString('utf8')) as McpTokenPayload
    } catch {
      return null
    }
    if (parsed?.v !== 1 || typeof parsed.tid !== 'string' || typeof parsed.iat !== 'number') {
      return null
    }
    const teacher = getTeacher(parsed.tid)
    if (!teacher) return null
    const expected = signMcpBody(bodyB64, linkKeyOf(teacher.id) ?? '')
    if (!safeEqual(sig, expected)) return null
    return teacher
  }

  // Personal teacher link key
  const byKey = getTeacherByLinkKey(extracted.value)
  if (byKey) return byKey

  // Local / operator setup token -> founding owner
  if (verifySetupToken(extracted.value)) {
    return oldestOwner() ?? null
  }

  return null
}

/** Resolve the authenticated `Teacher` for an incoming `/api/mcp` HTTP request. */
export function resolveMcpStaff(req: Request): Teacher | null {
  const authHeader = req.headers.authorization
  if (typeof authHeader === 'string') {
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim())
    if (match?.[1]) {
      return verifyMcpCredential(match[1])
    }
  }
  return currentStaff(req)
}

export function staffCookieHeaderFor(teacher: Teacher): string {
  return `${STAFF_COOKIE}=${encodeURIComponent(staffCookieValue(teacher))}`
}

export function roomHostAuthHeaderFor(teacher: Teacher, sessionId: string): string {
  const jwt = signToken({
    sessionId,
    participantId: `staff:${teacher.id}`,
    role: 'host',
    staff: teacher.id,
  })
  return `Bearer ${jwt}`
}

/* ------------------------------------------- internal loopback app client */

let internalServer: http.Server | null = null
let internalBaseUrlPromise: Promise<string> | null = null

/**
 * Lazily starts an ephemeral loopback listener bound to `127.0.0.1:0` on the
 * Express `app` so in-process MCP tool calls can invoke existing REST routes
 * (JSON, CSV/XLSX/ZIP downloads, and multipart file uploads) with zero port
 * assumptions and 100% fidelity to route validation, teacher scoping, and audit logs.
 */
async function ensureInternalBaseUrl(appInstance: Express): Promise<string> {
  if (internalBaseUrlPromise) return internalBaseUrlPromise
  internalBaseUrlPromise = new Promise<string>((resolve, reject) => {
    const srv = http.createServer(appInstance)
    srv.unref()
    srv.once('error', (err) => {
      internalBaseUrlPromise = null
      reject(err)
    })
    srv.listen(0, '127.0.0.1', () => {
      internalServer = srv
      const addr = srv.address()
      const port = typeof addr === 'object' && addr ? addr.port : 0
      resolve(`http://127.0.0.1:${port}`)
    })
  })
  return internalBaseUrlPromise
}

export async function closeMcpInternalLoopback(): Promise<void> {
  const srv = internalServer
  internalServer = null
  internalBaseUrlPromise = null
  if (!srv) return
  await new Promise<void>((resolve) => srv.close(() => resolve()))
}

export interface InternalCallResult<T = unknown> {
  ok: boolean
  status: number
  data: T
  rawBytes?: Buffer
  contentType: string
  errorText?: string
}

export async function callAppJson<T = unknown>(
  appInstance: Express,
  teacher: Teacher,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  urlPath: string,
  opts: {
    body?: unknown
    rawBody?: Buffer
    contentType?: string
    roomSessionId?: string
    expectBinary?: boolean
  } = {},
): Promise<InternalCallResult<T>> {
  const base = await ensureInternalBaseUrl(appInstance)
  const headers: Record<string, string> = {
    cookie: staffCookieHeaderFor(teacher),
  }
  if (opts.roomSessionId) {
    headers.authorization = roomHostAuthHeaderFor(teacher, opts.roomSessionId)
  }
  let bodyPayload: string | Uint8Array | undefined
  if (opts.rawBody) {
    headers['content-type'] = opts.contentType ?? 'application/octet-stream'
    bodyPayload = new Uint8Array(opts.rawBody)
  } else if (opts.body !== undefined) {
    headers['content-type'] = 'application/json'
    bodyPayload = JSON.stringify(opts.body)
  }

  const res = await fetch(`${base}${urlPath}`, {
    method,
    headers,
    body: bodyPayload,
  })
  const contentType = res.headers.get('content-type') ?? ''

  if (opts.expectBinary) {
    const buf = Buffer.from(await res.arrayBuffer())
    if (!res.ok) {
      let errMsg = `HTTP ${res.status}`
      try {
        const parsed = JSON.parse(buf.toString('utf8')) as { error?: string }
        if (parsed?.error) errMsg = parsed.error
      } catch {}
      return { ok: false, status: res.status, data: null as T, rawBytes: buf, contentType, errorText: errMsg }
    }
    return { ok: true, status: res.status, data: null as T, rawBytes: buf, contentType }
  }

  if (res.status === 204) {
    return { ok: true, status: 204, data: ({ ok: true } as unknown) as T, contentType }
  }

  const text = await res.text()
  let parsed: unknown = null
  if (contentType.includes('application/json') || text.startsWith('{') || text.startsWith('[')) {
    try {
      parsed = JSON.parse(text)
    } catch {
      parsed = text
    }
  } else {
    parsed = text
  }

  if (!res.ok) {
    const errObj = parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null
    const errMsg =
      (typeof errObj?.error === 'string' && errObj.error) ||
      (typeof text === 'string' && text.trim()) ||
      `HTTP ${res.status}`
    return {
      ok: false,
      status: res.status,
      data: parsed as T,
      contentType,
      errorText: errMsg,
    }
  }

  return { ok: true, status: res.status, data: parsed as T, contentType }
}

export async function callAppMultipart<T = unknown>(
  appInstance: Express,
  teacher: Teacher,
  urlPath: string,
  files: { name: string; bytes: Buffer; mimeType?: string }[],
  fields: Record<string, string> = {},
  roomSessionId?: string,
): Promise<InternalCallResult<T>> {
  const base = await ensureInternalBaseUrl(appInstance)
  const form = new FormData()
  // Fields MUST precede files so streaming busboy parsers (e.g. files.ts `dir`, sealed `name`) read them first!
  for (const [k, v] of Object.entries(fields)) {
    form.append(k, v)
  }
  for (const f of files) {
    form.append(
      'file',
      new Blob([new Uint8Array(f.bytes)], { type: f.mimeType ?? 'application/octet-stream' }),
      f.name,
    )
  }
  const headers: Record<string, string> = {
    cookie: staffCookieHeaderFor(teacher),
  }
  if (roomSessionId) {
    headers.authorization = roomHostAuthHeaderFor(teacher, roomSessionId)
  }
  const res = await fetch(`${base}${urlPath}`, {
    method: 'POST',
    headers,
    body: form,
  })
  const contentType = res.headers.get('content-type') ?? ''
  const text = await res.text()
  let parsed: unknown = null
  try {
    parsed = JSON.parse(text)
  } catch {
    parsed = text
  }
  if (!res.ok) {
    const errObj = parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null
    const errMsg =
      (typeof errObj?.error === 'string' && errObj.error) ||
      (typeof text === 'string' && text.trim()) ||
      `HTTP ${res.status}`
    return { ok: false, status: res.status, data: parsed as T, contentType, errorText: errMsg }
  }
  return { ok: true, status: res.status, data: parsed as T, contentType }
}
