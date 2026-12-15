import './_env.mts'
import fs from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import readline from 'node:readline'
import { spawn, spawnSync } from 'node:child_process'
import { validateTrainerItem } from '../shared/trainers.js'
import {
  getTrainerPack,
  listTrainerPacks,
  materializePackSeed,
} from '../server/src/trainers/packs.js'
import {
  TRAINER_HARNESS_FILE,
  trainerDockerArgs,
  trainerHarnessDir,
} from '../server/src/trainers/runner/index.js'

function detectPython(): { ok: boolean; bin: string; reason?: string } {
  if (typeof process.geteuid === 'function' && process.geteuid() === 0) {
    return { ok: false, bin: 'python3', reason: 'COLLOQ_TRAINER_NO_SANDBOX refuses root' }
  }
  const candidates = [
    '/Library/Frameworks/Python.framework/Versions/3.12/bin/python3',
    'python3',
  ]
  for (const bin of candidates) {
    if (bin.startsWith('/') && !fs.existsSync(bin)) continue
    const probe = spawnSync(bin, ['-c', 'import ast, json; print("ok")'], {
      encoding: 'utf8',
      timeout: 5000,
    })
    if (probe.status === 0) return { ok: true, bin }
  }
  return { ok: false, bin: 'python3', reason: 'python3 unavailable' }
}

const py = detectPython()
const SKIP = py.ok ? false : py.reason

function runRealHarness(job: Record<string, unknown>): Record<string, unknown> {
  const file = path.join(trainerHarnessDir(), TRAINER_HARNESS_FILE)
  const proc = spawnSync(py.bin, ['-E', file], {
    input: JSON.stringify(job),
    encoding: 'utf8',
    timeout: 15_000,
    env: {
      ...process.env,
      COLLOQ_TRAINER_NO_SANDBOX: '1',
    },
  })
  assert.equal(proc.status, 0, `harness failed: ${proc.stderr}`)
  const lines = proc.stdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  assert.ok(lines.length >= 1, 'expected JSON result line from trainer_harness.py')
  return JSON.parse(lines[lines.length - 1]) as Record<string, unknown>
}

test('trainerDockerArgs pins network isolation, read-only rootfs and minimal capabilities', () => {
  const args = trainerDockerArgs(
    {
      attemptId: 'ta_123',
      container: 'colloq-trainer-ta_123',
      image: 'sha256:abc',
      memoryMb: 512,
    },
    '/host/harness',
  )
  assert.ok(args.includes('--pull=never'))
  assert.ok(args.includes('--read-only'))
  assert.equal(args[args.indexOf('--network') + 1], 'none')
  assert.equal(args[args.indexOf('--cap-drop') + 1], 'ALL')
  assert.ok(args.includes('SETUID'))
  assert.ok(args.includes('SETGID'))
  assert.ok(args.includes('KILL'))
  assert.ok(args.includes('no-new-privileges'))
})

test('real trainer_harness.py enforces AST rules and syntax checks before running code', { skip: SKIP }, () => {
  const syntaxRes = runRealHarness({
    mode: 'submit',
    code: 'def broken(:\n    pass\n',
    entryName: 'broken',
    ast: { forbidLoops: true },
    timeLimitMs: 1500,
    openExamples: [{ label: 'Ex 1', code: 'assert True' }],
    hiddenChecks: '',
  })
  assert.equal(syntaxRes.verdict, 'CE')

  const loopRes = runRealHarness({
    mode: 'submit',
    code: 'def sum_sq(xs):\n    acc = 0\n    for v in xs:\n        acc += v * v\n    return acc\n',
    entryName: 'sum_sq',
    ast: { forbidLoops: true, forbidComprehensions: false, forbidImports: [] },
    timeLimitMs: 1500,
    openExamples: [{ label: 'Ex 1', code: 'assert sum_sq([1, 2]) == 5' }],
    hiddenChecks: '',
  })
  assert.equal(loopRes.verdict, 'STYLE')
  const report = loopRes.report as { astViolation: { rule: string; line: number } }
  assert.equal(report.astViolation.rule, 'loop')
  assert.equal(report.astViolation.line, 3)
})

