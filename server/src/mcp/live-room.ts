/**
 * Live class room helpers for Colloq MCP (`canSeeRoom`-scoped):
 * - Reading & editing collaborative Yjs notebooks (`replaceText` cursor-safe edits,
 *   inserting/deleting/moving cells, cell lock / council mode, secondary `.ipynb` books)
 * - Exporting `.ipynb` notebooks (source-only or with full cell outputs & inlined blobs)
 * - Driving room Python kernels (`run_cells`, `run_all`, `interrupt`, `restart`, `clear_outputs`, `stop`)
 * - Managing workspace files (`list`, `read`, `write`, `delete`)
 * - Facilitating live council student attempts (`inspect`, `project_student`, `clear_projector`, `mark`, `reply`)
 */
import type * as Y from 'yjs'
import type { Teacher } from '@shared/admin'
import {
  CELLS_KEY,
  DEFAULT_COUNCIL,
  bookAt,
  bookCells,
  bookKernel,
  bookList,
  cellLock,
  cellOutputs,
  cellSource,
  councilSettingsOf,
  createCell,
  findCell,
  getMeta,
  newId,
  openValueFor,
  readCell,
  readCouncilSettings,
  replaceText,
  type CellLock,
  type CellOutput,
  type CellType,
} from '@shared/notebook'
import { parseIpynb, writeIpynb } from '@shared/ipynb'
import { canSeeRoom, isOwner } from '../admin/access.js'
import { getSession } from '../db.js'
import { visitSessionDoc } from '../routes/doc-visit.js'
import { shelveCellImages, withInlinedImages } from '../notebook-images.js'
import { bookPage, newBlobBag } from '../publish/build.js'
import { notebookWithOutputs } from '../publish/notebook.js'
import { readBlob, sniffMime } from '../blobs.js'
import { createBook, dropBook, isBookFile, moveBook, openBook } from '../collab/books.js'
import { moveInCells } from '../collab/ops.js'
import {
  clearOutputs,
  interruptSession,
  requestRun,
  restartSession,
  stopKernelsByOwner,
} from '../kernel/index.js'
import {
  deleteFile,
  forgetTree,
  makeDir,
  makeFile,
  readBytes,
  readText,
  resolveInSession,
  roomTree,
  statPath,
  workspaceFs,
  writeText,
} from '../workspace.js'
import { broadcastFiles } from '../control.js'
import { boardFor, rememberSeed, setMark, setReply, setShown } from '../council.js'

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export class LiveRoomError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

export function assertCanAccessRoom(staff: Teacher, sessionId: string): { id: string; name: string } {
  const session = getSession(sessionId)
  if (!session || !canSeeRoom(staff, sessionId)) {
    throw new LiveRoomError(404, `Class room "${sessionId}" not found or outside your teaching scope`)
  }
  return { id: session.id, name: session.name }
}

function resolveBookTarget(
  doc: Y.Doc,
  bookPath?: string,
): { root: string; path: string; allBooks: { path: string; root: string }[] } {
  const books = bookList(doc).map((b) => ({ path: b.path, root: b.root }))
  if (!bookPath || !bookPath.trim()) {
    const first = books[0]
    return {
      root: first?.root ?? CELLS_KEY,
      path: first?.path ?? 'Notebook.ipynb',
      allBooks: books,
    }
  }
  const clean = bookPath.trim()
  const exact = bookAt(doc, clean)
  if (!exact) {
    throw new LiveRoomError(
      404,
      `Notebook "${clean}" is not open in this room. Available books: ${books.map((b) => b.path).join(', ') || '(none)'}`,
    )
  }
  return { root: exact.root, path: exact.path, allBooks: books }
}

