/**
 * Parsing what the teacher puts into a competition: tables and notebooks.
 *
 * Pure functions over bytes, with no disk and no database. They live here
 * because both doors — the open data and the answers — show the same things
 * about a file ("397 rows · id, orders"), and counting this with two copies
 * would mean one day counting the answer rows differently from the test rows:
 * the split into the public and private part rests on exactly this number.
 */

import { notebookCellList, splitByUsage, whyNotebookRefused } from '@shared/competitions'
import { tr } from '@shared/i18n'

/** What is shown about a CSV on the file card. */
export interface CsvShape {
  /** DATA rows, without the header. This is the number that is split into two parts. */
  rows: number
  columns: string[]
}

/** A null byte at the start is a sure sign this was put here as a table by mistake. */
const SNIFF = 8192

/**
 * Count the rows and read the header.
 *
 * Quotes are respected: in an honest CSV a line break inside `"..."` is part
 * of the value, and a naive `split('\n')` would count twice as many rows in
 * such a file as there are. The error is quiet: the share of the public part
 * is computed from this number, and "119 of 397" would turn into "238 of 794"
 * without a single refusal.
 *
 * `null` means it is not a table: empty or binary.
 */
export function csvShape(bytes: Uint8Array): CsvShape | null {
  if (bytes.length === 0) return null
  const sniff = Math.min(bytes.length, SNIFF)
  for (let i = 0; i < sniff; i++) if (bytes[i] === 0) return null

  const QUOTE = 0x22
  const LF = 0x0a
  const CR = 0x0d
  let inQuote = false
  let records = 0
  let headerEnd = -1
  /** Does the current record have any byte yet: a trailing line break is not a record. */
  let started = false

  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i]
    if (byte === QUOTE) {
      // A doubled quote inside a value is escaped, not the end of the field.
      if (inQuote && bytes[i + 1] === QUOTE) {
        i += 1
        started = true
        continue
      }
      inQuote = !inQuote
      started = true
      continue
    }
    if (!inQuote && byte === LF) {
      // An empty line is not a row: `pandas.read_csv` skips them, and the
      // number under the file name must match what the notebook will see.
      if (started) {
        if (headerEnd < 0) headerEnd = bytes[i - 1] === CR ? i - 1 : i
        else records += 1
      }
      started = false
      continue
    }
    if (byte !== CR) started = true
  }
  // A last line without a trailing line break is a row too.
  if (started) {
    if (headerEnd < 0) headerEnd = bytes.length
    else records += 1
  }
  if (headerEnd < 0) return null

  return {
    rows: records,
    columns: splitRecord(Buffer.from(bytes.subarray(0, headerEnd)).toString('utf8')),
  }
}

/** The header as one line: `id, orders` — exactly how the mockup captions it. */
export function columnsLine(columns: readonly string[]): string {
  return columns.join(', ')
}

/** Count the same Usage values that the Python scoring harness accepts.
 * Records may contain quoted commas and newlines; splitting on lines loses
 * alignment as soon as a descriptive column contains a paragraph. */
export function csvUsageSplit(bytes: Uint8Array): { publicRows: number; privateRows: number } | null {
  const text = Buffer.from(bytes).toString('utf8').replace(/^\uFEFF/, '')
  let column: number | null = null
  let start = 0
  let quoted = false
  const usage: string[] = []
  for (let i = 0; i <= text.length; i++) {
    if (text[i] === '"') {
      if (quoted && text[i + 1] === '"') i += 1
      else quoted = !quoted
    }
    if (i !== text.length && (text[i] !== '\n' || quoted)) continue
    const record = text.slice(start, i)
    start = i + 1
    if (!record.trim()) continue
    const fields = splitRecord(record)
    if (column === null) {
      column = fields.indexOf('Usage')
      if (column < 0) return null
    } else {
      usage.push(fields[column] ?? '')
    }
  }
  const parts = splitByUsage(usage)
  if (!parts) return null
  const publicRows = parts.filter((part) => part === 'public').length
  return { publicRows, privateRows: parts.length - publicRows }
}

/**
 * Split a CSV record into fields.
 *
 * Separate from counting rows: that needs one pass over the bytes of the
 * whole file, this needs one short line, and merging them would mean holding
 * in memory a parse of two hundred megabytes for the sake of the header.
 */
