/**
 * Staff panel client & sub-route parser for Trainers & Tests (`/admin/trainers`).
 */
import type {
  AdminTrainerAttemptRow,
  AdminTrainerGradebook,
  AdminTrainerList,
  AdminTrainerView,
  ImportTrainerBody,
  NewTrainerBody,
  TrainerItemPatch,
  TrainerPatch,
} from '@shared/trainers-api'
import { adminRequest } from '@/lib/adminApi'

export type AdminTrainerTab = 'builder' | 'gradebook' | 'attempts'

export interface AdminTrainerRoute {
  id: string | null
  tab: AdminTrainerTab
}

const ADMIN_TRAINER_RE =
  /^\/admin\/trainers(?:\/([A-Za-z0-9_-]{1,64})(?:\/(builder|gradebook|attempts))?)?\/?$/

export function readAdminTrainerRoute(path: string): AdminTrainerRoute {
  const m = ADMIN_TRAINER_RE.exec(path)
  if (!m || !m[1]) return { id: null, tab: 'gradebook' }
  return {
    id: m[1],
    tab: (m[2] as AdminTrainerTab | undefined) ?? 'builder',
  }
}

export function adminTrainerPath(id: string | null, tab: AdminTrainerTab = 'builder'): string {
  if (!id) return '/admin/trainers'
  return `/admin/trainers/${encodeURIComponent(id)}/${tab}`
}

const one = (id: string): string => `/trainers/${encodeURIComponent(id)}`
const json = (value: unknown = {}): RequestInit => ({ body: JSON.stringify(value) })

export const trainersAdminApi = {
  list: () => adminRequest<AdminTrainerList>('/trainers'),
  create: (payload: NewTrainerBody) =>
    adminRequest<AdminTrainerView>('/trainers', { method: 'POST', ...json(payload) }),
  importFile: (payload: ImportTrainerBody) =>
    adminRequest<AdminTrainerView>('/trainers/import', { method: 'POST', ...json(payload) }),
  get: (id: string) => adminRequest<AdminTrainerView>(one(id)),
  patch: (id: string, patch: TrainerPatch) =>
    adminRequest<AdminTrainerView>(one(id), { method: 'PATCH', ...json(patch) }),
  remove: (id: string) =>
    adminRequest<{ ok: boolean }>(one(id), { method: 'DELETE' }),

  lifecycle: (id: string, action: 'open' | 'finish' | 'reopen' | 'hide' | 'show') =>
    adminRequest<AdminTrainerView>(`${one(id)}/${action}`, { method: 'POST', ...json() }),

  addItem: (id: string, patch: TrainerItemPatch = {}) =>
    adminRequest<AdminTrainerView>(`${one(id)}/items`, { method: 'POST', ...json(patch) }),
  patchItem: (id: string, itemId: string, patch: TrainerItemPatch) =>
    adminRequest<AdminTrainerView>(
      `${one(id)}/items/${encodeURIComponent(itemId)}`,
      { method: 'PATCH', ...json(patch) },
    ),
  deleteItem: (id: string, itemId: string, force = false) =>
    adminRequest<AdminTrainerView>(
      `${one(id)}/items/${encodeURIComponent(itemId)}${force ? '?force=1' : ''}`,
      { method: 'DELETE' },
    ),
  reorderItems: (id: string, ids: string[]) =>
    adminRequest<AdminTrainerView>(`${one(id)}/items/order`, {
      method: 'PUT',
      ...json({ ids }),
    }),

  verifyItem: (id: string, itemId: string) =>
    adminRequest<AdminTrainerView>(
      `${one(id)}/items/${encodeURIComponent(itemId)}/verify`,
      { method: 'POST', ...json() },
    ),
  verifyAll: (id: string) =>
    adminRequest<AdminTrainerView>(`${one(id)}/verify-all`, { method: 'POST', ...json() }),

  results: (id: string) => adminRequest<AdminTrainerGradebook>(`${one(id)}/results`),
  attempts: (id: string, limit = 100) =>
    adminRequest<{ attempts: AdminTrainerAttemptRow[] }>(`${one(id)}/attempts?limit=${limit}`),

  adjustTimer: (id: string, entrantId: string, action: 'add' | 'reset', minutes = 5) =>
    adminRequest<AdminTrainerGradebook>(
      `${one(id)}/entrants/${encodeURIComponent(entrantId)}/timer`,
      { method: 'POST', ...json({ action, minutes }) },
    ),
  removeEntrant: (id: string, entrantId: string) =>
    adminRequest<AdminTrainerGradebook>(
      `${one(id)}/entrants/${encodeURIComponent(entrantId)}`,
      { method: 'DELETE' },
    ),

  streamUrl: (id: string) => `/api/admin${one(id)}/stream`,
  csvUrl: (id: string) => `/api/admin${one(id)}/results.csv`,
  xlsxUrl: (id: string) => `/api/admin${one(id)}/results.xlsx`,
  exportJsonUrl: (id: string) => `/api/admin${one(id)}/export.json`,
}
