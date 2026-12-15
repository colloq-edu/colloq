/**
 * Colloq MCP Resources (`resources/list`, `resources/templates/list`, `resources/read`)
 * and Teacher Workflow Prompts (`prompts/list`, `prompts/get`).
 */
import type {
  McpPromptDefinition,
  McpPromptResult,
  McpResourceContents,
  McpResourceDefinition,
  McpResourceTemplate,
} from '@shared/mcp'
import { McpToolError, callJsonOrThrow, type McpExecutionContext } from './helpers.js'
import { exportLiveRoomNotebook } from './live-room.js'

export const MCP_RESOURCES: McpResourceDefinition[] = [
  {
    uri: 'colloq://overview',
    name: 'Colloq Instance Overview',
    description:
      'Live overview of the teacher identity, Python environments, courses, classes, quizzes, trainers, competitions, and contests.',
    mimeType: 'application/json',
  },
  {
    uri: 'colloq://guides/authoring-formats',
    name: 'Colloq Authoring Formats & Conventions Guide',
    description:
      'Reference guide for authoring Colloq notebooks, Council cells, Quizzes, Trainers/Post-Class Tests (.ipynb / .trainer.json), Competitions (score / score_files), and Algorithmic Contests.',
    mimeType: 'text/markdown',
  },
]

export const MCP_RESOURCE_TEMPLATES: McpResourceTemplate[] = [
  {
    uriTemplate: 'colloq://classes/{sessionId}/notebook',
    name: 'Live Class Notebook (.ipynb)',
    description: 'Read a live class room notebook as standard `.ipynb` JSON with outputs.',
    mimeType: 'application/x-ipynb+json',
  },
  {
    uriTemplate: 'colloq://courses/{courseId}',
    name: 'Course Syllabus & Pages',
    description: 'Full syllabus items, published pages, and co-teachers of a course.',
    mimeType: 'application/json',
  },
  {
    uriTemplate: 'colloq://quizzes/{quizId}',
    name: 'Quiz Definition & Past Runs',
    description: 'Questions, settings, and historical runs of a quiz.',
    mimeType: 'application/json',
  },
  {
    uriTemplate: 'colloq://trainers/{trainerId}/gradebook',
    name: 'Trainer Definition & Gradebook',
    description: 'Exercises, scoring rules, verification state, and student gradebook of a trainer.',
    mimeType: 'application/json',
  },
  {
    uriTemplate: 'colloq://competitions/{competitionId}',
    name: 'Competition Configuration & Leaderboard',
    description: 'Settings, metric, files, baseline check status, and teacher leaderboard of a competition.',
    mimeType: 'application/json',
  },
  {
    uriTemplate: 'colloq://contests/{contestId}',
    name: 'Algorithmic Contest & Standings',
    description: 'Problems, test counts, judge settings, and unfrozen teacher standings of a contest.',
    mimeType: 'application/json',
  },
]

const AUTHORING_GUIDE_MD = `# Colloq Teacher Authoring Guide

## 1. Live Classes & Collaborative Notebooks (\`/s/<sessionId>\`)
- **Room presets**:
  - \`lab\`: open collaborative notebook where everyone edits and runs cells.
  - \`lecture\`: presenter-controlled main notebook; students can still run personal sandboxes and Council cells.
- **Cell locks** (\`class_notebook_edit\`):
  - \`closed\`: read-only for students in lecture mode.
  - \`open\`: editable & runnable by students even in lecture mode.
  - \`council\`: interactive exercise cell where every student gets an isolated attempt and the teacher inspects/projects/marks attempts via \`class_council_manage\`.

## 2. Quizzes (\`/q/<pin>\`)
- Question kinds: \`single\`, \`multiple\`, \`truefalse\`, \`number\`, \`text\`, \`order\`, \`poll\`.
- \`quiz_save\` accepts shorthand \`options: ["A", "B", "C"]\`, \`correctIndex: 0\`, \`code: "..."\`, \`formula: "..."\`.
- Live facilitation: call \`quiz_live_control\` with \`open_lobby\` -> share \`/q/<pin>\` -> \`start\` -> \`reveal\` / \`next\` -> \`end\`, then export via \`quiz_results\`.

## 3. Trainers & Post-Class Tests (\`/t/<slug>\`)
- Presets:
  - \`drill\`: self-paced practice (e.g. NumPy 100 / Pandas 100) with hints and minimal retry penalties.
  - \`post_class\`: timed post-class check (e.g. 15–20 min personal timer) with live leaderboard, time bonus, and run/retry discipline.
  - \`exam\`: strict assessment with board hidden until finished.
- Executable item kinds:
  - \`code\`: student defines a function/variables; \`visibleTests\` & \`hiddenTests\` run standard Python \`assert ...\` statements after \`setupCode\` + submission.
  - \`expr\`: student writes a single Pandas/NumPy expression compared structurally against \`referenceCode\` across test cases (checks DataFrame/Series values, dtypes, index, shape).
- Always run \`trainer_verify\` before \`trainer_update\` (\`lifecycle: "open"\`).

## 4. Competitions (\`/k/<slug>\`)
- \`submissionKind: "notebook"\`: students submit \`.ipynb\`; server executes it offline without network and reads \`submission.csv\`.
- \`submissionKind: "file"\`: students submit precomputed predictions (\`submission.csv\`, \`predictions.json\`, \`masks.zip\`, etc.).
- CSV metrics define \`def score(solution: pd.DataFrame, submission: pd.DataFrame) -> float:\`.
- Non-CSV file metrics define \`def score_files(solution: Path, submission: Path) -> dict[str, float]:\` returning \`{"public": ..., "private": ...}\` using \`from colloq_metric import ParticipantVisibleError, split_ids\`.
- Order to launch: \`competition_save\` -> \`competition_upload_asset\` (\`open_data\`, \`solution\`, optional \`sealed_test\`, \`baseline\`) -> \`competition_verify_and_lifecycle\` (\`check_baseline\` with \`waitMs: 15000\`) -> \`open\`.

## 5. Algorithmic Contests (\`/a/<slug>\`)
- Rules: \`icpc\` (pass-all + time penalty) or \`ioi\` (per-test / per-group points).
- Add problems and sample/hidden tests via \`contest_problem_save\`, optionally generate answers from a reference solution (\`action: "generate_answers"\`) and verify (\`action: "check_reference"\`), then open via \`contest_save\` (\`lifecycle: "open"\`).
`

