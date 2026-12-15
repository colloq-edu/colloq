/**
 * Shared execution context, tool response builders, quiz question normalizer,
 * and competition metric preset generators for Colloq MCP tools.
 */
import crypto from 'node:crypto'
import type { Express } from 'express'
import type { Teacher } from '@shared/admin'
import type { MetricDirection } from '@shared/competitions'
import {
  DEFAULT_SETTINGS as DEFAULT_QUIZ_SETTINGS,
  QUIZ_KINDS,
  type QuizCodeLanguage,
  type QuizMedia,
  type QuizOption,
  type QuizPointsMode,
  type QuizQuestion,
  type QuizQuestionKind,
  type QuizSettings,
} from '@shared/quizzes'
import type { McpToolDefinition, McpToolResult } from '@shared/mcp'
import { callAppJson, callAppMultipart } from './auth.js'
import { LiveRoomError } from './live-room.js'

export interface McpExecutionContext {
  app: Express
  staff: Teacher
  publicUrl: string
}

export interface RegisteredMcpTool {
  definition: McpToolDefinition
  handler: (args: Record<string, unknown>, ctx: McpExecutionContext) => Promise<McpToolResult>
}

export class McpToolError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    readonly detail?: unknown,
  ) {
    super(message)
  }
}

export function okToolResult(data: unknown, summary?: string): McpToolResult {
  const structured =
    data && typeof data === 'object' && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : { result: data }
  const text =
    summary !== undefined
      ? `${summary}\n\n${JSON.stringify(data, null, 2)}`
      : JSON.stringify(data, null, 2)
  return {
    content: [{ type: 'text', text }],
    structuredContent: structured,
  }
}

export function errToolResult(err: unknown): McpToolResult {
  if (err instanceof McpToolError) {
    const payload = {
      error: err.message,
      status: err.status,
      ...(err.detail !== undefined ? { detail: err.detail } : {}),
    }
    return {
      isError: true,
      content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
      structuredContent: payload,
    }
  }
  if (err instanceof LiveRoomError) {
    const payload = { error: err.message, status: err.status }
    return {
      isError: true,
      content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
      structuredContent: payload,
    }
  }
  const message = err instanceof Error ? err.message : String(err)
  return {
    isError: true,
    content: [{ type: 'text', text: JSON.stringify({ error: message }, null, 2) }],
    structuredContent: { error: message },
  }
}

export async function callJsonOrThrow<T = unknown>(
  ctx: McpExecutionContext,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  urlPath: string,
  opts: {
    body?: unknown
    rawBody?: Buffer
    contentType?: string
    roomSessionId?: string
    expectBinary?: boolean
  } = {},
): Promise<T> {
  const res = await callAppJson<T>(ctx.app, ctx.staff, method, urlPath, opts)
  if (!res.ok) {
    throw new McpToolError(res.errorText ?? `HTTP ${res.status}`, res.status, res.data)
  }
  return res.data
}

export async function callBinaryOrThrow(
  ctx: McpExecutionContext,
  method: 'GET' | 'POST',
  urlPath: string,
  opts: { roomSessionId?: string } = {},
): Promise<{ bytes: Buffer; contentType: string }> {
  const res = await callAppJson(ctx.app, ctx.staff, method, urlPath, {
    ...opts,
    expectBinary: true,
  })
  if (!res.ok || !res.rawBytes) {
    throw new McpToolError(res.errorText ?? `HTTP ${res.status}`, res.status)
  }
  return { bytes: res.rawBytes, contentType: res.contentType }
}

export async function callMultipartOrThrow<T = unknown>(
  ctx: McpExecutionContext,
  urlPath: string,
  files: { name: string; bytes: Buffer; mimeType?: string }[],
  fields: Record<string, string> = {},
  roomSessionId?: string,
): Promise<T> {
  const res = await callAppMultipart<T>(ctx.app, ctx.staff, urlPath, files, fields, roomSessionId)
  if (!res.ok) {
    throw new McpToolError(res.errorText ?? `HTTP ${res.status}`, res.status, res.data)
  }
  return res.data
}