function splitRecord(line: string): string[] {
  const out: string[] = []
  let field = ''
  let inQuote = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuote && line[i + 1] === '"') {
        field += '"'
        i += 1
        continue
      }
      inQuote = !inQuote
      continue
    }
    if (ch === ',' && !inQuote) {
      out.push(field.trim())
      field = ''
      continue
    }
    field += ch
  }
  out.push(field.trim())
  // A single field with no commas is not a table but just a line; let it look
  // like that rather than pretend to be a column with an empty name.
  return out.length === 1 && out[0] === '' ? [] : out
}

/**
 * How many cells the notebook has; `null` means it is not a notebook.
 *
 * Checked here, not in the container: a file that `nbformat` cannot parse
 * would take a place in the queue, start a container and come back a minute
 * later with "the notebook crashed" — when the participant simply dragged in
 * the wrong file.
 *
 * Counted the way the harness will see them: an nbformat 3 notebook's cells
 * are in its worksheets (@shared/competitions · notebookCellList).
 */
export function notebookCells(bytes: Uint8Array): number | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(Buffer.from(bytes).toString('utf8'))
  } catch {
    return null
  }
  return notebookCellList(parsed)?.length ?? null
}

/** The UTF-8 byte order mark. */
const BOM = Buffer.from([0xef, 0xbb, 0xbf])

/**
 * A sent notebook as the harness will read it, and why it cannot be run, if
 * it cannot.
 *
 * Both doors take their notebook through here, the entrant's submission and
 * the teacher's sample notebook, so one file gets one answer at both.
 *
 * A UTF-8 byte order mark is cut off the bytes themselves, not just skipped
 * by the check. Windows Notepad and some VS Code setups save notebooks with
 * one, and `nbformat.read` in the container refuses such a file: it decodes
 * it as plain utf-8, and Python's `json.loads` will not take a string that
 * starts with the mark. Checking past it and storing the file as it came
 * would pass the door and fail the run, so the caller stores `body`.
 */
export function intakeNotebook(sent: Buffer): { body: Buffer; refusal: string | null } {
  const body = sent.subarray(0, BOM.length).equals(BOM) ? sent.subarray(BOM.length) : sent
  const refusal = whyNotebookRefused(body.toString('utf8'))
  if (refusal) return { body, refusal }
  return { body: withFormatVersion(body), refusal: null }
}

/**
 * A notebook with top-level `cells` but no `nbformat` key is stamped as
 * version 4.
 *
 * nbformat reads a file without the key as version 1 and, upgrading it,
 * drops the source of every code cell: the notebook then runs empty and the
 * participant hears "no submission.csv" about code that was never executed.
 * Top-level `cells` is the version 4 layout (3 keeps them in worksheets), so
 * stamping it is what the author meant. Everything else is stored untouched.
 */
function withFormatVersion(body: Buffer): Buffer {
  let parsed: Record<string, unknown>
  try {
    parsed = JSON.parse(body.toString('utf8')) as Record<string, unknown>
  } catch {
    return body
  }
  if (!Array.isArray(parsed.cells) || parsed.nbformat !== undefined) return body
  return Buffer.from(JSON.stringify({ ...parsed, nbformat: 4, nbformat_minor: 4 }))
}

/**
 * The file name without the path.
 *
 * The browser puts into the form whatever the file system of the person
 * dragging gave it: `C:\Users\...\train.csv` from old Windows builds and
 * `data/train.csv` from dragging a folder. This name then travels into the
 * container's `data/`, and the participant writes it in their notebook — so a
 * path segment in it is not a vulnerability (the anchored file system catches
 * that) but a file nobody will be able to read.
 */
export function baseName(raw: string): string {
  const cut = String(raw ?? '')
    .split(/[\\/]/)
    .pop()
  return (cut ?? '').trim()
}

function hasNullByte(bytes: Uint8Array, limit = SNIFF): boolean {
  const end = Math.min(bytes.length, limit)
  for (let i = 0; i < end; i++) if (bytes[i] === 0) return true
  return false
}

function looksLikeZip(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07) &&
    (bytes[3] === 0x04 || bytes[3] === 0x06 || bytes[3] === 0x08)
  )
}

function stripBom(sent: Buffer): Buffer {
  return sent.subarray(0, BOM.length).equals(BOM) ? sent.subarray(BOM.length) : sent
}

const UNNAMED_COL_RE = /^Unnamed:\s*\d+(?:\.\d+)?$/i

/**
 * Validate a submitted answer file before it enters the queue (`'file'` mode).
 *
 * Cheap, synchronous checks keep wrong extensions, empty files, Excel/ZIP
 * files renamed to `.csv`, extra `Unnamed: 0` index columns, mismatched CSV
 * headers/row counts and broken JSON from spending a queue turn or counting
 * against the entrant's daily failed-attempts ceiling.
 */
