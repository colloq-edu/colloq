/**
 * Model Context Protocol (MCP) JSON-RPC 2.0 wire types and shared teacher
 * connection config (`GET /api/admin/mcp/config`).
 *
 * Pure TypeScript with zero external dependencies so both `@colloq/server`
 * (`/api/mcp` Streamable HTTP) and `@colloq/cli` (`colloq mcp` stdio) share
 * one contract without adding external packages to the pip wheel.
 */

export const MCP_LATEST_PROTOCOL_VERSION = '2025-03-26'
export const MCP_SUPPORTED_PROTOCOL_VERSIONS = ['2025-03-26', '2024-11-05'] as const

export function negotiateMcpProtocolVersion(requested: unknown): string {
  if (typeof requested === 'string' && (MCP_SUPPORTED_PROTOCOL_VERSIONS as readonly string[]).includes(requested)) {
    return requested
  }
  return MCP_LATEST_PROTOCOL_VERSION
}

export type JsonRpcId = string | number | null

export interface JsonRpcRequest {
  jsonrpc: '2.0'
  id?: JsonRpcId
  method: string
  params?: Record<string, unknown>
}

export interface JsonRpcSuccess {
  jsonrpc: '2.0'
  id: JsonRpcId
  result: unknown
}

export interface JsonRpcErrorObject {
  code: number
  message: string
  data?: unknown
}

export interface JsonRpcFailure {
  jsonrpc: '2.0'
  id: JsonRpcId
  error: JsonRpcErrorObject
}

export type JsonRpcResponse = JsonRpcSuccess | JsonRpcFailure

export const JSON_RPC_ERRORS = {
  PARSE_ERROR: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL_ERROR: -32603,
} as const

export interface McpJsonSchema {
  type: 'object'
  properties?: Record<string, unknown>
  required?: string[]
  additionalProperties?: boolean
  description?: string
}

export interface McpToolAnnotations {
  title?: string
  readOnlyHint?: boolean
  destructiveHint?: boolean
  idempotentHint?: boolean
  openWorldHint?: boolean
}

export interface McpToolDefinition {
  name: string
  description: string
  inputSchema: McpJsonSchema
  annotations?: McpToolAnnotations
}

export type McpContentBlock =
  | { type: 'text'; text: string }
  | {
      type: 'resource'
      resource: {
        uri: string
        mimeType?: string
        text?: string
        blob?: string
      }
    }

export interface McpToolResult {
  content: McpContentBlock[]
  structuredContent?: Record<string, unknown>
  isError?: boolean
}

export interface McpResourceDefinition {
  uri: string
  name: string
  description: string
  mimeType?: string
}

export interface McpResourceTemplate {
  uriTemplate: string
  name: string
  description: string
  mimeType?: string
}

export interface McpResourceContents {
  uri: string
  mimeType?: string
  text?: string
  blob?: string
}

export interface McpPromptArgument {
  name: string
  description: string
  required?: boolean
}

export interface McpPromptDefinition {
  name: string
  description: string
  arguments?: McpPromptArgument[]
}

export interface McpPromptMessage {
  role: 'user' | 'assistant'
  content: { type: 'text'; text: string }
}

export interface McpPromptResult {
  description?: string
  messages: McpPromptMessage[]
}

/** Response returned by `GET /api/admin/mcp/config` for the signed-in teacher. */
export interface AdminMcpConfigResponse {
  endpointUrl: string
  serverUrl: string
  token: string
  maskedToken: string
  loopback: boolean
  teacher: {
    id: string
    name: string
    email: string
    role: 'owner' | 'teacher'
  }
}
