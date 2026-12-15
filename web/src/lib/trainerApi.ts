/**
 * HTTP client for participant Trainers & Tests endpoints (`/api/k/trainers/…`).
 */
import { tr } from '@shared/i18n'
import type { EntrantMe } from '@shared/competitions-entrant'
import type { TrainerQuestionAnswer } from '@shared/trainers'
import type {
  EntrantTrainerAttempt,
  EntrantTrainerBoard,
  EntrantTrainerItemDetail,
  EntrantTrainerList,
  EntrantTrainerView,
  TrainerRefusal,
} from '@shared/trainers-entrant'

const BASE = '/api/k/trainers'

export class TrainerApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly reason: TrainerRefusal | 'network',
  ) {
    super(message)
  }
}

function reasonForStatus(status: number): TrainerRefusal {
  if (status === 401) return 'unauthenticated'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'not_found'
  return 'invalid'
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        ...(init?.body ? { 'content-type': 'application/json' } : {}),
        ...init?.headers,
      },
    })
  } catch (cause: unknown) {
    if (cause instanceof TypeError) {
      throw new TrainerApiError(tr('common.networkError'), 0, 'network')
    }
    throw cause
  }
  if (!res.ok) {
    let message = tr('common.requestFailed', { status: res.status })
    let reason = reasonForStatus(res.status)
    try {
      const body = (await res.json()) as { error?: string; reason?: TrainerRefusal }
      if (body?.error) message = body.error
      if (body?.reason) reason = body.reason
    } catch {}
    throw new TrainerApiError(message, res.status, reason)
  }
  if (res.status === 204 || res.headers.get('content-length') === '0') return undefined as T
  return (await res.json()) as T
}

const post = (body: unknown = {}): RequestInit => ({
  method: 'POST',
  body: JSON.stringify(body),
})
const put = (body: unknown): RequestInit => ({
  method: 'PUT',
  body: JSON.stringify(body),
})
const at = (slug: string): string => `/${encodeURIComponent(slug)}`

export const trainerApi = {
  list: () => request<EntrantTrainerList>(''),
  trainer: (slug: string) => request<EntrantTrainerView>(at(slug)),
  join: (slug: string, name: string) => request<EntrantMe>(`${at(slug)}/join`, post({ name })),
  start: (slug: string) => request<EntrantTrainerView>(`${at(slug)}/start`, post()),
  finish: (slug: string) => request<EntrantTrainerView>(`${at(slug)}/finish`, post()),
  item: (slug: string, itemId: string) =>
    request<EntrantTrainerItemDetail>(`${at(slug)}/items/${encodeURIComponent(itemId)}`),
  saveDraft: (slug: string, itemId: string, code: string) =>
    request<{ ok: boolean }>(`${at(slug)}/items/${encodeURIComponent(itemId)}/draft`, put({ code })),
  revealHint: (slug: string, itemId: string) =>
    request<{ hint: string; item: EntrantTrainerItemDetail | null }>(
      `${at(slug)}/items/${encodeURIComponent(itemId)}/hint`,
      post(),
    ),
  runCode: (slug: string, itemId: string, code: string) =>
    request<{ attemptId: string; item: EntrantTrainerItemDetail | null }>(
      `${at(slug)}/items/${encodeURIComponent(itemId)}/run`,
      post({ code }),
    ),
  submitCode: (slug: string, itemId: string, code: string) =>
    request<{ attemptId: string; item: EntrantTrainerItemDetail | null }>(
      `${at(slug)}/items/${encodeURIComponent(itemId)}/submit`,
      post({ code }),
    ),
  submitAnswer: (slug: string, itemId: string, answer: TrainerQuestionAnswer) =>
    request<{
      attempt: EntrantTrainerAttempt
      item: EntrantTrainerItemDetail | null
      trainerView: EntrantTrainerView
    }>(`${at(slug)}/items/${encodeURIComponent(itemId)}/submit`, post({ answer })),
  leaderboard: (slug: string) => request<EntrantTrainerBoard>(`${at(slug)}/leaderboard`),
  streamUrl: (slug: string) => `${BASE}${at(slug)}/stream`,
}