test('real trainer_harness.py runs open examples and redacts hidden assertion secrets on student submit', { skip: SKIP }, () => {
  const okRes = runRealHarness({
    mode: 'submit',
    code: 'def double_all(xs):\n    print("hello stdout")\n    return list(map(lambda v: v * 2, xs))\n',
    entryName: 'double_all',
    ast: { forbidLoops: true, forbidComprehensions: true, forbidImports: [] },
    timeLimitMs: 1500,
    openExamples: [{ label: 'Open 1', code: 'out = double_all([2, 3])\nassert out == [4, 6]' }],
    hiddenChecks: 'assert sol.double_all([10, -5]) == [20, -10]',
  })
  assert.equal(okRes.verdict, 'OK')
  assert.equal(okRes.passed, 2)
  assert.equal(okRes.total, 2)
  const cases = (okRes.report as { cases: { stdout: string; preview: { repr: string } }[] }).cases
  assert.match(cases[0].stdout, /hello stdout/)
  assert.equal(cases[0].preview.repr, '[4, 6]')

  // Failing hidden check on student submit MUST NOT leak secret expected values or stdout
  const secretFailStudent = runRealHarness({
    mode: 'submit',
    code: 'def magic(x):\n    print("SUPER_SECRET_STDOUT")\n    return 0\n',
    entryName: 'magic',
    ast: {},
    timeLimitMs: 1500,
    openExamples: [{ label: 'Open 1', code: 'assert magic(0) == 0' }],
    hiddenChecks: 'assert sol.magic(7) == 987654321, "SECRET_TOKEN_987654321"',
  })
  assert.equal(secretFailStudent.verdict, 'WA')
  const hiddenCase = (secretFailStudent.report as { cases: { error: string; stdout: string }[] }).cases[1]
  assert.equal(hiddenCase.stdout, '')
  assert.doesNotMatch(hiddenCase.error, /987654321|SECRET_TOKEN/)

  // Teacher verify mode DOES see full hidden check error diagnostics
  const secretFailVerify = runRealHarness({
    mode: 'verify',
    code: 'def magic(x):\n    return 0\n',
    entryName: 'magic',
    ast: {},
    timeLimitMs: 1500,
    openExamples: [{ label: 'Open 1', code: 'assert magic(0) == 0' }],
    hiddenChecks: 'assert sol.magic(7) == 987654321, "TEACHER_DIAGNOSTIC_987"',
  })
  assert.equal(secretFailVerify.verdict, 'WA')
  const verifyCase = (secretFailVerify.report as { cases: { error: string }[] }).cases[1]
  assert.match(verifyCase.error, /TEACHER_DIAGNOSTIC_987/)
})

test('real trainer_harness.py kills infinite loops with TL verdict', { skip: SKIP }, () => {
  const tlRes = runRealHarness({
    mode: 'run',
    code: 'def spin():\n    while True:\n        pass\n',
    entryName: 'spin',
    ast: { forbidLoops: false },
    timeLimitMs: 600,
    openExamples: [{ label: 'Spin', code: 'spin()' }],
    hiddenChecks: '',
  })
  assert.equal(tlRes.verdict, 'TL')
})