function summarizeCellOutputs(outputs: readonly CellOutput[], maxChars = 4000): unknown[] {
  const out: unknown[] = []
  let budget = maxChars
  for (const item of outputs) {
    if (budget <= 0) break
    if (item.kind === 'stream') {
      const text = item.text.length > budget ? item.text.slice(0, budget) + '…' : item.text
      budget -= text.length
      out.push({ kind: 'stream', name: item.name, text })
    } else if (item.kind === 'error') {
      const tb = item.traceback.join('\n')
      const trimmedTb = tb.length > budget ? tb.slice(0, budget) + '…' : tb
      budget -= trimmedTb.length
      out.push({
        kind: 'error',
        ename: item.ename,
        evalue: item.evalue,
        traceback: trimmedTb,
      })
    } else if (item.kind === 'data') {
      const mimes = Object.keys(item.data)
      const plain = item.data['text/plain']
      const preview =
        typeof plain === 'string'
          ? plain.length > Math.min(1200, budget)
            ? plain.slice(0, Math.min(1200, budget)) + '…'
            : plain
          : undefined
      if (preview) budget -= preview.length
      out.push({
        kind: 'data',
        mimes,
        execCount: item.execCount,
        ...(preview !== undefined ? { textPlain: preview } : {}),
        ...(item.blobs ? { blobs: Object.keys(item.blobs) } : {}),
      })
    }
  }
  return out
}

export function readLiveRoomNotebook(
  staff: Teacher,
  sessionId: string,
  opts: { bookPath?: string; includeOutputs?: boolean } = {},
) {
  const room = assertCanAccessRoom(staff, sessionId)
  const includeOutputs = opts.includeOutputs !== false
  return visitSessionDoc(sessionId, (doc) => {
    const target = resolveBookTarget(doc, opts.bookPath)
    const kernel = bookKernel(doc, target.root)
    const yCells = bookCells(doc, target.root).toArray()
    const cells = yCells.map((yc, index) => {
      const snap = readCell(yc)
      const lock = cellLock(yc)
      return {
        index,
        cellId: snap.id,
        type: snap.type,
        source: snap.source,
        state: snap.state,
        execCount: snap.execCount,
        lock,
        ...(lock === 'council' ? { council: snap.council ?? DEFAULT_COUNCIL } : {}),
        ...(includeOutputs ? { outputs: summarizeCellOutputs(snap.outputs) } : {}),
      }
    })
    return {
      sessionId: room.id,
      className: room.name,
      title: String(getMeta(doc).get('title') ?? room.name),
      activeBook: { path: target.path, root: target.root },
      books: target.allBooks,
      kernel: {
        status: kernel.status,
        runningCell: kernel.runningCell,
        queuedCells: kernel.queue,
      },
      cellCount: cells.length,
      cells,
    }
  })
}

export type LiveNotebookOperation =
  | {
      op: 'insert'
      index?: number
      type?: CellType
      source: string
      lock?: 'closed' | 'open' | 'council'
    }
  | {
      op: 'update'
      cellId: string
      source?: string
      type?: CellType
      lock?: 'closed' | 'open' | 'council'
    }
  | {
      op: 'delete'
      cellId: string
    }
  | {
      op: 'move'
      cellId: string
      toIndex: number
    }
  | {
      op: 'set_lock'
      cellId: string
      lock: 'closed' | 'open' | 'council'
      councilSettings?: Record<string, unknown>
    }
  | {
      op: 'replace_all'
      cells?: { type?: CellType; source: string; lock?: 'closed' | 'open' | 'council' }[]
      ipynbJson?: string
    }
  | {
      op: 'create_book'
      path: string
    }
  | {
      op: 'open_book'
      path: string
    }
  | {
      op: 'rename_book'
      from: string
      to: string
    }
  | {
      op: 'drop_book'
      path: string
    }