export async function readMcpResource(
  uri: string,
  ctx: McpExecutionContext,
): Promise<McpResourceContents[]> {
  if (uri === 'colloq://overview') {
    const [me, envs, courses, classes, quizzes, trainers, competitions, contests] =
      await Promise.all([
        callJsonOrThrow(ctx, 'GET', '/api/admin/me'),
        callJsonOrThrow(ctx, 'GET', '/api/admin/environments'),
        callJsonOrThrow(ctx, 'GET', '/api/admin/courses'),
        callJsonOrThrow(ctx, 'GET', '/api/admin/seminars'),
        callJsonOrThrow(ctx, 'GET', '/api/admin/quizzes'),
        callJsonOrThrow(ctx, 'GET', '/api/admin/trainers'),
        callJsonOrThrow(ctx, 'GET', '/api/admin/competitions'),
        callJsonOrThrow(ctx, 'GET', '/api/admin/contests'),
      ])
    return [
      {
        uri,
        mimeType: 'application/json',
        text: JSON.stringify(
          { publicUrl: ctx.publicUrl, me, envs, courses, classes, quizzes, trainers, competitions, contests },
          null,
          2,
        ),
      },
    ]
  }

  if (uri === 'colloq://guides/authoring-formats') {
    return [
      {
        uri,
        mimeType: 'text/markdown',
        text: AUTHORING_GUIDE_MD,
      },
    ]
  }

  let m = /^colloq:\/\/classes\/([^/]+)\/notebook$/.exec(uri)
  if (m) {
    const sessionId = decodeURIComponent(m[1])
    const exported = exportLiveRoomNotebook(ctx.staff, sessionId, { includeOutputs: true })
    return [
      {
        uri,
        mimeType: 'application/x-ipynb+json',
        text: exported.ipynb,
      },
    ]
  }

  m = /^colloq:\/\/courses\/([^/]+)$/.exec(uri)
  if (m) {
    const courseId = decodeURIComponent(m[1])
    const data = await callJsonOrThrow(ctx, 'GET', `/api/admin/courses/${encodeURIComponent(courseId)}`)
    return [{ uri, mimeType: 'application/json', text: JSON.stringify(data, null, 2) }]
  }

  m = /^colloq:\/\/quizzes\/([^/]+)$/.exec(uri)
  if (m) {
    const quizId = decodeURIComponent(m[1])
    const [quiz, runs] = await Promise.all([
      callJsonOrThrow(ctx, 'GET', `/api/admin/quizzes/${encodeURIComponent(quizId)}`),
      callJsonOrThrow(ctx, 'GET', `/api/admin/quizzes/${encodeURIComponent(quizId)}/runs`),
    ])
    return [{ uri, mimeType: 'application/json', text: JSON.stringify({ quiz, runs }, null, 2) }]
  }

  m = /^colloq:\/\/trainers\/([^/]+)\/gradebook$/.exec(uri)
  if (m) {
    const trainerId = decodeURIComponent(m[1])
    const [trainer, gradebook] = await Promise.all([
      callJsonOrThrow(ctx, 'GET', `/api/admin/trainers/${encodeURIComponent(trainerId)}`),
      callJsonOrThrow(ctx, 'GET', `/api/admin/trainers/${encodeURIComponent(trainerId)}/results`),
    ])
    return [{ uri, mimeType: 'application/json', text: JSON.stringify({ trainer, gradebook }, null, 2) }]
  }

  m = /^colloq:\/\/competitions\/([^/]+)$/.exec(uri)
  if (m) {
    const competitionId = decodeURIComponent(m[1])
    const [competition, leaderboard] = await Promise.all([
      callJsonOrThrow(ctx, 'GET', `/api/admin/competitions/${encodeURIComponent(competitionId)}`),
      callJsonOrThrow(ctx, 'GET', `/api/admin/competitions/${encodeURIComponent(competitionId)}/leaderboard`),
    ])
    return [{ uri, mimeType: 'application/json', text: JSON.stringify({ competition, leaderboard }, null, 2) }]
  }

  m = /^colloq:\/\/contests\/([^/]+)$/.exec(uri)
  if (m) {
    const contestId = decodeURIComponent(m[1])
    const [contest, standings] = await Promise.all([
      callJsonOrThrow(ctx, 'GET', `/api/admin/contests/${encodeURIComponent(contestId)}`),
      callJsonOrThrow(ctx, 'GET', `/api/admin/contests/${encodeURIComponent(contestId)}/standings`),
    ])
    return [{ uri, mimeType: 'application/json', text: JSON.stringify({ contest, standings }, null, 2) }]
  }

  throw new McpToolError(`Resource not found: "${uri}"`, 404)
}

