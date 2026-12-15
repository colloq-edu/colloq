/**
 * JSON-RPC 2.0 Model Context Protocol (MCP) dispatcher for `@colloq/server`.
 *
 * Implements protocol versions `2025-03-26` and `2024-11-05` with zero external
 * runtime dependencies.
 */
import {
  JSON_RPC_ERRORS,
  negotiateMcpProtocolVersion,
  type JsonRpcFailure,
  type JsonRpcId,
  type JsonRpcRequest,
  type JsonRpcResponse,
  type JsonRpcSuccess,
} from '@shared/mcp'
import { COLLOQ_VERSION } from '../version.js'
import {
  McpToolError,
  errToolResult,
  type McpExecutionContext,
  type RegisteredMcpTool,
} from './helpers.js'
import { CORE_MCP_TOOLS } from './tools-core.js'
import { ASSESSMENT_MCP_TOOLS } from './tools-assessments.js'
import {
  MCP_PROMPTS,
  MCP_RESOURCES,
  MCP_RESOURCE_TEMPLATES,
  getMcpPrompt,
  readMcpResource,
} from './resources-and-prompts.js'

export const ALL_MCP_TOOLS: readonly RegisteredMcpTool[] = [
  ...CORE_MCP_TOOLS,
  ...ASSESSMENT_MCP_TOOLS,
]

const TOOL_MAP = new Map<string, RegisteredMcpTool>(
  ALL_MCP_TOOLS.map((tool) => [tool.definition.name, tool]),
)

function rpcOk(id: JsonRpcId, result: unknown): JsonRpcSuccess {
  return { jsonrpc: '2.0', id, result }
}

function rpcErr(id: JsonRpcId, code: number, message: string, data?: unknown): JsonRpcFailure {
  return {
    jsonrpc: '2.0',
    id,
    error: {
      code,
      message,
      ...(data !== undefined ? { data } : {}),
    },
  }
}

export async function dispatchMcpMessage(
  raw: unknown,
  ctx: McpExecutionContext,
): Promise<JsonRpcResponse | null> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return rpcErr(null, JSON_RPC_ERRORS.INVALID_REQUEST, 'Invalid JSON-RPC 2.0 request object')
  }

  const msg = raw as Partial<JsonRpcRequest>
  const isNotification = msg.id === undefined
  const id: JsonRpcId = msg.id ?? null

  if (msg.jsonrpc !== '2.0' || typeof msg.method !== 'string' || !msg.method.trim()) {
    return rpcErr(id, JSON_RPC_ERRORS.INVALID_REQUEST, 'Missing jsonrpc="2.0" or method')
  }

  const method = msg.method
  const params =
    msg.params && typeof msg.params === 'object' && !Array.isArray(msg.params)
      ? (msg.params as Record<string, unknown>)
      : {}

  // Notifications never receive a JSON-RPC response object
  if (isNotification || method.startsWith('notifications/')) {
    return null
  }

  try {
    switch (method) {
      case 'initialize': {
        const protocolVersion = negotiateMcpProtocolVersion(params.protocolVersion)
        return rpcOk(id, {
          protocolVersion,
          capabilities: {
            tools: { listChanged: false },
            resources: { subscribe: false, listChanged: false },
            prompts: { listChanged: false },
          },
          serverInfo: {
            name: 'colloq-mcp',
            version: COLLOQ_VERSION,
          },
          instructions:
            'Colloq MCP server for teachers. Manage courses, live collaborative notebook classes, room Python kernels, Council student exercises, live quizzes, Trainers & Post-Class Tests, ML/file competitions, and algorithmic contests.',
        })
      }

      case 'ping':
        return rpcOk(id, {})

      case 'tools/list':
        return rpcOk(id, {
          tools: ALL_MCP_TOOLS.map((t) => t.definition),
        })

      case 'tools/call': {
        const toolName = typeof params.name === 'string' ? params.name.trim() : ''
        if (!toolName) {
          return rpcErr(id, JSON_RPC_ERRORS.INVALID_PARAMS, 'Missing tool "name" in tools/call')
        }
        const tool = TOOL_MAP.get(toolName)
        if (!tool) {
          return rpcErr(id, JSON_RPC_ERRORS.INVALID_PARAMS, `Unknown tool "${toolName}"`)
        }
        const rawArgs =
          params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments)
            ? (params.arguments as Record<string, unknown>)
            : {}
        try {
          const result = await tool.handler(rawArgs, ctx)
          return rpcOk(id, result)
        } catch (err) {
          return rpcOk(id, errToolResult(err))
        }
      }

      case 'resources/list':
        return rpcOk(id, {
          resources: MCP_RESOURCES,
        })

      case 'resources/templates/list':
        return rpcOk(id, {
          resourceTemplates: MCP_RESOURCE_TEMPLATES,
        })

      case 'resources/read': {
        const uri = typeof params.uri === 'string' ? params.uri.trim() : ''
        if (!uri) {
          return rpcErr(id, JSON_RPC_ERRORS.INVALID_PARAMS, 'Missing "uri" in resources/read')
        }
        const contents = await readMcpResource(uri, ctx)
        return rpcOk(id, { contents })
      }

      case 'prompts/list':
        return rpcOk(id, {
          prompts: MCP_PROMPTS,
        })

      case 'prompts/get': {
        const name = typeof params.name === 'string' ? params.name.trim() : ''
        if (!name) {
          return rpcErr(id, JSON_RPC_ERRORS.INVALID_PARAMS, 'Missing "name" in prompts/get')
        }
        const promptArgs: Record<string, string> = {}
        if (params.arguments && typeof params.arguments === 'object') {
          for (const [k, v] of Object.entries(params.arguments as Record<string, unknown>)) {
            if (v !== undefined && v !== null) promptArgs[k] = String(v)
          }
        }
        const prompt = getMcpPrompt(name, promptArgs)
        return rpcOk(id, prompt)
      }

      case 'logging/setLevel':
        return rpcOk(id, {})

      default:
        return rpcErr(id, JSON_RPC_ERRORS.METHOD_NOT_FOUND, `Method not found: ${method}`)
    }
  } catch (err) {
    if (err instanceof McpToolError) {
      return rpcErr(
        id,
        err.status === 404 || err.status === 400
          ? JSON_RPC_ERRORS.INVALID_PARAMS
          : JSON_RPC_ERRORS.INTERNAL_ERROR,
        err.message,
        err.detail,
      )
    }
    const message = err instanceof Error ? err.message : String(err)
    return rpcErr(id, JSON_RPC_ERRORS.INTERNAL_ERROR, message)
  }
}

export async function dispatchMcpPayload(
  payload: unknown,
  ctx: McpExecutionContext,
): Promise<JsonRpcResponse | JsonRpcResponse[] | null> {
  if (Array.isArray(payload)) {
    if (payload.length === 0) {
      return rpcErr(null, JSON_RPC_ERRORS.INVALID_REQUEST, 'Empty JSON-RPC batch')
    }
    const responses = (
      await Promise.all(payload.map((entry) => dispatchMcpMessage(entry, ctx)))
    ).filter((r): r is JsonRpcResponse => r !== null)
    return responses.length > 0 ? responses : null
  }
  return dispatchMcpMessage(payload, ctx)
}