export function editLiveRoomNotebook(
  staff: Teacher,
  sessionId: string,
  opts: { bookPath?: string; operations: LiveNotebookOperation[] },
) {
  assertCanAccessRoom(staff, sessionId)
  const createdCellIds: string[] = []
  const notes: string[] = []

  // Book-level file operations run before/around cell edits
  for (const op of opts.operations) {
    if (op.op === 'create_book') {
      const res = createBook(sessionId, op.path)
      if (!res.ok) throw new LiveRoomError(400, res.why)
      notes.push(`Created book ${res.book.path}`)
    } else if (op.op === 'open_book') {
      const res = openBook(sessionId, op.path)
      if (!res.ok) throw new LiveRoomError(400, res.why)
      notes.push(`Opened book ${res.book.path}`)
    } else if (op.op === 'rename_book') {
      moveBook(sessionId, op.from, op.to)
      notes.push(`Renamed book ${op.from} -> ${op.to}`)
    } else if (op.op === 'drop_book') {
      dropBook(sessionId, op.path)
      notes.push(`Closed book ${op.path}`)
    }
  }

  const cellOps = opts.operations.filter(
    (o) =>
      o.op !== 'create_book' &&
      o.op !== 'open_book' &&
      o.op !== 'rename_book' &&
      o.op !== 'drop_book',
  )

  if (cellOps.length > 0) {
    visitSessionDoc(sessionId, (doc) => {
      const target = resolveBookTarget(doc, opts.bookPath)
      const arr = bookCells(doc, target.root)

      doc.transact(() => {
        for (const op of cellOps) {
          if (op.op === 'insert') {
            const cType: CellType = op.type === 'markdown' ? 'markdown' : 'code'
            const id = newId('c')
            const shelved = shelveCellImages(sessionId, {
              id,
              type: cType,
              source: String(op.source ?? ''),
            })
            const cellId = shelved.id ?? id
            const yc = createCell(shelved.type, shelved.source, cellId)
            if (op.lock && op.lock !== 'closed') {
              const lockVal: CellLock = op.lock === 'council' ? 'council' : 'open'
              yc.set('open', openValueFor(lockVal))
              if (lockVal === 'council') {
                yc.set('council', DEFAULT_COUNCIL)
                rememberSeed(sessionId, cellId, shelved.source)
              }
            }
            const at =
              typeof op.index === 'number' && Number.isInteger(op.index)
                ? Math.max(0, Math.min(arr.length, op.index))
                : arr.length
            arr.insert(at, [yc])
            createdCellIds.push(cellId)
          } else if (op.op === 'update') {
            const found = findCell(doc, op.cellId)
            if (!found) throw new LiveRoomError(404, `Cell "${op.cellId}" not found`)
            if (op.type && (op.type === 'code' || op.type === 'markdown')) {
              const prevType = found.cell.get('type')
              if (prevType !== op.type) {
                found.cell.set('type', op.type)
                if (op.type === 'markdown') {
                  const outs = cellOutputs(found.cell)
                  if (outs.length > 0) outs.delete(0, outs.length)
                  found.cell.set('state', 'idle')
                  found.cell.set('execCount', null)
                }
              }
            }
            if (op.source !== undefined) {
              const curType: CellType =
                found.cell.get('type') === 'markdown' ? 'markdown' : 'code'
              const shelved =
                curType === 'markdown'
                  ? shelveCellImages(sessionId, {
                      id: op.cellId,
                      type: 'markdown',
                      source: op.source,
                    }).source
                  : op.source
              replaceText(cellSource(found.cell), shelved)
            }
            if (op.lock) {
              const lockVal: CellLock =
                op.lock === 'council' ? 'council' : op.lock === 'open' ? 'open' : 'closed'
              found.cell.set('open', openValueFor(lockVal))
              if (lockVal === 'council') {
                if (!councilSettingsOf(found.cell)) found.cell.set('council', DEFAULT_COUNCIL)
                rememberSeed(sessionId, op.cellId, cellSource(found.cell).toString())
              }
            }
          } else if (op.op === 'delete') {
            const found = findCell(doc, op.cellId)
            if (!found) throw new LiveRoomError(404, `Cell "${op.cellId}" not found`)
            found.cells.delete(found.index, 1)
          } else if (op.op === 'move') {
            const found = findCell(doc, op.cellId)
            if (!found) throw new LiveRoomError(404, `Cell "${op.cellId}" not found`)
            const clamped = Math.max(0, Math.min(found.cells.length - 1, Math.round(op.toIndex)))
            let cur = found.index
            while (cur < clamped) {
              if (!moveInCells(doc, op.cellId, 1)) break
              cur++
            }
            while (cur > clamped) {
              if (!moveInCells(doc, op.cellId, -1)) break
              cur--
            }
          } else if (op.op === 'set_lock') {
            const found = findCell(doc, op.cellId)
            if (!found) throw new LiveRoomError(404, `Cell "${op.cellId}" not found`)
            const lockVal: CellLock =
              op.lock === 'council' ? 'council' : op.lock === 'open' ? 'open' : 'closed'
            found.cell.set('open', openValueFor(lockVal))
            if (lockVal === 'council') {
              const settings = op.councilSettings
                ? readCouncilSettings(op.councilSettings)
                : (councilSettingsOf(found.cell) ?? DEFAULT_COUNCIL)
              found.cell.set('council', settings)
              rememberSeed(sessionId, op.cellId, cellSource(found.cell).toString())
            }
          } else if (op.op === 'replace_all') {
            let incoming: { type: CellType; source: string; lock?: 'closed' | 'open' | 'council' }[] = []
            if (typeof op.ipynbJson === 'string' && op.ipynbJson.trim()) {
              const parsed = parseIpynb(op.ipynbJson)
              if (!parsed) throw new LiveRoomError(400, 'Invalid .ipynb JSON in replace_all')
              incoming = parsed.map((c) => ({ type: c.type, source: c.source }))
            } else if (Array.isArray(op.cells)) {
              incoming = op.cells.map((c) => ({
                type: c.type === 'markdown' ? 'markdown' : 'code',
                source: String(c.source ?? ''),
                lock: c.lock,
              }))
            }
            if (arr.length > 0) arr.delete(0, arr.length)
            const fresh = incoming.map((c) => {
              const id = newId('c')
              const shelved = shelveCellImages(sessionId, { id, type: c.type, source: c.source })
              const cellId = shelved.id ?? id
              const yc = createCell(shelved.type, shelved.source, cellId)
              if (c.lock && c.lock !== 'closed') {
                const lv: CellLock = c.lock === 'council' ? 'council' : 'open'
                yc.set('open', openValueFor(lv))
                if (lv === 'council') {
                  yc.set('council', DEFAULT_COUNCIL)
                  rememberSeed(sessionId, cellId, shelved.source)
                }
              }
              createdCellIds.push(cellId)
              return yc
            })
            if (fresh.length > 0) arr.insert(0, fresh)
          }
        }
      }, 'server')
    })
  }

  const snapshot = readLiveRoomNotebook(staff, sessionId, {
    bookPath: opts.bookPath,
    includeOutputs: false,
  })
  return {
    createdCellIds,
    notes,
    notebook: snapshot,
  }
}