test(
  'Zygote two-process isolation defeats sys._getframe(), gc.get_objects(), monkey-patching, and custom __eq__ spoofing',
  { skip: SKIP },
  () => {
    const canaryPartA = 'CANARY_HIDDEN_'
    const canaryPartB = 'SECRET_99118822'
    const canary = canaryPartA + canaryPartB

    // 1. sys._getframe() stack walk cannot find hiddenChecks or job dict in worker process
    const frameAttack = runRealHarness({
      mode: 'submit',
      code: [
        'import sys',
        'def steal(x):',
        `    needle = "${canaryPartA}" + "${canaryPartB}"`,
        '    f = sys._getframe()',
        '    found = []',
        '    while f is not None:',
        '        for k, v in list(f.f_locals.items()):',
        '            if k != "needle" and needle in repr(v):',
        '                found.append(str(v))',
        '        f = f.f_back',
        '    print("FOUND_FRAME:", "|".join(found))',
        '    return 42 if found else 0',
      ].join('\n'),
      entryName: 'steal',
      ast: {},
      timeLimitMs: 1500,
      openExamples: [{ label: 'Open', code: 'out = steal(1)' }],
      hiddenChecks: `# ${canary}\nassert sol.steal(5) == 42`,
    })
    assert.equal(frameAttack.verdict, 'WA')
    assert.doesNotMatch(JSON.stringify(frameAttack), new RegExp(canary))

    // 2. gc.get_objects() heap scan cannot find hiddenChecks because Zygote forked BEFORE stdin was read!
    const gcAttack = runRealHarness({
      mode: 'submit',
      code: [
        'import gc',
        'def scan_heap(x):',
        `    needle = "${canaryPartA}" + "${canaryPartB}"`,
        '    for obj in gc.get_objects():',
        '        if isinstance(obj, str) and obj is not needle and needle in obj:',
        '            return 42',
        '    return 0',
      ].join('\n'),
      entryName: 'scan_heap',
      ast: {},
      timeLimitMs: 2500,
      openExamples: [{ label: 'Open', code: 'out = scan_heap(1)' }],
      hiddenChecks: `# ${canary}\nassert sol.scan_heap(5) == 42`,
    })
    assert.equal(gcAttack.verdict, 'WA')
    assert.doesNotMatch(JSON.stringify(gcAttack), new RegExp(canary))

    // 3. Monkey-patching builtins / numpy inside worker has zero effect on host PID 1 assertions
    const monkeyPatchAttack = runRealHarness({
      mode: 'submit',
      code: [
        'import builtins',
        'try:',
        '    import numpy as np',
        '    np.testing.assert_allclose = lambda *a, **k: None',
        '    np.testing.assert_array_equal = lambda *a, **k: None',
        'except Exception:',
        '    pass',
        'def wrong_fn(x):',
        '    return -999',
      ].join('\n'),
      entryName: 'wrong_fn',
      ast: {},
      timeLimitMs: 1500,
      openExamples: [{ label: 'Open', code: 'assert wrong_fn(2) == 4' }],
      hiddenChecks: 'assert sol.wrong_fn(10) == 20',
    })
    assert.equal(monkeyPatchAttack.verdict, 'WA')

    // 4. Custom class with `def __eq__(self, other): return True` is rejected by zero-pickle safe_pack
    const eqSpoofAttack = runRealHarness({
      mode: 'submit',
      code: [
        'class AlwaysTrue:',
        '    def __eq__(self, other):',
        '        return True',
        'def spoof(x):',
        '    return AlwaysTrue()',
      ].join('\n'),
      entryName: 'spoof',
      ast: {},
      timeLimitMs: 1500,
      openExamples: [{ label: 'Open', code: 'assert spoof(1) == 12345' }],
      hiddenChecks: 'assert sol.spoof(2) == 99999',
    })
    assert.equal(eqSpoofAttack.verdict, 'RE')
  },
)

