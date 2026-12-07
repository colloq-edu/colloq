/**
 * The smallest Office Open XML workbook Excel, LibreOffice and Numbers all
 * open: a few sheets of numbers and inline strings, a bold header row, and
 * nothing else (docs/architecture/quizzes.md §6). Our own writer rather than
 * a dependency: the format needed here is a page of XML, and a library for it
 * would be the biggest package the server carries.
 *
 * The package is a ZIP of stored entries, written by the same writer as the
 * class archives (publish/zip.ts) with the CRC of page-files.ts. Strings are
 * inline (`t="inlineStr"`), not in a shared table: one less part to keep in
 * step, and a cell's text is never a formula, so a name typed as `=1+1`
 * stays text here without the CSV's apostrophe.
 */
import { crc32 } from '../publish/page-files.js'
import { diskZipPlan, zipStream } from '../publish/zip.js'

export type Cell = string | number

export interface Sheet {
  /** ≤ 31 characters, none of `[]:*?/\` (Excel's rule); cut and cleaned here. */
  name: string
  /** The first row is the header, drawn bold. */
  rows: Cell[][]
  /** Column widths in characters, from the first column; the rest stay default. */
  widths?: number[]
}

/** Characters XML 1.0 cannot carry at all (a name from a phone may hold any of them). */
const NOT_XML = /[^\t\n\r -퟿-�\u{10000}-\u{10FFFF}]/gu

function xml(text: string): string {
  return text
    .replace(NOT_XML, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** A column's letters: 0 → A, 25 → Z, 26 → AA. */
export function columnName(index: number): string {
  let name = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name
  return name
}

function cellXml(value: Cell, ref: string, header: boolean): string {
  const style = header ? ' s="1"' : ''
  if (typeof value === 'number') {
    return Number.isFinite(value) ? `<c r="${ref}"${style}><v>${value}</v></c>` : ''
  }
  if (value === '') return header ? `<c r="${ref}"${style}/>` : ''
  // Excel keeps 32 767 characters in a cell; a longer one makes it «repair» the file.
  return `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${xml(value.slice(0, 32_767))}</t></is></c>`
}

function sheetXml(sheet: Sheet): string {
  const cols = sheet.widths?.length
    ? `<cols>${sheet.widths.map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`).join('')}</cols>`
    : ''
  const rows = sheet.rows
    .map((row, r) => `<row r="${r + 1}">${row.map((value, c) => cellXml(value, `${columnName(c)}${r + 1}`, r === 0)).join('')}</row>`)
    .join('')
  // The header row stays in sight while the teacher scrolls a class of three hundred.
  const pane = sheet.rows.length > 1
    ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    : ''
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `${pane}${cols}<sheetData>${rows}</sheetData></worksheet>`
  )
}

/** Excel's rule for a sheet's name, and each name once (case aside). */
function sheetNames(sheets: readonly Sheet[]): string[] {
  const used = new Set<string>()
  return sheets.map((sheet, i) => {
    let name = sheet.name.replace(/[[\]:*?/\\]/g, ' ').replace(NOT_XML, '').trim().slice(0, 31) || `Sheet${i + 1}`
    while (used.has(name.toLowerCase())) name = `${name.slice(0, 28)} ${i + 1}`
    used.add(name.toLowerCase())
    return name
  })
}

const STYLES =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
  '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  '</styleSheet>'

/** The package's parts, by name, in the order they are zipped ([Content_Types].xml first, as Office writes it). */
export function workbookParts(sheets: readonly Sheet[]): { name: string; text: string }[] {
  const names = sheetNames(sheets)
  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    sheets
      .map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
      .join('') +
    '</Types>'
  const rootRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>'
  const workbook =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<sheets>${names.map((name, i) => `<sheet name="${xml(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>` +
    '</workbook>'
  const workbookRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    sheets
      .map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
      .join('') +
    `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    '</Relationships>'
  return [
    { name: '[Content_Types].xml', text: contentTypes },
    { name: '_rels/.rels', text: rootRels },
    { name: 'xl/workbook.xml', text: workbook },
    { name: 'xl/_rels/workbook.xml.rels', text: workbookRels },
    { name: 'xl/styles.xml', text: STYLES },
    ...sheets.map((sheet, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, text: sheetXml(sheet) })),
  ]
}

/** The workbook as bytes: a few hundred kilobytes for a class of a thousand, made in memory. */
export async function workbook(sheets: readonly Sheet[]): Promise<Buffer> {
  const parts = workbookParts(sheets).map((part) => ({ name: part.name, body: Buffer.from(part.text, 'utf8') }))
  /*
   * The archive writer takes files on disk and counts the length from names
   * and sizes (publish/zip.ts · diskZipPlan); the parts made here go to it
   * under no file and get their bytes back by position, as the competitions'
   * materials do (competitions/materials-zip.ts).
   */
  const plan = diskZipPlan('workbook', parts.map((part) => ({ name: part.name, file: '', bytes: part.body.length, crc: crc32(part.body) })))
  plan.entries = plan.entries.map((entry, i) => ({ ...entry, file: null, body: parts[i].body }))
  const chunks: Buffer[] = []
  for await (const chunk of zipStream(plan)) chunks.push(chunk as Buffer)
  return Buffer.concat(chunks)
}
