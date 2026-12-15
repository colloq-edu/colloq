import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_SCORING_BY_PRESET,
  checkPythonStaticAst,
  computeItemPoints,
  computeTrainerStandings,
  gradeQuestionAnswer,
  shuffleOptionsForEntrant,
  trainerPath,
  type TrainerItemSecret,
  type TrainerScoringRules,
} from '../shared/trainers.js'
import {
  readCompetitionRoute,
  readContestRoute,
  readCourseId,
  readPublicRoute,
  readQuizRoute,
  readRoomRoute,
  readTrainerRoute,
  trainerRoutePath,
  type TrainerRoute,
} from '../web/src/lib/routes.js'

test('computeItemPoints deducts wrong submits, extra runs and hints while respecting floor and speed bonus', () => {
  const rules: TrainerScoringRules = {
    wrongSubmitPenaltyPct: 10,
    maxSubmits: null,
    freeRuns: 3,
    extraRunPenaltyPct: 5,
    hintPenaltyPct: 15,
    floorPct: 50,
    durationMinutes: 20,
    speedBonusPct: 20,
  }

  // Fresh item: full 20 pts, 3 free runs left
  const fresh = computeItemPoints({
    basePoints: 20,
    rules,
    wrongSubmits: 0,
    runsUsed: 2,
    hintOpened: false,
  })
  assert.equal(fresh.potentialPoints, 20)
  assert.equal(fresh.freeRunsLeft, 1)
  assert.equal(fresh.extraRunsUsed, 0)

  // 1 wrong submit (-10% = -2), 4 runs (1 extra = -5% = -1) -> 17 / 20
  const afterTries = computeItemPoints({
    basePoints: 20,
    rules,
    wrongSubmits: 1,
    runsUsed: 4,
    hintOpened: false,
  })
  assert.equal(afterTries.potentialPoints, 17)
  assert.equal(afterTries.wrongDeductPoints, 2)
  assert.equal(afterTries.runDeductPoints, 1)

  // Plus hint (-15% = -3) -> 14 / 20; plus 50% remaining timer speed bonus (+20% * 0.5 * 20 = +2) -> 16
  const withHintAndSpeed = computeItemPoints({
    basePoints: 20,
    rules,
    wrongSubmits: 1,
    runsUsed: 4,
    hintOpened: true,
    timerRemainingRatio: 0.5,
  })
  assert.equal(withHintAndSpeed.potentialPoints, 16)
  assert.equal(withHintAndSpeed.speedBonusPoints, 2)

  // Heavy penalties never drop below floorPct (50% of 20 = 10)
  const floored = computeItemPoints({
    basePoints: 20,
    rules: { ...rules, speedBonusPct: 0 },
    wrongSubmits: 9,
    runsUsed: 15,
    hintOpened: true,
  })
  assert.equal(floored.potentialPoints, 10)
})

test('gradeQuestionAnswer scores single, multiple, number, text and order items', () => {
  const baseSecret: TrainerItemSecret = {
    referenceCode: '',
    hiddenChecks: '',
    correct: ['b'],
    number: { value: 3.14, tolerance: 0.02 },
    accepted: ['(5, 3, 4)', 'матрица ёжика'],
  }

  // Single
  assert.equal(
    gradeQuestionAnswer(
      { kind: 'single', config: { partialCredit: false } as never },
      baseSecret,
      { kind: 'single', option: 'b' },
    ).verdict,
    'OK',
  )
  assert.equal(
    gradeQuestionAnswer(
      { kind: 'single', config: { partialCredit: false } as never },
      baseSecret,
      { kind: 'single', option: 'a' },
    ).verdict,
    'WA',
  )

  // Multiple with partial credit
  const multiSecret = { ...baseSecret, correct: ['a', 'b'] }
  const partial = gradeQuestionAnswer(
    { kind: 'multiple', config: { partialCredit: true } as never },
    multiSecret,
    { kind: 'multiple', options: ['a'] },
  )
  assert.equal(partial.verdict, 'PARTIAL')
  assert.equal(partial.share, 0.5)

  // Number with tolerance
  assert.equal(
    gradeQuestionAnswer(
      { kind: 'number', config: {} as never },
      baseSecret,
      { kind: 'number', value: 3.155 },
    ).verdict,
    'OK',
  )
  assert.equal(
    gradeQuestionAnswer(
      { kind: 'number', config: {} as never },
      baseSecret,
      { kind: 'number', value: 3.2 },
    ).verdict,
    'WA',
  )

  // Text with case, whitespace and ё/е normalization
  assert.equal(
    gradeQuestionAnswer(
      { kind: 'text', config: {} as never },
      baseSecret,
      { kind: 'text', value: '  Матрица   ЕЖИКА ' },
    ).verdict,
    'OK',
  )

  // Order + shuffle never leaves sorted order intact
  const orderSecret = { ...baseSecret, correct: ['s1', 's2', 's3', 's4'] }
  const opts = [
    { id: 's1', text: '1' },
    { id: 's2', text: '2' },
    { id: 's3', text: '3' },
    { id: 's4', text: '4' },
  ]
  const shuffled = shuffleOptionsForEntrant(opts, 'entrant1:item1')
  assert.notDeepEqual(
    shuffled.map((o) => o.id),
    ['s1', 's2', 's3', 's4'],
  )
  assert.equal(
    gradeQuestionAnswer(
      { kind: 'order', config: { partialCredit: false } as never },
      orderSecret,
      { kind: 'order', items: ['s1', 's2', 's3', 's4'] },
    ).verdict,
    'OK',
  )
})