export function strArg(args: Record<string, unknown>, key: string, required = false): string {
  const val = args[key]
  if (typeof val === 'string' && val.trim()) return val.trim()
  if (required) throw new McpToolError(`Missing required string argument "${key}"`, 400)
  return ''
}

export function optStr(args: Record<string, unknown>, key: string): string | undefined {
  const val = args[key]
  return typeof val === 'string' ? val : undefined
}

export function optNum(args: Record<string, unknown>, key: string): number | undefined {
  const val = args[key]
  return typeof val === 'number' && Number.isFinite(val) ? val : undefined
}

export function optBool(args: Record<string, unknown>, key: string): boolean | undefined {
  const val = args[key]
  return typeof val === 'boolean' ? val : undefined
}

/* ------------------------------------------- Quiz question normalization */

function shortId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(5).toString('hex')}`
}

/**
 * Accepts either full `QuizQuestion` objects or ergonomic LLM shorthand:
 * - `options`: `["df.shape", "df.size"]` OR `[{ id: "o1", text: "df.shape" }]`
 * - `correctIndex: 0` / `correctIndices: [0, 2]` / `correct: ["o1"]` / `correct: ["df.shape"]`
 * - `code: "..."` (optional `codeLanguage: "python"`) or `formula: "..."`
 */
export function normalizeQuizQuestion(raw: Record<string, unknown>, idx: number): QuizQuestion {
  const rawKind = String(raw.kind ?? 'single').trim()
  const kind: QuizQuestionKind = (QUIZ_KINDS as readonly string[]).includes(rawKind)
    ? (rawKind as QuizQuestionKind)
    : 'single'

  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : shortId(`q${idx + 1}`)
  const prompt = String(raw.prompt ?? raw.question ?? '').trim()
  if (!prompt) {
    throw new McpToolError(`Question #${idx + 1} is missing "prompt"`, 400)
  }

  let media: QuizMedia | null = null
  if (raw.media && typeof raw.media === 'object') {
    media = raw.media as QuizMedia
  } else if (typeof raw.code === 'string' && raw.code.trim()) {
    const langRaw = String(raw.codeLanguage ?? 'python')
    const language: QuizCodeLanguage =
      langRaw === 'sql' || langRaw === 'cpp' || langRaw === 'text' ? langRaw : 'python'
    media = { kind: 'code', language, text: raw.code }
  } else if (typeof raw.formula === 'string' && raw.formula.trim()) {
    media = { kind: 'formula', tex: raw.formula }
  }

  const rawOptions = Array.isArray(raw.options) ? raw.options : []
  const options: QuizOption[] = rawOptions.map((item, optIdx) => {
    if (typeof item === 'string') {
      return { id: `opt_${idx + 1}_${optIdx + 1}`, text: item.trim() }
    }
    if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>
      return {
        id:
          typeof obj.id === 'string' && obj.id.trim()
            ? obj.id.trim()
            : `opt_${idx + 1}_${optIdx + 1}`,
        text: String(obj.text ?? obj.label ?? '').trim(),
      }
    }
    return { id: `opt_${idx + 1}_${optIdx + 1}`, text: String(item) }
  })

  let correct: string[] = []
  if (kind === 'single' || kind === 'multiple') {
    if (typeof raw.correctIndex === 'number' && options[raw.correctIndex]) {
      correct = [options[raw.correctIndex].id]
    } else if (Array.isArray(raw.correctIndices)) {
      correct = raw.correctIndices
        .filter((i): i is number => typeof i === 'number' && Boolean(options[i]))
        .map((i) => options[i].id)
    } else if (Array.isArray(raw.correct)) {
      for (const c of raw.correct) {
        if (typeof c === 'number' && options[c]) {
          correct.push(options[c].id)
        } else if (typeof c === 'string') {
          const byId = options.find((o) => o.id === c)
          const byText = options.find((o) => o.text === c)
          if (byId) correct.push(byId.id)
          else if (byText) correct.push(byText.id)
        }
      }
    }
    if (correct.length === 0 && options.length > 0 && kind === 'single') {
      correct = [options[0].id]
    }
  }

  const truth = typeof raw.truth === 'boolean' ? raw.truth : true

  let numVal = { value: 0, tolerance: 0 }
  if (typeof raw.number === 'number' && Number.isFinite(raw.number)) {
    numVal = {
      value: raw.number,
      tolerance: typeof raw.tolerance === 'number' && Number.isFinite(raw.tolerance) ? Math.max(0, raw.tolerance) : 0,
    }
  } else if (raw.number && typeof raw.number === 'object') {
    const nObj = raw.number as Record<string, unknown>
    numVal = {
      value: typeof nObj.value === 'number' && Number.isFinite(nObj.value) ? nObj.value : 0,
      tolerance:
        typeof nObj.tolerance === 'number' && Number.isFinite(nObj.tolerance)
          ? Math.max(0, nObj.tolerance)
          : 0,
    }
  }

  const accepted = Array.isArray(raw.accepted)
    ? raw.accepted.map((a) => String(a).trim()).filter(Boolean)
    : typeof raw.answer === 'string' && raw.answer.trim()
      ? [raw.answer.trim()]
      : []

  const explanation = typeof raw.explanation === 'string' ? raw.explanation : ''
  const timeLimit =
    typeof raw.timeLimit === 'number' && Number.isFinite(raw.timeLimit)
      ? Math.max(5, Math.min(300, Math.round(raw.timeLimit)))
      : 20
  const reading =
    typeof raw.reading === 'number' && Number.isFinite(raw.reading)
      ? Math.max(0, Math.min(10, Math.round(raw.reading)))
      : 0
  const pointsRaw = String(raw.points ?? 'standard')
  const points: QuizPointsMode =
    pointsRaw === 'double' || pointsRaw === 'none' ? pointsRaw : 'standard'
  const speed = typeof raw.speed === 'boolean' ? raw.speed : true

  return {
    id,
    kind,
    prompt,
    media,
    options,
    correct,
    truth,
    number: numVal,
    accepted,
    explanation,
    timeLimit,
    reading,
    points,
    speed,
  }
}