export const MCP_PROMPTS: McpPromptDefinition[] = [
  {
    name: 'prepare_class',
    description:
      'Create a complete interactive live class room on a topic: structured notebook cells, datasets in workspace, Council student practice cells, and a companion live quiz.',
    arguments: [
      { name: 'topic', description: 'Topic of the class (e.g. "Pandas groupby, pivot_table & window functions").', required: true },
      { name: 'courseId', description: 'Optional course ID to attach the class and quiz to.', required: false },
      { name: 'environment', description: 'Optional Python environment name (default "base").', required: false },
    ],
  },
  {
    name: 'create_post_class_test',
    description:
      'Build, verify in Python Zygote, and open a 15-minute Post-Class Test / Trainer based on an existing class notebook or topic.',
    arguments: [
      { name: 'topicOrSessionId', description: 'Class room sessionId to inspect or topic description.', required: true },
      { name: 'itemCount', description: 'Number of exercises/questions (default "8").', required: false },
      { name: 'durationMinutes', description: 'Personal timer in minutes (default "15").', required: false },
    ],
  },
  {
    name: 'launch_competition',
    description:
      'Set up an end-to-end ML/data competition (notebook or file submission mode), upload datasets, solution & baseline, run baseline check, and open.',
    arguments: [
      { name: 'title', description: 'Competition title.', required: true },
      { name: 'submissionKind', description: '"notebook" or "file" (default "notebook").', required: false },
      { name: 'metricPreset', description: 'Metric preset (RMSE, MAE, ROC_AUC, F1, Accuracy, LogLoss, file_template).', required: false },
    ],
  },
  {
    name: 'conduct_live_class',
    description:
      'Interactive live co-pilot workflow during an ongoing class: inspect room notebook & participants, switch lecture/lab rules, run cells, review Council student attempts, or run a live quiz.',
    arguments: [
      { name: 'sessionId', description: 'Active class room sessionId.', required: true },
    ],
  },
  {
    name: 'export_course_grades',
    description:
      'Collect and export student results across a course (Quizzes, Trainers/Post-Class Tests, Competitions, and Algorithmic Contests).',
    arguments: [
      { name: 'courseId', description: 'Course ID (or omit to summarize all visible assessments).', required: false },
    ],
  },
]