export function exportLiveRoomNotebook(
  staff: Teacher,
  sessionId: string,
  opts: { bookPath?: string; includeOutputs?: boolean } = {},
): { fileName: string; ipynb: string; cellCount: number } {
  assertCanAccessRoom(staff, sessionId)
  const includeOutputs = opts.includeOutputs !== false
  return visitSessionDoc(sessionId, (doc) => {
    const target = resolveBookTarget(doc, opts.bookPath)
    const yCells = bookCells(doc, target.root).toArray()
    if (!includeOutputs) {
      const flat = withInlinedImages(
        sessionId,
        yCells.map((yc) => {
          const snap = readCell(yc)
          return { id: snap.id, type: snap.type, source: snap.source }
        }),
      )
      return {
        fileName: target.path,
        ipynb: writeIpynb(flat),
        cellCount: flat.length,
      }
    }
    const bag = newBlobBag()
    const pubCells = bookPage(doc, target.root, bag, sessionId)
    const bagMap = new Map(bag.all().map((b) => [b.hash, b]))
    const ipynb = notebookWithOutputs(pubCells, (hash) => {
      const fromBag = bagMap.get(hash)
      if (fromBag) return { mime: fromBag.mime, body: fromBag.body }
      const raw = readBlob(sessionId, hash)
      if (!raw) return null
      return { mime: sniffMime(raw), body: raw }
    })
    return {
      fileName: target.path,
      ipynb,
      cellCount: pubCells.length,
    }
  })
}