export function normalizeQuizSettings(raw: unknown): QuizSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_QUIZ_SETTINGS }
  const obj = raw as Record<string, unknown>
  return {
    board: obj.board === 'end' ? 'end' : 'every',
    shuffle: obj.shuffle === true,
  }
}

/* ------------------------------------------- Competition metric presets */

function pyQuote(v: string): string {
  return `"${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
}

export interface GeneratedMetricPreset {
  name: string
  direction: MetricDirection
  code: string
}

export function buildCompetitionMetricPreset(
  presetRaw: string,
  opts: { idColumn?: string; targetColumn?: string } = {},
): GeneratedMetricPreset {
  const id = opts.idColumn?.trim() || 'id'
  const target = opts.targetColumn?.trim() || 'target'
  const normalized = presetRaw.trim().toUpperCase().replace(/[\s-]+/g, '_')

  if (normalized === 'FILE_TEMPLATE' || normalized === 'SCORE_FILES') {
    return {
      name: 'accuracy',
      direction: 'higher',
      code: [
        'import json',
        'from pathlib import Path',
        'from colloq_metric import ParticipantVisibleError, split_ids',
        '',
        'def score_files(solution: Path, submission: Path) -> dict[str, float]:',
        '    truth = json.loads(solution.read_text(encoding="utf-8"))',
        '    try:',
        '        preds = json.loads(submission.read_text(encoding="utf-8"))',
        '    except Exception as exc:',
        '        raise ParticipantVisibleError(f"Could not read JSON: {exc}")',
        '    if not isinstance(preds, dict):',
        '        raise ParticipantVisibleError("Expected a JSON object mapping id -> value.")',
        '    missing = set(truth) - set(preds)',
        '    if missing:',
        '        raise ParticipantVisibleError(f"Missing predictions for {len(missing)} ids.")',
        '    public_ids, private_ids = split_ids(sorted(truth))',
        '    def acc(keys: list[str]) -> float:',
        '        return sum(float(preds[k] == truth[k]) for k in keys) / len(keys)',
        '    return {"public": acc(public_ids), "private": acc(private_ids)}',
        '',
      ].join('\n'),
    }
  }

  const guard = [
    `    if list(submission.columns) != [${pyQuote(id)}, ${pyQuote(target)}]:`,
    `        raise ParticipantVisibleError(${pyQuote(`Expected columns: ${id}, ${target}`)})`,
    `    merged = solution.merge(submission, on=${pyQuote(id)}, how="left", suffixes=("", "_pred"))`,
    `    if merged[${pyQuote(`${target}_pred`)}].isna().any():`,
    `        raise ParticipantVisibleError("Submission contains missing predictions or unknown IDs")`,
  ].join('\n')
  const head = (imports: string) =>
    `from colloq_metric import ParticipantVisibleError\n${imports}\n\ndef score(solution: pd.DataFrame, submission: pd.DataFrame) -> float:\n${guard}\n`
  const truth = `merged[${pyQuote(target)}]`
  const guess = `merged[${pyQuote(`${target}_pred`)}]`

  switch (normalized) {
    case 'MAPE':
      return {
        name: 'MAPE',
        direction: 'lower',
        code: `${head('import numpy as np, pandas as pd')}    err = (${truth} - ${guess}).abs() / ${truth}\n    return float(err.mean())\n`,
      }
    case 'RMSE':
      return {
        name: 'RMSE',
        direction: 'lower',
        code: `${head('import numpy as np, pandas as pd')}    err = (${truth} - ${guess}) ** 2\n    return float(np.sqrt(err.mean()))\n`,
      }
    case 'MAE':
      return {
        name: 'MAE',
        direction: 'lower',
        code: `${head('import numpy as np, pandas as pd')}    return float((${truth} - ${guess}).abs().mean())\n`,
      }
    case 'ROC_AUC':
      return {
        name: 'ROC AUC',
        direction: 'higher',
        code: `${head('import pandas as pd\nfrom sklearn.metrics import roc_auc_score')}    return float(roc_auc_score(${truth}, ${guess}))\n`,
      }
    case 'F1':
      return {
        name: 'F1',
        direction: 'higher',
        code: `${head('import pandas as pd\nfrom sklearn.metrics import f1_score')}    return float(f1_score(${truth}, ${guess}, average="macro"))\n`,
      }
    case 'ACCURACY':
      return {
        name: 'accuracy',
        direction: 'higher',
        code: `${head('import pandas as pd\nfrom sklearn.metrics import accuracy_score')}    return float(accuracy_score(${truth}, ${guess}))\n`,
      }
    case 'QWK':
      return {
        name: 'QWK',
        direction: 'higher',
        code: `${head('import pandas as pd\nfrom sklearn.metrics import cohen_kappa_score')}    return float(cohen_kappa_score(${truth}, ${guess}, weights="quadratic"))\n`,
      }
    case 'LOGLOSS':
    case 'LOG_LOSS':
      return {
        name: 'LogLoss',
        direction: 'lower',
        code: `${head('import pandas as pd\nfrom sklearn.metrics import log_loss')}    return float(log_loss(${truth}, ${guess}))\n`,
      }
    default:
      throw new McpToolError(
        `Unknown metric preset "${presetRaw}". Choose one of: RMSE, MAE, MAPE, ROC_AUC, F1, Accuracy, QWK, LogLoss, file_template`,
        400,
      )
  }
}
