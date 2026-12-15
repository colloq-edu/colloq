/**
 * Deterministic stand-in runner (`KERNEL_BACKEND=test`).
 *
 * Never executes arbitrary Python on the host. Instead:
 * 1. Runs `checkPythonStaticAst(code, ast, kind)` so AST loop/comprehension/import
 *    and expression rules work identically in unit & API tests without Docker.
 * 2. On `mode === 'verify'`, rejects starter templates that match `referenceCode`
 *    or include `# trainer: STARTER_OK` (`rule: 'starter_passes'`).
 * 3. Parses `# trainer: OK | WA [n] | CE | RE | TL | ML | SE | dataframe | slow <ms>`
 *    magic comments and produces realistic `ndarray` / `DataFrame` previews
 *    (including `inputPreview` & `expectedPreview` for `'expr'` micro-drills).
 */
import {
  checkPythonStaticAst,
  type TrainerCaseReport,
  type TrainerDataPreview,
  type TrainerVerdict,
} from '@shared/trainers'
import {
  registerTrainerRunner,
  type TrainerRunOutcome,
  type TrainerRunner,
  type TrainerRunRequest,
} from './port.js'

const DIRECTIVE_RE = /#[ \t]*trainer:[ \t]*([^\n\r]*)/g

interface FakeDirectives {
  ce: boolean
  se: boolean
  starterOk: boolean
  fails: Map<number, TrainerVerdict>
  globalFail: TrainerVerdict | null
  previewKind: 'ndarray' | 'dataframe'
  slowMs: number
}

export function parseTrainerDirectives(code: string): FakeDirectives {
  const res: FakeDirectives = {
    ce: false,
    se: false,
    starterOk: false,
    fails: new Map(),
    globalFail: null,
    previewKind: /\bpd\b|\bDataFrame\b|\bdf\b/i.test(code) ? 'dataframe' : 'ndarray',
    slowMs: 0,
  }
  for (const m of code.matchAll(DIRECTIVE_RE)) {
    const parts = m[1].trim().split(/\s+/)
    const head = (parts[0] ?? '').toUpperCase()
    if (head === 'CE') res.ce = true
    else if (head === 'SE') res.se = true
    else if (head === 'STARTER_OK') res.starterOk = true
    else if (head === 'DATAFRAME') res.previewKind = 'dataframe'
    else if (head === 'NDARRAY') res.previewKind = 'ndarray'
    else if (head === 'SLOW') {
      const ms = Number(parts[1])
      if (Number.isFinite(ms) && ms >= 0) res.slowMs = Math.min(2000, ms)
    } else if (head === 'WA' || head === 'RE' || head === 'TL' || head === 'ML') {
      const ord = Number(parts[1])
      if (Number.isInteger(ord) && ord >= 1) res.fails.set(ord, head)
      else res.globalFail = head
    }
  }
  return res
}

function samplePreview(kind: 'ndarray' | 'dataframe'): TrainerDataPreview {
  if (kind === 'dataframe') {
    return {
      kind: 'dataframe',
      shape: [3, 2],
      columns: [
        { name: 'user_id', dtype: 'int64' },
        { name: 'rolling_sum', dtype: 'float64' },
      ],
      index: ['0', '1', '2'],
      rows: [
        ['101', '120.0'],
        ['101', '275.5'],
        ['102', '90.0'],
      ],
      truncated: false,
    }
  }
  return {
    kind: 'ndarray',
    shape: [3, 2],
    dtype: 'float64',
    rows: [
      ['0', '10'],
      ['5', '5'],
      ['1.41421', '9.21954'],
    ],
    summary: 'ndim=2 · size=6 · min=0 · max=10',
    truncated: false,
  }
}

export class FakeTrainerRunner implements TrainerRunner {
  readonly backend = 'test' as const

  async resolveImage(image: string): Promise<string> {
    return image
  }

