/**
 * Assessment & competition Colloq MCP tools:
 * - Quizzes ("Квизы"): CRUD, ergonomic question normalization, live hall control, CSV/XLSX/JSON results
 * - Trainers & Post-Class Tests ("Тесты и тренажёры"): packs, .ipynb/.json import, CRUD, Zygote verify, gradebook, timers, export
 * - Competitions ("Соревнования"): notebook & file modes, metric presets & custom Python metrics, dataset/solution/sealed/baseline uploads, verification, lifecycle, submissions, leaderboard & materials export
 * - Algorithmic Contests ("Контесты"): CRUD, problem & test management (inline + ZIP), reference check & answer generation, submissions/rejudge, Q&A/announcements, standings export
 */
import {
  McpToolError,
  buildCompetitionMetricPreset,
  callBinaryOrThrow,
  callJsonOrThrow,
  callMultipartOrThrow,
  normalizeQuizQuestion,
  normalizeQuizSettings,
  okToolResult,
  optBool,
  optNum,
  optStr,
  strArg,
  type RegisteredMcpTool,
} from './helpers.js'
import {
  controlQuizRun,
  liveQuizControlView,
  type QuizHostControlAction,
} from '../quizzes/live.js'

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export const ASSESSMENT_MCP_TOOLS: RegisteredMcpTool[] = [
  /* =========================================================== 4. Quizzes */
  {
    definition: {
      name: 'quizzes_list',
      description:
        'List all quizzes visible to the teacher, plus any currently active live quiz run (with its PIN and phase).',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          courseId: { type: 'string', description: 'Optional courseId filter.' },
          scope: { type: 'string', enum: ['mine', 'all'], description: 'Scope ("mine" or "all" for owner).' },
        },
      },
    },
    handler: async (args, ctx) => {
      const qs = new URLSearchParams()
      if (optStr(args, 'courseId')) qs.set('course', optStr(args, 'courseId')!)
      if (optStr(args, 'scope') === 'all') qs.set('scope', 'all')
      const suffix = qs.toString() ? `?${qs.toString()}` : ''
      const res = await callJsonOrThrow(ctx, 'GET', `/api/admin/quizzes${suffix}`)
      return okToolResult(res)
    },
  },
  {
    definition: {
      name: 'quiz_get',
      description: 'Get a quiz with all its questions, settings, revision, and past live runs.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        required: ['quizId'],
        properties: {
          quizId: { type: 'string', description: 'Quiz ID.' },
          includeRuns: { type: 'boolean', description: 'Also fetch the list of past runs (default true).' },
        },
      },
    },
    handler: async (args, ctx) => {
      const quizId = strArg(args, 'quizId', true)
      const quiz = await callJsonOrThrow<Record<string, unknown>>(
        ctx,
        'GET',
        `/api/admin/quizzes/${encodeURIComponent(quizId)}`,
      )
      if (optBool(args, 'includeRuns') === false) return okToolResult(quiz)
      const runs = await callJsonOrThrow<{ runs: unknown[] }>(
        ctx,
        'GET',
        `/api/admin/quizzes/${encodeURIComponent(quizId)}/runs`,
      )
      return okToolResult({ ...quiz, runs: runs.runs })
    },
  },
  {
    definition: {
      name: 'quiz_save',
      description:
        'Create a new quiz (when `quizId` is omitted) or update an existing quiz title, description, courseId, settings, and questions (`single`, `multiple`, `truefalse`, `number`, `text`, `order`, `poll`). Accepts ergonomic question shorthand (`options: ["A", "B"]`, `correctIndex: 0`, `code: "..."`, `formula: "..."`). Automatically handles optimistic concurrency revision.',
      inputSchema: {
        type: 'object',
        properties: {
          quizId: { type: 'string', description: 'Existing quiz ID to update; omit to create a new quiz.' },
          title: { type: 'string', description: 'Quiz title.' },
          description: { type: 'string', description: 'Optional quiz description.' },
          courseId: { type: ['string', 'null'] as unknown as 'string', description: 'Optional course ID (`null` for standalone).' },
          settings: {
            type: 'object',
            description: 'Quiz settings: `{ board?: "every" | "end", shuffle?: boolean }`.',
          },
          questions: {
            type: 'array',
            description:
              'Array of questions. Each item supports `kind` ("single"|"multiple"|"truefalse"|"number"|"text"|"order"|"poll"), `prompt`, `options` (array of strings or `{id,text}`), `correctIndex` / `correctIndices` / `correct`, `truth` (boolean), `number` (number or `{value,tolerance}`), `accepted` (string[]), `code` / `formula`, `explanation`, `timeLimit` (5..300s), `points` ("standard"|"double"|"none"), `speed` (boolean).',
            items: { type: 'object' },
          },
        },
      },
    },
    handler: async (args, ctx) => {
      let quizId = optStr(args, 'quizId')?.trim()
      let current: {
        id: string
        revision: number
        title: string
        description: string
        courseId: string | null
        settings: Record<string, unknown>
        questions: Record<string, unknown>[]
      }

      if (!quizId) {
        const title = optStr(args, 'title')?.trim() || 'Новый квиз'
        current = await callJsonOrThrow(ctx, 'POST', '/api/admin/quizzes', {
          body: {
            title,
            ...(args.courseId !== undefined ? { courseId: args.courseId } : {}),
          },
        })
        quizId = current.id
      } else {
        current = await callJsonOrThrow(
          ctx,
          'GET',
          `/api/admin/quizzes/${encodeURIComponent(quizId)}`,
        )
      }

      const rawQuestions = Array.isArray(args.questions)
        ? (args.questions as Record<string, unknown>[])
        : current.questions
      const normalizedQuestions = rawQuestions.map((q, idx) => normalizeQuizQuestion(q ?? {}, idx))
      const settings =
        args.settings !== undefined
          ? normalizeQuizSettings(args.settings)
          : normalizeQuizSettings(current.settings)

      const saved = await callJsonOrThrow(
        ctx,
        'PUT',
        `/api/admin/quizzes/${encodeURIComponent(quizId)}`,
        {
          body: {
            revision: current.revision,
            title: optStr(args, 'title')?.trim() ?? current.title,
            description: optStr(args, 'description') ?? current.description,
            courseId: args.courseId !== undefined ? args.courseId : current.courseId,
            settings,
            questions: normalizedQuestions,
          },
        },
      )
      return okToolResult(saved)
    },
  },
  {
    definition: {
      name: 'quiz_delete',
      description: 'Delete a quiz (or duplicate it when `action: "duplicate"`, or delete a past quiz run when `runId` is specified).',
      inputSchema: {
        type: 'object',
        properties: {
          quizId: { type: 'string', description: 'Quiz ID (for `delete` or `duplicate`).' },
          runId: { type: 'string', description: 'Optional quiz run ID to delete a specific historical run instead of the quiz.' },
          action: {
            type: 'string',
            enum: ['delete', 'duplicate'],
            description: 'Default "delete"; pass "duplicate" to clone a quiz.',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const action = optStr(args, 'action') ?? 'delete'
      const runId = optStr(args, 'runId')?.trim()
      if (runId) {
        return okToolResult(
          await callJsonOrThrow(ctx, 'DELETE', `/api/admin/quiz-runs/${encodeURIComponent(runId)}`),
        )
      }
      const quizId = strArg(args, 'quizId', true)
      if (action === 'duplicate') {
        return okToolResult(
          await callJsonOrThrow(
            ctx,
            'POST',
            `/api/admin/quizzes/${encodeURIComponent(quizId)}/duplicate`,
          ),
        )
      }
      return okToolResult(
        await callJsonOrThrow(ctx, 'DELETE', `/api/admin/quizzes/${encodeURIComponent(quizId)}`),
      )
    },
  },
  {
    definition: {
      name: 'quiz_live_control',
      description:
        'Start and control a live hall quiz in real time without opening a browser tab: `open_lobby` (mints PIN for `/q/<pin>`), `status`, `start` (begins question 1), `next` (advances question / leaderboard), `reveal` (closes timer & reveals answer early), `lock` / `unlock` (lobby join lock), `kick` (removes a player), `end` (finishes the quiz run).',
      inputSchema: {
        type: 'object',
        required: ['action'],
        properties: {
          action: {
            type: 'string',
            enum: ['open_lobby', 'status', 'start', 'next', 'reveal', 'lock', 'unlock', 'kick', 'end'],
            description: 'Live quiz host action.',
          },
          quizId: { type: 'string', description: 'Quiz ID (required for `open_lobby`).' },
          runId: { type: 'string', description: 'Active run ID (required for `status`, `start`, `next`, `reveal`, `lock`, `unlock`, `kick`, `end`).' },
          locked: { type: 'boolean', description: 'Optional explicit lock boolean for `lock`/`unlock`.' },
          playerId: { type: 'string', description: 'Player ID to remove (required for `kick`).' },
        },
      },
    },
    handler: async (args, ctx) => {
      const action = strArg(args, 'action', true)

      if (action === 'open_lobby') {
        const quizId = strArg(args, 'quizId', true)
        const started = await callJsonOrThrow<{ runId: string; pin: string }>(
          ctx,
          'POST',
          `/api/admin/quizzes/${encodeURIComponent(quizId)}/runs`,
        )
        const state = liveQuizControlView(started.runId)
        return okToolResult({
          ...started,
          joinUrl: `${ctx.publicUrl}/q/${started.pin}`,
          live: state,
        })
      }

      const runId = strArg(args, 'runId', true)
      // Verify teacher scope (`canSeeQuiz`) through the admin quiz-run endpoint first
      await callJsonOrThrow(ctx, 'GET', `/api/admin/quiz-runs/${encodeURIComponent(runId)}`)

      if (action === 'status') {
        const view = liveQuizControlView(runId)
        return okToolResult({
          runId,
          active: view !== null,
          live: view,
          ...(view ? { joinUrl: `${ctx.publicUrl}/q/${view.pin}` } : {}),
        })
      }

      let controlAction: QuizHostControlAction
      if (action === 'start') controlAction = { kind: 'start' }
      else if (action === 'next') controlAction = { kind: 'next' }
      else if (action === 'reveal') controlAction = { kind: 'reveal' }
      else if (action === 'lock') controlAction = { kind: 'lock', on: optBool(args, 'locked') ?? true }
      else if (action === 'unlock') controlAction = { kind: 'lock', on: false }
      else if (action === 'kick') {
        const playerId = strArg(args, 'playerId', true)
        controlAction = { kind: 'kick', playerId }
      } else if (action === 'end') {
        controlAction = { kind: 'end' }
      } else {
        throw new McpToolError(`Unsupported live quiz action "${action}"`, 400)
      }

      const view = controlQuizRun(runId, controlAction)
      if (!view) {
        throw new McpToolError(`Quiz run "${runId}" is no longer active`, 409)
      }
      return okToolResult({
        runId,
        action,
        ...(view.pin ? { joinUrl: `${ctx.publicUrl}/q/${view.pin}` } : {}),
        live: view,
      })
    },
  },
  {
    definition: {
      name: 'quiz_results',
      description:
        'Fetch or export results of a quiz run (`format: "json" | "csv" | "xlsx"`). In local `colloq mcp` mode, pass `saveToPath` to write `.csv` or `.xlsx` directly to disk.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        required: ['runId'],
        properties: {
          runId: { type: 'string', description: 'Quiz run ID.' },
          format: {
            type: 'string',
            enum: ['json', 'csv', 'xlsx'],
            description: 'Result format (default "json").',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const runId = strArg(args, 'runId', true)
      const format = optStr(args, 'format') ?? 'json'
      const base = `/api/admin/quiz-runs/${encodeURIComponent(runId)}`

      if (format === 'json') {
        return okToolResult(await callJsonOrThrow(ctx, 'GET', base))
      }
      if (format === 'csv') {
        const { bytes } = await callBinaryOrThrow(ctx, 'GET', `${base}/results.csv`)
        return okToolResult({
          runId,
          format: 'csv',
          fileName: `quiz-${runId}.csv`,
          encoding: 'utf8',
          content: bytes.toString('utf8'),
        })
      }
      if (format === 'xlsx') {
        const { bytes } = await callBinaryOrThrow(ctx, 'GET', `${base}/results.xlsx`)
        return okToolResult({
          runId,
          format: 'xlsx',
          fileName: `quiz-${runId}.xlsx`,
          encoding: 'base64',
          bytes: bytes.length,
          contentBase64: bytes.toString('base64'),
        })
      }
      throw new McpToolError(`Unsupported format "${format}"`, 400)
    },
  },

  /* ==================================== 5. Trainers & Post-Class Tests */
  {
    definition: {
      name: 'trainers_list',
      description:
        'List all Trainers & Post-Class Tests ("Тесты и тренажёры"), available built-in starter packs (`numpy-100`, `pandas-100`, `class-check-20`), and Zygote Python runner status.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          courseId: { type: 'string', description: 'Optional courseId filter.' },
          scope: { type: 'string', enum: ['mine', 'all'], description: 'Scope ("mine" or "all" for owner).' },
        },
      },
    },
    handler: async (args, ctx) => {
      const qs = new URLSearchParams()
      if (optStr(args, 'courseId')) qs.set('course', optStr(args, 'courseId')!)
      if (optStr(args, 'scope') === 'all') qs.set('scope', 'all')
      const suffix = qs.toString() ? `?${qs.toString()}` : ''
      return okToolResult(await callJsonOrThrow(ctx, 'GET', `/api/admin/trainers${suffix}`))
    },
  },
  {
    definition: {
      name: 'trainer_get',
      description:
        'Get full details of a Trainer / Post-Class Test, including scoring rules, chapters, all exercise items (starter code, reference solutions, visible & hidden tests, verification state), and readiness.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        required: ['trainerId'],
        properties: {
          trainerId: { type: 'string', description: 'Trainer ID.' },
        },
      },
    },
    handler: async (args, ctx) => {
      const trainerId = strArg(args, 'trainerId', true)
      const view = await callJsonOrThrow<Record<string, unknown>>(
        ctx,
        'GET',
        `/api/admin/trainers/${encodeURIComponent(trainerId)}`,
      )
      const trainerObj = view.trainer as { slug?: string } | undefined
      return okToolResult({
        ...view,
        studentUrl: trainerObj?.slug ? `${ctx.publicUrl}/t/${trainerObj.slug}` : undefined,
      })
    },
  },
  {
    definition: {
      name: 'trainer_create',
      description:
        'Create a new Trainer or Post-Class Test: empty (`preset: "drill" | "post_class" | "exam"`), from a built-in pack (`packId: "numpy-100" | "pandas-100" | "class-check-20"`), or imported from a `.ipynb` notebook or `.trainer.json` bundle (`importFormat` + `importContent`).',
      inputSchema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Trainer title.' },
          slug: { type: 'string', description: 'Optional URL slug (`/t/<slug>`).' },
          preset: {
            type: 'string',
            enum: ['drill', 'post_class', 'exam'],
            description: 'Scoring & timer preset ("drill" for self-paced practice like Pandas 100, "post_class" for timed post-class check with leaderboard, "exam" for strict exam).',
          },
          packId: {
            type: 'string',
            description: 'Optional built-in pack ID (`"numpy-100"`, `"pandas-100"`, `"class-check-20"`).',
          },
          environment: { type: 'string', description: 'Python environment name (default "base").' },
          courseId: { type: 'string', description: 'Optional course ID.' },
          importFormat: {
            type: 'string',
            enum: ['ipynb', 'json'],
            description: 'Set to "ipynb" or "json" when importing from `importContent` (or `localPath` in `colloq mcp`).',
          },
          importContent: {
            type: 'string',
            description: 'Raw `.ipynb` or `.trainer.json` content to import.',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const importFormat = optStr(args, 'importFormat')
      const importContent = optStr(args, 'importContent')

      if (importFormat && importContent) {
        const created = await callJsonOrThrow<Record<string, unknown>>(
          ctx,
          'POST',
          '/api/admin/trainers/import',
          {
            body: {
              format: importFormat,
              content: importContent,
              title: optStr(args, 'title'),
              slug: optStr(args, 'slug'),
              environment: optStr(args, 'environment'),
              courseId: optStr(args, 'courseId') ?? null,
            },
          },
        )
        const t = created.trainer as { slug?: string } | undefined
        return okToolResult({
          ...created,
          studentUrl: t?.slug ? `${ctx.publicUrl}/t/${t.slug}` : undefined,
        })
      }

      const created = await callJsonOrThrow<Record<string, unknown>>(
        ctx,
        'POST',
        '/api/admin/trainers',
        {
          body: {
            title: optStr(args, 'title'),
            slug: optStr(args, 'slug'),
            preset: optStr(args, 'preset'),
            packId: optStr(args, 'packId'),
            environment: optStr(args, 'environment'),
            courseId: optStr(args, 'courseId') ?? null,
          },
        },
      )
      const t = created.trainer as { slug?: string } | undefined
      return okToolResult({
        ...created,
        studentUrl: t?.slug ? `${ctx.publicUrl}/t/${t.slug}` : undefined,
      })
    },
  },
  {
    definition: {
      name: 'trainer_update',
      description:
        'Update a Trainer settings (`title`, `slug`, `blurb`, `description`, `preset`, `scoring`, `chapters`, `startsAt`, `deadlineAt`, `environment`, `courseId`) and/or execute a lifecycle transition (`open`, `finish`, `reopen`, `hide`, `show`, `release_board`, `delete`).',
      inputSchema: {
        type: 'object',
        required: ['trainerId'],
        properties: {
          trainerId: { type: 'string', description: 'Trainer ID.' },
          patch: {
            type: 'object',
            description:
              'Fields to update (`title`, `slug`, `blurb`, `description`, `preset`, `scoring`, `chapters`, `startsAt`, `deadlineAt`, `environment`, `courseId`).',
          },
          lifecycle: {
            type: 'string',
            enum: ['open', 'finish', 'reopen', 'hide', 'show', 'release_board', 'delete'],
            description: 'Optional lifecycle action to perform after applying `patch`.',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const trainerId = strArg(args, 'trainerId', true)
      const base = `/api/admin/trainers/${encodeURIComponent(trainerId)}`
      let result: unknown = null

      if (args.patch && typeof args.patch === 'object') {
        result = await callJsonOrThrow(ctx, 'PATCH', base, { body: args.patch })
      }

      const lifecycle = optStr(args, 'lifecycle')
      if (lifecycle) {
        if (lifecycle === 'delete') {
          return okToolResult(await callJsonOrThrow(ctx, 'DELETE', base))
        }
        const actionPath = lifecycle === 'release_board' ? 'release-board' : lifecycle
        result = await callJsonOrThrow(ctx, 'POST', `${base}/${actionPath}`)
      }

      if (!result) {
        result = await callJsonOrThrow(ctx, 'GET', base)
      }
      return okToolResult(result)
    },
  },
  {
    definition: {
      name: 'trainer_item_save',
      description:
        'Add, batch-add, update, delete, or reorder items in a Trainer (`code` function/script items, `expr` one-liner Pandas/NumPy expression items, or `single`/`multiple`/`truefalse`/`number`/`text` questions). Updating executable items automatically triggers Zygote reference verification.',
      inputSchema: {
        type: 'object',
        required: ['trainerId', 'action'],
        properties: {
          trainerId: { type: 'string', description: 'Trainer ID.' },
          action: {
            type: 'string',
            enum: ['add', 'update', 'delete', 'reorder'],
            description: 'Item operation.',
          },
          itemId: { type: 'string', description: 'Item ID (required for `update` and `delete`).' },
          item: {
            type: 'object',
            description:
              'Single item payload for `add` or `update` (`kind`, `title`, `prompt`, `points`, `chapterId`, `starterCode`, `setupCode`, `visibleTests`, `hiddenTests`, `referenceCode`, `forbiddenConstructs`, `requiredConstructs`, `hints`, or quiz-style `options`/`correct`/`number`/`accepted`/`explanation`).',
          },
          items: {
            type: 'array',
            items: { type: 'object' },
            description: 'Optional batch array of item payloads for `add` (adds multiple exercises in one call).',
          },
          itemIds: {
            type: 'array',
            items: { type: 'string' },
            description: 'Ordered array of all item IDs (required for `reorder`).',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const trainerId = strArg(args, 'trainerId', true)
      const action = strArg(args, 'action', true)
      const base = `/api/admin/trainers/${encodeURIComponent(trainerId)}/items`

      if (action === 'add') {
        const batch = Array.isArray(args.items)
          ? args.items
          : args.item && typeof args.item === 'object'
            ? [args.item]
            : []
        if (batch.length === 0) {
          throw new McpToolError('Provide "item" or "items" for trainer_item_save action="add"', 400)
        }
        let lastView: unknown = null
        for (const entry of batch) {
          lastView = await callJsonOrThrow(ctx, 'POST', base, { body: entry })
        }
        return okToolResult(lastView)
      }

      if (action === 'update') {
        const itemId = strArg(args, 'itemId', true)
        if (!args.item || typeof args.item !== 'object') {
          throw new McpToolError('"item" object is required for action="update"', 400)
        }
        return okToolResult(
          await callJsonOrThrow(ctx, 'PATCH', `${base}/${encodeURIComponent(itemId)}`, {
            body: args.item,
          }),
        )
      }

      if (action === 'delete') {
        const itemId = strArg(args, 'itemId', true)
        return okToolResult(
          await callJsonOrThrow(ctx, 'DELETE', `${base}/${encodeURIComponent(itemId)}`),
        )
      }

      if (action === 'reorder') {
        if (!Array.isArray(args.itemIds)) {
          throw new McpToolError('"itemIds" array is required for action="reorder"', 400)
        }
        return okToolResult(
          await callJsonOrThrow(ctx, 'PUT', `${base}/order`, {
            body: { itemIds: args.itemIds.map(String) },
          }),
        )
      }

      throw new McpToolError(`Unknown trainer_item_save action "${action}"`, 400)
    },
  },
  {
    definition: {
      name: 'trainer_verify',
      description:
        'Verify reference solutions against visible & hidden tests in the Python Zygote runner (either a single `itemId` or all executable items in the trainer). Pass `waitMs` (e.g. 10000) to poll until verification finishes and return pass/fail diagnostics.',
      inputSchema: {
        type: 'object',
        required: ['trainerId'],
        properties: {
          trainerId: { type: 'string', description: 'Trainer ID.' },
          itemId: { type: 'string', description: 'Optional single item ID; omit to verify all executable items.' },
          waitMs: {
            type: 'number',
            description: 'Milliseconds to wait for verification to complete (default 8000, max 30000).',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const trainerId = strArg(args, 'trainerId', true)
      const itemId = optStr(args, 'itemId')?.trim()
      const base = `/api/admin/trainers/${encodeURIComponent(trainerId)}`

      let view = await callJsonOrThrow<{
        items: { id: string; kind: string; verified: boolean; verifyState?: string }[]
        ready: unknown
      }>(
        ctx,
        'POST',
        itemId ? `${base}/items/${encodeURIComponent(itemId)}/verify` : `${base}/verify-all`,
      )

      const waitBudget = Math.max(0, Math.min(30_000, optNum(args, 'waitMs') ?? 8000))
      if (waitBudget > 0) {
        const deadline = Date.now() + waitBudget
        while (Date.now() < deadline) {
          const pending = (view.items ?? []).some((it) => {
            if (itemId && it.id !== itemId) return false
            if (it.kind !== 'code' && it.kind !== 'expr') return false
            return it.verifyState === 'pending' || it.verifyState === 'running'
          })
          if (!pending) break
          await sleep(200)
          view = await callJsonOrThrow(ctx, 'GET', base)
        }
      }

      return okToolResult(view)
    },
  },
  {
    definition: {
      name: 'trainer_gradebook',
      description:
        'Read the Trainer gradebook & leaderboard, inspect student submission attempts, grant extra minutes or reset a student personal timer (`timerAction`), or remove an entrant.',
      inputSchema: {
        type: 'object',
        required: ['trainerId'],
        properties: {
          trainerId: { type: 'string', description: 'Trainer ID.' },
          includeAttempts: { type: 'boolean', description: 'Also fetch recent code/answer attempts.' },
          filterEntrantId: { type: 'string', description: 'Optional entrantId filter for attempts.' },
          filterItemId: { type: 'string', description: 'Optional itemId filter for attempts.' },
          timerAction: {
            type: 'object',
            description:
              'Optional student timer intervention: `{ entrantId: string, action: "extend" | "reset" | "remove_entrant", minutes?: number }`.',
            properties: {
              entrantId: { type: 'string' },
              action: { type: 'string', enum: ['add', 'extend', 'reset', 'remove_entrant'] },
              minutes: { type: 'number' },
            },
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const trainerId = strArg(args, 'trainerId', true)
      const base = `/api/admin/trainers/${encodeURIComponent(trainerId)}`

      if (args.timerAction && typeof args.timerAction === 'object') {
        const ta = args.timerAction as Record<string, unknown>
        const entrantId = String(ta.entrantId ?? '').trim()
        const act = String(ta.action ?? '')
        if (!entrantId) throw new McpToolError('timerAction.entrantId is required', 400)
        if (act === 'remove_entrant') {
          await callJsonOrThrow(ctx, 'DELETE', `${base}/entrants/${encodeURIComponent(entrantId)}`)
        } else if (act === 'add' || act === 'extend' || act === 'reset') {
          await callJsonOrThrow(
            ctx,
            'POST',
            `${base}/entrants/${encodeURIComponent(entrantId)}/timer`,
            {
              body:
                act === 'reset'
                  ? { action: 'reset' }
                  : { action: 'add', minutes: Number(ta.minutes ?? 10) },
            },
          )
        } else {
          throw new McpToolError(`Unknown timerAction.action "${act}"`, 400)
        }
      }

      const results = await callJsonOrThrow<Record<string, unknown>>(ctx, 'GET', `${base}/results`)
      if (!optBool(args, 'includeAttempts')) {
        return okToolResult(results)
      }
      const qs = new URLSearchParams()
      if (optStr(args, 'filterEntrantId')) qs.set('entrantId', optStr(args, 'filterEntrantId')!)
      if (optStr(args, 'filterItemId')) qs.set('itemId', optStr(args, 'filterItemId')!)
      const suffix = qs.toString() ? `?${qs.toString()}` : ''
      const attempts = await callJsonOrThrow(ctx, 'GET', `${base}/attempts${suffix}`)
      return okToolResult({ ...results, attempts })
    },
  },
  {
    definition: {
      name: 'trainer_export',
      description:
        'Export Trainer gradebook (`format: "csv"` or 3-sheet `"xlsx"`) or full reusable authoring bundle (`format: "json"`, `.trainer.json` with reference solutions and hidden tests). Supports `saveToPath` in `colloq mcp`.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        required: ['trainerId'],
        properties: {
          trainerId: { type: 'string', description: 'Trainer ID.' },
          format: {
            type: 'string',
            enum: ['csv', 'xlsx', 'json'],
            description: 'Export format ("csv" gradebook, "xlsx" 3-sheet workbook, or "json" portable .trainer.json spec).',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const trainerId = strArg(args, 'trainerId', true)
      const format = optStr(args, 'format') ?? 'csv'
      const base = `/api/admin/trainers/${encodeURIComponent(trainerId)}`

      if (format === 'json') {
        const spec = await callJsonOrThrow(ctx, 'GET', `${base}/export.json`)
        return okToolResult({
          trainerId,
          format: 'json',
          fileName: `trainer-${trainerId}.trainer.json`,
          encoding: 'utf8',
          content: JSON.stringify(spec, null, 2),
          spec,
        })
      }
      if (format === 'csv') {
        const { bytes } = await callBinaryOrThrow(ctx, 'GET', `${base}/results.csv`)
        return okToolResult({
          trainerId,
          format: 'csv',
          fileName: `trainer-${trainerId}-results.csv`,
          encoding: 'utf8',
          content: bytes.toString('utf8'),
        })
      }
      if (format === 'xlsx') {
        const { bytes } = await callBinaryOrThrow(ctx, 'GET', `${base}/results.xlsx`)
        return okToolResult({
          trainerId,
          format: 'xlsx',
          fileName: `trainer-${trainerId}-results.xlsx`,
          encoding: 'base64',
          bytes: bytes.length,
          contentBase64: bytes.toString('base64'),
        })
      }
      throw new McpToolError(`Unsupported trainer export format "${format}"`, 400)
    },
  },

  /* ===================================================== 6. Competitions */
  {
    definition: {
      name: 'competitions_list',
      description:
        'List all ML/data competitions visible to the teacher, along with baseline status, best scores, deadlines, and live evaluation queue state.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          scope: { type: 'string', enum: ['mine', 'all'], description: 'Scope ("mine" or "all" for owner).' },
        },
      },
    },
    handler: async (args, ctx) => {
      const scope = optStr(args, 'scope') === 'all' ? '?scope=all' : ''
      return okToolResult(await callJsonOrThrow(ctx, 'GET', `/api/admin/competitions${scope}`))
    },
  },
  {
    definition: {
      name: 'competition_get',
      description:
        'Get full details of a competition: configuration, `submissionKind` (`"notebook"` or `"file"`), `answerFile`, metric code, open dataset files, sealed hidden test files, solution header metadata, baseline check status, and readiness check.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        required: ['competitionId'],
        properties: {
          competitionId: { type: 'string', description: 'Competition ID.' },
        },
      },
    },
    handler: async (args, ctx) => {
      const competitionId = strArg(args, 'competitionId', true)
      const view = await callJsonOrThrow<Record<string, unknown>>(
        ctx,
        'GET',
        `/api/admin/competitions/${encodeURIComponent(competitionId)}`,
      )
      const c = view.competition as { slug?: string } | undefined
      return okToolResult({
        ...view,
        publicUrl: c?.slug ? `${ctx.publicUrl}/k/${c.slug}` : undefined,
      })
    },
  },
  {
    definition: {
      name: 'competition_save',
      description:
        'Create a new competition (when `competitionId` is omitted) or update its settings & Python scoring metric. Supports both `"notebook"` and `"file"` submission modes, custom `answerFile` (`submission.csv`, `predictions.json`, `masks.zip`), built-in `metricPreset` (`RMSE`, `MAE`, `MAPE`, `ROC_AUC`, `F1`, `Accuracy`, `QWK`, `LogLoss`, `file_template`), or custom Python `metric`.',
      inputSchema: {
        type: 'object',
        properties: {
          competitionId: { type: 'string', description: 'Existing competition ID to update; omit to create.' },
          title: { type: 'string', description: 'Competition title.' },
          slug: { type: 'string', description: 'URL slug (`/k/<slug>`).' },
          patch: {
            type: 'object',
            description:
              'Competition fields (`title`, `slug`, `blurb`, `description`, `submissionKind`: "notebook"|"file", `answerFile`, `publicPercent`, `environment`, `limits`: `{ wallSeconds, memoryMb, cpus, perDay, gpu }`, `startsAt`, `deadlineAt`, `privateRelease`: "auto"|"manual", `scoring`: "chosen"|"bestPublic"|"last", `boardVisibility`: "public"|"entrants", `lateSubmissions`, `outputPolicy`: "brief"|"full", `courseId`).',
          },
          metricPreset: {
            type: 'string',
            enum: ['RMSE', 'MAE', 'MAPE', 'ROC_AUC', 'F1', 'Accuracy', 'QWK', 'LogLoss', 'file_template'],
            description: 'Optional ready-to-run Python metric template.',
          },
          metricColumns: {
            type: 'object',
            description: 'Optional `{ idColumn, targetColumn }` for CSV metric presets (defaults to solution.csv columns or `{ id: "id", target: "target" }`).',
            properties: {
              idColumn: { type: 'string' },
              targetColumn: { type: 'string' },
            },
          },
          metric: {
            type: 'object',
            description: 'Explicit metric `{ name: string, direction: "lower" | "higher", code: string }`.',
            properties: {
              name: { type: 'string' },
              direction: { type: 'string', enum: ['lower', 'higher'] },
              code: { type: 'string' },
            },
          },
        },
      },
    },
    handler: async (args, ctx) => {
      let competitionId = optStr(args, 'competitionId')?.trim()
      let view: Record<string, unknown>

      if (!competitionId) {
        const patchObj =
          args.patch && typeof args.patch === 'object' ? (args.patch as Record<string, unknown>) : {}
        const title = optStr(args, 'title')?.trim() || String(patchObj.title ?? '').trim()
        const slug = optStr(args, 'slug')?.trim() || String(patchObj.slug ?? '').trim()
        if (!title || !slug) {
          throw new McpToolError('Creating a competition requires "title" and "slug"', 400)
        }
        view = await callJsonOrThrow(ctx, 'POST', '/api/admin/competitions', {
          body: { title, slug },
        })
        competitionId = String((view.competition as { id: string }).id)
      } else {
        view = await callJsonOrThrow(
          ctx,
          'GET',
          `/api/admin/competitions/${encodeURIComponent(competitionId)}`,
        )
      }

      const patchPayload: Record<string, unknown> =
        args.patch && typeof args.patch === 'object'
          ? { ...(args.patch as Record<string, unknown>) }
          : {}
      if (optStr(args, 'title') && patchPayload.title === undefined) {
        patchPayload.title = optStr(args, 'title')
      }
      if (optStr(args, 'slug') && patchPayload.slug === undefined) {
        patchPayload.slug = optStr(args, 'slug')
      }

      if (Object.keys(patchPayload).length > 0) {
        view = await callJsonOrThrow(
          ctx,
          'PATCH',
          `/api/admin/competitions/${encodeURIComponent(competitionId)}`,
          { body: patchPayload },
        )
      }

      const presetName = optStr(args, 'metricPreset')?.trim()
      if (presetName) {
        const colsArg =
          args.metricColumns && typeof args.metricColumns === 'object'
            ? (args.metricColumns as Record<string, unknown>)
            : {}
        const solCols = ((view.solution as { columns?: string[] } | null)?.columns ?? []).filter(
          (c) => c.toLowerCase() !== 'usage',
        )
        const generated = buildCompetitionMetricPreset(presetName, {
          idColumn: typeof colsArg.idColumn === 'string' ? colsArg.idColumn : solCols[0],
          targetColumn: typeof colsArg.targetColumn === 'string' ? colsArg.targetColumn : solCols[1],
        })
        view = await callJsonOrThrow(
          ctx,
          'PUT',
          `/api/admin/competitions/${encodeURIComponent(competitionId)}/metric`,
          { body: generated },
        )
      }

      if (args.metric && typeof args.metric === 'object') {
        view = await callJsonOrThrow(
          ctx,
          'PUT',
          `/api/admin/competitions/${encodeURIComponent(competitionId)}/metric`,
          { body: args.metric },
        )
      }

      const c = view.competition as { slug?: string } | undefined
      return okToolResult({
        ...view,
        publicUrl: c?.slug ? `${ctx.publicUrl}/k/${c.slug}` : undefined,
      })
    },
  },
  {
    definition: {
      name: 'competition_upload_asset',
      description:
        'Upload or delete competition data & evaluation files: `kind: "open_data"` (participant `data/` files), `"sealed_test"` (hidden evaluation test replacing an open example in `data/`), `"solution"` (ground-truth answers), or `"baseline"` (sample `.ipynb` notebook or sample answer file in `"file"` mode). In `colloq mcp`, pass `localPath` to stream directly from disk.',
      inputSchema: {
        type: 'object',
        required: ['competitionId', 'kind'],
        properties: {
          competitionId: { type: 'string', description: 'Competition ID.' },
          kind: {
            type: 'string',
            enum: ['open_data', 'sealed_test', 'solution', 'baseline'],
            description: 'Asset category.',
          },
          action: {
            type: 'string',
            enum: ['upload', 'delete'],
            description: 'Default "upload"; pass "delete" to remove an open_data, sealed_test, or solution file.',
          },
          fileName: {
            type: 'string',
            description: 'File name (e.g. "train.csv", "test.csv", "solution.csv", "baseline.ipynb").',
          },
          targetName: {
            type: 'string',
            description: 'For `sealed_test`: target file name inside `data/` that this hidden file replaces (defaults to `fileName`).',
          },
          content: {
            type: 'string',
            description: 'File text or base64 content (or use `localPath` in `colloq mcp`).',
          },
          encoding: {
            type: 'string',
            enum: ['utf8', 'base64'],
            description: 'Encoding of `content` (default "utf8").',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const competitionId = strArg(args, 'competitionId', true)
      const kind = strArg(args, 'kind', true)
      const action = optStr(args, 'action') ?? 'upload'
      const base = `/api/admin/competitions/${encodeURIComponent(competitionId)}`

      if (action === 'delete') {
        if (kind === 'solution') {
          return okToolResult(await callJsonOrThrow(ctx, 'DELETE', `${base}/solution`))
        }
        const fileName = strArg(args, 'fileName', true)
        if (kind === 'open_data') {
          return okToolResult(
            await callJsonOrThrow(ctx, 'DELETE', `${base}/files/${encodeURIComponent(fileName)}`),
          )
        }
        if (kind === 'sealed_test') {
          return okToolResult(
            await callJsonOrThrow(ctx, 'DELETE', `${base}/sealed/${encodeURIComponent(fileName)}`),
          )
        }
        throw new McpToolError(`Delete is not supported for asset kind "${kind}"`, 400)
      }

      const fileName = strArg(args, 'fileName', true)
      const rawContent = optStr(args, 'content')
      if (rawContent === undefined) {
        throw new McpToolError(
          'Missing "content" (or pass "localPath" when connected via local `colloq mcp`)',
          400,
        )
      }
      const bytes =
        optStr(args, 'encoding') === 'base64'
          ? Buffer.from(rawContent, 'base64')
          : Buffer.from(rawContent, 'utf8')

      if (kind === 'open_data') {
        return okToolResult(
          await callMultipartOrThrow(ctx, `${base}/files`, [{ name: fileName, bytes }]),
        )
      }
      if (kind === 'sealed_test') {
        const target = (optStr(args, 'targetName') ?? fileName).trim().replace(/^\/?data\//, '')
        return okToolResult(
          await callMultipartOrThrow(
            ctx,
            `${base}/sealed`,
            [{ name: fileName, bytes }],
            { name: target },
          ),
        )
      }
      if (kind === 'solution') {
        return okToolResult(
          await callMultipartOrThrow(ctx, `${base}/solution`, [{ name: fileName, bytes }]),
        )
      }
      if (kind === 'baseline') {
        return okToolResult(
          await callMultipartOrThrow(ctx, `${base}/baseline`, [{ name: fileName, bytes }]),
        )
      }
      throw new McpToolError(`Unknown competition asset kind "${kind}"`, 400)
    },
  },
  {
    definition: {
      name: 'competition_verify_and_lifecycle',
      description:
        'Run competition baseline / metric checks (`check_baseline`, `check_metric`) or transition competition lifecycle (`open`, `finish`, `unpublish`, `republish`, `release_private`). Set `waitMs` on `check_baseline`/`check_metric` to wait for scoring and inspect baseline score or errors right away.',
      inputSchema: {
        type: 'object',
        required: ['competitionId', 'action'],
        properties: {
          competitionId: { type: 'string', description: 'Competition ID.' },
          action: {
            type: 'string',
            enum: [
              'check_baseline',
              'check_metric',
              'open',
              'finish',
              'unpublish',
              'republish',
              'release_private',
            ],
            description: 'Verification or lifecycle action.',
          },
          waitMs: {
            type: 'number',
            description: 'Optional milliseconds (up to 30000) to wait for `check_baseline` / `check_metric` to finish.',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const competitionId = strArg(args, 'competitionId', true)
      const action = strArg(args, 'action', true)
      const base = `/api/admin/competitions/${encodeURIComponent(competitionId)}`

      const endpointMap: Record<string, string> = {
        check_baseline: `${base}/baseline/check`,
        check_metric: `${base}/metric/check`,
        open: `${base}/open`,
        finish: `${base}/finish`,
        unpublish: `${base}/unpublish`,
        republish: `${base}/republish`,
        release_private: `${base}/private-board`,
      }
      const targetUrl = endpointMap[action]
      if (!targetUrl) throw new McpToolError(`Unknown competition action "${action}"`, 400)

      let view = await callJsonOrThrow<Record<string, unknown>>(ctx, 'POST', targetUrl)

      const waitBudget = Math.max(0, Math.min(30_000, optNum(args, 'waitMs') ?? 0))
      if ((action === 'check_baseline' || action === 'check_metric') && waitBudget > 0) {
        const deadline = Date.now() + waitBudget
        while (Date.now() < deadline) {
          const cur = await callJsonOrThrow<Record<string, unknown>>(ctx, 'GET', base)
          view = cur
          const baseline = cur.baseline as { submission?: { state?: string } } | null | undefined
          const st = baseline?.submission?.state
          if (st && st !== 'queued' && st !== 'running') break
          await sleep(250)
        }
      }

      return okToolResult(view)
    },
  },
  {
    definition: {
      name: 'competition_submissions',
      description:
        'List or inspect competition submissions, rerun a notebook submission, rescore one or all submissions after a metric change, or download a submitted answer / executed notebook.',
      inputSchema: {
        type: 'object',
        required: ['competitionId', 'action'],
        properties: {
          competitionId: { type: 'string', description: 'Competition ID.' },
          action: {
            type: 'string',
            enum: ['list', 'detail', 'rerun', 'rescore', 'rescore_all', 'download_answer', 'download_file'],
            description: 'Submission operation.',
          },
          submissionId: { type: 'string', description: 'Submission ID (required for `detail`, `rerun`, `rescore`, `download_answer`, `download_file`).' },
          fileName: { type: 'string', description: 'Result artifact file name for `download_file` (e.g. "executed.ipynb").' },
          entrantId: { type: 'string', description: 'Optional entrantId filter for `list`.' },
          state: { type: 'string', description: 'Optional submission state filter for `list`.' },
          limit: { type: 'number', description: 'Optional page size for `list` (default 50).' },
        },
      },
    },
    handler: async (args, ctx) => {
      const competitionId = strArg(args, 'competitionId', true)
      const action = strArg(args, 'action', true)
      const base = `/api/admin/competitions/${encodeURIComponent(competitionId)}`

      if (action === 'list') {
        const qs = new URLSearchParams()
        if (optStr(args, 'entrantId')) qs.set('entrant', optStr(args, 'entrantId')!)
        if (optStr(args, 'state')) qs.set('state', optStr(args, 'state')!)
        if (optNum(args, 'limit')) qs.set('limit', String(optNum(args, 'limit')!))
        const suffix = qs.toString() ? `?${qs.toString()}` : ''
        return okToolResult(await callJsonOrThrow(ctx, 'GET', `${base}/submissions${suffix}`))
      }
      if (action === 'rescore_all') {
        return okToolResult(await callJsonOrThrow(ctx, 'POST', `${base}/rescore`))
      }

      const sid = strArg(args, 'submissionId', true)
      const subBase = `${base}/submissions/${encodeURIComponent(sid)}`

      if (action === 'detail') {
        return okToolResult(await callJsonOrThrow(ctx, 'GET', subBase))
      }
      if (action === 'rerun') {
        return okToolResult(await callJsonOrThrow(ctx, 'POST', `${subBase}/rerun`))
      }
      if (action === 'rescore') {
        return okToolResult(await callJsonOrThrow(ctx, 'POST', `${subBase}/rescore`))
      }
      if (action === 'download_answer') {
        const { bytes, contentType } = await callBinaryOrThrow(ctx, 'GET', `${subBase}/answer`)
        const isText = contentType.includes('text') || contentType.includes('json') || contentType.includes('csv')
        return okToolResult({
          submissionId: sid,
          contentType,
          bytes: bytes.length,
          encoding: isText ? 'utf8' : 'base64',
          content: isText ? bytes.toString('utf8') : bytes.toString('base64'),
        })
      }
      if (action === 'download_file') {
        const fileName = optStr(args, 'fileName') ?? 'executed.ipynb'
        const { bytes, contentType } = await callBinaryOrThrow(
          ctx,
          'GET',
          `${subBase}/file/${encodeURIComponent(fileName)}`,
        )
        return okToolResult({
          submissionId: sid,
          fileName,
          contentType,
          bytes: bytes.length,
          encoding: 'utf8',
          content: bytes.toString('utf8'),
        })
      }

      throw new McpToolError(`Unknown competition_submissions action "${action}"`, 400)
    },
  },
  {
    definition: {
      name: 'competition_leaderboard_export',
      description:
        'Fetch the teacher view of a competition leaderboard (both public & private scores), export `leaderboard.csv`, or export the reusable `materials.zip` archive (`format: "json" | "csv" | "materials_zip"`). Supports `saveToPath` in `colloq mcp`.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        required: ['competitionId'],
        properties: {
          competitionId: { type: 'string', description: 'Competition ID.' },
          format: {
            type: 'string',
            enum: ['json', 'csv', 'materials_zip'],
            description: 'Export format (default "json").',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const competitionId = strArg(args, 'competitionId', true)
      const format = optStr(args, 'format') ?? 'json'
      const base = `/api/admin/competitions/${encodeURIComponent(competitionId)}`

      if (format === 'json') {
        return okToolResult(await callJsonOrThrow(ctx, 'GET', `${base}/leaderboard`))
      }
      if (format === 'csv') {
        const { bytes } = await callBinaryOrThrow(ctx, 'GET', `${base}/leaderboard.csv`)
        return okToolResult({
          competitionId,
          format: 'csv',
          fileName: `competition-${competitionId}-leaderboard.csv`,
          encoding: 'utf8',
          content: bytes.toString('utf8'),
        })
      }
      if (format === 'materials_zip') {
        const { bytes } = await callBinaryOrThrow(ctx, 'GET', `${base}/materials.zip`)
        return okToolResult({
          competitionId,
          format: 'materials_zip',
          fileName: `competition-${competitionId}-materials.zip`,
          encoding: 'base64',
          bytes: bytes.length,
          contentBase64: bytes.toString('base64'),
        })
      }
      throw new McpToolError(`Unsupported competition export format "${format}"`, 400)
    },
  },
  {
    definition: {
      name: 'competition_delete',
      description: 'Delete a competition and stop any in-flight evaluation runs (owner-only).',
      annotations: { destructiveHint: true },
      inputSchema: {
        type: 'object',
        required: ['competitionId'],
        properties: {
          competitionId: { type: 'string', description: 'Competition ID.' },
        },
      },
    },
    handler: async (args, ctx) => {
      const competitionId = strArg(args, 'competitionId', true)
      return okToolResult(
        await callJsonOrThrow(
          ctx,
          'DELETE',
          `/api/admin/competitions/${encodeURIComponent(competitionId)}`,
        ),
      )
    },
  },

  /* ============================================= 7. Algorithmic Contests */
  {
    definition: {
      name: 'contests_list',
      description: 'List all algorithmic programming contests (ICPC / IOI) visible to the teacher and judge queue status.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          scope: { type: 'string', enum: ['mine', 'all'], description: 'Scope ("mine" or "all" for owner).' },
        },
      },
    },
    handler: async (args, ctx) => {
      const scope = optStr(args, 'scope') === 'all' ? '?scope=all' : ''
      return okToolResult(await callJsonOrThrow(ctx, 'GET', `/api/admin/contests${scope}`))
    },
  },
  {
    definition: {
      name: 'contest_get',
      description: 'Get full details of an algorithmic contest: rules (`icpc`/`ioi`), languages, freeze window, problems, test counts, and readiness.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        required: ['contestId'],
        properties: {
          contestId: { type: 'string', description: 'Contest ID.' },
        },
      },
    },
    handler: async (args, ctx) => {
      const contestId = strArg(args, 'contestId', true)
      const view = await callJsonOrThrow<Record<string, unknown>>(
        ctx,
        'GET',
        `/api/admin/contests/${encodeURIComponent(contestId)}`,
      )
      const c = view.contest as { slug?: string } | undefined
      return okToolResult({
        ...view,
        publicUrl: c?.slug ? `${ctx.publicUrl}/a/${c.slug}` : undefined,
      })
    },
  },
  {
    definition: {
      name: 'contest_save',
      description:
        'Create a new algorithmic contest (when `contestId` is omitted), update its settings, reorder problems, or run lifecycle transitions (`open`, `reopen`, `finish`, `unfreeze`, `hide`, `show`, `delete`).',
      inputSchema: {
        type: 'object',
        properties: {
          contestId: { type: 'string', description: 'Existing contest ID; omit to create a new contest.' },
          title: { type: 'string', description: 'Contest title (required when creating).' },
          slug: { type: 'string', description: 'URL slug (required when creating).' },
          patch: {
            type: 'object',
            description:
              'Contest fields (`title`, `slug`, `blurb`, `description`, `rules`: "icpc"|"ioi", `languages`, `startsAt`, `endsAt`, `freezeMinutes`, `standingsVisibility`, `lateSubmissions`, `courseId`).',
          },
          problemOrderIds: {
            type: 'array',
            items: { type: 'string' },
            description: 'Optional ordered problem IDs to reorder problems.',
          },
          lifecycle: {
            type: 'string',
            enum: ['open', 'reopen', 'finish', 'unfreeze', 'hide', 'show', 'delete'],
            description: 'Optional lifecycle action.',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      let contestId = optStr(args, 'contestId')?.trim()
      let view: Record<string, unknown>

      if (!contestId) {
        const patchObj =
          args.patch && typeof args.patch === 'object' ? (args.patch as Record<string, unknown>) : {}
        const title = optStr(args, 'title')?.trim() || String(patchObj.title ?? '').trim()
        const slug = optStr(args, 'slug')?.trim() || String(patchObj.slug ?? '').trim()
        if (!title || !slug) {
          throw new McpToolError('Creating a contest requires "title" and "slug"', 400)
        }
        view = await callJsonOrThrow(ctx, 'POST', '/api/admin/contests', {
          body: { title, slug },
        })
        contestId = String((view.contest as { id: string }).id)
      } else {
        view = await callJsonOrThrow(
          ctx,
          'GET',
          `/api/admin/contests/${encodeURIComponent(contestId)}`,
        )
      }

      const base = `/api/admin/contests/${encodeURIComponent(contestId)}`
      if (args.patch && typeof args.patch === 'object') {
        view = await callJsonOrThrow(ctx, 'PATCH', base, { body: args.patch })
      }
      if (Array.isArray(args.problemOrderIds)) {
        view = await callJsonOrThrow(ctx, 'PUT', `${base}/problems/order`, {
          body: { ids: args.problemOrderIds.map(String) },
        })
      }
      const lifecycle = optStr(args, 'lifecycle')
      if (lifecycle) {
        if (lifecycle === 'delete') {
          return okToolResult(await callJsonOrThrow(ctx, 'DELETE', base))
        }
        view = await callJsonOrThrow(ctx, 'POST', `${base}/${lifecycle}`)
      }

      return okToolResult(view)
    },
  },
  {
    definition: {
      name: 'contest_problem_save',
      description:
        'Create, import (from problem `.zip`), update, or delete an algorithmic contest problem; add/replace inline sample & hidden `tests` or upload a `testsZipBase64` archive; configure IOI `groups`; or run `check_reference` / `generate_answers` from the reference solution.',
      inputSchema: {
        type: 'object',
        required: ['contestId'],
        properties: {
          contestId: { type: 'string', description: 'Contest ID.' },
          problemId: { type: 'string', description: 'Existing problem ID (omit to create or import a new problem).' },
          action: {
            type: 'string',
            enum: ['save', 'delete', 'check_reference', 'generate_answers', 'clear_tests'],
            description: 'Default "save".',
          },
          problem: {
            type: 'object',
            description:
              'Problem fields (`title`, `statement`, `timeLimitMs`, `memoryMb`, `checker`: "tokens"|"lines"|"exact"|"float"|"yesno"|"custom", `checkerEpsilon`, `checkerCode`, `points`, `referenceLanguage`, `referenceSource`).',
          },
          tests: {
            type: 'array',
            description:
              'Inline tests to add (`[{ input: "1 2\\n", answer: "3\\n", sample?: true, points?: number }]`). Set `replaceTests: true` to clear existing tests before adding.',
            items: {
              type: 'object',
              properties: {
                input: { type: 'string' },
                answer: { type: 'string' },
                sample: { type: 'boolean' },
                points: { type: 'number' },
              },
            },
          },
          replaceTests: {
            type: 'boolean',
            description: 'When `tests` are provided on an existing problem, delete old tests first.',
          },
          testsZipBase64: {
            type: 'string',
            description: 'Base64-encoded `.zip` archive of test cases (`01`/`01.a`, `input01.txt`/`output01.txt`, etc.).',
          },
          problemZipBase64: {
            type: 'string',
            description: 'Base64-encoded full problem package `.zip` (statement + tests + reference solution) to import.',
          },
          groups: {
            type: 'array',
            items: { type: 'object' },
            description: 'Optional IOI scoring groups array.',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const contestId = strArg(args, 'contestId', true)
      const base = `/api/admin/contests/${encodeURIComponent(contestId)}`
      const action = optStr(args, 'action') ?? 'save'
      let problemId = optStr(args, 'problemId')?.trim()

      if (action === 'delete') {
        if (!problemId) throw new McpToolError('"problemId" is required for action="delete"', 400)
        return okToolResult(
          await callJsonOrThrow(ctx, 'DELETE', `${base}/problems/${encodeURIComponent(problemId)}`),
        )
      }

      if (optStr(args, 'problemZipBase64')) {
        const bytes = Buffer.from(optStr(args, 'problemZipBase64')!, 'base64')
        const imported = await callMultipartOrThrow<Record<string, unknown>>(
          ctx,
          `${base}/problems/import`,
          [{ name: 'problem.zip', bytes, mimeType: 'application/zip' }],
        )
        return okToolResult(imported)
      }

      let result: Record<string, unknown> | null = null
      if (!problemId) {
        const body =
          args.problem && typeof args.problem === 'object' ? args.problem : { title: 'Problem' }
        result = await callJsonOrThrow<Record<string, unknown>>(ctx, 'POST', `${base}/problems`, {
          body,
        })
        const probObj = (result.problem ?? result) as { id?: string }
        problemId = String(probObj.id ?? '')
      } else if (args.problem && typeof args.problem === 'object') {
        result = await callJsonOrThrow<Record<string, unknown>>(
          ctx,
          'PATCH',
          `${base}/problems/${encodeURIComponent(problemId)}`,
          { body: args.problem },
        )
      }

      if (!problemId) throw new McpToolError('Could not resolve problemId', 400)
      const pBase = `${base}/problems/${encodeURIComponent(problemId)}`

      if (action === 'clear_tests' || (optBool(args, 'replaceTests') && Array.isArray(args.tests))) {
        result = await callJsonOrThrow(ctx, 'DELETE', `${pBase}/tests`)
      }

      if (optStr(args, 'testsZipBase64')) {
        const bytes = Buffer.from(optStr(args, 'testsZipBase64')!, 'base64')
        const mode = optBool(args, 'replaceTests') === false ? '?mode=append' : ''
        result = await callMultipartOrThrow(ctx, `${pBase}/tests/archive${mode}`, [
          { name: 'tests.zip', bytes, mimeType: 'application/zip' },
        ])
      }

      if (Array.isArray(args.tests)) {
        for (const t of args.tests) {
          const tObj = (t ?? {}) as Record<string, unknown>
          result = await callJsonOrThrow(ctx, 'POST', `${pBase}/tests`, {
            body: {
              input: String(tObj.input ?? ''),
              answer: tObj.answer !== undefined ? String(tObj.answer) : '',
              ...(typeof tObj.sample === 'boolean' ? { sample: tObj.sample } : {}),
              ...(typeof tObj.points === 'number' ? { points: tObj.points } : {}),
            },
          })
        }
      }

      if (Array.isArray(args.groups)) {
        result = await callJsonOrThrow(ctx, 'PUT', `${pBase}/groups`, {
          body: { groups: args.groups },
        })
      }

      if (action === 'check_reference') {
        result = await callJsonOrThrow(ctx, 'POST', `${pBase}/reference/check`)
      } else if (action === 'generate_answers') {
        result = await callJsonOrThrow(ctx, 'POST', `${pBase}/reference/answers`)
      }

      return okToolResult(result ?? (await callJsonOrThrow(ctx, 'GET', base)))
    },
  },
  {
    definition: {
      name: 'contest_submissions_and_qa',
      description:
        'Monitor algorithmic contest submissions, inspect a submission source & test verdicts, trigger rejudging (`rejudge_submission`, `rejudge_problem`, `rejudge_contest`), read entrant Q&A questions, answer a question, or broadcast a contest announcement.',
      inputSchema: {
        type: 'object',
        required: ['contestId', 'action'],
        properties: {
          contestId: { type: 'string', description: 'Contest ID.' },
          action: {
            type: 'string',
            enum: [
              'submissions',
              'submission_detail',
              'rejudge_submission',
              'rejudge_problem',
              'rejudge_contest',
              'questions',
              'answer_question',
              'post_announcement',
            ],
            description: 'Operation to perform.',
          },
          submissionId: { type: 'string', description: 'Submission ID (for `submission_detail`, `rejudge_submission`).' },
          problemId: { type: 'string', description: 'Problem ID (for `rejudge_problem`, optional filter/announcement link).' },
          staleOnly: { type: 'boolean', description: 'For `rejudge_contest` / `rejudge_problem`: only rejudge submissions tested on older test sets.' },
          questionId: { type: 'string', description: 'Question ID (for `answer_question`).' },
          text: { type: 'string', description: 'Answer text (for `answer_question`) or announcement text (for `post_announcement`).' },
          broadcast: { type: 'boolean', description: 'For `answer_question`: show the Q&A answer to all contestants.' },
        },
      },
    },
    handler: async (args, ctx) => {
      const contestId = strArg(args, 'contestId', true)
      const action = strArg(args, 'action', true)
      const base = `/api/admin/contests/${encodeURIComponent(contestId)}`

      if (action === 'submissions') {
        const qs = new URLSearchParams()
        if (optStr(args, 'problemId')) qs.set('problem', optStr(args, 'problemId')!)
        const suffix = qs.toString() ? `?${qs.toString()}` : ''
        return okToolResult(await callJsonOrThrow(ctx, 'GET', `${base}/submissions${suffix}`))
      }
      if (action === 'submission_detail') {
        const sid = strArg(args, 'submissionId', true)
        return okToolResult(
          await callJsonOrThrow(ctx, 'GET', `${base}/submissions/${encodeURIComponent(sid)}`),
        )
      }
      if (action === 'rejudge_submission') {
        const sid = strArg(args, 'submissionId', true)
        return okToolResult(
          await callJsonOrThrow(
            ctx,
            'POST',
            `${base}/submissions/${encodeURIComponent(sid)}/rejudge`,
          ),
        )
      }
      if (action === 'rejudge_problem') {
        const pid = strArg(args, 'problemId', true)
        return okToolResult(
          await callJsonOrThrow(ctx, 'POST', `${base}/problems/${encodeURIComponent(pid)}/rejudge`, {
            body: { stale: optBool(args, 'staleOnly') === true },
          }),
        )
      }
      if (action === 'rejudge_contest') {
        return okToolResult(
          await callJsonOrThrow(ctx, 'POST', `${base}/rejudge`, {
            body: { stale: optBool(args, 'staleOnly') === true },
          }),
        )
      }
      if (action === 'questions') {
        return okToolResult(await callJsonOrThrow(ctx, 'GET', `${base}/questions`))
      }
      if (action === 'answer_question') {
        const qid = strArg(args, 'questionId', true)
        const text = strArg(args, 'text', true)
        return okToolResult(
          await callJsonOrThrow(
            ctx,
            'POST',
            `${base}/questions/${encodeURIComponent(qid)}/answer`,
            {
              body: {
                answer: text,
                public: optBool(args, 'broadcast') === true,
              },
            },
          ),
        )
      }
      if (action === 'post_announcement') {
        const text = strArg(args, 'text', true)
        return okToolResult(
          await callJsonOrThrow(ctx, 'POST', `${base}/announcements`, {
            body: {
              text,
              ...(optStr(args, 'problemId') ? { problemId: optStr(args, 'problemId') } : {}),
            },
          }),
        )
      }
      throw new McpToolError(`Unknown contest_submissions_and_qa action "${action}"`, 400)
    },
  },
  {
    definition: {
      name: 'contest_standings',
      description:
        'Fetch or export algorithmic contest standings (`format: "json" | "csv"`, always unfrozen for the teacher). Supports `saveToPath` in `colloq mcp`.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        required: ['contestId'],
        properties: {
          contestId: { type: 'string', description: 'Contest ID.' },
          format: {
            type: 'string',
            enum: ['json', 'csv'],
            description: 'Standings format (default "json").',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const contestId = strArg(args, 'contestId', true)
      const format = optStr(args, 'format') ?? 'json'
      const base = `/api/admin/contests/${encodeURIComponent(contestId)}`

      if (format === 'json') {
        return okToolResult(await callJsonOrThrow(ctx, 'GET', `${base}/standings`))
      }
      if (format === 'csv') {
        const { bytes } = await callBinaryOrThrow(ctx, 'GET', `${base}/standings.csv`)
        return okToolResult({
          contestId,
          format: 'csv',
          fileName: `contest-${contestId}-standings.csv`,
          encoding: 'utf8',
          content: bytes.toString('utf8'),
        })
      }
      throw new McpToolError(`Unsupported contest standings format "${format}"`, 400)
    },
  },
]