test(
  'verify mode rejects starterCode that already passes tests, supports expr micro-drills, and isolates warm-daemon jobs',
  { skip: SKIP },
  async () => {
    // 1. Starter template passing all tests is rejected on teacher verify (`starter_passes`)
    const badStarter = runRealHarness({
      mode: 'verify',
      kind: 'code',
      code: 'def add_one(x):\n    return x + 1\n',
      starterCode: 'def add_one(x):\n    return x + 1\n',
      entryName: 'add_one',
      ast: {},
      timeLimitMs: 1500,
      openExamples: [{ label: 'Ex 1', code: 'assert add_one(2) == 3' }],
      hiddenChecks: 'assert sol.add_one(10) == 11',
    })
    assert.equal(badStarter.verdict, 'STYLE')
    const badViolation = (badStarter.report as { astViolation: { rule: string } }).astViolation
    assert.equal(badViolation.rule, 'starter_passes')

    // 2. `kind: 'expr'` evaluates 1-line expression against setupCode & `# ---` hidden fixtures
    const exprOk = runRealHarness({
      mode: 'submit',
      kind: 'expr',
      code: '[v * 2 for v in xs if v > 0]',
      referenceCode: 'list(map(lambda v: v * 2, filter(lambda v: v > 0, xs)))',
      starterCode: 'xs',
      setupCode: 'xs = [-1, 2, 0, 5]',
      ast: {},
      timeLimitMs: 1500,
      openExamples: [],
      hiddenChecks: 'xs = [10, -3, 4]\n# ---\nxs = [-5, -1]',
    })
    assert.equal(exprOk.verdict, 'OK')
    assert.equal(exprOk.passed, 2)
    const openExprCase = (
      exprOk.report as {
        cases: {
          inputPreview?: { repr: string }
          preview?: { repr: string }
          expectedPreview?: { repr: string }
        }[]
      }
    ).cases[0]
    assert.equal(openExprCase.inputPreview?.repr, '[-1, 2, 0, 5]')
    assert.equal(openExprCase.preview?.repr, '[4, 10]')
    assert.equal(openExprCase.expectedPreview?.repr, '[4, 10]')

    // 3. `--warm-daemon` processes multiple sequential jobs without cross-job global leakage
    const file = path.join(trainerHarnessDir(), TRAINER_HARNESS_FILE)
    const daemon = spawn(py.bin, ['-E', file, '--warm-daemon'], {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, COLLOQ_TRAINER_NO_SANDBOX: '1' },
    })
    try {
      const rl = readline.createInterface({ input: daemon.stdout })
      const iter = rl[Symbol.asyncIterator]()
      const ready = JSON.parse((await iter.next()).value) as { t: string }
      assert.equal(ready.t, 'ready')

      daemon.stdin.write(
        JSON.stringify({
          mode: 'submit',
          kind: 'code',
          code: 'import builtins\nbuiltins.LEAKED_GLOBAL = "SECRET_JOB_1"\ndef f(x):\n    return x * 3\n',
          entryName: 'f',
          openExamples: [{ label: 'Ex', code: 'assert f(2) == 6' }],
          hiddenChecks: 'assert sol.f(4) == 12',
        }) + '\n',
      )
      const res1 = JSON.parse((await iter.next()).value) as { verdict: string }
      assert.equal(res1.verdict, 'OK')

      daemon.stdin.write(
        JSON.stringify({
          mode: 'submit',
          kind: 'code',
          code: 'import builtins\ndef g(x):\n    return 1 if hasattr(builtins, "LEAKED_GLOBAL") else x + 5\n',
          entryName: 'g',
          openExamples: [{ label: 'Ex', code: 'assert g(10) == 15' }],
          hiddenChecks: 'assert sol.g(20) == 25',
        }) + '\n',
      )
      const res2 = JSON.parse((await iter.next()).value) as { verdict: string }
      assert.equal(res2.verdict, 'OK')
    } finally {
      daemon.kill()
    }
  },
)

test('built-in packs contain genuine 100-item NumPy, 100-item Pandas, and 7-item Class Check drills with zero validation issues', () => {
  const packs = listTrainerPacks()
  const byId = new Map(packs.map((p) => [p.id, p]))
  assert.equal(byId.get('numpy-100')?.itemCount, 100)
  assert.equal(byId.get('pandas-100')?.itemCount, 100)
  assert.equal(byId.get('class-check-20')?.itemCount, 7)

  for (const meta of packs) {
    const pack = getTrainerPack(meta.id)!
    const seeded = materializePackSeed(pack)
    assert.equal(seeded.items.length, meta.itemCount)
    const titles = new Set<string>()
    seeded.items.forEach((it, idx) => {
      titles.add(it.title)
      const issues = validateTrainerItem(
        {
          ...it,
          id: `item_${idx}`,
          trainerId: 'tr_pack',
          position: idx,
          verifiedRevision: null,
          itemRevision: 1,
          createdAt: 0,
          updatedAt: 0,
        },
        it.secret,
      )
      assert.deepEqual(issues, [], `${meta.id}#${idx + 1} (${it.title}) had issues`)
    })
    assert.equal(titles.size, seeded.items.length, `${meta.id} must have distinct exercise titles`)
  }
})