  async run(request: TrainerRunRequest): Promise<TrainerRunOutcome> {
    const started = Date.now()
    const itemKind = request.kind === 'expr' ? 'expr' : 'code'
    const directives = parseTrainerDirectives(request.code)
    const hasSetup = itemKind === 'expr' && Boolean(request.setupCode?.trim())
    const hasHidden = request.mode !== 'run' && request.hiddenChecks.trim().length > 0
    const totalCases = Math.max(
      1,
      (hasSetup ? 1 : 0) + request.openExamples.length + (hasHidden ? 1 : 0),
    )

    if (directives.se) {
      return {
        verdict: 'SE',
        passed: 0,
        total: totalCases,
        timeMs: null,
        memoryKb: null,
        report: { astViolation: null, cases: [] },
        systemDetail: 'fake trainer runner error (trainer: SE)',
        wallMs: Date.now() - started,
      }
    }

    if (directives.ce) {
      return {
        verdict: 'CE',
        passed: 0,
        total: totalCases,
        timeMs: 0,
        memoryKb: 0,
        report: {
          astViolation: {
            rule: 'syntax',
            line: 1,
            construct: 'syntax',
            message: 'Синтаксическая ошибка в строке 1: invalid syntax',
          },
          cases: [],
        },
        systemDetail: null,
        wallMs: Date.now() - started,
      }
    }

    const astViolation = checkPythonStaticAst(request.code, request.ast, itemKind)
    if (astViolation) {
      return {
        verdict: 'STYLE',
        passed: 0,
        total: totalCases,
        timeMs: 0,
        memoryKb: 0,
        report: { astViolation, cases: [] },
        systemDetail: null,
        wallMs: Date.now() - started,
      }
    }

    const caseSpecs: { ordinal: number; label: string; open: boolean }[] = []
    if (hasSetup) {
      caseSpecs.push({ ordinal: 1, label: 'Входная фикстура', open: true })
    }
    for (let idx = 0; idx < request.openExamples.length; idx++) {
      const ex = request.openExamples[idx]
      caseSpecs.push({
        ordinal: caseSpecs.length + 1,
        label: ex.label || `Пример ${idx + 1}`,
        open: true,
      })
    }
    if (hasHidden) {
      caseSpecs.push({
        ordinal: caseSpecs.length + 1,
        label: itemKind === 'expr' ? 'Скрытые фикстуры' : 'Скрытые unit-проверки',
        open: false,
      })
    }
    if (caseSpecs.length === 0) {
      caseSpecs.push({ ordinal: 1, label: 'Пример 1', open: true })
    }

    const cases: TrainerCaseReport[] = []
    let passed = 0
    let overall: TrainerVerdict = 'OK'

    for (const spec of caseSpecs) {
      if (directives.slowMs > 0) {
        await new Promise((r) => setTimeout(r, directives.slowMs))
      }
      const v = directives.fails.get(spec.ordinal) ?? directives.globalFail ?? 'OK'
      const ok = v === 'OK'
      if (ok) passed++
      else if (overall === 'OK') overall = v

      const pv = spec.open ? samplePreview(directives.previewKind) : null
      cases.push({
        ordinal: spec.ordinal,
        label: spec.label,
        open: spec.open,
        passed: ok,
        timeMs: 8 + spec.ordinal * 3,
        stdout: spec.open ? `ok (${spec.label})\n` : '',
        ...(itemKind === 'expr' && spec.open
          ? { inputPreview: pv, expectedPreview: pv }
          : {}),
        preview: pv,
        error: ok
          ? null
          : spec.open || request.mode === 'verify'
            ? `${v}: не пройдена проверка (${spec.label})`
            : 'AssertionError: скрытая проверка не пройдена.',
      })
    }

    // Reject teacher verify if starterCode is identical to referenceCode or tagged STARTER_OK
    if (request.mode === 'verify' && overall === 'OK' && request.starterCode?.trim()) {
      const starterTrim = request.starterCode.trim()
      const starterDir = parseTrainerDirectives(starterTrim)
      if (starterTrim === request.code.trim() || starterDir.starterOk) {
        return {
          verdict: 'STYLE',
          passed: 0,
          total: caseSpecs.length,
          timeMs: 14,
          memoryKb: 38_400,
          report: {
            astViolation: {
              rule: 'starter_passes',
              line: 1,
              construct: 'starterCode',
              message:
                'Стартовый шаблон участника уже проходит все проверки — упростите шаблон или добавьте более строгие тесты.',
            },
            cases,
          },
          systemDetail: null,
          wallMs: Date.now() - started,
        }
      }
    }

    return {
      verdict: overall,
      passed,
      total: caseSpecs.length,
      timeMs: 14,
      memoryKb: 38_400,
      report: { astViolation: null, cases },
      systemDetail: null,
      wallMs: Date.now() - started,
    }
  }

  async sweep(): Promise<number> {
    return 0
  }
}

registerTrainerRunner('test', () => new FakeTrainerRunner())
