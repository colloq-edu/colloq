/**
 * Core Colloq MCP tools:
 * - Instance overview, Python environments, running kernels, dependency bundles
 * - Courses, course syllabus plans, and published class pages
 * - Live classes & rooms: CRUD, live rules switching, live Yjs notebook reading/editing/export,
 *   Python kernel execution, workspace file management, live council board facilitation,
 *   version history checkpoints/restore, and room participant monitoring
 */
import {
  McpToolError,
  callJsonOrThrow,
  optBool,
  optNum,
  optStr,
  okToolResult,
  strArg,
  type RegisteredMcpTool,
} from './helpers.js'
import {
  assertCanAccessRoom,
  controlLiveRoomKernel,
  editLiveRoomNotebook,
  exportLiveRoomNotebook,
  manageLiveRoomCouncil,
  manageLiveRoomFiles,
  readLiveRoomNotebook,
  type LiveNotebookOperation,
} from './live-room.js'

export const CORE_MCP_TOOLS: RegisteredMcpTool[] = [
  /* ============================================= 1. Instance & Environments */
  {
    definition: {
      name: 'colloq_overview',
      description:
        'Get a snapshot of the Colloq instance for the authenticated teacher: identity & role, server URL, Python environments, courses count, classes count, quizzes count, trainers count, competitions count, and contests count.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {},
      },
    },
    handler: async (_args, ctx) => {
      const [me, envs, courses, classes, quizzes, trainers, competitions, contests] =
        await Promise.all([
          callJsonOrThrow<Record<string, unknown>>(ctx, 'GET', '/api/admin/me'),
          callJsonOrThrow<Record<string, unknown>>(ctx, 'GET', '/api/admin/environments'),
          callJsonOrThrow<{ courses: unknown[] }>(ctx, 'GET', '/api/admin/courses'),
          callJsonOrThrow<unknown[]>(ctx, 'GET', '/api/admin/seminars'),
          callJsonOrThrow<{ quizzes: unknown[]; live?: unknown[] }>(ctx, 'GET', '/api/admin/quizzes'),
          callJsonOrThrow<{ trainers: unknown[]; packs: unknown[]; runner: unknown }>(
            ctx,
            'GET',
            '/api/admin/trainers',
          ),
          callJsonOrThrow<{ competitions: unknown[]; queue: unknown }>(
            ctx,
            'GET',
            '/api/admin/competitions',
          ),
          callJsonOrThrow<{ contests: unknown[]; judge: unknown }>(ctx, 'GET', '/api/admin/contests'),
        ])
      return okToolResult({
        publicUrl: ctx.publicUrl,
        teacher: me.teacher ?? ctx.staff,
        counts: {
          courses: courses.courses?.length ?? 0,
          classes: Array.isArray(classes) ? classes.length : 0,
          quizzes: quizzes.quizzes?.length ?? 0,
          trainers: trainers.trainers?.length ?? 0,
          competitions: competitions.competitions?.length ?? 0,
          contests: contests.contests?.length ?? 0,
        },
        activeEnvironment: envs.active,
        environments: envs.environments,
        activeQuizRuns: quizzes.live ?? [],
        trainerRunner: trainers.runner ?? null,
        competitionQueue: competitions.queue ?? null,
        contestJudge: contests.judge ?? null,
      })
    },
  },
  {
    definition: {
      name: 'environments_list',
      description:
        'List available Python runtime environments on this Colloq server, or inspect installed packages (`freeze` / `inventory`) for a specific environment.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          environment: {
            type: 'string',
            description: 'Optional environment name (e.g. "base") to inspect installed Python packages.',
          },
          includeFreeze: {
            type: 'boolean',
            description: 'When environment is specified, also return pip freeze requirements text.',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const envName = optStr(args, 'environment')?.trim()
      if (!envName) {
        const envs = await callJsonOrThrow(ctx, 'GET', '/api/admin/environments')
        return okToolResult(envs)
      }
      const detail = await callJsonOrThrow<Record<string, unknown>>(
        ctx,
        'GET',
        `/api/admin/environments/${encodeURIComponent(envName)}`,
      )
      let freeze: unknown = undefined
      if (optBool(args, 'includeFreeze')) {
        freeze = await callJsonOrThrow(
          ctx,
          'GET',
          `/api/admin/environments/${encodeURIComponent(envName)}/freeze`,
        )
      }
      return okToolResult({ environment: detail, ...(freeze !== undefined ? { freeze } : {}) })
    },
  },
  {
    definition: {
      name: 'running_kernels_list',
      description:
        'List currently running Python kernels and active compute containers across live classes and background tasks.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {},
      },
    },
    handler: async (_args, ctx) => {
      const running = await callJsonOrThrow(ctx, 'GET', '/api/admin/resources/running')
      return okToolResult(running)
    },
  },
  {
    definition: {
      name: 'dependencies_list',
      description:
        'Inspect custom Python dependency policy and entrant package bundles for a competition (or update its dependency policy when `policy` is provided).',
      inputSchema: {
        type: 'object',
        required: ['competitionId'],
        properties: {
          competitionId: { type: 'string', description: 'Competition ID.' },
          policy: {
            type: 'object',
            description:
              'Optional policy update (`{ allowCustomPackages?: boolean }` or custom packages mode). Omit to read current state.',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const competitionId = strArg(args, 'competitionId', true)
      if (args.policy && typeof args.policy === 'object') {
        const updated = await callJsonOrThrow(
          ctx,
          'PATCH',
          `/api/admin/competitions/${encodeURIComponent(competitionId)}/dependencies/policy`,
          { body: args.policy },
        )
        return okToolResult(updated)
      }
      const overview = await callJsonOrThrow(
        ctx,
        'GET',
        `/api/admin/competitions/${encodeURIComponent(competitionId)}/dependencies`,
      )
      return okToolResult(overview)
    },
  },

  /* ================================================== 2. Courses & Pages */
  {
    definition: {
      name: 'courses_list',
      description: 'List courses taught by the authenticated teacher (or all courses when scope="all" for an owner).',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          scope: {
            type: 'string',
            enum: ['mine', 'all'],
            description: 'Scope filter (default "mine"; owners can pass "all").',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const scope = optStr(args, 'scope') === 'all' ? '?scope=all' : ''
      const res = await callJsonOrThrow(ctx, 'GET', `/api/admin/courses${scope}`)
      return okToolResult(res)
    },
  },
  {
    definition: {
      name: 'course_get',
      description: 'Get full details of a course, including its syllabus items, published pages, slug, and co-teachers.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        required: ['courseId'],
        properties: {
          courseId: { type: 'string', description: 'Course ID.' },
        },
      },
    },
    handler: async (args, ctx) => {
      const courseId = strArg(args, 'courseId', true)
      const res = await callJsonOrThrow(ctx, 'GET', `/api/admin/courses/${encodeURIComponent(courseId)}`)
      return okToolResult(res)
    },
  },
  {
    definition: {
      name: 'course_save',
      description:
        'Create a new course (when `courseId` is omitted) or update an existing course name, blurb, and public URL slug.',
      inputSchema: {
        type: 'object',
        properties: {
          courseId: { type: 'string', description: 'Existing course ID to update; omit to create a new course.' },
          name: { type: 'string', description: 'Course title (e.g. "Машинное обучение · Весна 2026").' },
          blurb: { type: 'string', description: 'Short one-line subtitle/description shown on the course page.' },
          slug: { type: 'string', description: 'Optional public URL slug (`/c/<slug>`).' },
        },
      },
    },
    handler: async (args, ctx) => {
      const existingId = optStr(args, 'courseId')?.trim()
      const name = optStr(args, 'name')?.trim() ?? optStr(args, 'title')?.trim()
      const blurb = args.blurb === null ? '' : optStr(args, 'blurb')
      let courseObj: Record<string, unknown>

      if (!existingId) {
        if (!name) throw new McpToolError('Course "name" is required when creating a course', 400)
        const created = await callJsonOrThrow<{ course: Record<string, unknown> }>(
          ctx,
          'POST',
          '/api/admin/courses',
          { body: { name, ...(blurb !== undefined ? { blurb } : {}) } },
        )
        courseObj = created.course
      } else {
        if (name !== undefined || blurb !== undefined) {
          const updated = await callJsonOrThrow<{ course: Record<string, unknown> }>(
            ctx,
            'PATCH',
            `/api/admin/courses/${encodeURIComponent(existingId)}`,
            {
              body: {
                ...(name !== undefined ? { name } : {}),
                ...(blurb !== undefined ? { blurb } : {}),
              },
            },
          )
          courseObj = updated.course
        } else {
          const cur = await callJsonOrThrow<{ course: Record<string, unknown> }>(
            ctx,
            'GET',
            `/api/admin/courses/${encodeURIComponent(existingId)}`,
          )
          courseObj = cur.course
        }
      }

      const cid = String(courseObj.id)
      const slug = optStr(args, 'slug')?.trim()
      if (slug) {
        await callJsonOrThrow(ctx, 'PUT', `/api/admin/slug/course/${encodeURIComponent(cid)}`, {
          body: { slug },
        })
        const refreshed = await callJsonOrThrow<{ course: Record<string, unknown> }>(
          ctx,
          'GET',
          `/api/admin/courses/${encodeURIComponent(cid)}`,
        )
        courseObj = refreshed.course
      }

      return okToolResult({
        course: courseObj,
        publicUrl: `${ctx.publicUrl}/c/${String(courseObj.slug ?? cid)}`,
      })
    },
  },
  {
    definition: {
      name: 'course_set_plan',
      description:
        'Update a course syllabus plan: reorder/replace items (`kind: "seminar" | "planned" | "gone"`) or hide/unhide a specific row. Automatically fetches the latest revision `rev` when omitted.',
      inputSchema: {
        type: 'object',
        required: ['courseId'],
        properties: {
          courseId: { type: 'string', description: 'Course ID.' },
          items: {
            type: 'array',
            description:
              'Full ordered array of course rows: `{ kind: "seminar", sessionId, week?, topic?, summary?, date?, hidden? }` or `{ kind: "planned", topic, week?, summary?, date?, hidden? }`.',
            items: { type: 'object' },
          },
          rev: { type: 'number', description: 'Optional optimistic concurrency revision; auto-fetched if omitted.' },
          toggleRowHidden: {
            type: 'object',
            description: 'Shortcut to hide or show a single course row without sending the full items array: `{ rowId: string, hidden: boolean }`.',
            properties: {
              rowId: { type: 'string' },
              hidden: { type: 'boolean' },
            },
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const courseId = strArg(args, 'courseId', true)
      if (args.toggleRowHidden && typeof args.toggleRowHidden === 'object') {
        const t = args.toggleRowHidden as Record<string, unknown>
        const rowId = String(t.rowId ?? '').trim()
        if (!rowId) throw new McpToolError('toggleRowHidden.rowId is required', 400)
        const res = await callJsonOrThrow(
          ctx,
          'PUT',
          `/api/admin/courses/${encodeURIComponent(courseId)}/rows/${encodeURIComponent(rowId)}/hidden`,
          { body: { hidden: Boolean(t.hidden) } },
        )
        return okToolResult(res)
      }
      if (!Array.isArray(args.items)) {
        throw new McpToolError('Provide either "items" array or "toggleRowHidden"', 400)
      }
      let rev = optNum(args, 'rev')
      if (rev === undefined) {
        const current = await callJsonOrThrow<{ course: { rev: number } }>(
          ctx,
          'GET',
          `/api/admin/courses/${encodeURIComponent(courseId)}`,
        )
        rev = current.course.rev
      }
      const updated = await callJsonOrThrow(
        ctx,
        'PUT',
        `/api/admin/courses/${encodeURIComponent(courseId)}/items`,
        { body: { items: args.items, rev } },
      )
      return okToolResult(updated)
    },
  },
  {
    definition: {
      name: 'course_delete',
      description: 'Delete a course (owner-only). Classes inside the course are preserved as standalone classes.',
      annotations: { destructiveHint: true },
      inputSchema: {
        type: 'object',
        required: ['courseId'],
        properties: {
          courseId: { type: 'string', description: 'Course ID to delete.' },
        },
      },
    },
    handler: async (args, ctx) => {
      const courseId = strArg(args, 'courseId', true)
      const res = await callJsonOrThrow(ctx, 'DELETE', `/api/admin/courses/${encodeURIComponent(courseId)}`)
      return okToolResult(res)
    },
  },
  {
    definition: {
      name: 'class_publish_page',
      description:
        'Inspect, publish, refresh, withdraw, or restore the public materials page (`/p/<slug>`) for a class room.',
      inputSchema: {
        type: 'object',
        required: ['sessionId', 'action'],
        properties: {
          sessionId: { type: 'string', description: 'Class room session ID.' },
          action: {
            type: 'string',
            enum: ['inspect', 'publish', 'refresh', 'withdraw', 'restore'],
            description: 'Publication lifecycle action.',
          },
          includeOutputs: {
            type: 'boolean',
            description: 'Include cell execution outputs on the published page (default true).',
          },
          files: {
            type: 'array',
            items: { type: 'string' },
            description: 'Optional workspace file names to attach as downloadable materials (defaults to room candidates).',
          },
          autoAckChecks: {
            type: 'boolean',
            description: 'Automatically acknowledge pre-publish warnings (e.g. secret-like tokens or large outputs) when true.',
          },
          slug: {
            type: 'string',
            description: 'Optional custom slug for `/p/<slug>`.',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const sessionId = strArg(args, 'sessionId', true)
      assertCanAccessRoom(ctx.staff, sessionId)
      const action = strArg(args, 'action', true)
      const base = `/api/admin/seminars/${encodeURIComponent(sessionId)}/publish`

      if (action === 'inspect') {
        return okToolResult(await callJsonOrThrow(ctx, 'GET', base))
      }
      if (action === 'refresh') {
        return okToolResult(await callJsonOrThrow(ctx, 'POST', `${base}/refresh`))
      }
      if (action === 'withdraw') {
        return okToolResult(await callJsonOrThrow(ctx, 'DELETE', base))
      }
      if (action === 'restore') {
        return okToolResult(await callJsonOrThrow(ctx, 'POST', `${base}/restore`))
      }

      // publish
      const preview = await callJsonOrThrow<{
        candidates?: { name: string }[]
        checks?: { id: string }[]
        publication?: { id: string; slug?: string } | null
      }>(ctx, 'GET', base)

      const files = Array.isArray(args.files)
        ? args.files.map((f) => String(f))
        : (preview.candidates ?? []).map((c) => c.name)
      const acknowledged =
        optBool(args, 'autoAckChecks') === true
          ? (preview.checks ?? []).map((c) => c.id)
          : []
      const published = await callJsonOrThrow<Record<string, unknown>>(ctx, 'POST', base, {
        body: {
          outputs: optBool(args, 'includeOutputs') !== false,
          files,
          acknowledged,
        },
      })
      const slug = optStr(args, 'slug')?.trim()
      const pageObj = published.page as { id?: string } | undefined
      if (slug && pageObj?.id) {
        await callJsonOrThrow(ctx, 'PUT', `/api/admin/slug/page/${encodeURIComponent(pageObj.id)}`, {
          body: { slug },
        })
      }
      return okToolResult(published)
    },
  },
  {
    definition: {
      name: 'publications_list',
      description: 'List all published and withdrawn class material pages visible to the teacher.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {},
      },
    },
    handler: async (_args, ctx) => {
      const res = await callJsonOrThrow(ctx, 'GET', '/api/admin/publications')
      return okToolResult(res)
    },
  },

  /* ============================================ 3. Classes & Live Rooms */
  {
    definition: {
      name: 'classes_list',
      description:
        'List classes (live collaborative notebook rooms) with their Python environment, room rules, participant counts, course membership, and kernel status.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          scope: {
            type: 'string',
            enum: ['mine', 'all'],
            description: 'Scope filter (default "mine"; owners can pass "all").',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const scope = optStr(args, 'scope') === 'all' ? '?scope=all' : ''
      const classes = await callJsonOrThrow<Record<string, unknown>[]>(
        ctx,
        'GET',
        `/api/admin/seminars${scope}`,
      )
      return okToolResult({
        count: classes.length,
        classes: classes.map((c) => ({
          ...c,
          roomUrl: `${ctx.publicUrl}/s/${String(c.id)}`,
        })),
      })
    },
  },
  {
    definition: {
      name: 'class_create',
      description:
        'Create a new class room: empty, seeded from inline `cells` or `.ipynb` JSON (`notebookJson`), or imported from a GitHub notebook/folder URL (`githubUrl`). Can optionally seat the class directly into a course.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Class title (required unless importing from GitHub or notebook filename).' },
          environment: { type: 'string', description: 'Python environment name (defaults to instance active environment, e.g. "base").' },
          mode: {
            type: 'string',
            enum: ['lab', 'lecture'],
            description: 'Room preset: "lab" (open collaborative room) or "lecture" (presenter-controlled).',
          },
          rules: {
            type: 'object',
            description: 'Fine-grained RoomRules overrides (`{ edit, run, kernel, files, personal, oracle }`).',
          },
          courseId: { type: 'string', description: 'Optional course ID to attach this class to.' },
          week: { type: 'number', description: 'Optional week number when seating into a course.' },
          cells: {
            type: 'array',
            description: 'Optional initial notebook cells: `[{ type: "markdown" | "code", source: "..." }]`.',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', enum: ['code', 'markdown'] },
                source: { type: 'string' },
              },
            },
          },
          notebookJson: {
            type: 'string',
            description: 'Optional raw `.ipynb` file JSON string to seed the class notebook.',
          },
          githubUrl: {
            type: 'string',
            description: 'Optional GitHub URL to a `.ipynb` file or repository folder (imports both notebooks and data files).',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const courseId = optStr(args, 'courseId')?.trim()
      const week = optNum(args, 'week')
      const seat = courseId ? { courseId, ...(week !== undefined ? { week } : {}) } : undefined
      const environment = optStr(args, 'environment')?.trim()
      const mode = optStr(args, 'mode')
      const rules = args.rules && typeof args.rules === 'object' ? args.rules : undefined
      const name = optStr(args, 'name')?.trim()
      const githubUrl = optStr(args, 'githubUrl')?.trim()
      const notebookJson = optStr(args, 'notebookJson')

      if (githubUrl) {
        const imported = await callJsonOrThrow<Record<string, unknown>>(
          ctx,
          'POST',
          '/api/admin/import',
          {
            body: {
              url: githubUrl,
              ...(environment ? { environment } : {}),
              ...(mode ? { mode } : {}),
              ...(rules ? { rules } : {}),
              ...(seat ? { seat } : {}),
            },
          },
        )
        const id = String(imported.id ?? '')
        if (name && id) {
          await callJsonOrThrow(ctx, 'PATCH', `/api/admin/seminars/${encodeURIComponent(id)}`, {
            body: { name },
          })
        }
        return okToolResult({
          ...imported,
          roomUrl: `${ctx.publicUrl}/s/${id}`,
        })
      }

      if (notebookJson || (Array.isArray(args.cells) && args.cells.length > 0)) {
        const nbCells = Array.isArray(args.cells)
          ? args.cells.map((c) => {
              const obj = (c ?? {}) as Record<string, unknown>
              return {
                cell_type: obj.type === 'markdown' ? 'markdown' : 'code',
                metadata: {},
                source: String(obj.source ?? ''),
                ...(obj.type === 'markdown' ? {} : { outputs: [], execution_count: null }),
              }
            })
          : undefined

        const created = await callJsonOrThrow<Record<string, unknown>>(
          ctx,
          'POST',
          '/api/admin/import/notebook',
          {
            body: {
              ...(name ? { name } : {}),
              ...(notebookJson ? { notebook: notebookJson } : {}),
              ...(nbCells ? { cells: nbCells } : {}),
              ...(environment ? { environment } : {}),
              ...(mode ? { mode } : {}),
              ...(rules ? { rules } : {}),
              ...(seat ? { seat } : {}),
            },
          },
        )
        const id = String(created.id ?? '')
        return okToolResult({
          ...created,
          roomUrl: `${ctx.publicUrl}/s/${id}`,
        })
      }

      if (!name) {
        throw new McpToolError('Provide "name" (or "githubUrl" / "notebookJson" / "cells") to create a class', 400)
      }
      const created = await callJsonOrThrow<Record<string, unknown>>(
        ctx,
        'POST',
        '/api/admin/seminars',
        {
          body: {
            name,
            ...(environment ? { environment } : {}),
            ...(mode ? { mode } : {}),
            ...(rules ? { rules } : {}),
            ...(seat ? { seat } : {}),
          },
        },
      )
      const id = String(created.id ?? '')
      return okToolResult({
        ...created,
        roomUrl: `${ctx.publicUrl}/s/${id}`,
      })
    },
  },
  {
    definition: {
      name: 'class_update',
      description: 'Rename a class room or change its Python environment / CPU & memory limits.',
      inputSchema: {
        type: 'object',
        required: ['sessionId'],
        properties: {
          sessionId: { type: 'string', description: 'Class room session ID.' },
          name: { type: 'string', description: 'New class title.' },
          environment: { type: 'string', description: 'New Python environment name.' },
          memoryMb: { type: 'number', description: 'Optional container memory limit in MB.' },
          cpus: { type: 'number', description: 'Optional CPU limit.' },
        },
      },
    },
    handler: async (args, ctx) => {
      const sessionId = strArg(args, 'sessionId', true)
      const body: Record<string, unknown> = {}
      if (optStr(args, 'name') !== undefined) body.name = optStr(args, 'name')
      if (optStr(args, 'environment') !== undefined) body.environment = optStr(args, 'environment')
      if (optNum(args, 'memoryMb') !== undefined) body.memoryMb = optNum(args, 'memoryMb')
      if (optNum(args, 'cpus') !== undefined) body.cpus = optNum(args, 'cpus')
      const updated = await callJsonOrThrow(
        ctx,
        'PATCH',
        `/api/admin/seminars/${encodeURIComponent(sessionId)}`,
        { body },
      )
      return okToolResult(updated)
    },
  },
  {
    definition: {
      name: 'class_set_rules',
      description:
        'Live-switch classroom permissions in real time (broadcasts immediately to all connected students). Supports `preset: "lab" | "lecture"` and/or fine-grained `rules` (`edit`, `run`, `kernel`, `files`, `personal`, `oracle`).',
      inputSchema: {
        type: 'object',
        required: ['sessionId'],
        properties: {
          sessionId: { type: 'string', description: 'Class room session ID.' },
          preset: {
            type: 'string',
            enum: ['lab', 'lecture'],
            description: '"lab" opens editing/running/files for students; "lecture" locks main notebook to host while keeping personal student sandboxes.',
          },
          rules: {
            type: 'object',
            description:
              'Explicit RoomRules partial override (`edit: "everyone"|"openCells"|"hosts"`, `run: "everyone"|"openCells"|"hosts"`, `kernel: "everyone"|"hosts"`, `files: "everyone"|"hosts"`, `personal: "everyone"|"off"`, `oracle: "everyone"|"off"`).',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const sessionId = strArg(args, 'sessionId', true)
      assertCanAccessRoom(ctx.staff, sessionId)
      const preset = optStr(args, 'preset')
      let patch: Record<string, unknown> = {}
      if (preset === 'lecture') {
        patch = {
          edit: 'openCells',
          run: 'openCells',
          kernel: 'hosts',
          files: 'hosts',
          personal: 'everyone',
        }
      } else if (preset === 'lab') {
        patch = {
          edit: 'everyone',
          run: 'everyone',
          kernel: 'everyone',
          files: 'everyone',
          personal: 'everyone',
        }
      }
      if (args.rules && typeof args.rules === 'object') {
        patch = { ...patch, ...(args.rules as Record<string, unknown>) }
      }
      const res = await callJsonOrThrow(
        ctx,
        'PATCH',
        `/api/sessions/${encodeURIComponent(sessionId)}/rules`,
        { body: { rules: patch }, roomSessionId: sessionId },
      )
      return okToolResult(res)
    },
  },
  {
    definition: {
      name: 'class_delete',
      description: 'Permanently delete a class room and stop its kernels (owner-only).',
      annotations: { destructiveHint: true },
      inputSchema: {
        type: 'object',
        required: ['sessionId'],
        properties: {
          sessionId: { type: 'string', description: 'Class room session ID.' },
        },
      },
    },
    handler: async (args, ctx) => {
      const sessionId = strArg(args, 'sessionId', true)
      const res = await callJsonOrThrow(
        ctx,
        'DELETE',
        `/api/admin/seminars/${encodeURIComponent(sessionId)}`,
      )
      return okToolResult(res)
    },
  },
  {
    definition: {
      name: 'class_notebook_read',
      description:
        'Read the live collaborative Yjs notebook in a class room: returns all open `.ipynb` books, kernel state, and every cell (`cellId`, `type`, `source`, `lock`, `execCount`, `outputs`).',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        required: ['sessionId'],
        properties: {
          sessionId: { type: 'string', description: 'Class room session ID.' },
          bookPath: { type: 'string', description: 'Optional secondary `.ipynb` path in the room (defaults to primary notebook).' },
          includeOutputs: { type: 'boolean', description: 'Include cell execution outputs (default true).' },
        },
      },
    },
    handler: async (args, ctx) => {
      const sessionId = strArg(args, 'sessionId', true)
      const data = readLiveRoomNotebook(ctx.staff, sessionId, {
        bookPath: optStr(args, 'bookPath'),
        includeOutputs: optBool(args, 'includeOutputs'),
      })
      return okToolResult(data)
    },
  },
  {
    definition: {
      name: 'class_notebook_edit',
      description:
        'Edit a live collaborative class notebook in real time via Yjs transactions (students see edits immediately without losing cursor positions). Supports `insert`, `update`, `delete`, `move`, `set_lock` (`"closed" | "open" | "council"`), `replace_all`, and multi-notebook book ops (`create_book`, `open_book`, `rename_book`, `drop_book`).',
      inputSchema: {
        type: 'object',
        required: ['sessionId', 'operations'],
        properties: {
          sessionId: { type: 'string', description: 'Class room session ID.' },
          bookPath: { type: 'string', description: 'Optional secondary `.ipynb` book path.' },
          operations: {
            type: 'array',
            description:
              'Ordered list of operations, e.g. `{ op: "insert", index?: 0, type: "code"|"markdown", source: "...", lock?: "closed"|"open"|"council" }`, `{ op: "update", cellId: "...", source?: "...", type?: "...", lock?: "..." }`, `{ op: "delete", cellId: "..." }`, `{ op: "move", cellId: "...", toIndex: 2 }`, `{ op: "set_lock", cellId: "...", lock: "council" }`, `{ op: "replace_all", cells?: [...], ipynbJson?: "..." }`.',
            items: { type: 'object' },
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const sessionId = strArg(args, 'sessionId', true)
      if (!Array.isArray(args.operations) || args.operations.length === 0) {
        throw new McpToolError('"operations" must be a non-empty array', 400)
      }
      const res = editLiveRoomNotebook(ctx.staff, sessionId, {
        bookPath: optStr(args, 'bookPath'),
        operations: args.operations as LiveNotebookOperation[],
      })
      return okToolResult(res)
    },
  },
  {
    definition: {
      name: 'class_export_notebook',
      description:
        'Export a class room notebook as standard `.ipynb` JSON (either clean source-only or with full execution outputs & inlined base64 plots). In local `colloq mcp` mode, also supports `saveToPath` to write directly to disk.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        required: ['sessionId'],
        properties: {
          sessionId: { type: 'string', description: 'Class room session ID.' },
          bookPath: { type: 'string', description: 'Optional secondary `.ipynb` book path.' },
          includeOutputs: { type: 'boolean', description: 'Include cell outputs and plots (default true).' },
        },
      },
    },
    handler: async (args, ctx) => {
      const sessionId = strArg(args, 'sessionId', true)
      const exported = exportLiveRoomNotebook(ctx.staff, sessionId, {
        bookPath: optStr(args, 'bookPath'),
        includeOutputs: optBool(args, 'includeOutputs'),
      })
      return okToolResult(exported)
    },
  },
  {
    definition: {
      name: 'class_kernel_control',
      description:
        'Execute code cells or control the live Python kernel in a class room (`run_cells`, `run_all`, `interrupt`, `restart`, `clear_outputs`, `stop`). Set `waitMs` (e.g. 5000) to wait for execution completion and receive cell outputs immediately.',
      inputSchema: {
        type: 'object',
        required: ['sessionId', 'action'],
        properties: {
          sessionId: { type: 'string', description: 'Class room session ID.' },
          action: {
            type: 'string',
            enum: ['run_cells', 'run_all', 'interrupt', 'restart', 'clear_outputs', 'stop'],
            description: 'Kernel action.',
          },
          cellIds: {
            type: 'array',
            items: { type: 'string' },
            description: 'Cell IDs to execute (for `run_cells`) or clear (for `clear_outputs`).',
          },
          bookPath: { type: 'string', description: 'Optional secondary `.ipynb` book path.' },
          waitMs: {
            type: 'number',
            description: 'Optional milliseconds (up to 30000) to wait for `run_cells` / `run_all` to finish before returning outputs.',
          },
        },
      },
    },
    handler: async (args, ctx) => {
      const sessionId = strArg(args, 'sessionId', true)
      assertCanAccessRoom(ctx.staff, sessionId)
      const action = strArg(args, 'action', true) as
        | 'run_cells'
        | 'run_all'
        | 'interrupt'
        | 'restart'
        | 'clear_outputs'
        | 'stop'
      const cellIds = Array.isArray(args.cellIds) ? args.cellIds.map(String) : undefined
      const res = await controlLiveRoomKernel(ctx.staff, sessionId, {
        action,
        cellIds,
        bookPath: optStr(args, 'bookPath'),
        waitMs: optNum(args, 'waitMs'),
      })
      return okToolResult(res)
    },
  },
  {
    definition: {
      name: 'class_files_manage',
      description:
        'List, read, write, or delete files in a class room workspace directory (datasets, helper `.py` scripts, images).',
      inputSchema: {
        type: 'object',
        required: ['sessionId', 'action'],
        properties: {
          sessionId: { type: 'string', description: 'Class room session ID.' },
          action: {
            type: 'string',
            enum: ['list', 'read', 'write', 'delete'],
            description: 'Workspace file operation.',
          },
          path: { type: 'string', description: 'Relative path inside the room workspace (e.g. "data/train.csv").' },
          content: { type: 'string', description: 'Text or base64 content for `write`.' },
          encoding: { type: 'string', enum: ['utf8', 'base64'], description: 'Content encoding (default "utf8").' },
          maxBytes: { type: 'number', description: 'Max bytes to read (default 2MB, up to 16MB).' },
        },
      },
    },
    handler: async (args, ctx) => {
      const sessionId = strArg(args, 'sessionId', true)
      assertCanAccessRoom(ctx.staff, sessionId)
      const action = strArg(args, 'action', true) as 'list' | 'read' | 'write' | 'delete'
      const res = manageLiveRoomFiles(ctx.staff, sessionId, {
        action,
        path: optStr(args, 'path'),
        content: optStr(args, 'content'),
        encoding: optStr(args, 'encoding') === 'base64' ? 'base64' : 'utf8',
        maxBytes: optNum(args, 'maxBytes'),
      })
      return okToolResult(res)
    },
  },
  {
    definition: {
      name: 'class_council_manage',
      description:
        'Inspect and facilitate a live Council ("Совет" / interactive student exercise) cell in a class room: view all student code attempts & outputs, project an anonymised student solution to the hall screen, mark correctness, or send private feedback.',
      inputSchema: {
        type: 'object',
        required: ['sessionId', 'cellId', 'action'],
        properties: {
          sessionId: { type: 'string', description: 'Class room session ID.' },
          cellId: { type: 'string', description: 'Council cell ID.' },
          action: {
            type: 'string',
            enum: ['inspect', 'project_student', 'clear_projector', 'mark', 'reply'],
            description: 'Council facilitation action.',
          },
          participantId: { type: 'string', description: 'Target student `participantId` (required for `project_student`, `mark`, `reply`).' },
          correct: {
            type: ['boolean', 'null'] as unknown as 'boolean',
            description: 'For `mark`: `true` (correct), `false` (needs work), or `null` (clear mark).',
          },
          replyText: { type: 'string', description: 'Teacher feedback text for `reply`.' },
        },
      },
    },
    handler: async (args, ctx) => {
      const sessionId = strArg(args, 'sessionId', true)
      const cellId = strArg(args, 'cellId', true)
      const action = strArg(args, 'action', true) as
        | 'inspect'
        | 'project_student'
        | 'clear_projector'
        | 'mark'
        | 'reply'
      const res = manageLiveRoomCouncil(ctx.staff, sessionId, {
        cellId,
        action,
        participantId: optStr(args, 'participantId'),
        correct: args.correct === null ? null : optBool(args, 'correct'),
        replyText: optStr(args, 'replyText'),
      })
      return okToolResult(res)
    },
  },
  {
    definition: {
      name: 'class_history_manage',
      description:
        'List notebook version history snapshots, inspect a snapshot at `seq`, save a named teacher checkpoint, or restore the live notebook to an earlier snapshot.',
      inputSchema: {
        type: 'object',
        required: ['sessionId', 'action'],
        properties: {
          sessionId: { type: 'string', description: 'Class room session ID.' },
          action: {
            type: 'string',
            enum: ['list', 'get', 'checkpoint', 'restore'],
            description: 'Version history action.',
          },
          seq: { type: 'number', description: 'Snapshot sequence number (required for `get` and `restore`).' },
          label: { type: 'string', description: 'Optional checkpoint label for `checkpoint`.' },
        },
      },
    },
    handler: async (args, ctx) => {
      const sessionId = strArg(args, 'sessionId', true)
      assertCanAccessRoom(ctx.staff, sessionId)
      const action = strArg(args, 'action', true)
      const base = `/api/sessions/${encodeURIComponent(sessionId)}/history`

      if (action === 'list') {
        return okToolResult(await callJsonOrThrow(ctx, 'GET', base, { roomSessionId: sessionId }))
      }
      if (action === 'checkpoint') {
        return okToolResult(
          await callJsonOrThrow(ctx, 'POST', `${base}/checkpoint`, {
            body: { label: optStr(args, 'label') ?? '' },
            roomSessionId: sessionId,
          }),
        )
      }
      const seq = optNum(args, 'seq')
      if (seq === undefined) throw new McpToolError(`"seq" is required for history ${action}`, 400)
      if (action === 'get') {
        return okToolResult(
          await callJsonOrThrow(ctx, 'GET', `${base}/${encodeURIComponent(String(seq))}`, {
            roomSessionId: sessionId,
          }),
        )
      }
      if (action === 'restore') {
        return okToolResult(
          await callJsonOrThrow(ctx, 'POST', `${base}/${encodeURIComponent(String(seq))}/restore`, {
            roomSessionId: sessionId,
          }),
        )
      }
      throw new McpToolError(`Unknown history action "${action}"`, 400)
    },
  },
  {
    definition: {
      name: 'class_participants',
      description:
        'List connected students & hosts in a live class room, plus recent student activity summary and active room bans.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        required: ['sessionId'],
        properties: {
          sessionId: { type: 'string', description: 'Class room session ID.' },
        },
      },
    },
    handler: async (args, ctx) => {
      const sessionId = strArg(args, 'sessionId', true)
      assertCanAccessRoom(ctx.staff, sessionId)
      const [participants, activity, bans] = await Promise.all([
        callJsonOrThrow(
          ctx,
          'GET',
          `/api/sessions/${encodeURIComponent(sessionId)}/participants`,
          { roomSessionId: sessionId },
        ),
        callJsonOrThrow(
          ctx,
          'GET',
          `/api/sessions/${encodeURIComponent(sessionId)}/activity/summary`,
          { roomSessionId: sessionId },
        ),
        callJsonOrThrow(
          ctx,
          'GET',
          `/api/sessions/${encodeURIComponent(sessionId)}/bans`,
          { roomSessionId: sessionId },
        ),
      ])
      return okToolResult({ participants, activity, bans })
    },
  },
]