test('checkPythonStaticAst catches loops, comprehensions and banned imports while ignoring strings and comments', () => {
  const strict = {
    forbidLoops: true,
    forbidComprehensions: true,
    forbidImports: ['scipy.spatial', 'sklearn'],
    maxStatements: null,
  }

  const cleanVectorized = `
import numpy as np
# for i in range(10): while True:
def pairwise_l2(X, Y):
    """for row in X: do not trigger inside docstring"""
    label = "for x in y"
    return np.sqrt(np.maximum(0.0, (X * X).sum(1, keepdims=True) + (Y * Y).sum(1) - 2 * (X @ Y.T)))
`
  assert.equal(checkPythonStaticAst(cleanVectorized, strict), null)

  const loopHit = checkPythonStaticAst('def f(x):\n    for v in x:\n        pass\n', strict)
  assert.equal(loopHit?.rule, 'loop')
  assert.equal(loopHit?.line, 2)

  const compHit = checkPythonStaticAst('def f(x):\n    return [v * 2 for v in x]\n', strict)
  assert.equal(compHit?.rule, 'comprehension')
  assert.equal(compHit?.line, 2)

  const impHit = checkPythonStaticAst('from scipy.spatial.distance import cdist\n', strict)
  assert.equal(impHit?.rule, 'import')
  assert.equal(impHit?.construct, 'scipy.spatial')
})

test('computeTrainerStandings assigns distinct places with points, solved, elapsed time and penalty tie-breakers', () => {
  const standings = computeTrainerStandings([
    {
      entrantId: 'e_slow',
      name: '@slow',
      joinedAt: 1000,
      startedAt: 1000,
      finishedAt: null,
      totalPoints: 88,
      solvedCount: 6,
      effectiveTimeMs: 15 * 60_000,
      wrongSubmits: 2,
      runsUsed: 4,
      penaltyCount: 3,
      lastSolvedAt: 16 * 60_000,
      cells: [],
    },
    {
      entrantId: 'e_fast',
      name: '@fast',
      joinedAt: 1000,
      startedAt: 1000,
      finishedAt: null,
      totalPoints: 88,
      solvedCount: 6,
      effectiveTimeMs: 11 * 60_000,
      wrongSubmits: 1,
      runsUsed: 3,
      penaltyCount: 1,
      lastSolvedAt: 12 * 60_000,
      cells: [],
    },
    {
      entrantId: 'e_leader',
      name: '@leader',
      joinedAt: 1000,
      startedAt: 1000,
      finishedAt: null,
      totalPoints: 118,
      solvedCount: 8,
      effectiveTimeMs: 13 * 60_000,
      wrongSubmits: 0,
      runsUsed: 2,
      penaltyCount: 0,
      lastSolvedAt: 14 * 60_000,
      cells: [],
    },
  ])

  assert.deepEqual(
    standings.map((r) => [r.place, r.entrantId]),
    [
      [1, 'e_leader'],
      [2, 'e_fast'],
      [3, 'e_slow'],
    ],
  )
  assert.equal(DEFAULT_SCORING_BY_PRESET.check.durationMinutes, 20)
  assert.equal(DEFAULT_SCORING_BY_PRESET.trainer.durationMinutes, null)
})

test('readTrainerRoute and trainerRoutePath round-trip and overlap with no other route', () => {
  const table: [string, TrainerRoute][] = [
    ['/t/numpy-100', { slug: 'numpy-100', view: 'tasks', ordinal: null }],
    ['/t/numpy-100/', { slug: 'numpy-100', view: 'tasks', ordinal: null }],
    ['/t/numpy-100/1', { slug: 'numpy-100', view: 'tasks', ordinal: 1 }],
    ['/t/numpy-100/35', { slug: 'numpy-100', view: 'tasks', ordinal: 35 }],
    ['/t/pandas-sem6/leaderboard', { slug: 'pandas-sem6', view: 'leaderboard', ordinal: null }],
    ['/t/pandas-sem6/leaderboard/screen', { slug: 'pandas-sem6', view: 'screen', ordinal: null }],
  ]

  for (const [path, expected] of table) {
    assert.deepEqual(readTrainerRoute(path), expected, path)
    const canonical = trainerRoutePath(expected)
    assert.deepEqual(readTrainerRoute(canonical), expected, canonical)
    assert.equal(readCompetitionRoute(path), null)
    assert.equal(readContestRoute(path), null)
    assert.equal(readQuizRoute(path), null)
    assert.equal(readRoomRoute(path), null)
    assert.equal(readPublicRoute(path), null)
    assert.equal(readCourseId(path), null)
  }

  assert.equal(trainerRoutePath({ slug: 'numpy-100', view: 'tasks', ordinal: null }), trainerPath('numpy-100'))

  for (const bad of [
    '/t',
    '/t/',
    '/t/new',
    '/t/t',
    '/t/UPPER',
    '/t/numpy-100/0',
    '/t/numpy-100/151',
    '/t/numpy-100/unknown',
    '/k/t/ABC-DEF-GHJ',
  ]) {
    assert.equal(readTrainerRoute(bad), null, bad)
  }
})
