/**
 * Streamable HTTP MCP transport (`/api/mcp`) and teacher connection config
 * endpoint (`/api/admin/mcp/config`).
 *
 * Authentication on `/api/mcp`:
 * - Explicit `Authorization: Bearer <cmcp_token | linkKey | setupToken>` works
 *   from any MCP client (Claude Desktop, Cursor, VS Code, Antigravity, CLI,
 *   MCP Inspector) without relying on browser cookies.
 * - Cookie fallback (`colloq_staff`) is also supported for same-origin browser
 *   clients, guarded by `originAllowed`.
 */
import { Router, type Express, type Request, type Response } from 'express'
import { JSON_RPC_ERRORS, type AdminMcpConfigResponse } from '@shared/mcp'
import { config } from '../config.js'
import { currentStaff, originAllowed, requireStaff } from '../admin/auth.js'
import { forwardedHost } from '../net/inbound.js'
import { maskMcpToken, mintMcpToken, resolveMcpStaff } from '../mcp/auth.js'
import { dispatchMcpPayload } from '../mcp/server.js'

const LOOPBACK_HOST = /^(localhost|127\.\d{1,3}\.\d{1,3}\.\d{1,3}|\[::1\]|0\.0\.0\.0)$/i

function isLoopbackUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl)
    return LOOPBACK_HOST.test(u.hostname)
  } catch {
    return false
  }
}

function resolvePublicServerUrl(req: Request): string {
  const configured = config.publicUrl.replace(/\/+$/, '')
  if (configured && !isLoopbackUrl(configured)) return configured
  const fwdHost = forwardedHost(req)
  const host = fwdHost ?? req.get('host')
  if (host) {
    const proto = req.protocol || 'http'
    return `${proto}://${host}`.replace(/\/+$/, '')
  }
  return configured || `http://127.0.0.1:${config.port}`
}

function sendUnauthorizedMcp(res: Response, serverUrl: string): void {
  res.setHeader(
    'WWW-Authenticate',
    `Bearer realm="Colloq MCP", error="invalid_token", error_description="Obtain an MCP token from ${serverUrl}/admin (MCP button) or run colloq mcp locally"`,
  )
  res.status(401).json({
    jsonrpc: '2.0',
    id: null,
    error: {
      code: -32001,
      message:
        'Unauthorized: pass Authorization: Bearer <token> from the Colloq Admin Panel (MCP button) or run `colloq mcp` locally.',
    },
  })
}

/**
 * Streamable HTTP router for `/api/mcp`.
 * Placed ahead of the browser CSRF gate so Bearer-authenticated desktop/remote
 * MCP clients with arbitrary `Origin` headers are accepted while cookie-based
 * requests still pass through `originAllowed`.
 */
export function mcpTransportRoutes(appInstance: Express): Router {
  const router = Router()

  router.post('/api/mcp', async (req: Request, res: Response) => {
    const serverUrl = resolvePublicServerUrl(req)
    const hasBearer =
      typeof req.headers.authorization === 'string' &&
      /^Bearer\s+\S+/i.test(req.headers.authorization.trim())

    // If authenticating via browser cookie rather than Bearer token, enforce origin check
    if (!hasBearer && !originAllowed(req.get('origin'), req.get('host'), forwardedHost(req))) {
      res.status(403).json({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32003, message: 'Cross-origin cookie request blocked; use Authorization: Bearer <token>' },
      })
      return
    }

    const staff = hasBearer ? resolveMcpStaff(req) : currentStaff(req)
    if (!staff) {
      sendUnauthorizedMcp(res, serverUrl)
      return
    }

    res.setHeader('Cache-Control', 'no-store')

    if (req.body === undefined || req.body === null) {
      res.status(400).json({
        jsonrpc: '2.0',
        id: null,
        error: { code: JSON_RPC_ERRORS.PARSE_ERROR, message: 'Invalid or empty JSON-RPC payload' },
      })
      return
    }

    const reply = await dispatchMcpPayload(req.body, {
      app: appInstance,
      staff,
      publicUrl: serverUrl,
    })

    if (reply === null) {
      res.status(202).end()
      return
    }

    res.status(200).type('application/json').json(reply)
  })

  // Stateless JSON Streamable HTTP servers return 405 on GET SSE probes per MCP spec
  router.get('/api/mcp', (req: Request, res: Response) => {
    const serverUrl = resolvePublicServerUrl(req)
    const staff = resolveMcpStaff(req)
    if (!staff) {
      sendUnauthorizedMcp(res, serverUrl)
      return
    }
    res.setHeader('Allow', 'POST, DELETE')
    res.status(405).json({
      error: 'Colloq MCP uses stateless JSON responses over POST /api/mcp (no standalone GET SSE stream required).',
    })
  })

  router.delete('/api/mcp', (_req: Request, res: Response) => {
    res.status(204).end()
  })

  return router
}

/** Admin Panel endpoint returning ready-to-copy MCP credentials for the signed-in teacher. */
export function adminMcpRoutes(): Router {
  const router = Router()

  router.get('/api/admin/mcp/config', requireStaff, (req: Request, res: Response) => {
    const staff = currentStaff(req)!
    const serverUrl = resolvePublicServerUrl(req)
    const token = mintMcpToken(staff)
    const payload: AdminMcpConfigResponse = {
      endpointUrl: `${serverUrl}/api/mcp`,
      serverUrl,
      token,
      maskedToken: maskMcpToken(token),
      loopback: isLoopbackUrl(serverUrl),
      teacher: {
        id: staff.id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
      },
    }
    res.setHeader('Cache-Control', 'no-store')
    res.json(payload)
  })

  return router
}