export async function controlLiveRoomKernel(
  staff: Teacher,
  sessionId: string,
  opts: {
    action: 'run_cells' | 'run_all' | 'interrupt' | 'restart' | 'clear_outputs' | 'stop'
    cellIds?: string[]
    bookPath?: string
    waitMs?: number
  },
) {
  assertCanAccessRoom(staff, sessionId)
  const bookInfo = visitSessionDoc(sessionId, (doc) => {
    const target = resolveBookTarget(doc, opts.bookPath)
    const allCodeIds = bookCells(doc, target.root)
      .toArray()
      .map((yc) => readCell(yc))
      .filter((c) => c.type === 'code')
      .map((c) => c.id)
    return { root: target.root, path: target.path, allCodeIds }
  })

  switch (opts.action) {
    case 'run_cells':
    case 'run_all': {
      const targetIds =
        opts.action === 'run_all'
          ? bookInfo.allCodeIds
          : (opts.cellIds ?? []).filter((id) => typeof id === 'string' && id.trim())
      if (targetIds.length === 0) {
        return { ok: true, action: opts.action, queued: 0, cells: [] }
      }
      requestRun(
        sessionId,
        targetIds,
        staff.name,
        `staff:${staff.id}`,
        Infinity,
        bookInfo.root,
      )
      const waitBudget = Math.max(0, Math.min(30_000, Number(opts.waitMs ?? 0)))
      if (waitBudget > 0) {
        const deadline = Date.now() + waitBudget
        while (Date.now() < deadline) {
          const busy = visitSessionDoc(sessionId, (doc) => {
            const k = bookKernel(doc, bookInfo.root)
            if (k.runningCell && targetIds.includes(k.runningCell)) return true
            if (k.queue.some((q) => targetIds.includes(q))) return true
            return targetIds.some((cid) => {
              const f = findCell(doc, cid)
              const st = f?.cell.get('state')
              return st === 'queued' || st === 'running'
            })
          })
          if (!busy) break
          await sleep(150)
        }
      }
      const after = readLiveRoomNotebook(staff, sessionId, {
        bookPath: opts.bookPath,
        includeOutputs: true,
      })
      return {
        ok: true,
        action: opts.action,
        queued: targetIds.length,
        kernel: after.kernel,
        cells: after.cells.filter((c) => targetIds.includes(c.cellId)),
      }
    }
    case 'interrupt':
      await interruptSession(sessionId, opts.cellIds?.[0], bookInfo.root, `staff:${staff.id}`)
      return { ok: true, action: 'interrupt' }
    case 'restart':
      await restartSession(sessionId, staff.name, bookInfo.root)
      return { ok: true, action: 'restart' }
    case 'clear_outputs':
      if (opts.cellIds && opts.cellIds.length > 0) {
        for (const cid of opts.cellIds) clearOutputs(sessionId, cid, bookInfo.path)
      } else {
        clearOutputs(sessionId, undefined, bookInfo.path)
      }
      return { ok: true, action: 'clear_outputs' }
    case 'stop':
      if (!isOwner(staff)) {
        throw new LiveRoomError(403, 'Stopping container kernels requires owner privileges (use interrupt or restart instead)')
      }
      await stopKernelsByOwner(sessionId, 'class', { force: true })
      return { ok: true, action: 'stop' }
  }
}