export function getMcpPrompt(
  name: string,
  args: Record<string, string> = {},
): McpPromptResult {
  switch (name) {
    case 'prepare_class': {
      const topic = args.topic || 'Python & Data Analysis'
      const courseNote = args.courseId ? `Attach both the class and quiz to courseId="${args.courseId}".` : 'Check `courses_list` first in case an appropriate course exists.'
      const envNote = args.environment ? `Use environment="${args.environment}".` : 'Check `environments_list` to pick the best available Python environment.'
      return {
        description: `Prepare an interactive Colloq class on "${topic}"`,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Prepare a complete, engaging live class on Colloq for the topic: "${topic}".`,
                courseNote,
                envNote,
                '',
                'Follow these steps using Colloq MCP tools:',
                '1. Call `class_create` (mode="lecture") with well-paced markdown explanations and runnable Python code demonstrations.',
                '2. Generate any needed realistic sample CSV/JSON dataset and write it into the room workspace via `class_files_manage` (`action: "write"`).',
                '3. Run the demonstration cells via `class_kernel_control` (`action: "run_all"`, `waitMs: 10000`) to verify every cell runs cleanly without errors, then clear outputs if you want a clean slate or keep key plots.',
                '4. Add 2–3 interactive practice cells with `lock: "council"` via `class_notebook_edit` so students can solve exercises live on the Council board.',
                '5. Create a 5-question companion warm-up/wrap-up quiz via `quiz_save` covering the key ideas.',
                '6. Return the live room URL (`/s/...`) and quiz summary.',
              ].join('\n'),
            },
          },
        ],
      }
    }

    case 'create_post_class_test': {
      const target = args.topicOrSessionId || ''
      const count = args.itemCount || '8'
      const mins = args.durationMinutes || '15'
      return {
        description: `Create & verify a ${mins}-min Post-Class Test (${count} items)`,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Create a ${mins}-minute Post-Class Test ("Тест/тренажёр") with ${count} exercises based on: "${target}".`,
                '',
                'Steps:',
                '1. If a class `sessionId` was given, call `class_notebook_read` first so the exercises match the exact idioms, datasets, and attributes covered in class.',
                '2. Call `trainer_create` with `preset: "post_class"`. Configure `durationMinutes` via `trainer_update` (`patch.scoring.durationMinutes`).',
                '3. Add a balanced mix of `expr` (fast Pandas/NumPy one-liners), `code` (short functions with `setupCode`, `visibleTests`, `hiddenTests`, and `referenceCode`), and conceptual `single`/`multiple` questions via `trainer_item_save` (`action: "add"`, `items: [...]`).',
                '4. Run `trainer_verify` (`waitMs: 15000`) and ensure EVERY executable item passes reference verification. Fix any failing item before continuing.',
                '5. Open the trainer for students via `trainer_update` (`lifecycle: "open"`) and share its `/t/<slug>` link.',
              ].join('\n'),
            },
          },
        ],
      }
    }

    case 'launch_competition': {
      const title = args.title || 'ML Challenge'
      const kind = args.submissionKind || 'notebook'
      const metric = args.metricPreset || 'RMSE'
      return {
        description: `Create and verify competition "${title}"`,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Create and verify a Colloq competition titled "${title}" (` +
                  `submissionKind="${kind}", metricPreset="${metric}").`,
                '',
                'Steps:',
                '1. Call `competition_save` to create the draft, set `submissionKind`, `description`, `limits`, and `metricPreset` (or custom Python metric).',
                '2. Upload `open_data` (`train.csv`, `test.csv`, `sample_submission.csv`), `solution` (`solution.csv`), optional `sealed_test`, and `baseline` via `competition_upload_asset`.',
                '3. Run `competition_verify_and_lifecycle` (`action: "check_baseline"`, `waitMs: 20000`) and verify the baseline reaches `scored`.',
                '4. Ask me before calling `action: "open"`, or open immediately if I requested immediate launch, and return the `/k/<slug>` URL.',
              ].join('\n'),
            },
          },
        ],
      }
    }

    case 'conduct_live_class': {
      const sessionId = args.sessionId || '<sessionId>'
      return {
        description: `Live classroom facilitation for room ${sessionId}`,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Act as my live teaching assistant for active Colloq class room "${sessionId}".`,
                'Start by calling `class_notebook_read` and `class_participants` to inspect the current notebook state, active Council cells, kernel status, and connected students, then summarize where we are and ask how you can help next (e.g., adding a live example, inspecting Council student solutions, switching rules between lecture/lab, or launching a live quiz).',
              ].join('\n'),
            },
          },
        ],
      }
    }

    case 'export_course_grades': {
      const cid = args.courseId ? `for courseId="${args.courseId}"` : 'across my visible Colloq assessments'
      return {
        description: `Export grades and standings ${cid}`,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Gather and export student performance ${cid}:`,
                '1. Check `quizzes_list`, `trainers_list`, `competitions_list`, and `contests_list`.',
                '2. Fetch run results (`quiz_results`), trainer gradebooks (`trainer_gradebook` / `trainer_export`), competition leaderboards (`competition_leaderboard_export`), and contest standings (`contest_standings`).',
                '3. If running via local `colloq mcp`, save `.xlsx` / `.csv` files directly to disk using `saveToPath` if I specify a folder; otherwise present a clear consolidated summary.',
              ].join('\n'),
            },
          },
        ],
      }
    }

    default:
      throw new McpToolError(`Unknown prompt "${name}"`, 404)
  }
}