export function intakeAnswerFile(
  fileName: string,
  sent: Buffer,
  expectedAnswerFile: string,
  expectedCsv?: CsvShape | null,
): { body: Buffer; refusal: string | null } {
  const dot = expectedAnswerFile.lastIndexOf('.')
  const ext = dot > 0 ? expectedAnswerFile.slice(dot).toLowerCase() : '.csv'
  const cleanName = baseName(fileName)
  if (!cleanName || !cleanName.toLowerCase().endsWith(ext)) {
    return { body: sent, refusal: tr('competitions.refusal.wrongExtension', { ext }) }
  }
  if (sent.length === 0) {
    return { body: sent, refusal: tr('competitions.refusal.emptyFile', { ext }) }
  }
  if (ext === '.csv') {
    if (looksLikeZip(sent) || hasNullByte(sent)) {
      return { body: sent, refusal: tr('competitions.refusal.binaryTable', { ext }) }
    }
    const body = stripBom(sent)
    const shape = csvShape(body)
    if (!shape || shape.rows === 0) {
      return { body, refusal: tr('competitions.refusal.emptyTable', { ext }) }
    }
    if (expectedCsv) {
      const expectedSet = new Set(expectedCsv.columns)
      const unnamedCol = shape.columns.find(
        (col) => !expectedSet.has(col) && (!col.trim() || UNNAMED_COL_RE.test(col.trim())),
      )
      if (unnamedCol !== undefined) {
        return {
          body,
          refusal: tr('competitions.refusal.csvIndexColumn', {
            column: unnamedCol.trim() || 'Unnamed: 0',
          }),
        }
      }
      if (expectedCsv.columns.length > 0) {
        const gotSet = new Set(shape.columns)
        const sameSet =
          shape.columns.length === expectedCsv.columns.length &&
          expectedCsv.columns.every((col) => gotSet.has(col))
        if (!sameSet) {
          return {
            body,
            refusal: tr('competitions.refusal.csvColumnsMismatch', {
              expected: columnsLine(expectedCsv.columns),
              got: columnsLine(shape.columns),
            }),
          }
        }
      }
      if (expectedCsv.rows > 0 && shape.rows !== expectedCsv.rows) {
        return {
          body,
          refusal: tr('competitions.refusal.csvRowCountMismatch', {
            got: shape.rows,
            expected: expectedCsv.rows,
          }),
        }
      }
    }
    return { body, refusal: null }
  }
  if (ext === '.tsv') {
    if (looksLikeZip(sent) || hasNullByte(sent)) {
      return { body: sent, refusal: tr('competitions.refusal.binaryTable', { ext }) }
    }
    const body = stripBom(sent)
    const head = body.subarray(0, Math.min(body.length, 256 * 1024)).toString('utf8')
    const lines = head.split(/\r?\n/).filter((line) => line.trim().length > 0)
    if (lines.length < 2 && body.length <= 256 * 1024) {
      return { body, refusal: tr('competitions.refusal.emptyTable', { ext }) }
    }
    return { body, refusal: null }
  }
  if (ext === '.json') {
    if (hasNullByte(sent)) {
      return { body: sent, refusal: tr('competitions.refusal.badJsonFile') }
    }
    const body = stripBom(sent)
    if (body.length === 0) {
      return { body, refusal: tr('competitions.refusal.emptyFile', { ext }) }
    }
    if (body.length <= 20 * 1024 * 1024) {
      try {
        JSON.parse(body.toString('utf8'))
      } catch {
        return { body, refusal: tr('competitions.refusal.badJsonFile') }
      }
    }
    return { body, refusal: null }
  }
  if (ext === '.jsonl' || ext === '.txt') {
    if (hasNullByte(sent)) {
      return { body: sent, refusal: tr('competitions.refusal.binaryTable', { ext }) }
    }
    const body = ext === '.jsonl' ? stripBom(sent) : sent
    if (!body.subarray(0, Math.min(body.length, 64 * 1024)).toString('utf8').trim() && !body.toString('utf8').trim()) {
      return { body, refusal: tr('competitions.refusal.emptyFile', { ext }) }
    }
    return { body, refusal: null }
  }
  if (ext === '.zip') {
    if (!looksLikeZip(sent)) {
      return { body: sent, refusal: tr('competitions.refusal.notZipFile') }
    }
    return { body: sent, refusal: null }
  }
  return { body: sent, refusal: null }
}
