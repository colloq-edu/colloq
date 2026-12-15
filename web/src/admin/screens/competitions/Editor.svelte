<!--
  The competition editor (A2) — and also the "Settings" tab of a live one.

  Six sections, and their order is not decorative: it is the order in which
  the server checks readiness (server/src/competitions/panel.ts ·
  openRefusal). A person refused an opening goes down the form from top to
  bottom and fixes the first thing named, instead of jumping around the
  screen after each next refusal. The hidden test sits right under the data
  it replaces and blocks nothing: a competition without one runs on the open
  example, as it always did.

  The screen's main rule is the answers. `solution.csv` goes through a door of
  its own, lives outside the classes' working directories and is handed back
  to NOBODY: the panel shows the name, the row count and the columns, and
  never shows the bytes (see SECURITY.md). Every other file it lists has a
  download on its row, and «Скачать материалы» takes the whole competition
  for a colleague — all but the answers; the hidden test's downloads are
  recorded in the audit log.
-->
<script lang="ts">
  import { tr, formatNumber } from '@shared/i18n'
  import { onMount, untrack } from 'svelte'
  import DependencySettings from './DependencySettings.svelte'
  import AdminPage from '@/admin/ui/AdminPage.svelte'
  import Section from '@/admin/ui/Section.svelte'
  import Choice from '@/admin/ui/Choice.svelte'
  import { levelFields } from '@/admin/ui/field-rows'
  import Badge from '@/admin/screens/competitions/Badge.svelte'
  import Icon from '@/components/ui/Icon.svelte'
  import Skeleton from '@/components/ui/Skeleton.svelte'
  import { adminAuth } from '@/admin/auth.svelte'
  import { AdminApiError, adminApi } from '@/lib/adminApi'
  import { cn, formatBytes } from '@/lib/utils'
  import { loadRenderers, renderers } from '@/lib/render.svelte'
  import {
    answerExtension,
    competitionPath,
    DEFAULT_ANSWER_FILE,
    failedAttemptsCeiling,
    isCsvAnswer,
    LIMITS,
    parseAnswerFile,
    parseSlug,
    slugRefusal,
    type BoardVisibility,
    type CompetitionLimits,
    type MetricDirection,
    type OutputPolicy,
    type PrivateRelease,
    type ScoringRule,
    type SubmissionKind,
  } from '@shared/competitions'
  import type { AdminEnvironment, EnvironmentsState, InstanceResources } from '@shared/admin'
  import type { Course } from '@shared/publish'
  import type { CompetitionInput, CompetitionView, FileView } from '@shared/competitions-api'
  import type { CompetitionGpuSettings, CompetitionSettings } from '@shared/competitions-settings'
  import { gpuPlacesNote, gpuRowState, gpuSwitchWord } from '@/admin/runner-cards'
  import { baselineUrl, coresNote, materialsUrl, memoryNote, openFileUrl, sealedFileUrl } from '@/admin/competition-materials'
  import { homeOnlyBox, machinesListPath, noCardsBox, sealedWarning, whereHomeOnly, whereRow } from '@/admin/runners'
  import {
    answerColumns,
    applyPreset,
    columnsCheck,
    count,
    filePresetCode,
    isUntouchedPreset,
    METRIC_PRESETS,
    metricNumber,
    metricImageNote,
    metricWorkAvailable,
    moment,
    moveMetricOutcome,
    moveMetricQuestion,
    presetCode,
    refusalSection,
    refusalText,
    sealedPath,
    sealedTarget,
    spanWords,
    stateTone,
    stateWord,
  } from '@/admin/competitions'

  interface Props {
    view: CompetitionView
    navigate: (path: string) => void
    /** A fresh snapshot from the server: every file upload returns it whole. */
    onview: (view: CompetitionView) => void
    /** Inside a live competition's console: the form then has no header of its own. */
    embedded?: boolean
  }

  let { view, navigate, onview, embedded = false }: Props = $props()

  const c = $derived(view.competition)
  const draftState = $derived(c.state === 'draft')

  let busy = $state(false)
  let errorText = $state<(() => string) | null>(null)
  const error = $derived(errorText?.() ?? null)
  /**
   * Where the refusal is drawn: the hidden test's own section answers in
   * place. "The hidden test is limited to 200 MB" printed a screen and a half
   * above the drop zone it refused is a drop that seemed to do nothing.
   */
  let errorAt = $state<'form' | 'sealed' | 'metric'>('form')
  let saved = $state(false)
  let now = $state(Date.now())

  /* --------------------------------------------------------------- drafts */

  /*
   * The fields live a life of their own until "Save".
   *
   * The reset key is the competition id, not the object itself: `view` is
   * reassigned by the server's response after EVERY file upload, and a draft
   * that depended on the object would wipe a typed description at exactly
   * the moment the teacher dragged the first csv onto the form.
   */
  let drafted: string | null = null
  let title = $state('')
  let slug = $state('')
  let blurb = $state('')
  let description = $state('')
  let metricName = $state('')
  let metricDirection = $state<MetricDirection>('lower')
  let metricCode = $state('')
  let publicPercent = $state<number | null>(LIMITS.publicPercent.default)
  let limits = $state<CompetitionLimits>({
    wallSeconds: LIMITS.wallSeconds.default,
    memoryMb: LIMITS.memoryMb.default,
    cpus: LIMITS.cpus.default,
    perDay: LIMITS.perDay.default,
  })
  let environment = $state('base')
  let deadline = $state('')
  let startsAt = $state('')
  let privateRelease = $state<PrivateRelease>('auto')
  let scoring = $state<ScoringRule>('chosen')
  let boardVisibility = $state<BoardVisibility>('public')
  let lateSubmissions = $state(false)
  let outputPolicy = $state<OutputPolicy>('brief')
  /** «Курс»: '' is «Без курса». */
  let courseId = $state('')
  let submissionKind = $state<SubmissionKind>('notebook')
  let answerFile = $state(DEFAULT_ANSWER_FILE)

  $effect(() => {
    const open = view.competition
    if (drafted === open.id) return
    drafted = open.id
    title = open.title
    slug = open.slug
    blurb = open.blurb
    description = open.description
    metricName = open.metric.name
    metricDirection = open.metric.direction
    metricCode = open.metric.code
    publicPercent = open.publicPercent
    limits = { ...open.limits }
    environment = open.environment
    deadline = localInput(open.deadlineAt)
    startsAt = localInput(open.startsAt)
    privateRelease = open.privateRelease
    scoring = open.scoring
    boardVisibility = open.boardVisibility ?? 'public'
    lateSubmissions = open.lateSubmissions ?? false
    outputPolicy = open.outputPolicy ?? 'brief'
    courseId = open.courseId ?? ''
    submissionKind = open.submissionKind ?? 'notebook'
    answerFile = open.answerFile || DEFAULT_ANSWER_FILE
  })

  const fileMode = $derived(submissionKind === 'file')
  const kindLocked = $derived(!draftState || view.counts.submissions > 0)
  const normalizedAnswerFile = $derived(answerFile.trim() || DEFAULT_ANSWER_FILE)
  const currentExt = $derived(answerExtension({ answerFile: normalizedAnswerFile }))
  const csvMode = $derived(!fileMode || isCsvAnswer({ answerFile: normalizedAnswerFile }))

  const ANSWER_FILE_EXAMPLES = [
    { ext: '.csv', file: 'submission.csv' },
    { ext: '.json', file: 'predictions.json' },
    { ext: '.txt', file: 'answers.txt' },
    { ext: '.zip', file: 'masks.zip' },
    { ext: '.parquet', file: 'submission.parquet' },
  ] as const

  /**
   * A moment into what `datetime-local` understands, and back.
   *
   * Through the local time of the PERSON's machine, not through ISO: a
   * "27.09 23:59" deadline is set while looking at the class timetable, and a
   * three-hour shift here is a class whose submissions closed at nine in the
   * evening.
   */
  function localInput(at: number | null): string {
    if (at === null) return ''
    const date = new Date(at)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
  }

  function fromInput(value: string): number | null {
    if (!value.trim()) return null
    const at = new Date(value).getTime()
    return Number.isFinite(at) ? at : null
  }

  /* ------------------------------------------------------------- requests */

  const explain = (cause: unknown): string =>
    cause instanceof AdminApiError ? cause.message : tr('admin.competitions.requestFailed')

  function lost(cause: unknown): void {
    if (cause instanceof AdminApiError && cause.reason === 'unauthenticated') {
      void adminAuth.refresh('revoked')
    }
  }

  /** The edit body: only what the form showed — and nothing beyond it. */
  function formBody(): CompetitionInput | null {
    const address = parseSlug(slug)
    if (!address) {
      const why = slugRefusal(slug) ?? 'chars'
      errorText = () => tr(`competitions.refusal.slug.${why}`)
      return null
    }
    if (!title.trim()) {
      errorText = () => tr('competitions.refusal.title')
      return null
    }
    const percent = Number(publicPercent)
    if (!Number.isFinite(percent) || percent < LIMITS.publicPercent.min || percent > LIMITS.publicPercent.max) {
      errorText = () =>
        tr('admin.competitions.percentRange', {
          min: LIMITS.publicPercent.min,
          max: LIMITS.publicPercent.max,
        })
      return null
    }
    let cleanAnswerFile: string | undefined
    if (!kindLocked && submissionKind === 'file') {
      const parsed = parseAnswerFile(normalizedAnswerFile)
      if (!parsed) {
        errorText = () => tr('competitions.refusal.answerFileInvalid')
        return null
      }
      cleanAnswerFile = parsed
    }
    return {
      slug: address,
      title: title.trim(),
      blurb: blurb.trim(),
      description,
      metric: { name: metricName.trim(), direction: metricDirection, code: metricCode },
      publicPercent: Math.round(percent),
      limits: { ...limits },
      environment,
      startsAt: fromInput(startsAt),
      deadlineAt: fromInput(deadline),
      privateRelease,
      scoring,
      boardVisibility,
      lateSubmissions,
      outputPolicy,
      courseId: courseId || null,
      ...(!kindLocked
        ? {
            submissionKind,
            ...(submissionKind === 'file' && cleanAnswerFile ? { answerFile: cleanAnswerFile } : {}),
          }
        : {}),
    }
  }

  async function act<T>(what: () => Promise<T>, at: 'form' | 'sealed' | 'metric' = 'form'): Promise<T | null> {
    if (busy) return null
    busy = true
    errorText = null
    errorAt = at
    metricMoved = null
    try {
      return await what()
    } catch (cause) {
      lost(cause)
      errorText = () => explain(cause)
      return null
    } finally {
      busy = false
    }
  }

  /*
   * The id is taken BEFORE the first await.
   *
   * `c` is derived from a prop, and opening the competition tears down the
   * editor itself: the draft form gives way to the console. Reading a
   * derived value after its owner has been destroyed means `derived_inert`
   * in the console and a stale value instead of an error. The request has to
   * know what it is editing from the first line to the last.
   */
  async function save(): Promise<boolean> {
    const id = c.id
    const body = formBody()
    if (!body) return false
    const fresh = await act(() => adminApi.updateCompetition(id, body))
    if (!fresh) return false
    onview(fresh)
    saved = true
    setTimeout(() => (saved = false), 1600)
    return true
  }

  async function open(): Promise<void> {
    const id = c.id
    if (!(await save())) return
    const fresh = await act(() => adminApi.openCompetition(id))
    if (fresh) onview(fresh)
  }

  async function syncDraftKindIfNeeded(id: string): Promise<boolean> {
    if (kindLocked) return true
    const savedKind = c.submissionKind ?? 'notebook'
    const savedAnswer = c.answerFile || DEFAULT_ANSWER_FILE
    if (submissionKind === savedKind && (submissionKind !== 'file' || normalizedAnswerFile === savedAnswer)) {
      return true
    }
    let cleanAnswer: string | undefined
    if (submissionKind === 'file') {
      const parsed = parseAnswerFile(normalizedAnswerFile)
      if (!parsed) {
        errorAt = 'form'
        errorText = () => tr('competitions.refusal.answerFileInvalid')
        return false
      }
      cleanAnswer = parsed
    }
    const updated = await act(() =>
      adminApi.updateCompetition(id, {
        submissionKind,
        ...(cleanAnswer ? { answerFile: cleanAnswer } : {}),
      }),
    )
    if (!updated) return false
    onview(updated)
    return true
  }

  async function upload(files: FileList | null, what: 'data' | 'solution' | 'baseline'): Promise<void> {
    const id = c.id
    const list = [...(files ?? [])]
    if (list.length === 0) return
    if (what === 'solution' || what === 'baseline') {
      if (!(await syncDraftKindIfNeeded(id))) return
    }
    const fresh = await act(() => {
      if (what === 'data') return adminApi.uploadCompetitionData(id, list)
      if (what === 'solution') return adminApi.uploadCompetitionSolution(id, list[0])
      return adminApi.uploadCompetitionBaseline(id, list[0])
    })
    if (fresh) onview(fresh)
  }

  async function dropFile(file: FileView): Promise<void> {
    const id = c.id
    const fresh = await act(() =>
      file.visibility === 'open'
        ? adminApi.deleteCompetitionFile(id, file.name)
        : adminApi.deleteCompetitionSolution(id, file.name),
    )
    if (fresh) onview(fresh)
  }

  /* ---------------------------------------------------------- hidden test */

  /** The name typed in "PATH DURING THE CHECK"; empty — each file keeps its own. */
  let sealedName = $state('')
  let dragging = $state(false)

  const sealedFiles = $derived(view.sealedFiles ?? [])
  /** Open files the check swaps out: the data panel marks them "example". */
  const swapped = $derived(new Set(sealedFiles.map((file) => file.replaces).filter(Boolean)))
  const shownPath = $derived(sealedPath(view, sealedName))

  /*
   * One door for the drop zone, the picker and a row's "Replace".
   *
   * A row's "Replace" passes that row's name, so a test_v2.csv picked to
   * replace test.csv lands as test.csv instead of becoming a second file next
   * to it. A typed name goes with one file only — the server refuses two files
   * under one name, and saying so here costs nothing.
   */
  async function uploadSealed(files: FileList | null | undefined, name = sealedTarget(sealedName)): Promise<void> {
    const id = c.id
    const list = [...(files ?? [])]
    if (list.length === 0) return
    if (name && list.length > 1) {
      errorAt = 'sealed'
      errorText = () => tr('admin.competitions.sealedPathOne')
      return
    }
    const fresh = await act(() => adminApi.uploadCompetitionSealed(id, list, name), 'sealed')
    if (!fresh) return void resyncSealed(id)
    onview(fresh)
    sealedName = ''
  }

  /*
   * After a refused upload the list is read again from the server.
   *
   * Several files are written one after another, and a refusal on the third
   * (a name the disk will not take) leaves the first two stored while the
   * answer is an error: the panel would go on showing the hidden test as it
   * was, and the class would be checked on files the teacher believes were
   * never uploaded.
   */
  async function resyncSealed(id: string): Promise<void> {
    try {
      const { sealedFiles: listed } = await adminApi.competitionSealed(id)
      if (id !== c.id) return
      onview({ ...view, sealedFiles: listed, sealedBytes: listed.reduce((sum, file) => sum + file.bytes, 0) })
    } catch (cause) {
      lost(cause)
    }
  }

  async function dropSealed(name: string): Promise<void> {
    const id = c.id
    const fresh = await act(() => adminApi.deleteCompetitionSealed(id, name), 'sealed')
    if (fresh) onview(fresh)
  }

  /** Checking the sample notebook or sample answer file: it goes into the shared queue as a real submission. */
  async function checkBaseline(): Promise<void> {
    if (view.capabilities?.execution.available === false) return
    const id = c.id
    if (fileMode && !(await save())) return
    const started = await act(() => adminApi.checkCompetitionBaseline(id))
    if (started) await refresh(id)
  }

  /**
   * "Check against the baseline" — only the metric; the notebook is not run
   * again. So no card is asked for: a GPU competition whose cards went back
   * to classes still checks its metric (metricWorkAvailable).
   */
  async function checkMetric(): Promise<void> {
    if (!metricWorkAvailable(view.capabilities)) return
    const id = c.id
    if (!(await save())) return
    const started = await act(() => adminApi.checkCompetitionMetric(id))
    if (started) await refresh(id)
  }

  /** What the move of the metric's image came to, under its row; gone with the next action. */
  let metricMoved = $state<string | null>(null)

  /**
   * The «Образ метрики» row's note, or `null` — no row: wherever the metric
   * scores in its pinned kaggle-base, the card turned off after the pin
   * included (competitions.ts · metricImageNote).
   */
  const metricImage = $derived(metricImageNote(view))

  /**
   * The metric of a competition with a card runs in the kaggle-base pinned to
   * it (decision 2), and only the teacher moves it to the current one, with a
   * rescore of every submission (POST …/metric/image) — the way out when the
   * pinned image left the server and every metric fails with
   * scoringImageGone. Asked first: the whole competition is scored again. A
   * refusal (no kaggle-base here) is said in the server's words under the
   * row.
   */
  async function moveMetric(): Promise<void> {
    const id = c.id
    if (busy || !window.confirm(moveMetricQuestion(c.title))) return
    const moved = await act(() => adminApi.moveCompetitionMetricImage(id), 'metric')
    if (!moved) return
    metricMoved = moveMetricOutcome(moved)
    await refresh(id)
  }

  async function refresh(id: string): Promise<void> {
    try {
      onview(await adminApi.competition(id))
    } catch (cause) {
      lost(cause)
    }
  }

  /*
   * While the sample notebook's run is going, the screen asks about it
   * itself.
   *
   * The editor has no live stream (the console does), and the baseline is
   * the only thing on this form that changes without the person's help, and
   * it changes over minutes. Without polling, "IN QUEUE" hangs until the page
   * is reloaded, and the teacher leaves the screen thinking the check did
   * not start.
   */
  const baselineInFlight = $derived(
    view.baseline?.state === 'queued' || view.baseline?.state === 'running',
  )

  $effect(() => {
    const id = c.id
    if (!baselineInFlight) return
    const tick = window.setInterval(() => untrack(() => void refresh(id)), 3000)
    return () => window.clearInterval(tick)
  })

  onMount(() => {
    const tick = window.setInterval(() => (now = Date.now()), 30_000)
    return () => window.clearInterval(tick)
  })

  /* --------------------------------------------------------- environments */

  let environments = $state<AdminEnvironment[]>([])
  /** The environments door has answered (or refused): until then the chosen one's state is not known, only not asked. */
  let environmentsRead = $state(false)
  /**
   * The rooms' GPU slices and the cards given to submissions (`runners`), as
   * the environments door counts them; `null` until it answers. Kept rather
   * than dropped: «посылкам не выдано ни одной видеокарты» is decided by it
   * before the slower settings door below has answered.
   */
  let environmentGpus = $state<EnvironmentsState['gpus'] | null>(null)
  /** False under Kubernetes: the cluster has the cards, and nobody here counts them. */
  let gpuCapacityKnown = $state(true)
  /**
   * The runner cards as the owner set them in «Ресурсы» (GET
   * /api/admin/competitions/settings, readable by any teacher): which cards,
   * runs per card, the share that makes. `null` until it answers — it may
   * take a few seconds on a cold server, while the cards are asked their size.
   */
  let runnerCards = $state<CompetitionGpuSettings | null>(null)
  /**
   * The same answer whole: how many cores this server has, whether it runs
   * notebooks, and the most any executor gives one submission — what the
   * line under the CPU tile weighs the typed cores against (coresNote).
   */
  let queueSettings = $state<CompetitionSettings | null>(null)
  let resources = $state<InstanceResources | null>(null)
  /**
   * The courses the «Курс» select offers: the ones this person teaches, or
   * every course for an owner — the same set the server accepts.
   */
  let courses = $state<Course[]>([])
  /**
   * The courses have answered (or refused). Before that a chosen course is
   * not "a course you do not teach" — it is not looked up yet.
   */
  let coursesRead = $state(false)

  onMount(() => {
    // These answers are an addendum to the form, not the form itself: without
    // them the "Running a submission" section shows its own numbers and says
    // nothing about the machine.
    void adminApi
      .listEnvironments()
      .then((state) => {
        environments = state.environments
        environmentGpus = state.gpus
        gpuCapacityKnown = state.gpuCapacityKnown !== false
      })
      .catch(() => (environments = []))
      .finally(() => (environmentsRead = true))
    void adminApi
      .competitionSettings()
      .then((settings) => {
        runnerCards = settings.gpu
        queueSettings = settings
      })
      .catch(() => (runnerCards = null))
    void adminApi
      .resources()
      .then((state) => (resources = state))
      .catch(() => (resources = null))
    void adminApi
      .listCourses(adminAuth.isOwner ? 'all' : 'mine')
      .then((list) => (courses = list))
      .catch(() => (courses = []))
      .finally(() => (coursesRead = true))

    /*
     * The cards are read again when this tab comes back into view. The red
     * box's link opens «Ресурсы» in a NEW tab — following it here used to
     * unmount the form and drop every unsaved field, the GPU switch just
     * turned on included — and the owner who gave a card there comes back to
     * a row that should already say the share. Only for a competition the
     * card can matter to, and not more than once in a couple of seconds: a
     * focus and a visibility change arrive together. A failed read keeps what
     * the row shows.
     */
    let readAt = Date.now()
    const rereadCards = (): void => {
      if (document.visibilityState !== 'visible' || Date.now() - readAt < 2_000) return
      if (environmentGpu !== true && !gpuOn) return
      readAt = Date.now()
      void adminApi
        .competitionSettings()
        .then((settings) => {
          runnerCards = settings.gpu
          queueSettings = settings
        })
        .catch(() => undefined)
    }
    window.addEventListener('focus', rereadCards)
    document.addEventListener('visibilitychange', rereadCards)
    return () => {
      window.removeEventListener('focus', rereadCards)
      document.removeEventListener('visibilitychange', rereadCards)
    }
  })

  const chosenEnvironment = $derived(environments.find((one) => one.name === environment) ?? null)

  /** Gigabytes to a tenth — with the decimal mark the instance's language uses. */
  const gb = (mb: number): string =>
    formatNumber(mb / 1024, { minimumFractionDigits: 1, maximumFractionDigits: 1 })

  /* ------------------------------------------------------------------ GPU */

  /*
   * «ВИДЕОКАРТА» (Paper 15 · G2): whether the notebook runs with a share of a
   * runner card (CompetitionLimits.gpu). A switch the teacher turns, and only
   * on an environment that needs a GPU — the server refuses a card for a CPU
   * environment (competitions/panel.ts · gpuEnvironmentRefusal), so picking
   * one turns the switch off here before Save is pressed. A GPU environment
   * with the switch off still runs, its CUDA torch on the CPU: said in amber,
   * because that is what every competition on base-gpu silently did before.
   */

  /**
   * Whether the chosen environment needs a GPU, by its file; `null` while
   * nothing says. The list of environments says it — and where the list does
   * not name the environment (still on its way, refused, or an instance
   * without that file), the saved competition still does when its card is
   * on: the server keeps a card only on an environment that needs one
   * (panel.ts · gpuEnvironmentRefusal). So a live competition's Settings tab
   * marks its GPU environment as the draft did, list or no list.
   */
  const environmentGpu = $derived(
    chosenEnvironment
      ? chosenEnvironment.gpu === true
      : environment === c.environment && c.limits.gpu === true
        ? true
        : null,
  )
  const gpuOn = $derived(limits.gpu === true)
  /** The cards are the cluster's (RUNTIME_COMPETITION_GPU_RESOURCE): the panel neither lists nor gives them. */
  const gpuCluster = $derived(runnerCards ? runnerCards.managed : !gpuCapacityKnown)

  /*
   * "Runs on" (Paper 16 · M6): this server and the machines that can
   * run this competition's notebooks, as the server counted them for the
   * saved competition (CompetitionView.where). Absent — no machine was ever
   * connected, and the editor stays as it was. Never under the cluster,
   * whose broker path has no machines.
   */
  const where = $derived(view.where && !gpuCluster ? view.where : null)
  /** This server's cards given to submissions; `null` while nothing has said. */
  const homeCards = $derived(runnerCards?.devices.length ?? environmentGpus?.runners ?? null)
  /** A machine with cards heard within the hour opens the GPU door as home's own cards do (decision 8). */
  const machineCards = $derived(where !== null && where.cards.recent > 0)
  /** Their cards, for the switch's «срез ≈ 3 ГБ» (admin/runner-cards.ts · gpuSwitchWord); `null` — none heard within the hour. */
  const machineShare = $derived(where !== null && where.cards.recent > 0 ? where.cards : null)
  /** The environment the form now names runs only here: machines will never get it (warning 1). */
  const homeOnly = $derived(where ? whereHomeOnly(where, environment, c.environment) : false)
  /**
   * The form names another environment than the saved one: the machines'
   * verdicts are for the saved image, so whatever depends on it waits for
   * Save (admin/runners.ts · whereRow).
   */
  const environmentUnsaved = $derived(environment !== c.environment)
  /*
   * `homeCards` too: with the card on, this server runs these notebooks only
   * on a card of its own (admin/runners.ts · homeRuns), and warnings 1 and 2
   * said «посчитает сервер» over a server with none.
   */
  const whereLine = $derived(where ? whereRow(where, { gpu: gpuOn, draft: draftState, homeOnly, unsaved: environmentUnsaved, homeCards }) : null)
  /** A hidden test goes to trusted machines only (decision 1): which, or why it then runs here or waits (warning 2). */
  const sealedNote = $derived(
    where && (view.sealedFiles?.length ?? 0) > 0 ? sealedWarning(where, { homeOnly, unsaved: environmentUnsaved, gpu: gpuOn, homeCards }) : null,
  )

  /**
   * Nobody gave submissions a card: a run with the switch on would be refused
   * at the door («runtime.gpuUnavailable»). Here, the owner's list of cards;
   * under the cluster only the executor knows, and it says so through the
   * saved competition's capability. A machine with cards heard within the
   * hour is a card too: the door takes GPU uploads while there is one.
   */
  const gpuNoCards = $derived(
    gpuCluster
      ? c.limits.gpu === true && view.capabilities?.execution.code === 'gpu_unavailable'
      : homeCards === 0 && !machineCards,
  )
  const gpuState = $derived(gpuRowState({ environmentGpu, on: gpuOn, noCards: gpuNoCards }))

  /** The row's frame, caption tone and the line beside the switch, by state. */
  const gpuLook = $derived.by(() => {
    switch (gpuState) {
      case 'cpu':
        return {
          frame: 'border-line bg-surface',
          head: 'text-faint',
          hint: tr('admin.competitions.gpuCpuEnv', { environment }),
          hintTone: 'text-muted',
        }
      case 'off':
        return { frame: 'border-line', head: '', hint: tr('admin.competitions.gpuOffHint'), hintTone: 'text-warning' }
      case 'noCards':
        return {
          frame: 'border-danger',
          head: 'text-danger',
          // With machines connected, «no card» means none here AND none on a
          // machine heard within the hour (warning 3).
          hint: where ? tr('admin.competitions.where.noCardsHint') : tr('admin.competitions.gpuNoCards'),
          hintTone: 'font-semibold text-danger',
        }
      case 'on':
        return {
          frame: 'border-accent',
          head: 'text-accent-text',
          hint: machineCards
            ? tr('admin.competitions.where.gpuOnHint')
            : tr(gpuCluster ? 'admin.competitions.gpuOnHintCluster' : 'admin.competitions.gpuOnHint'),
          hintTone: 'text-muted',
        }
      default:
        return { frame: 'border-line', head: '', hint: '', hintTone: 'text-muted' }
    }
  })

  /** Under the row with the card on: the places and the share, and that the memory tile is the machine's. */
  const gpuNote = $derived(gpuState === 'on' ? gpuPlacesNote(runnerCards, Number(limits.memoryMb)) : null)

  /**
   * Under the tiles: cores and memory beyond this server's, and where such a
   * submission goes (admin/competition-materials.ts · coresNote, memoryNote)
   * — with the card on, by whether this server takes such notebooks at all.
   */
  const sizeLines = $derived(
    [coresNote(Number(limits.cpus), queueSettings, gpuOn), memoryNote(Number(limits.memoryMb), queueSettings, gpuOn)].filter(
      (line) => line !== null,
    ),
  )

  /**
   * Another environment picked: a CPU one takes the card away with it, in the
   * form as on the server, which refuses the pair.
   */
  function environmentPicked(name: string): void {
    const picked = environments.find((one) => one.name === name)
    if (picked && !picked.gpu && limits.gpu === true) limits.gpu = false
  }

  /** Warning 1's way out: the environment select, a screen up the same section. */
  function changeEnvironment(): void {
    const select = document.getElementById('competition-environment')
    select?.scrollIntoView({ block: 'center' })
    select?.focus()
  }

  /* --------------------------------------------------------------- metric */

  const solution = $derived(view.hiddenFiles[0] ?? null)
  const columns = $derived(answerColumns(solution?.columns))
  const presetName = $derived(
    METRIC_PRESETS.find((preset) => preset.name === metricName)?.name ?? '',
  )
  const codeLines = $derived(Math.max(10, metricCode.split('\n').length))

  function pickPreset(name: string): void {
    const next = applyPreset(
      { name: metricName, direction: metricDirection, code: metricCode },
      name,
      columns,
    )
    metricName = next.name
    metricDirection = next.direction
    metricCode = next.code
  }

  function pickRawFilesPreset(): void {
    if (metricCode.trim() === '' || isUntouchedPreset(metricCode, columns)) {
      metricCode = filePresetCode()
    }
  }

  function syncMetricTemplateForAnswerFile(nextFile: string): void {
    if (submissionKind !== 'file') return
    const raw = !isCsvAnswer({ answerFile: nextFile.trim() || DEFAULT_ANSWER_FILE })
    if (raw && (metricCode.trim() === '' || isUntouchedPreset(metricCode, columns))) {
      metricCode = filePresetCode()
    }
  }

  function pickSubmissionKind(next: SubmissionKind): void {
    if (kindLocked || next === submissionKind) return
    if (next === 'file' && sealedFiles.length > 0) {
      errorAt = 'form'
      errorText = () => tr('competitions.refusal.sealedInFileMode')
      return
    }
    submissionKind = next
    if (next === 'file') {
      if (limits.gpu === true) limits.gpu = false
      if (limits.perDay > 5 && limits.perDay === c.limits.perDay) {
        limits.perDay = 5
      }
    }
    syncMetricTemplateForAnswerFile(answerFile)
  }

  function setAnswerFileExample(exampleFile: string): void {
    if (kindLocked) return
    answerFile = exampleFile
    syncMetricTemplateForAnswerFile(exampleFile)
  }

  /* ---------------------------------------------------------- description */

  let previewing = $state(false)
  const rendered = $derived(previewing ? (renderers()?.markdown(description) ?? null) : null)

  $effect(() => {
    if (previewing) void loadRenderers().catch(() => undefined)
  })

  /* ----------------------------------------------------------------- gate */

  /** The ceiling on failed submissions a day, by the same rule the upload door refuses with. */
  const ceiling = $derived(failedAttemptsCeiling(Number(limits.perDay)))

  /** The first thing blocking the opening; null — go. The server counts, the screen names. */
  const refusal = $derived(view.ready)
  const blocked = $derived<string | null>(refusal === null ? null : refusalSection(refusal))

  const HEAD = 'admin-label'
  const TILE = 'flex flex-col gap-1.5 border border-line px-3.5 py-3'