export function manageLiveRoomFiles(
  staff: Teacher,
  sessionId: string,
  opts: {
    action: 'list' | 'read' | 'write' | 'delete'
    path?: string
    content?: string
    encoding?: 'utf8' | 'base64'
    maxBytes?: number
  },
) {
  assertCanAccessRoom(staff, sessionId)
  if (opts.action === 'list') {
    const listed = roomTree(sessionId)
    return { files: listed.files, truncated: listed.truncated }
  }
  const relPath = String(opts.path ?? '').trim()
  if (!relPath) throw new LiveRoomError(400, 'File path is required')

  if (opts.action === 'read') {
    const max = Math.max(1024, Math.min(16 * 1024 * 1024, Number(opts.maxBytes ?? 2 * 1024 * 1024)))
    if (opts.encoding === 'base64') {
      const bytes = readBytes(sessionId, relPath, max)
      if (!bytes) throw new LiveRoomError(404, `File "${relPath}" not found or exceeds limit`)
      return { path: relPath, encoding: 'base64' as const, bytes: bytes.length, content: bytes.toString('base64') }
    }
    const text = readText(sessionId, relPath, max)
    if (!text) throw new LiveRoomError(404, `File "${relPath}" not found`)
    if (text.binary) {
      const bytes = readBytes(sessionId, relPath, max)
      if (!bytes) throw new LiveRoomError(413, `Binary file "${relPath}" exceeds read limit`)
      return { path: relPath, encoding: 'base64' as const, binary: true, bytes: bytes.length, content: bytes.toString('base64') }
    }
    return {
      path: relPath,
      encoding: 'utf8' as const,
      size: text.size,
      truncated: text.truncated,
      content: text.text,
    }
  }

  if (opts.action === 'write') {
    if (isBookFile(sessionId, relPath)) {
      throw new LiveRoomError(
        409,
        `"${relPath}" is an open live notebook in this room — use class_notebook_edit instead of overwriting its projected file`,
      )
    }
    const raw = String(opts.content ?? '')
    const exists = Boolean(statPath(sessionId, relPath))
    const slash = relPath.lastIndexOf('/')
    if (slash > 0) {
      const parentRel = relPath.slice(0, slash)
      if (!statPath(sessionId, parentRel)) {
        const parts = parentRel.split('/').filter(Boolean)
        let cur = ''
        for (const p of parts) {
          cur = cur ? `${cur}/${p}` : p
          if (!statPath(sessionId, cur)) makeDir(sessionId, cur)
        }
      }
    }
    if (opts.encoding === 'base64') {
      const full = resolveInSession(sessionId, relPath)
      if (!full) throw new LiveRoomError(400, `Invalid file path "${relPath}"`)
      workspaceFs.writeFileSync(full, Buffer.from(raw, 'base64'))
      forgetTree(sessionId)
    } else if (exists) {
      if (!writeText(sessionId, relPath, raw)) {
        throw new LiveRoomError(400, `Could not overwrite "${relPath}"`)
      }
    } else {
      const res = makeFile(sessionId, relPath, raw)
      if (res !== 'ok') throw new LiveRoomError(400, `Could not create "${relPath}" (${String(res)})`)
    }
    broadcastFiles(sessionId)
    return { ok: true, path: relPath, replaced: exists }
  }

  // delete
  if (isBookFile(sessionId, relPath)) {
    dropBook(sessionId, relPath)
  }
  const ok = deleteFile(sessionId, relPath)
  if (!ok) throw new LiveRoomError(404, `File "${relPath}" not found`)
  broadcastFiles(sessionId)
  return { ok: true, deleted: relPath }
}

export function manageLiveRoomCouncil(
  staff: Teacher,
  sessionId: string,
  opts: {
    cellId: string
    action: 'inspect' | 'project_student' | 'clear_projector' | 'mark' | 'reply'
    participantId?: string
    correct?: boolean | null
    replyText?: string
  },
) {
  assertCanAccessRoom(staff, sessionId)
  const cellMeta = visitSessionDoc(sessionId, (doc) => {
    const found = findCell(doc, opts.cellId)
    if (!found) throw new LiveRoomError(404, `Cell "${opts.cellId}" not found`)
    return {
      lock: cellLock(found.cell),
      settings: councilSettingsOf(found.cell) ?? DEFAULT_COUNCIL,
    }
  })

  if (opts.action === 'project_student') {
    if (!opts.participantId) throw new LiveRoomError(400, 'participantId is required for project_student')
    setShown(sessionId, opts.cellId, opts.participantId, `staff:${staff.id}`, Date.now())
  } else if (opts.action === 'clear_projector') {
    setShown(sessionId, opts.cellId, null, `staff:${staff.id}`, Date.now())
  } else if (opts.action === 'mark') {
    if (!opts.participantId) throw new LiveRoomError(400, 'participantId is required for mark')
    setMark(sessionId, opts.cellId, opts.participantId, opts.correct ?? null)
  } else if (opts.action === 'reply') {
    if (!opts.participantId || !opts.replyText?.trim()) {
      throw new LiveRoomError(400, 'participantId and replyText are required for reply')
    }
    setReply(
      sessionId,
      opts.cellId,
      { participantId: opts.participantId },
      { text: opts.replyText.trim(), by: staff.name, at: Date.now() },
    )
  }

  return boardFor(sessionId, opts.cellId, cellMeta)
}