</script>

{#snippet marker(section: string)}
  <!-- The section holding the refusal's reason is named right inside it:
       otherwise "There is no answer file" is six places to look for it. -->
  {#if blocked === section && refusal}
    <p class="flex items-start gap-2 pt-2 text-micro leading-snug text-warning">
      <Icon name="alert" size={13} class="mt-px shrink-0" />
      <span>{refusalText(refusal)}</span>
    </p>
  {/if}
{/snippet}

{#snippet form()}
  {#if error && errorAt === 'form'}
    <p class="pt-4 text-ui text-danger" role="alert">{error}</p>
  {/if}

  <!-- 1 · Basics -->
  <Section title={tr('admin.competitions.section.basics')} description={tr('admin.competitions.basicsHint')}>
    <div class="flex flex-col gap-2.5">
      <div class="flex flex-wrap items-center gap-2.5">
        <input
          class="field min-w-0 flex-[3_1_260px]"
          aria-label={tr('admin.competitions.titleLabel')}
          maxlength={LIMITS.title}
          bind:value={title}
        />
        <div class="admin-affix flex-[1_1_200px]">
          <span class="shrink-0 font-mono text-2xs text-muted">/k/</span>
          <input
            aria-label={tr('admin.competitions.slugLabel')}
            maxlength={LIMITS.slug}
            bind:value={slug}
          />
        </div>
      </div>
      <input
        class="field"
        aria-label={tr('admin.competitions.blurbLabel')}
        placeholder={tr('admin.competitions.blurbPlaceholder')}
        maxlength={LIMITS.blurb}
        bind:value={blurb}
      />
      <!--
        «Курс» decides who else runs the competition: the course's teachers
        see it in their panel, alongside its creator and the owners. The
        options are this person's courses; one they no longer teach stays
        listed while it is the chosen one, so a save does not move it.
      -->
      <label class="flex flex-wrap items-center gap-2.5">
        <span class="{HEAD} shrink-0">{tr('admin.competitions.courseLabel')}</span>
        {#if !coursesRead}
          <!-- The field's frame until the courses answer: before them a chosen
               course could only be called not yours, and that is not known. -->
          <span class="block h-10 min-w-0 flex-[0_1_320px] max-[640px]:h-11" role="status" aria-busy="true" aria-label={tr('admin.loading.courses')}>
            <span class="sr-only">{tr('admin.loading.courses')}</span>
            <Skeleton width="100%" height="100%" radius="0" />
          </span>
        {:else}
          <select
            class="field w-auto min-w-0 flex-[0_1_320px]"
            aria-label={tr('admin.competitions.courseLabel')}
            bind:value={courseId}
          >
            <option value="">{tr('admin.competitions.noCourse')}</option>
            {#if courseId && !courses.some((one) => one.id === courseId)}
              <option value={courseId}>{tr('admin.competitions.courseNotYours')}</option>
            {/if}
            {#each courses as one (one.id)}
              <option value={one.id}>{one.name}</option>
            {/each}
          </select>
        {/if}
        <span class="min-w-0 flex-1 text-micro text-muted">
          {courseId ? tr('admin.competitions.courseHint') : tr('admin.competitions.noCourseHint')}
        </span>
      </label>

      <div class="flex flex-col gap-2.5 border border-line bg-surface/50 px-3.5 py-3">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span class="{HEAD} shrink-0">{tr('admin.competitions.kindHead')}</span>
          <div class="min-w-[280px] shrink-0">
            <Choice
              size="lg"
              disabled={kindLocked}
              options={[
                { value: 'notebook', label: tr('admin.competitions.kindNotebook') },
                { value: 'file', label: tr('admin.competitions.kindFile') },
              ]}
              value={submissionKind}
              onchange={(value) => pickSubmissionKind(value as SubmissionKind)}
            />
          </div>
        </div>
        {#if fileMode}
          <div class="flex flex-wrap items-center gap-2.5">
            <span class="{HEAD} shrink-0">{tr('admin.competitions.answerFileLabel')}</span>
            <input
              class="field w-[190px] font-mono text-2xs"
              aria-label={tr('admin.competitions.answerFileLabel')}
              maxlength={LIMITS.fileName}
              disabled={kindLocked}
              autocapitalize="none"
              autocorrect="off"
              spellcheck="false"
              bind:value={answerFile}
              onchange={() => syncMetricTemplateForAnswerFile(answerFile)}
            />
            {#if !kindLocked}
              <div class="flex flex-wrap items-center gap-1.5">
                {#each ANSWER_FILE_EXAMPLES as preset (preset.ext)}
                  <button
                    type="button"
                    class={cn(
                      'border px-2 py-0.5 font-mono text-micro transition-colors duration-100',
                      currentExt === preset.ext
                        ? 'border-primary bg-primary text-primary-ink'
                        : 'border-line bg-canvas text-muted hover:border-faint hover:text-ink',
                    )}
                    onclick={() => setAnswerFileExample(preset.file)}
                  >
                    {preset.ext}
                  </button>
                {/each}
              </div>
            {/if}
          </div>
        {/if}
        <p class="text-micro leading-snug text-muted">
          {#if !fileMode}
            {tr('admin.competitions.kindNotebookNote')}
          {:else if csvMode}
            {tr('admin.competitions.kindFileNoteCsv', { mb: Math.round(LIMITS.submissionBytes / 1024 / 1024) })}
          {:else}
            {tr('admin.competitions.kindFileNoteRaw', {
              ext: currentExt,
              mb: Math.round(LIMITS.submissionBytes / 1024 / 1024),
            })}
          {/if}
          {#if kindLocked}
            {' '}{tr('admin.competitions.kindLockedNote')}
          {/if}
        </p>
        {#if fileMode}
          <p class="text-micro leading-snug text-muted">
            {tr('admin.competitions.kindFileSplitHint')}
          </p>
        {/if}
      </div>

      <div class="border border-line">
        <div class="flex items-center gap-4 border-b border-line px-3 py-2">
          <button
            type="button"
            class={cn('text-micro font-bold uppercase tracking-caps', previewing ? 'text-faint' : 'text-primary')}
            aria-pressed={!previewing}
            onclick={() => (previewing = false)}
          >
            {tr('admin.competitions.tabText')}
          </button>
          <button
            type="button"
            class={cn('text-micro font-bold uppercase tracking-caps', previewing ? 'text-primary' : 'text-faint')}
            aria-pressed={previewing}
            onclick={() => (previewing = true)}
          >
            {tr('admin.competitions.tabPreview')}
          </button>
          <span class="ml-auto text-micro text-faint">{tr('admin.competitions.markdownHint')}</span>
        </div>
        {#if previewing}
          <div class="prose-note min-h-[140px] px-3 py-3">
            {#if description.trim() === ''}
              <!-- Nothing to render needs no renderer: said at once. -->
              <p class="text-ui text-muted">{tr('admin.competitions.descriptionEmpty')}</p>
            {:else if rendered === null}
              <!-- The markdown's chunk is on its way: the text's lines where it will stand. -->
              <div class="flex flex-col gap-2.5 pt-1" role="status" aria-busy="true" aria-label={tr('admin.competitions.previewLoading')}>
                <span class="sr-only">{tr('admin.competitions.previewLoading')}</span>
                {#each ['92%', '84%', '96%', '58%'] as width, i (i)}
                  <Skeleton {width} height="0.75rem" />
                {/each}
              </div>
            {:else}
              <!-- eslint-disable-next-line svelte/no-at-html-tags -->
              {@html rendered}
            {/if}
          </div>
        {:else}
          <textarea
            class="block min-h-[140px] w-full resize-y bg-canvas px-3 py-3 font-mono text-micro
                   leading-5 text-ink focus:outline-none"
            aria-label={tr('admin.competitions.descriptionLabel')}
            placeholder={fileMode
              ? tr('admin.competitions.descriptionPlaceholderFile', { file: normalizedAnswerFile })
              : tr('admin.competitions.descriptionPlaceholder')}
            maxlength={LIMITS.description}
            bind:value={description}
          ></textarea>
        {/if}
      </div>
    </div>
    {@render marker('basics')}
  </Section>

  <!-- 2 · Data -->
  <Section
    title={tr('admin.competitions.section.data')}
    description={tr(fileMode ? 'admin.competitions.dataHintFile' : 'admin.competitions.dataHint')}
  >
    <div class="flex flex-wrap items-start gap-3">
      <div class="open-files min-w-0 flex-[2_1_320px] border border-line">
        <div class="flex items-center border-b border-line px-3 py-2">
          <span class={HEAD}>{tr(fileMode ? 'admin.competitions.openFilesHeadFile' : 'admin.competitions.openFilesHead')}</span>
          <span class="ml-auto font-mono text-micro text-faint">
            {formatBytes(view.dataBytes)} / {formatBytes(LIMITS.dataBytes)}
          </span>
        </div>
        {#each view.openFiles as file (file.name)}
          {@const example = swapped.has(file.name)}
          <div
            class={cn(
              'open-file flex items-center gap-3 border-b border-line-soft px-3 py-2 last:border-b-0',
              example && 'bg-accent/5',
            )}
          >
            <span class="open-file-name flex min-w-0 flex-1 items-center gap-2.5">
              <span class="min-w-0 truncate font-mono text-micro text-ink" title={file.name}>
                {file.name}
              </span>
              {#if example}
                <!-- The class downloads this one; the check reads the hidden
                     file of the same name. Without the mark the teacher reads
                     "test.csv · 200 rows" and wonders where the 2 000 went. -->
                <span class="shrink-0" title={tr('admin.competitions.exampleTitle')}>
                  <Badge word={tr('admin.competitions.exampleBadge')} tone="accent" />
                </span>
              {/if}
            </span>
            <span class="w-[110px] shrink-0 text-micro text-muted">
              {file.rows === null
                ? ''
                : tr('admin.competitions.rows', { count: file.rows, n: count(file.rows) })}
            </span>
            <span class="w-[64px] shrink-0 text-right font-mono text-micro text-muted">
              {formatBytes(file.bytes)}
            </span>
            <!-- The file as an entrant downloads it: a colleague reads the data
                 the task was built on without asking its author. -->
            <a
              class="shrink-0 text-muted transition-colors duration-100 hover:text-accent-text"
              href={openFileUrl(c.id, file.name)}
              download
              aria-label={tr('admin.competitions.downloadFile', { name: file.name })}
              title={tr('admin.competitions.downloadFile', { name: file.name })}
            >
              <Icon name="download" size={13} />
            </a>
            <button
              type="button"
              class="shrink-0 text-muted transition-colors duration-100 hover:text-danger disabled:text-faint"
              disabled={busy}
              aria-label={tr('admin.competitions.dropFile', { name: file.name })}
              title={tr('admin.competitions.dropFile', { name: file.name })}
              onclick={() => void dropFile(file)}
            >
              <Icon name="trash" size={13} />
            </button>
          </div>
        {:else}
          <p class="px-3 py-4 text-ui text-muted">{tr('admin.competitions.noData')}</p>
        {/each}
        <label class="flex cursor-pointer items-center px-3 py-2.5 text-micro text-accent-text hover:brightness-110">
          <input
            type="file"
            multiple
            class="sr-only"
            disabled={busy}
            onchange={(event) => {
              void upload(event.currentTarget.files, 'data')
              event.currentTarget.value = ''
            }}
          />
          {tr('admin.competitions.addFiles', { mb: Math.round(LIMITS.dataBytes / 1024 / 1024) })}
        </label>
      </div>

      <!--
        The answers get their own frame and their own colour, and that is not
        decoration: the only mistake on this form that cannot be undone is
        putting the answers into the open files. A different colour is worth
        more than any caption.
      -->
      <div class="min-w-0 flex-[1_1_300px] border border-brand">
        <div class="flex items-center gap-2 border-b border-primary bg-brand px-3 py-2">
          <Icon name="lock" size={12} class="shrink-0 text-white" />
          <span class="text-micro font-bold uppercase tracking-caps text-white">
            {tr('admin.competitions.hiddenHead')}
          </span>
        </div>
        {#each view.hiddenFiles as file (file.name)}
          <div class="flex items-center gap-3 border-b border-line px-3 py-2">
            <span class="min-w-0 flex-1 truncate font-mono text-micro text-ink">{file.name}</span>
            <span class="shrink-0 text-micro text-muted">
              {[
                file.rows === null
                  ? formatBytes(file.bytes)
                  : tr('admin.competitions.rows', { count: file.rows, n: count(file.rows) }),
                file.columns?.join(', ') ?? null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
            {#if adminAuth.isOwner}
              <button
                type="button"
                class="shrink-0 text-muted transition-colors duration-100 hover:text-danger disabled:text-faint"
                disabled={busy}
                aria-label={tr('admin.competitions.dropFile', { name: file.name })}
                title={tr('admin.competitions.dropFile', { name: file.name })}
                onclick={() => void dropFile(file)}
              >
                <Icon name="trash" size={13} />
              </button>
            {/if}
          </div>
        {:else}
          <label class="flex cursor-pointer items-center gap-2 border-b border-line px-3 py-2.5 text-micro text-accent-text hover:brightness-110">
            <input
              type="file"
              accept={csvMode ? '.csv,text/csv' : undefined}
              class="sr-only"
              disabled={busy}
              onchange={(event) => {
                void upload(event.currentTarget.files, 'solution')
                event.currentTarget.value = ''
              }}
            />
            {tr('admin.competitions.addSolution')}
          </label>
        {/each}

        <div class="flex flex-col gap-1.5 px-3 py-2.5">
          <div class="flex items-center gap-2">
            <input
              class="field w-[76px] px-2 text-center font-mono"
              type="number"
              min={LIMITS.publicPercent.min}
              max={LIMITS.publicPercent.max}
              aria-label={tr('admin.competitions.publicPercentLabel')}
              bind:value={publicPercent}
            />
            <span class="text-2xs text-ink">
              {tr(fileMode && !csvMode ? 'admin.competitions.publicPercentUnitRaw' : 'admin.competitions.publicPercentUnit')}
            </span>
          </div>
          <p class="text-micro leading-snug text-muted">
            {#if view.split}
              {tr('admin.competitions.splitNow', {
                count: view.split.publicRows,
                n: count(view.split.publicRows),
              })},
              {tr('admin.competitions.splitAfter', { n: count(view.split.privateRows) })}
              {view.split.byUsage
                ? tr('admin.competitions.splitByUsage')
                : tr('admin.competitions.splitBySeed')}
            {:else if fileMode && !csvMode}
              {tr('admin.competitions.splitByMetric')}
            {:else}
              {tr('admin.competitions.splitUnknown')}
            {/if}
            {#if sealedFiles.length > 0}
              {tr('admin.competitions.solutionForSealed')}
            {/if}
          </p>
        </div>
      </div>
    </div>
    {@render marker('data')}
  </Section>

  <!-- 2½ · Hidden test -->
  {#if !fileMode}
  <Section title={tr('admin.competitions.section.sealed')} description={tr('admin.competitions.sealedHint')}>
    <div class="flex flex-col gap-5">
      {#if error && errorAt === 'sealed'}
        <p class="text-ui text-danger" role="alert">{error}</p>
      {/if}

      <!--
        The same frame and colour as the answers, and for the same reason: a
        hidden test dropped into the open files is downloaded by the whole
        class, and that mistake cannot be undone.
      -->
      <div class="border border-brand">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 border-b border-primary bg-brand px-3 py-2">
          <Icon name="lock" size={12} class="shrink-0 text-white" />
          <span class="text-micro font-bold uppercase tracking-caps text-white">
            {tr('admin.competitions.sealedHead')}
          </span>
          <span class="ml-auto text-micro text-white/80">{tr('admin.competitions.sealedHeadNote')}</span>
        </div>

        {#each sealedFiles as file (file.name)}
          {@const example = view.openFiles.find((one) => one.name === file.replaces) ?? null}
          {@const check = columnsCheck(file, example)}
          <div class="flex flex-wrap items-start gap-x-3.5 gap-y-2 border-b border-line px-3.5 py-3">
            <div class="flex min-w-0 flex-1 basis-[260px] items-start gap-3.5">
              <Icon name="file" size={15} class="mt-0.5 shrink-0 text-primary" />
              <div class="flex min-w-0 flex-1 flex-col gap-1">
                <p class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-ui text-ink">
                  <span class="font-mono text-2xs font-semibold">{file.name}</span>
                  {#if file.rows !== null}
                    <span>· {tr('admin.competitions.rows', { count: file.rows, n: count(file.rows) })}</span>
                  {/if}
                  {#if file.replaces}
                    <span>· {tr('admin.competitions.sealedReplaces')}</span>
                    <span class="font-mono text-2xs">data/{file.replaces}</span>
                    <span class="text-muted">
                      {example?.rows != null
                        ? tr('admin.competitions.sealedExampleOpen', {
                            rows: tr('admin.competitions.rows', { count: example.rows, n: count(example.rows) }),
                          })
                        : tr('admin.competitions.sealedExampleOpenPlain')}
                    </span>
                  {:else}
                    <span class="text-muted">· {tr('admin.competitions.sealedNewFile')}</span>
                  {/if}
                </p>
                <p class="flex flex-wrap items-center gap-x-1.5 text-micro leading-snug">
                  {#if check?.same}
                    <span class="inline-flex items-center gap-1.5 text-positive">
                      <Icon name="check" size={13} class="shrink-0" />
                      {tr('admin.competitions.sealedColumnsSame', { n: check.count })}
                    </span>
                    <span class="text-muted">·</span>
                  {:else if check}
                    <!-- A test with other columns than its example breaks every
                         notebook written against the example, and the class reads
                         that as their own bug. -->
                    <span class="inline-flex items-start gap-1.5 text-warning">
                      <Icon name="alert" size={13} class="mt-px shrink-0" />
                      {tr('admin.competitions.sealedColumnsDiffer', { sealed: check.sealed, open: check.open })}
                    </span>
                    <span class="text-muted">·</span>
                  {/if}
                  <span class="text-muted">
                    {formatBytes(file.bytes)} · {tr('admin.competitions.uploadedAt', { when: moment(file.uploadedAt, now) })}
                  </span>
                </p>
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-4 max-[640px]:pl-[29px]">
              <!-- For the teachers who may open the competition, never the
                   class; the server records each download in the audit log. -->
              <a
                class="admin-link no-underline"
                href={sealedFileUrl(c.id, file.name)}
                download
                aria-label={tr('admin.competitions.downloadFile', { name: file.name })}
                title={tr('admin.competitions.sealedDownloadNote')}
              >
                {tr('admin.competitions.download')}
              </a>
              <label class="admin-link cursor-pointer no-underline">
                <input
                  type="file"
                  class="sr-only"
                  disabled={busy}
                  onchange={(event) => {
                    void uploadSealed(event.currentTarget.files, file.name)
                    event.currentTarget.value = ''
                  }}
                />
                {tr('admin.competitions.replace')}
              </label>
              <button
                type="button"
                class="text-2xs text-danger transition-colors duration-100 hover:brightness-110 disabled:text-faint"
                disabled={busy}
                aria-label={tr('admin.competitions.dropFile', { name: file.name })}
                onclick={() => void dropSealed(file.name)}
              >
                {tr('competitions.entrant.delete')}
              </button>
            </div>
          </div>
        {/each}

        <div class="px-3.5 py-3">
          <!-- A drop zone and a picker in one: the teacher drags the file
               from the folder the task was built in, or presses the button. -->
          <label
            class={cn(
              'flex cursor-pointer flex-wrap items-center gap-x-3.5 gap-y-2.5 border border-dashed px-4 py-3.5 transition-colors duration-100',
              dragging ? 'border-accent-text bg-accent/5' : 'border-faint bg-surface',
            )}
            ondragover={(event) => {
              event.preventDefault()
              dragging = true
            }}
            ondragleave={() => (dragging = false)}
            ondrop={(event) => {
              event.preventDefault()
              dragging = false
              void uploadSealed(event.dataTransfer?.files)
            }}
          >
            <input
              type="file"
              multiple
              class="sr-only"
              disabled={busy}
              onchange={(event) => {
                void uploadSealed(event.currentTarget.files)
                event.currentTarget.value = ''
              }}
            />
            <span class="flex min-w-0 flex-1 basis-[240px] items-start gap-3.5">
              <Icon name="upload" size={17} class="mt-0.5 shrink-0 text-accent-text" />
              <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                <span class="text-ui font-semibold text-ink">
                  {sealedFiles.length > 0
                    ? tr('admin.competitions.sealedDropMore')
                    : tr('admin.competitions.sealedDropFirst')}
                </span>
                <span class="text-2xs text-muted">
                  {tr('admin.competitions.sealedDropHint', {
                    mb: Math.round(LIMITS.sealedBytes / 1024 / 1024),
                    max: LIMITS.sealedFiles,
                  })}
                </span>
              </span>
            </span>
            <span class="btn-outline shrink-0">{tr('admin.competitions.pickFile')}</span>
          </label>
          {#if (view.sealedBytes ?? 0) > 0}
            <p class="admin-meta pt-2 text-right font-mono">
              {formatBytes(view.sealedBytes ?? 0)} / {formatBytes(LIMITS.sealedBytes)}
            </p>
          {/if}
        </div>
      </div>

      <div class="flex flex-wrap items-start gap-x-7 gap-y-4" use:levelFields>
        <label class="flex min-w-0 flex-[1_1_240px] flex-col gap-2">
          <span class={HEAD}>{tr('admin.competitions.sealedPathHead')}</span>
          <span class="admin-affix">
            <span class="shrink-0 font-mono text-2xs text-muted">data/</span>
            <input
              aria-label={tr('admin.competitions.sealedPathLabel')}
              placeholder={tr('admin.competitions.sealedPathPlaceholder')}
              maxlength={LIMITS.fileName}
              autocapitalize="none"
              autocorrect="off"
              spellcheck="false"
              class="font-mono"
              bind:value={sealedName}
            />
          </span>
          <span class="text-2xs text-muted">{tr('admin.competitions.sealedPathHint')}</span>
        </label>

        {#if shownPath}
          <!--
            One path, two files: the whole idea of a hidden test, and the one
            thing the teacher has to see side by side before the class does.
          -->
          <div class="flex min-w-0 flex-[2_1_320px] flex-col gap-2">
            <span class={HEAD}>{tr('admin.competitions.sealedWhatHead')}</span>
            <div class="border-t-2 border-ink">
              <div class="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-2.5 py-2.5">
                <span class="w-[150px] shrink-0 text-2xs text-muted">{tr('admin.competitions.sealedInNotebook')}</span>
                <span class="min-w-0 flex-1 basis-[140px] text-ui text-ink">
                  {shownPath.open
                    ? shownPath.open.rows !== null
                      ? tr('admin.competitions.sealedExampleRows', {
                          rows: tr('admin.competitions.rows', { count: shownPath.open.rows, n: count(shownPath.open.rows) }),
                        })
                      : tr('admin.competitions.sealedExampleFile')
                    : tr('admin.competitions.sealedNoFile')}
                </span>
                {#if shownPath.open}
                  <span class="shrink-0 text-2xs text-muted">{tr('admin.competitions.sealedDownloadable')}</span>
                {/if}
              </div>
              <div class="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-raised px-2.5 py-2.5">
                <span class="w-[150px] shrink-0 text-2xs text-primary">{tr('admin.competitions.sealedOnCheck')}</span>
                <span class="min-w-0 flex-1 basis-[140px] text-ui font-bold text-primary">
                  {#if shownPath.sealed}
                    {shownPath.sealed.rows !== null
                      ? tr('admin.competitions.sealedTestRows', {
                          rows: tr('admin.competitions.rows', { count: shownPath.sealed.rows, n: count(shownPath.sealed.rows) }),
                        })
                      : tr('admin.competitions.sealedTestFile')}
                  {:else}
                    <span class="font-normal text-muted">
                      {shownPath.open ? tr('admin.competitions.sealedNotYet') : tr('admin.competitions.sealedNoFile')}
                    </span>
                  {/if}
                </span>
                {#if shownPath.sealed}
                  <span class="flex shrink-0 items-center gap-1.5 text-2xs text-primary">
                    <Icon name="lock" size={11} class="shrink-0" />
                    {tr('admin.competitions.sealedNotGiven')}
                  </span>
                {/if}
              </div>
            </div>
            <p class="pt-1 text-2xs leading-snug text-ink">{tr('admin.competitions.sealedNote')}</p>
          </div>
        {/if}
      </div>

      <!--
        What a participant reads of a run on the hidden test. Two cards, not a
        segmented switch: the second one carries a warning that has to be
        read BEFORE it is chosen, and a switch hides it until after.
      -->
      <div class="flex min-w-0 flex-col gap-2.5">
        <p class="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
          <span id="output-policy-{c.id}" class={HEAD}>{tr('admin.competitions.policyHead')}</span>
          <span class="text-2xs text-muted">{tr('admin.competitions.policyAside')}</span>
        </p>
        <div class="flex flex-wrap gap-3" role="radiogroup" aria-labelledby="output-policy-{c.id}">
          {#each ['brief', 'full'] as const as one (one)}
            {@const chosen = outputPolicy === one}
            <label
              class={cn(
                'flex min-w-0 flex-1 basis-[280px] cursor-pointer flex-col gap-2.5 transition-colors duration-100',
                chosen ? 'border-2 border-primary bg-surface p-4' : 'border border-line p-[17px] hover:bg-surface',
              )}
            >
              <span class="flex flex-wrap items-center gap-2.5">
                <input
                  type="radio"
                  name="output-policy-{c.id}"
                  value={one}
                  checked={chosen}
                  class="size-4 shrink-0 accent-primary"
                  onchange={() => (outputPolicy = one)}
                />
                <span class="text-ui font-semibold text-ink">
                  {one === 'brief' ? tr('admin.competitions.policyBrief') : tr('admin.competitions.policyFull')}
                </span>
                {#if one === 'brief'}
                  <Badge word={tr('admin.competitions.policyRecommended')} tone="positive" />
                {/if}
              </span>
              <span class="pl-[26px] text-2xs leading-snug text-muted max-[640px]:pl-0">
                {one === 'brief' ? tr('admin.competitions.policyBriefHint') : tr('admin.competitions.policyFullHint')}
              </span>
              {#if one === 'brief'}
                <span class="ml-[26px] flex flex-col gap-1 border border-line bg-canvas px-3 py-2.5 max-[640px]:ml-0">
                  <span class="admin-label">{tr('admin.competitions.policySees')}</span>
                  <!-- The server's own words for such a run, not a picture of them. -->
                  <span class="text-2xs text-danger">
                    {tr('competitions.answer.sealed.cellFailed', { cell: 9, cells: 16, type: 'ValueError' })}
                  </span>
                </span>
              {:else}
                <span class="ml-[26px] flex gap-2.5 border-l-[3px] border-warning bg-warning/10 px-3 py-2.5 max-[640px]:ml-0">
                  <Icon name="alert" size={15} class="mt-0.5 shrink-0 text-warning" />
                  <span class="text-2xs leading-snug text-ink">{tr('admin.competitions.policyFullWarning')}</span>
                </span>
              {/if}
            </label>
          {/each}
        </div>
        {#if sealedFiles.length === 0}
          <p class="admin-meta">{tr('admin.competitions.policyNoSealed')}</p>
        {/if}
      </div>
    </div>
  </Section>
  {/if}

  <!-- 3 · Sample notebook / Sample submission -->
  <Section
    title={tr(fileMode ? 'admin.competitions.section.baselineFile' : 'admin.competitions.section.baseline')}
    description={fileMode
      ? tr('admin.competitions.baselineFileHint', { ext: currentExt })
      : tr('admin.competitions.baselineHint')}
  >
    <div class="flex flex-col gap-2.5">
      {#if view.baseline}
        {@const b = view.baseline.inputsCurrent === false && view.baseline.state === 'scored' ? { ...view.baseline, state: null } : view.baseline}
        <div class="flex flex-wrap items-center gap-3.5 border border-line px-3.5 py-3">
          <Icon name={fileMode ? 'file' : 'notebook'} size={16} class="shrink-0 text-primary" />
          <div class="min-w-0 flex-1">
            <p class="truncate font-mono text-2xs text-ink">{b.fileName}</p>
            <p class="mt-0.5 text-micro text-muted">
              {[
                fileMode
                  ? formatBytes(b.bytes)
                  : b.cells === null
                    ? null
                    : tr('admin.competitions.cells', { count: b.cells }),
                tr('admin.competitions.uploadedAt', { when: moment(b.uploadedAt, now) }),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <!-- On a phone the two links take a line of their own under the
               name, as the hidden test's row does: beside it they left the
               name «noteboo…» and its line of facts four lines tall. -->
          <div class="flex shrink-0 items-center gap-3.5 max-[640px]:w-full max-[640px]:pl-[30px]">
            <a
              class="text-2xs text-accent-text hover:brightness-110"
              href={baselineUrl(c.id)}
              download
              aria-label={tr('admin.competitions.downloadFile', { name: b.fileName })}
            >
              {tr('admin.competitions.download')}
            </a>
            <label class="cursor-pointer text-2xs text-accent-text hover:brightness-110">
              <input
                type="file"
                accept={fileMode ? currentExt : '.ipynb'}
                class="sr-only"
                disabled={busy}
                onchange={(event) => {
                  void upload(event.currentTarget.files, 'baseline')
                  event.currentTarget.value = ''
                }}
              />
              {tr('admin.competitions.replace')}
            </label>
          </div>
        </div>

        <!--
          The baseline check is not a checkbox but a real submission: the same
          throwaway container, the same queue, the same path to a number.
          Until it has made it through, the competition cannot be opened.
        -->
        <div
          class={cn(
            'flex flex-wrap items-stretch border',
            b.state === 'scored'
              ? 'border-positive'
              : b.state === null || b.state === 'queued' || b.state === 'running'
                ? 'border-line'
                : 'border-danger',
          )}
        >
          <div
            class={cn(
              'flex w-[150px] shrink-0 flex-col justify-center gap-1 px-3.5 py-3 max-[640px]:w-full',
              b.state === 'scored'
                ? 'bg-positive text-white dark:text-canvas'
                : b.state === null || b.state === 'queued' || b.state === 'running'
                  ? 'bg-surface text-ink'
                  : 'bg-danger text-white dark:text-canvas',
            )}
          >
            <span class="text-micro font-bold uppercase tracking-caps">
              {b.state === null
                ? tr('admin.competitions.baselineNotRunShort')
                : b.state === 'scored'
                  ? tr('admin.competitions.baselinePasses')
                  : b.state === 'queued' || b.state === 'running'
                    ? tr('admin.competitions.baselineGoing')
                    : tr('admin.competitions.baselineBroken')}
            </span>
            {#if b.durationMs !== null}
              <span class="text-micro opacity-85">
                {fileMode
                  ? spanWords(b.durationMs)
                  : tr('admin.competitions.ofLimit', {
                      span: spanWords(b.durationMs),
                      limit: Math.round(c.limits.wallSeconds / 60),
                    })}
              </span>
            {/if}
          </div>

          <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-9 gap-y-3 px-4 py-3">
            <div class="shrink-0">
              <p class={HEAD}>{tr('admin.competitions.publicScore')}</p>
              <p class="font-mono text-head font-bold text-ink">{metricNumber(b.publicScore)}</p>
            </div>
            <div class="shrink-0">
              <p class={HEAD}>{tr('admin.competitions.privateScore')}</p>
              <p class="font-mono text-head font-bold text-ink">{metricNumber(b.privateScore)}</p>
            </div>
            <p class="min-w-0 flex-1 basis-[240px] text-micro leading-snug text-muted">
              {#if b.teacherError}
                <!-- The traceback only here and only for the teacher: it
                     explains nothing to an entrant, and it is someone else's
                     code at fault. -->
                <span class="whitespace-pre-wrap font-mono text-danger">{b.teacherError}</span>
              {:else if b.participantError}
                <span class="text-warning">{b.participantError}</span>
              {:else if b.state === 'scored'}
                {tr(fileMode ? 'admin.competitions.baselineFilePassed' : 'admin.competitions.baselinePassed', {
                  env: c.environment,
                })}
              {:else}
                {tr(fileMode ? 'admin.competitions.baselineFileWaiting' : 'admin.competitions.baselineWaiting')}
              {/if}
            </p>
            {#if view.capabilities?.execution.available === false && view.capabilities?.execution.reason}
              <p class="text-micro text-warning" role="status">{view.capabilities.execution.reason}</p>
            {/if}
            <button
              type="button"
              class="admin-link shrink-0"
              disabled={busy || baselineInFlight || view.capabilities?.execution.available === false}
              onclick={() => void checkBaseline()}
            >
              {b.state === null
                ? tr(fileMode ? 'admin.competitions.checkBaselineFile' : 'admin.competitions.checkBaseline')
                : tr('admin.competitions.checkAgain')}
            </button>
          </div>
        </div>
      {:else}
        <label
          class="flex cursor-pointer flex-col items-center gap-2 border border-dashed border-brand-2
                 bg-surface px-4 py-8 text-center"
        >
          <input
            type="file"
            accept={fileMode ? currentExt : '.ipynb'}
            class="sr-only"
            disabled={busy}
            onchange={(event) => {
              void upload(event.currentTarget.files, 'baseline')
              event.currentTarget.value = ''
            }}
          />
          <span class="text-ui font-semibold text-ink">
            {tr(fileMode ? 'admin.competitions.noBaselineFileTitle' : 'admin.competitions.noBaseline')}
          </span>
          <span class="max-w-sm text-micro leading-snug text-muted">
            {fileMode
              ? tr('admin.competitions.noBaselineFileHint', {
                  ext: currentExt,
                  mb: Math.round(LIMITS.submissionBytes / 1024 / 1024),
                })
              : tr('admin.competitions.noBaselineHint', {
                  mb: Math.round(LIMITS.notebookBytes / 1024 / 1024),
                })}
          </span>
          <span class="btn-outline mt-1">{tr('admin.competitions.pickFile')}</span>
        </label>
      {/if}
    </div>
    {@render marker('baseline')}
  </Section>

  <!-- 4 · Metric -->
  <Section
    title={tr('admin.competitions.section.metric')}
    description={tr(fileMode && !csvMode ? 'admin.competitions.metricHintRaw' : 'admin.competitions.metricHint')}
  >
    <div class="flex flex-col gap-2.5">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span class={HEAD}>{tr('admin.competitions.presets')}</span>
        <div class="flex min-w-0 flex-wrap items-center gap-2">
          <Choice
            options={METRIC_PRESETS.map((preset) => ({ value: preset.name, label: preset.name }))}
            value={presetName}
            onchange={pickPreset}
          />
          {#if fileMode}
            <button
              type="button"
              aria-pressed={metricCode.trim() === filePresetCode().trim()}
              onclick={pickRawFilesPreset}
              class={cn(
                'inline-flex min-h-10 items-center border px-3 py-1.5 text-ui font-medium transition-colors duration-100 max-[640px]:min-h-11',
                metricCode.trim() === filePresetCode().trim()
                  ? 'border-primary bg-primary text-primary-ink'
                  : 'border-line bg-surface text-ink hover:border-faint hover:bg-raised',
              )}
            >
              {tr('admin.competitions.presetRawFiles')}
            </button>
          {/if}
        </div>
        <!-- shrink-0: otherwise the "lower is better | higher is better" pair
             shrinks to the room left by the chips and wraps mid-word. -->
        <div class="ml-auto shrink-0 whitespace-nowrap">
          <Choice
            size="lg"
            options={[
              { value: 'lower', label: tr('competitions.direction.lower') },
              { value: 'higher', label: tr('competitions.direction.higher') },
            ]}
            value={metricDirection}
            onchange={(value) => (metricDirection = value as MetricDirection)}
          />
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <input
          class="field w-[200px] max-w-full"
          aria-label={tr('admin.competitions.metricNameLabel')}
          placeholder={tr('admin.competitions.metricNamePlaceholder')}
          maxlength={LIMITS.metricName}
          bind:value={metricName}
        />
        <span class="text-micro text-muted">{tr('admin.competitions.metricNameHint')}</span>
      </div>

      <!--
        The line-number gutter is not decoration: a metric traceback that
        arrives from someone's submission names a line ("score(), line 9"),
        and in a field without numbers you have to hunt for it with a finger
        on the screen.
      -->
      <div class="flex border border-line bg-surface">
        <div
          class="w-9 shrink-0 select-none border-r border-line py-3 pr-2 text-right font-mono
                 text-micro leading-5 text-faint"
          aria-hidden="true"
        >
          {#each Array.from({ length: codeLines }, (_, i) => i + 1) as line (line)}
            <div>{line}</div>
          {/each}
        </div>
        <textarea
          class="block min-h-[200px] w-full resize-y bg-transparent px-3.5 py-3 font-mono text-micro
                 leading-5 text-ink focus:outline-none"
          spellcheck="false"
          aria-label={tr('admin.competitions.metricCodeLabel')}
          placeholder={fileMode && !csvMode ? filePresetCode() : presetCode('MAPE', columns)}
          maxlength={LIMITS.metricCode}
          bind:value={metricCode}
        ></textarea>
      </div>

      <div class="flex flex-wrap items-center gap-3.5">
        <button
          type="button"
          class="btn-outline shrink-0"
          disabled={busy || !view.baseline || !metricWorkAvailable(view.capabilities)}
          onclick={() => void checkMetric()}
        >
          {tr('admin.competitions.checkMetric')}
        </button>
        <p class="min-w-0 flex-1 basis-[280px] text-micro leading-snug text-muted">
          {tr('admin.competitions.checkMetricHint')}
        </p>
      </div>
      {#if metricImage !== null}
        <!-- The metric of a competition with a card runs in the kaggle-base
             pinned to it (decision 2), never moved by a newer one, and goes
             on running there when the card is turned off: the one way to
             move it is here, and the console offers the same next to a
             metric that failed because the pinned image is gone. -->
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2.5 border border-line px-3.5 py-3">
          <span class={cn(HEAD, 'w-[110px] shrink-0')}>{tr('admin.competitions.metricImage.head')}</span>
          <p class="min-w-0 flex-1 basis-[280px] text-micro leading-snug text-muted">{metricImage}</p>
          <button type="button" class="btn-outline shrink-0 max-[640px]:w-full" disabled={busy} onclick={() => void moveMetric()}>
            {tr('admin.competitions.metricImage.move')}
          </button>
        </div>
        {#if error && errorAt === 'metric'}
          <p class="text-ui text-danger" role="alert">{error}</p>
        {:else if metricMoved}
          <p class="text-ui text-positive" role="status">{metricMoved}</p>
        {/if}
      {/if}
      {#if csvMode && isUntouchedPreset(metricCode, columns) && metricCode.trim() !== filePresetCode().trim() && solution}
        <p class="text-micro text-muted">
          {tr('admin.competitions.presetColumns', { id: columns.id, target: columns.target })}
        </p>
      {/if}
    </div>
    {@render marker('metric')}
  </Section>

  <!-- 5 · Running a submission / Scoring and daily limit -->
  <Section
    title={tr(fileMode ? 'admin.competitions.section.runFile' : 'admin.competitions.section.run')}
    description={tr(fileMode ? 'admin.competitions.runFileHint' : 'admin.competitions.runHint')}
  >
    <div class="flex flex-col gap-3.5">
      <div class="flex flex-wrap items-center gap-2.5 border border-line px-3.5 py-2.5">
        <span class="h-2 w-2 shrink-0 bg-accent" aria-hidden="true"></span>
        <select
          id="competition-environment"
          class="field w-auto min-w-0 font-mono"
          aria-label={tr('admin.competitions.environmentLabel')}
          bind:value={environment}
          onchange={(event) => environmentPicked(event.currentTarget.value)}
        >
          {#if !environments.some((one) => one.name === environment)}
            <option value={environment}>{environment}</option>
          {/if}
          {#each environments as one (one.name)}
            <option value={one.name}>{one.name}</option>
          {/each}
        </select>
        {#if chosenEnvironment}
          <Badge
            word={chosenEnvironment.state === 'ready'
              ? tr('admin.competitions.envReady')
              : tr('admin.competitions.envUnbuilt')}
            tone={chosenEnvironment.state === 'ready' ? 'positive' : 'warning'}
          />
        {:else if !environmentsRead}
          <!-- Its state and packages while the environments answer, where they will stand. -->
          <span class="flex items-center" role="status" aria-busy="true" aria-label={tr('admin.loading.environments')}>
            <span class="sr-only">{tr('admin.loading.environments')}</span>
            <Skeleton width="5.5rem" height="22px" radius="0" />
          </span>
        {/if}
        {#if environmentGpu}
          <!-- As on Environments and NewSeminar: what the environment is, by
               its file — or, before the list names it, by the card the saved
               competition holds (environmentGpu). The same mark on a draft
               and on a live competition's Settings tab. -->
          <Badge word="GPU" tone="accent" />
        {/if}
        {#if chosenEnvironment}
          <span class="min-w-0 flex-1 truncate text-micro text-muted">
            {chosenEnvironment.packages.slice(0, 6).join(', ')}
          </span>
        {:else if !environmentsRead}
          <span class="flex min-w-0 flex-1 items-center" aria-hidden="true"><Skeleton width="13rem" height="0.65rem" /></span>
        {/if}
        <span class="ml-auto shrink-0 text-micro text-muted">
          {tr(fileMode ? 'admin.competitions.metricEnvironmentHint' : 'admin.competitions.sameAsRoom')}
        </span>
      </div>

      <!-- The numbers stand on one line in their frames however the
           captions wrap: «Submissions a day» takes two lines in its tile
           from 1180 to 1320 px (177 px wide at 1280), its Russian from 1180
           to 1260, and both again in narrower bands where the tiles wrap
           (admin/ui/field-rows.ts, framed: the frames keep their line and
           what stands under the shorter captions comes down). -->
      <div class="flex flex-wrap gap-2.5" use:levelFields={{ framed: true }}>
        <label class="{TILE} min-w-0 flex-1 basis-[150px] {fileMode ? 'hidden' : ''}">
          <span class={HEAD}>{tr('admin.competitions.limit.time')}</span>
          <span class="flex items-baseline gap-1.5">
            <input
              class="w-[64px] border-b border-line bg-transparent font-mono text-head font-bold text-ink
                     focus:outline-none focus:border-accent"
              type="number"
              min={Math.ceil(LIMITS.wallSeconds.min / 60)}
              max={Math.floor(LIMITS.wallSeconds.max / 60)}
              value={Math.round(limits.wallSeconds / 60)}
              oninput={(event) => {
                const minutes = Number(event.currentTarget.value)
                if (Number.isFinite(minutes) && minutes > 0) limits.wallSeconds = Math.round(minutes * 60)
              }}
            />
            <span class="text-2xs text-muted">{tr('admin.competitions.limit.timeUnit')}</span>
          </span>
        </label>
        <label class="{TILE} min-w-0 flex-1 basis-[150px] {fileMode ? 'hidden' : ''}">
          <span class={HEAD}>{tr('admin.competitions.limit.memory')}</span>
          <span class="flex items-baseline gap-1.5">
            <input
              class="w-[64px] border-b border-line bg-transparent font-mono text-head font-bold text-ink
                     focus:outline-none focus:border-accent"
              type="number"
              step="0.5"
              min={LIMITS.memoryMb.min / 1024}
              max={LIMITS.memoryMb.max / 1024}
              value={Number((limits.memoryMb / 1024).toFixed(1))}
              oninput={(event) => {
                const gb = Number(event.currentTarget.value)
                if (Number.isFinite(gb) && gb > 0) limits.memoryMb = Math.round(gb * 1024)
              }}
            />
            <span class="text-2xs text-muted">{tr('admin.competitions.limit.memoryUnit')}</span>
          </span>
        </label>
        <label class="{TILE} min-w-0 flex-1 basis-[150px] {fileMode ? 'hidden' : ''}">
          <span class={HEAD}>{tr('admin.competitions.limit.cpu')}</span>
          <span class="flex items-baseline gap-1.5">
            <input
              class="w-[64px] border-b border-line bg-transparent font-mono text-head font-bold text-ink
                     focus:outline-none focus:border-accent"
              type="number"
              min={LIMITS.cpus.min}
              max={LIMITS.cpus.max}
              bind:value={limits.cpus}
            />
            <span class="text-2xs text-muted">{tr('admin.competitions.limit.cpuUnit')}</span>
          </span>
        </label>
        <!-- Framed apart: the one limit the class feels, and the one the rule below is about. -->
        <label
          class={cn(
            'flex min-w-0 flex-1 basis-[150px] flex-col gap-1.5 border border-primary px-3.5 py-3',
            fileMode && 'max-w-[260px]',
          )}
        >
          <span class="admin-label text-primary">{tr('admin.competitions.limit.perDay')}</span>
          <span class="flex items-baseline gap-1.5">
            <input
              class="w-[64px] border-b border-line bg-transparent font-mono text-head font-bold text-ink
                     focus:outline-none focus:border-accent"
              type="number"
              min={LIMITS.perDay.min}
              max={LIMITS.perDay.max}
              bind:value={limits.perDay}
            />
            <span class="text-2xs text-muted">{tr('admin.competitions.limit.perDayUnit')}</span>
          </span>
        </label>
      </div>
      {#if !fileMode}
      <!-- Cores or memory past this server's: where such a submission goes,
           said before Save rather than read off a run that went slower or
           never started. -->
      {#each sizeLines as line (line.text)}
        <p class={cn('text-micro leading-snug', line.tone === 'warning' ? 'text-warning' : 'text-muted')}>{line.text}</p>
      {/each}

      <!--
        «ВИДЕОКАРТА» (Paper 15 · G2): a row under the tiles, not a fifth tile —
        it is a switch with a sentence beside it, and the sentence is the point:
        what the run will see (cuda:0), why it cannot have a card here, or that
        it will quietly compute on the CPU. Without a card given to submissions
        the row turns red and the box under it says who can fix it.
      -->
      <div class="flex flex-col">
        <div class={cn('flex flex-wrap items-center gap-x-4 gap-y-2 border px-3.5 py-3', gpuLook.frame)}>
          <span class={cn(HEAD, 'w-[110px] shrink-0', gpuLook.head)}>{tr('admin.competitions.limit.gpu')}</span>
          <div class="w-[260px] max-w-full shrink-0">
            <Choice
              size="lg"
              options={[
                { value: 'off', label: tr('admin.competitions.gpuOff') },
                { value: 'on', label: gpuSwitchWord(runnerCards, machineShare) },
              ]}
              value={gpuOn ? 'on' : 'off'}
              disabled={gpuState === 'cpu' && !gpuOn}
              onchange={(value) => (limits.gpu = value === 'on')}
            />
          </div>
          {#if gpuLook.hint}
            <span class={cn('min-w-0 flex-1 basis-[240px] text-2xs', gpuLook.hintTone)}>{gpuLook.hint}</span>
          {/if}
        </div>
        {#if gpuState === 'noCards'}
          {#if where}
            <!-- No card here and none on a machine heard within the hour
                 (Paper 16 · M6, warning 3): the way out is a machine with
                 cards, connected from Resources in a new tab, so the form
                 keeps its unsaved fields. -->
            <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 bg-danger/[0.06] px-3.5 py-3">
              <p class="min-w-0 flex-1 basis-[280px] text-2xs text-ink">{noCardsBox(where, now, adminAuth.isOwner)}</p>
              {#if adminAuth.isOwner}
                <a class="btn-outline shrink-0" href={machinesListPath(true)} target="_blank" rel="noreferrer">
                  {tr('admin.runners.connect')}
                </a>
              {/if}
            </div>
          {:else}
            <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 bg-danger/[0.06] px-3.5 py-3">
              <p class="min-w-0 flex-1 basis-[280px] text-2xs text-ink">
                <!-- Under the cluster the owner reads which setting gives
                     submissions a GPU; a teacher reads the words a participant
                     reads, which name no setting. -->
                {#if gpuCluster && adminAuth.isOwner}
                  {tr('admin.competitions.gpuNoCardsClusterOwner')}
                {:else if gpuCluster}
                  {view.capabilities?.execution.reason ?? tr('runtime.gpuUnavailableCluster')}
                {:else if adminAuth.isOwner}
                  {tr('admin.competitions.gpuNoCardsOwner')}
                {:else}
                  {tr('admin.competitions.gpuNoCardsTeacher')}
                {/if}
              </p>
              {#if adminAuth.isOwner && !gpuCluster}
                <!-- A new tab, not this one: the form's unsaved fields live only
                     in this screen, and leaving it dropped them all — the switch
                     just turned on included. The row reads the cards again when
                     this tab is back in view (rereadCards). -->
                <a class="btn-outline shrink-0" href="/admin/resources" target="_blank" rel="noreferrer">
                  {tr('admin.competitions.openResources')}
                </a>
              {/if}
            </div>
          {/if}
        {/if}
      </div>
      {#if gpuNote}
        <p class="text-micro leading-snug text-muted">{gpuNote}</p>
      {/if}

      {#if where && whereLine}
        <!--
          "Runs on" (Paper 16 · M6): this server's chip, the machines that
          take this competition, and the rest in one sentence. When the
          environment the form names runs only here, the row itself is
          warning 1, with the way to a registry environment under it.
        -->
        <div class="flex flex-col">
          <div class={cn('flex flex-wrap items-center gap-x-4 gap-y-2 border px-3.5 py-3', whereLine.homeOnly ? 'border-warning' : 'border-line')}>
            <span class={cn(HEAD, 'w-[110px] shrink-0', whereLine.homeOnly ? 'text-warning' : 'text-ink')}>
              {tr('admin.competitions.where.head')}
            </span>
            <span class="flex min-w-0 flex-wrap items-center gap-1.5">
              <span class="border border-line bg-surface px-2 py-0.5 text-micro text-muted">{whereLine.home}</span>
              {#each whereLine.machines as name (name)}
                <span class="bg-accent/15 px-2 py-0.5 font-mono text-micro text-accent-text">{name}</span>
              {/each}
            </span>
            <span class={cn('min-w-0 flex-1 basis-[240px] text-2xs', whereLine.homeOnly ? 'font-semibold text-warning' : 'text-muted')}>
              {whereLine.homeOnly ? tr('admin.competitions.where.homeOnlyLead', { environment }) : whereLine.text}
            </span>
          </div>
          {#if whereLine.homeOnly}
            <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 bg-warning/[0.07] px-3.5 py-3">
              <p class="min-w-0 flex-1 basis-[280px] text-2xs text-ink">{homeOnlyBox(where, environment, { gpu: gpuOn, homeCards })}</p>
              <button type="button" class="btn-outline shrink-0" onclick={changeEnvironment}>
                {tr('admin.competitions.where.changeEnvironment')}
              </button>
            </div>
          {/if}
        </div>
        {#if gpuOn && machineCards && !whereLine.homeOnly}
          <p class="text-micro leading-snug text-muted">
            {tr('admin.competitions.where.gpuNote')}
            {#if homeCards === 0}{tr('admin.competitions.where.gpuNoHomeCards')}{/if}
          </p>
        {/if}
        {#if sealedNote}
          <!-- Warning 2: the hidden test goes to trusted machines only. -->
          <div
            class={cn(
              'flex flex-wrap items-center gap-x-4 gap-y-2 border px-3.5 py-3',
              sealedNote.tone === 'danger' ? 'border-danger' : sealedNote.tone === 'warning' ? 'border-warning' : 'border-accent',
            )}
          >
            <span
              class={cn(
                HEAD,
                'w-[110px] shrink-0',
                sealedNote.tone === 'danger' ? 'text-danger' : sealedNote.tone === 'warning' ? 'text-warning' : 'text-accent-text',
              )}
            >
              {tr('admin.competitions.where.sealedHead')}
            </span>
            {#if sealedNote.trusted.length > 0}
              <span class="flex min-w-0 flex-wrap items-center gap-1.5">
                {#each sealedNote.trusted as name (name)}
                  <span class="border border-accent-text px-2 py-0.5 font-mono text-micro text-accent-text">{name}</span>
                {/each}
              </span>
            {/if}
            <span
              class={cn(
                'min-w-0 flex-1 basis-[240px] text-2xs',
                sealedNote.tone === 'danger' ? 'font-semibold text-danger' : sealedNote.tone === 'warning' ? 'font-semibold text-warning' : 'text-muted',
              )}
            >
              {sealedNote.text}
            </span>
          </div>
        {/if}
      {/if}

      {#if resources?.memory.availableMb != null}
        <p class="text-micro leading-snug text-muted">
          {tr('admin.competitions.machineFree', {
            free: gb(resources.memory.availableMb),
            rest: gb(Math.max(0, resources.memory.availableMb - limits.memoryMb)),
          })}
        </p>
      {/if}
      {/if}

      <!--
        What spends the limit, in three columns, and the ceiling under them.

        The rule changed on 4 Oct 2026 (only a score spends one), and the
        teacher is the one the class asks "why did my failed one eat my
        limit". The ceiling sits under the column it is the brake for; on a
        narrow form the cells stack, and the negative margins keep one hairline
        between neighbours either way.
      -->
      {#if Number(limits.perDay) > 0}
        <div class="rule-frame overflow-hidden border border-line">
          <div class="rule-grid">
            <div class="-ml-px -mt-px flex min-w-0 flex-col gap-2.5 border-l border-t border-line bg-surface px-4 py-3.5">
              <span class="admin-label text-primary">{tr('admin.competitions.rule.spends')}</span>
              <span class="flex"><Badge word={tr('competitions.teacher.scored')} tone="positive" /></span>
              <span class="text-2xs leading-snug text-ink">{tr('admin.competitions.rule.spendsText')}</span>
            </div>
            <div class="-ml-px -mt-px flex min-w-0 flex-col gap-2.5 border-l border-t border-line px-4 py-3.5">
              <span class={HEAD}>{tr('admin.competitions.rule.holds')}</span>
              <span class="flex flex-wrap gap-1.5">
                <Badge word={tr('admin.competitions.stateQueued')} tone="accent" form="outline" />
                <Badge word={tr('admin.competitions.stateRunning')} tone="accent" />
              </span>
              <span class="text-2xs leading-snug text-ink">{tr('admin.competitions.rule.holdsText')}</span>
            </div>
            <div class="-ml-px -mt-px flex min-w-0 flex-col gap-2.5 border-l border-t border-line px-4 py-3.5">
              <span class={HEAD}>{tr('admin.competitions.rule.free')}</span>
              <span class="text-2xs leading-snug text-ink">
                {tr(fileMode ? 'admin.competitions.rule.freeTextFile' : 'admin.competitions.rule.freeText')}
              </span>
            </div>
            <div class="-ml-px -mt-px flex min-w-0 flex-col gap-1 border-l border-t border-line px-4 py-3.5">
              <span class={HEAD}>{tr('admin.competitions.ceiling.head')}</span>
              <span class="flex items-baseline gap-1.5">
                <span class="font-mono text-head font-bold text-ink">{ceiling ?? '—'}</span>
                <span class="text-2xs text-muted">{tr('admin.competitions.ceiling.unit')}</span>
              </span>
            </div>
            <div class="rule-wide -ml-px -mt-px flex min-w-0 flex-col gap-1 border-l border-t border-line px-4 py-3.5">
              <span class="text-2xs leading-snug text-ink">
                {tr('admin.competitions.ceiling.text', { perDay: Math.floor(Number(limits.perDay)) })}
              </span>
              <span class="text-2xs leading-snug text-muted">{tr('admin.competitions.ceiling.hit')}</span>
            </div>
          </div>
        </div>
      {:else}
        <p class="text-micro leading-snug text-muted">{tr('admin.competitions.ceiling.offText')}</p>
      {/if}
    </div>
  </Section>

  {#if !fileMode}
    {#key c.id}<DependencySettings competitionId={c.id} />{/key}
  {/if}

  <!-- 6 · Dates and standings -->
  <Section title={tr('admin.competitions.section.terms')} description={tr('admin.competitions.termsHint')}>
    <div class="flex flex-col gap-3.5">
      <div class="flex flex-wrap gap-2.5" use:levelFields>
        <label class="min-w-0 flex-1 basis-[220px]">
          <span class="mb-1.5 block {HEAD}">{tr('admin.competitions.startsAt')}</span>
          <input
            class="field font-mono"
            type="datetime-local"
            aria-label={tr('admin.competitions.startsAt')}
            bind:value={startsAt}
          />
          <span class="admin-meta mt-1.5 block">{tr('admin.competitions.startsAtHint')}</span>
        </label>
        <label class="min-w-0 flex-1 basis-[220px]">
          <span class="mb-1.5 block {HEAD}">{tr('admin.competitions.deadlineAt')}</span>
          <input
            class="field font-mono"
            type="datetime-local"
            aria-label={tr('admin.competitions.deadlineAt')}
            bind:value={deadline}
          />
          <span class="admin-meta mt-1.5 block">{tr('admin.competitions.deadlineHint')}</span>
        </label>
        <!--
          «Поздние посылки» stands next to the deadline it is about. A real
          switch (role="switch"), not a checkbox: it is a state of the
          competition the console header repeats, and the label next to it
          says the state in words, so the colour is never the only signal.
        -->
        <div class="min-w-0 flex-1 basis-[220px]">
          <span class="mb-1.5 block {HEAD}">{tr('admin.competitions.afterDeadline')}</span>
          <label class="flex min-h-10 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 max-[640px]:min-h-11">
            <button
              type="button"
              role="switch"
              aria-checked={lateSubmissions}
              aria-label={tr('admin.competitions.lateSwitch')}
              class={cn(
                'flex h-[22px] w-10 shrink-0 items-center rounded-full px-[3px] transition-colors duration-quick',
                'focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/15',
                lateSubmissions ? 'justify-end bg-primary' : 'justify-start bg-faint/60',
              )}
              onclick={() => (lateSubmissions = !lateSubmissions)}
            >
              <span class="size-4 rounded-full bg-canvas shadow-sm" aria-hidden="true"></span>
            </button>
            <span class="text-ui font-semibold text-ink">{tr('admin.competitions.lateSwitch')}</span>
            <span class="text-2xs text-muted">
              {lateSubmissions ? tr('admin.competitions.lateOn') : tr('admin.competitions.lateOff')}
            </span>
          </label>
        </div>
      </div>

      {#if lateSubmissions}
        <!-- The three things a teacher asks before switching it on, answered
             where the switch is: are they taken, what do they cost, do they count. -->
        <div class="flex flex-wrap overflow-hidden border-l-[3px] border-primary bg-surface">
          <div class="-ml-px flex min-w-0 flex-[1_1_220px] flex-col gap-1.5 border-l border-line px-4 py-3.5">
            <span class="admin-label text-primary">{tr('admin.competitions.late.accepted')}</span>
            <span class="text-2xs leading-snug text-ink">{tr('admin.competitions.late.acceptedText')}</span>
          </div>
          <div class="-ml-px flex min-w-0 flex-[1_1_220px] flex-col gap-1.5 border-l border-line px-4 py-3.5">
            <span class="admin-label text-primary">{tr('admin.competitions.late.sameLimit')}</span>
            <span class="text-2xs leading-snug text-ink">
              {Number(limits.perDay) > 0
                ? tr('admin.competitions.late.sameLimitText', { count: Math.floor(Number(limits.perDay)) })
                : tr('admin.competitions.late.noLimitText')}
            </span>
          </div>
          <div class="-ml-px flex min-w-0 flex-[1.2_1_240px] flex-col gap-1.5 border-l border-line px-4 py-3.5">
            <span class="admin-label text-primary">{tr('admin.competitions.late.outside')}</span>
            <span class="text-2xs leading-snug text-ink">{tr('admin.competitions.late.outsideText')}</span>
          </div>
        </div>
      {:else}
        <p class="text-micro leading-snug text-muted">{tr('admin.competitions.late.offNote')}</p>
      {/if}
      {#if !draftState && (lateSubmissions || (view.counts.late ?? 0) > 0)}
        <!-- Said where the date is changed: moving it frees late work, and
             only one way (server · store.ts · forgiveLateSubmissions). -->
        <p class="text-micro leading-snug text-muted">{tr('admin.competitions.late.moveNote')}</p>
      {/if}

      <div>
        <p class="mb-1.5 {HEAD}">{tr('admin.competitions.privateBoard')}</p>
        <Choice
          size="lg"
          options={[
            { value: 'auto', label: tr('admin.competitions.privateAuto') },
            { value: 'manual', label: tr('admin.competitions.privateManual') },
          ]}
          value={privateRelease}
          onchange={(value) => (privateRelease = value as PrivateRelease)}
        />
      </div>

      <div>
        <p class="mb-1.5 {HEAD}">{tr('admin.competitions.scoringHead')}</p>
        <Choice
          size="lg"
          options={[
            { value: 'chosen', label: tr('admin.competitions.scoringChosen') },
            { value: 'bestPublic', label: tr('admin.competitions.scoringBest') },
            { value: 'last', label: tr('admin.competitions.scoringLast') },
          ]}
          value={scoring}
          onchange={(value) => (scoring = value as ScoringRule)}
        />
      </div>

      <p class="text-micro leading-snug text-muted">{tr('admin.competitions.scoringNote')}</p>

      <!-- Who sees the board: anyone with the link (as before), or the
           competition's own participants — a course that must keep its list
           of students inside the class. Staff always see it. -->
      <div>
        <p class="mb-1.5 {HEAD}">{tr('competitions.visibility.head')}</p>
        <Choice
          size="lg"
          options={[
            { value: 'public', label: tr('competitions.visibility.public') },
            { value: 'entrants', label: tr('competitions.visibility.entrants') },
          ]}
          value={boardVisibility}
          onchange={(value) => (boardVisibility = value as BoardVisibility)}
        />
      </div>
      <p class="text-micro leading-snug text-muted">{tr('competitions.visibility.note')}</p>
    </div>
    {@render marker('terms')}
  </Section>

  <!--
    The buttons at the bottom of the form are not a duplicate of the top ones
    but the only ones for the "Settings" tab: there the form has no header of
    its own. On a draft they remain as a second, nearer copy: the form is a
    screen and a half long, and going back to the header for "Save" is
    scrolling for the sake of a press.
  -->
  <div class="flex flex-wrap items-center gap-3 border-t border-line py-5">
    <!-- "Save draft" only on a draft: on a live competition what gets saved is
         not a draft but the settings the class sees right now. -->
    <button type="button" class="btn-primary" disabled={busy} onclick={() => void save()}>
      {saved
        ? tr('admin.competitions.savedWord')
        : draftState
          ? tr('admin.competitions.saveDraft')
          : tr('admin.save')}
    </button>
    {#if draftState}
      <button type="button" class="btn-outline" disabled={busy || refusal !== null || view.capabilities?.execution.available === false} onclick={() => void open()}>
        {tr('admin.competitions.openCompetition')}
      </button>
    {/if}
    {#if refusal !== null && draftState}
      <p class="min-w-0 flex-1 basis-[280px] text-micro leading-snug text-warning">
        {refusalText(refusal)}
      </p>
    {/if}
  </div>
{/snippet}

{#if embedded}
  {@render form()}
{:else}
  <AdminPage title={c.title}>
    {#snippet eyebrow()}
      <button
        type="button"
        class="shrink-0 transition-colors duration-100 hover:text-ink"
        onclick={() => navigate('/admin/competitions')}
      >
        {tr('competitions.title')}
      </button>
      <span aria-hidden="true">/</span>
      <!-- The address is not repeated here: it is under the title. -->
      {#if draftState}
        <span class="truncate font-mono">{tr('admin.competitions.crumbDraft')}</span>
      {/if}
    {/snippet}

    {#snippet beside()}
      <Badge word={stateWord(c.state)} tone={stateTone(c.state)} />
    {/snippet}

    <!--
      The address the class will be given, in the mono face of the console's
      and a course's header (Courses.svelte · lede), but with neither "open"
      nor "copy" yet: /k serves a draft to nobody, staff included
      (routes/competitions.ts · visible), so "open" would land on "No such
      competition", and a link copied now would hand the class that same page
      — under an address the form can still change. A muted line says when it
      starts to work instead; the console gets both links once it is open.
    -->
    {#snippet lede()}
      <span class="font-mono text-2xs text-ink">{location.host}{competitionPath(c.slug)}</span>
      {#if draftState}
        <span class="text-2xs text-muted">{tr('admin.competitions.addressWhenOpen')}</span>
      {/if}
    {/snippet}

    {#snippet actions()}
      <!-- The whole competition for a colleague (routes/admin-competitions.ts ·
           materials.zip); a live one has the same link in its console header.
           A short word beside the icon, and on a phone the icon alone, last:
           the header stays put above the form, and «Скачать материалы» in full
           beside the author's three actions folded the title onto two lines.
           Its full name is its aria-label. -->
      <a
        class="btn-outline max-[640px]:order-last"
        href={materialsUrl(c.id)}
        download
        aria-label={tr('admin.competitions.materials.download')}
        title={tr('admin.competitions.materials.title')}
      >
        <Icon name="download" size={14} />
        <span class="max-[640px]:hidden">{tr('admin.competitions.materials.button')}</span>
      </a>
      <button
        type="button"
        class="btn-ghost"
        onclick={() => navigate('/admin/competitions')}
      >
        {tr('admin.cancel')}
      </button>
      <button
        type="button"
        class="btn-outline max-[640px]:flex-1"
        disabled={busy}
        onclick={() => void save()}
      >
        {saved ? tr('admin.competitions.savedWord') : tr('admin.competitions.saveDraft')}
      </button>
      <!-- A gate: opening a competition whose task cannot be solved even by its
           author means a hundred people vainly looking for the bug in their
           own code. -->
      {#if draftState}
        <button
          type="button"
          class="btn-primary btn-caps max-[640px]:flex-1"
          disabled={busy || refusal !== null || view.capabilities?.execution.available === false}
          title={refusal === null ? undefined : refusalText(refusal)}
          onclick={() => void open()}
        >
          {tr('admin.competitions.openCompetition')}
        </button>
      {/if}
    {/snippet}

    {@render form()}
  </AdminPage>
{/if}

<style>
  /*
   * The open files on a narrow panel (a phone): the name takes a line of its
   * own and the rows, size and bin go under it. Side by side, the fixed rows
   * and size columns left the name 40 px, and the «пример» mark, which cannot
   * shrink, lay over the row count.
   */
  .open-files {
    container-type: inline-size;
  }

  @container (max-width: 420px) {
    .open-file {
      flex-wrap: wrap;
      row-gap: 0.25rem;
    }

    .open-file-name {
      flex-basis: 100%;
    }
  }

  /*
   * The limits block: three columns and the ceiling under the first, on the
   * width of the form itself rather than the window (the panel's rail takes
   * 236 px of it), as the competitions list and the feed do.
   */
  .rule-frame {
    container-type: inline-size;
  }

  .rule-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }

  @container (min-width: 620px) {
    .rule-grid {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr) minmax(0, 1.4fr);
    }

    .rule-wide {
      grid-column: span 2;
    }
  }
</style>
