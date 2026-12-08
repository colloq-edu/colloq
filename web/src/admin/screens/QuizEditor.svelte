<!--
  The quiz editor (Paper «22 · Квизы», Q2): the whole window, a navy bar of
  its own and three columns — the questions on the left, the open question in
  the middle, its time and points and a thumbnail of the projector on the
  right.

  A quiz is typed between two lectures and launched in front of the third, so
  two things here matter more than any field. Nothing typed is lost: the
  draft on screen is the truth, it goes to the server a moment after the last
  keystroke (admin/quizzes.ts · QuizAutosaver), a dropped connection is
  waited out and said so, and a quiz changed in another tab stops the saving
  rather than silently overwriting one of the two. And «Запустить» never
  meets the hall with a question that cannot be played: it names the first
  one and opens it, by the same rules the server applies (shared/quizzes.ts ·
  questionProblems), before it asks the server.
-->
<script lang="ts">
  // The quiz screens' utilities live in their own sheet, not in every room's (tailwind.config.js · quizSources).
  import '@/quizzes.css'
  import { tr } from '@shared/i18n'
  import { onDestroy, onMount, tick, untrack } from 'svelte'
  import {
    QUIZ_LIMITS,
    changeKind,
    hasOptions,
    pinSpaced,
    questionProblems,
    type QuizMedia,
    type QuizProblem,
    type QuizQuestion,
    type QuizQuestionKind,
  } from '@shared/quizzes'
  import type { QuizFull, QuizSave } from '@shared/quizzes-api'
  import type { Course } from '@shared/publish'
  import QuizText from '@/components/quizzes/QuizText.svelte'
  import QuizMediaView from '@/components/quizzes/QuizMedia.svelte'
  import Icon, { type IconName } from '@/components/ui/Icon.svelte'
  import Choice from '@/admin/ui/Choice.svelte'
  import Check from '@/admin/ui/Check.svelte'
  import EmptyState from '@/admin/ui/EmptyState.svelte'
  import { adminAuth } from '@/admin/auth.svelte'
  import { AdminApiError, adminApi } from '@/lib/adminApi'
  import { cn } from '@/lib/utils'
  import QuestionList from '@/admin/quizzes/QuestionList.svelte'
  import AnswerEditor from '@/admin/quizzes/AnswerEditor.svelte'
  import QuestionSettings from '@/admin/quizzes/QuestionSettings.svelte'
  import MediaSheet from '@/admin/quizzes/MediaSheet.svelte'
  import PreviewDialog from '@/admin/quizzes/PreviewDialog.svelte'
  import ProjectorSlide from '@/admin/quizzes/ProjectorSlide.svelte'
  import RunsMenu from '@/admin/quizzes/RunsMenu.svelte'
  import {
    KIND_ORDER,
    NIGHT_PALETTE,
    QUIZZES_PATH,
    QuizAutosaver,
    chartLabel,
    chartSummary,
    clearStash,
    clockOf,
    copyQuestion,
    firstProblem,
    kindWords,
    launchRun,
    mediaTitle,
    minutesWords,
    moveItem,
    nextQuestion,
    problemLine,
    problemWords,
    questionNumber,
    quizBody,
    quizzesApi,
    readStash,
    saveWords,
    sessionStore,
    stashDecision,
    writeStash,
    type LaunchOutcome,
    type QuizStash,
    type SaveState,
  } from '@/admin/quizzes'

  interface Props {
    id: string
    /** `?q=` — the question to open on. */
    question?: string | null
    /** `?check` — open on the first question that cannot be played. */
    check?: boolean
    navigate: (path: string) => void
  }

  let { id, question: askedQuestion = null, check = false, navigate }: Props = $props()

  type Draft = Omit<QuizSave, 'revision'>
  type Tab = QuizMedia['kind']

  let quiz = $state<QuizFull | null>(null)
  let draft = $state<Draft | null>(null)
  let loadError = $state<string | null>(null)
  let missing = $state(false)
  let selectedId = $state<string | null>(null)
  let saveState = $state<SaveState>({ kind: 'saved', at: null })
  let saver: QuizAutosaver | null = null
  /** The draft as last handed to the saver: a change is a difference from it. */
  let baseline = ''
  /** When the draft last changed here: the kept copy's time. */
  let editedAt = 0
  /**
   * Bumped whenever the draft is replaced wholesale (read from the server,
   * put back from the stash): the fields that keep their own text while it
   * is typed — the number's value and tolerance, the custom time — are
   * keyed on it, so they are seeded again rather than showing the text of
   * the draft that was just thrown away.
   */
  let loads = $state(0)
  const store = sessionStore()

  const explain = (cause: unknown): string =>
    cause instanceof AdminApiError ? cause.message : tr('admin.quizzes.requestFailed')

  /* ---------------------------------------------------------------- loading */

  /** Write down what is not on the server yet, against the revision it goes over. */
  function keep(): void {
    if (saver && baseline) writeStash(store, { id, revision: saver.revision, at: editedAt || Date.now(), body: baseline })
  }

  function adopt(full: QuizFull): void {
    quiz = full
    draft = quizBody(full)
    baseline = JSON.stringify(draft)
    loads += 1
    if (saver) saver.rebase(full.revision)
    else {
      saver = new QuizAutosaver({
        revision: full.revision,
        read: () => $state.snapshot(draft) as Draft,
        send: (save) => quizzesApi.save(id, save),
        onstate: (state) => {
          saveState = state
          // «saved» comes only when nothing typed is left unsent (or the teacher took the server's version).
          if (state.kind === 'saved') clearStash(store, id)
        },
        onsaved: (answer) => {
          if (quiz) quiz = { ...quiz, revision: answer.revision, updatedAt: answer.updatedAt, mayDelete: answer.mayDelete }
          // Edits made meanwhile now go over the answer's revision.
          keep()
        },
        onfailure: (failure) => {
          if (failure.signedOut) void adminAuth.refresh('revoked')
        },
      })
    }
    if (!full.questions.some((one) => one.id === selectedId)) selectedId = full.questions[0]?.id ?? null
  }

  async function load(): Promise<void> {
    loadError = null
    missing = false
    try {
      const full = await quizzesApi.get(id)
      const kept = readStash(store, id)
      adopt(full)
      const decision = stashDecision(kept, full)
      if (decision === 'drop') clearStash(store, id)
      else if (kept && decision === 'restore') {
        // Nobody saved since these edits were made: they are simply put back and sent.
        putBack(kept)
        notice = { tone: 'positive', text: tr('admin.quizzes.stash.restored', { time: clockOf(kept.at) }) }
      } else if (kept && decision === 'offer') {
        offered = kept
      }
      // The address asked for one question, or for the first that is not ready.
      const questions = draft?.questions ?? full.questions
      const asked = untrack(() => askedQuestion)
      if (asked && questions.some((one) => one.id === asked)) selectedId = asked
      else if (untrack(() => check)) {
        const bad = firstProblem(questions)
        if (bad) {
          selectedId = bad.id
          notice = { tone: 'warning', text: problemLine(bad.index, bad.problem) }
        }
      }
    } catch (cause) {
      if (cause instanceof AdminApiError && cause.status === 401) void adminAuth.refresh('revoked')
      if (cause instanceof AdminApiError && cause.status === 404) missing = true
      else loadError = explain(cause)
    }
  }

  /*
   * Every change to the draft, wherever it was made — a field here, a
   * subcomponent's bound question, a drag in the list — reaches the saver
   * through this one comparison: the text of the whole draft against the
   * text last handed over. Reading it subscribes the effect to every field.
   */
  $effect(() => {
    if (!draft) return
    const now = JSON.stringify(draft)
    if (now === baseline) return
    baseline = now
    editedAt = Date.now()
    untrack(() => {
      saver?.touch()
      // Kept in the tab until the server has it: a 401, «back» or a reload must not cost it.
      keep()
    })
  })

  /* -------------------------------------------------- a draft kept in the tab */

  /** Unsent edits found on opening, made against a revision the server has moved on from. */
  let offered = $state<QuizStash | null>(null)

  /** The kept draft replaces the one on screen; the effect above sends it over the server's revision. */
  function putBack(kept: QuizStash): void {
    draft = kept.body
    loads += 1
    if (!kept.body.questions.some((one) => one.id === selectedId)) selectedId = kept.body.questions[0]?.id ?? null
  }

  function restoreOffered(): void {
    if (!offered) return
    putBack(offered)
    offered = null
  }

  function dropOffered(): void {
    offered = null
    // Only if nothing has been typed since: then the stash holds this tab's newer text.
    if (!saver?.pending) clearStash(store, id)
  }

  /* ----------------------------------------------------------- the stale tab */

  let reloading = $state(false)

  async function reload(): Promise<void> {
    if (reloading) return
    reloading = true
    try {
      adopt(await quizzesApi.get(id))
      notice = null
    } catch (cause) {
      notice = { tone: 'danger', text: explain(cause) }
    } finally {
      reloading = false
    }
  }

  async function keepMine(): Promise<void> {
    if (!saver || reloading) return
    reloading = true
    try {
      const told = saveState.kind === 'stale' ? saveState.revision : null
      const revision = told ?? (await quizzesApi.get(id)).revision
      await saver.overwrite(revision)
    } catch (cause) {
      notice = { tone: 'danger', text: explain(cause) }
    } finally {
      reloading = false
    }
  }

  /* -------------------------------------------------------------- questions */

  const index = $derived(draft && selectedId ? draft.questions.findIndex((one) => one.id === selectedId) : -1)
  const current = $derived(draft && index >= 0 ? draft.questions[index] : null)
  const problems = $derived.by((): Record<string, QuizProblem[]> => {
    if (!draft) return {}
    return Object.fromEntries(draft.questions.map((one) => [one.id, questionProblems(one)]))
  })
  const notReady = $derived(Object.values(problems).filter((list) => list.length > 0).length)
  const currentProblems = $derived(current ? (problems[current.id] ?? []) : [])

  let promptField = $state<HTMLTextAreaElement | null>(null)

  async function focusPrompt(): Promise<void> {
    await tick()
    promptField?.focus()
  }

  function addQuestion(): void {
    if (!draft || draft.questions.length >= QUIZ_LIMITS.questions) return
    const made = nextQuestion(current ? ($state.snapshot(current) as QuizQuestion) : null)
    draft.questions.splice(index + 1, 0, made)
    selectedId = made.id
    void focusPrompt()
  }

  function duplicateQuestion(): void {
    if (!draft || !current || draft.questions.length >= QUIZ_LIMITS.questions) return
    const made = copyQuestion($state.snapshot(current) as QuizQuestion)
    draft.questions.splice(index + 1, 0, made)
    selectedId = made.id
  }

  /** The question taken out last, to be put back: «Вернуть». */
  let removed = $state<{ question: QuizQuestion; index: number } | null>(null)

  function removeQuestion(): void {
    if (!draft || !current) return
    const at = index
    removed = { question: $state.snapshot(current) as QuizQuestion, index: at }
    draft.questions.splice(at, 1)
    selectedId = draft.questions[Math.min(at, draft.questions.length - 1)]?.id ?? null
  }

  function restoreQuestion(): void {
    if (!draft || !removed) return
    const back = removed
    removed = null
    draft.questions.splice(Math.min(back.index, draft.questions.length), 0, back.question)
    selectedId = back.question.id
  }

  function moveQuestion(from: number, to: number): void {
    if (!draft) return
    draft.questions = moveItem(draft.questions, from, to)
  }

  /*
   * A kind switch keeps what the new kind can use (shared changeKind). The
   * options a switch to «Число» drops are kept aside for the question, and a
   * switch back to a kind with options brings them back: trying the kinds
   * must not cost the six options typed a minute ago.
   */
  const shelved = new Map<string, QuizQuestion>()

  function setKind(kind: QuizQuestionKind): void {
    if (!draft || !current || current.kind === kind) return
    const was = $state.snapshot(current) as QuizQuestion
    if (hasOptions(was.kind) && was.options.some((option) => option.text.trim())) shelved.set(was.id, was)
    let base = was
    const kept = shelved.get(was.id)
    if (hasOptions(kind) && !hasOptions(was.kind) && kept) {
      base = { ...was, kind: kept.kind, options: kept.options, correct: kept.correct }
    }
    draft.questions[index] = changeKind(base, kind)
  }

  /* ----------------------------------------------------------- visualization */

  let sheet = $state<{ start: Tab; questionId: string } | null>(null)

  function openSheet(start: Tab): void {
    if (current) sheet = { start, questionId: current.id }
  }

  function applyMedia(media: QuizMedia | null): void {
    const target = sheet?.questionId
    sheet = null
    if (!draft || !target) return
    const at = draft.questions.findIndex((one) => one.id === target)
    if (at >= 0) draft.questions[at].media = media
  }

  const mediaUrl = (file: string): string => quizzesApi.mediaUrl(id, file)
  const upload = (file: File) => quizzesApi.uploadMedia(id, file)

  const ADD_MEDIA: readonly { kind: Tab; icon: IconName }[] = [
    { kind: 'image', icon: 'image' },
    { kind: 'chart', icon: 'board' },
    { kind: 'code', icon: 'code' },
    { kind: 'formula', icon: 'braces' },
  ]

  function mediaNote(media: QuizMedia): string {
    if (media.kind === 'chart') return chartSummary(media.chart)
    if (media.kind === 'code') return tr('admin.quizzes.media.codeLines', { count: media.text.split('\n').length })
    if (media.kind === 'formula') return media.tex
    return media.alt
  }

  /* ---------------------------------------------------------------- preview */

  let previewing = $state(false)

  /* -------------------------------------------------------------- launching */

  type Notice = { tone: 'warning' | 'danger' | 'positive'; text: string }
  let notice = $state<Notice | null>(null)
  let launching = $state(false)
  let blocked = $state<Extract<LaunchOutcome, { kind: 'blocked' }> | null>(null)

  async function launch(): Promise<void> {
    if (!draft || !saver || launching) return
    notice = null
    blocked = null
    if (draft.questions.length === 0) {
      notice = { tone: 'warning', text: tr('admin.quizzes.editor.launchEmpty') }
      return
    }
    const bad = firstProblem(draft.questions)
    if (bad) {
      selectedId = bad.id
      notice = { tone: 'warning', text: problemLine(bad.index, bad.problem) }
      return
    }
    launching = true
    try {
      // A run freezes its copy of the questions: what is typed goes first.
      if (!(await saver.flush())) {
        notice = { tone: 'danger', text: tr('admin.quizzes.editor.launchUnsaved') }
        return
      }
      const outcome = await launchRun(id, { questions: draft.questions })
      if (outcome.kind === 'opened') {
        notice = { tone: 'positive', text: tr('admin.quizzes.editor.launched', { pin: pinSpaced(outcome.pin) }) }
      } else if (outcome.kind === 'blocked') {
        blocked = outcome
      } else if (outcome.kind === 'invalid') {
        if (outcome.question && draft.questions.some((one) => one.id === outcome.question)) selectedId = outcome.question
        notice = { tone: 'warning', text: tr('admin.quizzes.editor.launchInvalid') }
      } else if (outcome.kind === 'empty') {
        notice = { tone: 'warning', text: tr('admin.quizzes.editor.launchEmpty') }
      } else {
        if (outcome.signedOut) void adminAuth.refresh('revoked')
        notice = { tone: 'danger', text: outcome.message }
      }
    } finally {
      launching = false
    }
  }

  /* ---------------------------------------------------------------- leaving */

  /**
   * Every way out inside the panel: what is typed goes first, and when it
   * cannot (no connection, another tab saved first, signed out) the teacher
   * is asked. Leaving anyway loses nothing in this tab — the stash keeps it.
   */
  async function leave(to: string): Promise<void> {
    if (saver?.pending && !(await saver.flush())) {
      if (!window.confirm(tr('admin.quizzes.editor.leaveUnsaved'))) return
    }
    navigate(to)
  }

  /* ---------------------------------------------------------------- courses */

  let courses = $state<Course[]>([])
  let coursesRead = $state(false)

  onMount(() => {
    void load()
    void adminApi
      .listCourses(adminAuth.isOwner ? 'all' : 'mine')
      .then((list) => (courses = list))
      .catch(() => (courses = []))
      .finally(() => (coursesRead = true))

    const leaving = (event: BeforeUnloadEvent) => {
      if (!saver?.pending) return
      event.preventDefault()
      event.returnValue = ''
    }
    // ⌘S / Ctrl+S sends now: the habit of every editor, and the browser's own «save page» is no use here.
    const keys = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void saver?.flush()
      }
    }
    /*
     * The browser's «back» and «forward» go around `leave`: the panel hears
     * popstate and swaps the screen at once. Heard here first — a capture
     * listener on the window runs before the panel's own — a step away with
     * unsent edits is undone and taken through `leave` like the in-app
     * button: the edits go first, and when they cannot, the teacher is asked.
     */
    const here = location.pathname + location.search
    const popping = (event: PopStateEvent) => {
      if (!saver?.pending) return
      event.stopImmediatePropagation()
      const target = location.pathname + location.search
      history.pushState({}, '', here)
      void leave(target)
    }
    window.addEventListener('beforeunload', leaving)
    window.addEventListener('keydown', keys)
    window.addEventListener('popstate', popping, { capture: true })
    return () => {
      window.removeEventListener('beforeunload', leaving)
      window.removeEventListener('keydown', keys)
      window.removeEventListener('popstate', popping, { capture: true })
    }
  })

  onDestroy(() => {
    // Left by the browser's «back»: what is typed still goes, then the saver stops.
    const going = saver
    if (!going) return
    if (going.pending) void going.flush().finally(() => going.dispose())
    else going.dispose()
  })

  const words = $derived(saveWords(saveState))
  const BAR_BUTTON = 'btn btn-caps gap-1.5 border border-white/30 bg-transparent px-3 text-white hover:bg-white/10'
  const BAR_FIELD =
    'h-9 min-w-0 border border-white/25 bg-white/10 px-2.5 text-ui text-white placeholder:text-white/50 focus-visible:border-white focus-visible:outline-none'
</script>

<div class="admin h-dvh overflow-y-auto bg-canvas lg:overflow-hidden">
  <div class="competition-ui admin-ui flex min-h-full flex-col lg:h-full">
    <!-- The bar: the way back, the quiz's name and course, the save state, the doors out. -->
    <header class="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 bg-brand px-5 py-2.5 text-white">
      <button type="button" class="btn btn-caps gap-1 px-2 text-white/85 hover:bg-white/10 hover:text-white" onclick={() => void leave(QUIZZES_PATH)}>
        <Icon name="chevron-left" size={14} />
        {tr('admin.quizzes.title')}
      </button>
      <span class="h-6 w-px bg-white/25" aria-hidden="true"></span>
      {#if draft}
        <input
          class={cn(BAR_FIELD, 'flex-[1_1_220px] text-title font-bold')}
          maxlength={QUIZ_LIMITS.title}
          aria-label={tr('admin.quizzes.editor.titleLabel')}
          placeholder={tr('admin.quizzes.untitled')}
          bind:value={draft.title}
        />
        {#if coursesRead}
          <select
            class={cn(BAR_FIELD, 'w-auto max-w-[240px] [color-scheme:dark]')}
            aria-label={tr('admin.quizzes.editor.course')}
            value={draft.courseId ?? ''}
            onchange={(event) => {
              if (draft) draft.courseId = event.currentTarget.value || null
            }}
          >
            <option value="">{tr('admin.quizzes.editor.noCourse')}</option>
            {#if draft.courseId && !courses.some((one) => one.id === draft?.courseId)}
              <option value={draft.courseId}>{tr('admin.quizzes.editor.courseNotYours')}</option>
            {/if}
            {#each courses as one (one.id)}
              <option value={one.id}>{one.name}</option>
            {/each}
          </select>
        {/if}
        <span class="text-micro text-white/70">
          {tr('admin.quizzes.editor.questions', { count: draft.questions.length })} · {minutesWords(draft.questions)}
        </span>
        <span
          class={cn(
            'text-micro',
            words.tone === 'calm' || words.tone === 'busy' ? 'text-white/70' : 'bg-white px-2 py-0.5 font-semibold',
            words.tone === 'warning' && 'text-warning',
            words.tone === 'danger' && 'text-danger',
          )}
          role="status"
          aria-live="polite"
        >
          {words.text}
        </span>
      {/if}
      <span class="flex-1" aria-hidden="true"></span>
      {#if draft}
        <RunsMenu quizId={id} navigate={(to) => void leave(to)} />
        <button type="button" class={BAR_BUTTON} disabled={draft.questions.length === 0} onclick={() => (previewing = true)}>
          {tr('admin.quizzes.editor.preview')}
        </button>
        <button
          type="button"
          class="btn btn-caps gap-1.5 bg-accent px-4 text-brand hover:brightness-110"
          disabled={launching}
          onclick={() => void launch()}
        >
          <Icon name="play" size={13} />
          {launching ? tr('admin.quizzes.launching') : tr('admin.quizzes.launch')}
        </button>
      {/if}
    </header>

    {#if saveState.kind === 'stale'}
      <div class="flex shrink-0 flex-wrap items-center gap-3 border-b border-danger/40 bg-danger/5 px-5 py-3" role="alert">
        <Icon name="alert" size={16} class="shrink-0 text-danger" />
        <p class="min-w-0 flex-1 text-ui text-ink">
          <span class="font-semibold">{tr('admin.quizzes.stale.title')}</span>
          {tr('admin.quizzes.stale.body')}
        </p>
        <button type="button" class="btn-primary btn-caps shrink-0" disabled={reloading} onclick={() => void reload()}>
          {tr('admin.quizzes.stale.reload')}
        </button>
        <button type="button" class="btn-outline shrink-0" disabled={reloading} onclick={() => void keepMine()}>
          {tr('admin.quizzes.stale.keep')}
        </button>
      </div>
    {:else if saveState.kind === 'failed'}
      <div class="flex shrink-0 flex-wrap items-center gap-3 border-b border-danger/40 bg-danger/5 px-5 py-3" role="alert">
        <p class="min-w-0 flex-1 text-ui text-ink">
          <span class="font-semibold">{tr('admin.quizzes.failed.title')}</span>
          {saveState.message}
        </p>
        <button type="button" class="btn-outline shrink-0" onclick={() => void saver?.retry()}>{tr('admin.try.again')}</button>
      </div>
    {:else if saveState.kind === 'retrying'}
      <div class="flex shrink-0 flex-wrap items-center gap-3 border-b border-warning/40 bg-warning/5 px-5 py-2.5" role="status">
        <p class="min-w-0 flex-1 text-micro text-ink">{tr('admin.quizzes.retrying.body')}</p>
      </div>
    {/if}

    {#if blocked}
      <div class="flex shrink-0 flex-wrap items-center gap-3 border-b border-warning/40 bg-warning/5 px-5 py-3" role="status">
        <p class="min-w-0 flex-1 text-ui text-ink">{tr('admin.quizzes.blocked', { pin: pinSpaced(blocked.pin) })}</p>
        <a class="btn-primary btn-caps shrink-0" href={blocked.url} target="_blank" rel="noopener" onclick={() => (blocked = null)}>
          {tr('admin.quizzes.openHost')}
        </a>
      </div>
    {:else if notice}
      <div
        class={cn(
          'flex shrink-0 flex-wrap items-center gap-3 border-b px-5 py-2.5',
          notice.tone === 'positive' && 'border-positive/40 bg-positive/5',
          notice.tone === 'warning' && 'border-warning/40 bg-warning/5',
          notice.tone === 'danger' && 'border-danger/40 bg-danger/5',
        )}
        role={notice.tone === 'positive' ? 'status' : 'alert'}
      >
        <p class="min-w-0 flex-1 text-ui text-ink">{notice.text}</p>
        <button type="button" class="admin-icon-btn" aria-label={tr('admin.quizzes.editor.dismiss')} onclick={() => (notice = null)}>
          <Icon name="x" size={14} />
        </button>
      </div>
    {/if}

    {#if offered}
      <div class="flex shrink-0 flex-wrap items-center gap-3 border-b border-warning/40 bg-warning/5 px-5 py-3" role="alert">
        <p class="min-w-0 flex-1 text-ui text-ink">
          <span class="font-semibold">{tr('admin.quizzes.stash.title', { time: clockOf(offered.at) })}</span>
          {tr('admin.quizzes.stash.body')}
        </p>
        <button type="button" class="btn-primary btn-caps shrink-0" onclick={restoreOffered}>{tr('admin.quizzes.stash.restore')}</button>
        <button type="button" class="btn-outline shrink-0" onclick={dropOffered}>{tr('admin.quizzes.stash.drop')}</button>
      </div>
    {/if}

    {#if missing}
      <div class="px-5">
        <EmptyState title={tr('admin.quizzes.editor.missing')} hint={tr('admin.quizzes.editor.missingHint')}>
          <button type="button" class="btn-primary" onclick={() => navigate(QUIZZES_PATH)}>{tr('admin.quizzes.editor.toList')}</button>
        </EmptyState>
      </div>
    {:else if loadError}
      <div class="flex flex-wrap items-center gap-3 px-5 py-6" role="alert">
        <p class="min-w-0 flex-1 text-ui text-danger">{loadError}</p>
        <button type="button" class="btn-outline shrink-0" onclick={() => void load()}>{tr('admin.try.again')}</button>
      </div>
    {:else if !draft}
      <p class="px-5 py-8 text-ui text-muted" role="status">{tr('admin.quizzes.editor.loading')}</p>
    {:else}
      <div class="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)_340px]">
        <!-- Left: the questions. -->
        <aside class="border-line bg-surface max-lg:border-b lg:min-h-0 lg:overflow-y-auto lg:border-r" aria-label={tr('admin.quizzes.list.head')}>
          <QuestionList
            questions={draft.questions}
            selected={selectedId}
            {problems}
            onselect={(one) => {
              selectedId = one
              removed = null
            }}
            onmove={moveQuestion}
            onadd={addQuestion}
          />
        </aside>

        <!-- Middle: the open question. -->
        <main class="min-w-0 px-8 py-6 max-[640px]:px-4 lg:min-h-0 lg:overflow-y-auto">
          {#if removed}
            <div class="mb-5 flex flex-wrap items-center gap-3 border border-line bg-surface px-4 py-2.5" role="status">
              <p class="min-w-0 flex-1 text-ui text-ink">{tr('admin.quizzes.editor.removed', { n: questionNumber(removed.index) })}</p>
              <button type="button" class="admin-link font-semibold" onclick={restoreQuestion}>{tr('admin.quizzes.editor.restore')}</button>
            </div>
          {/if}

          {#if !current}
            <EmptyState title={tr('admin.quizzes.editor.noQuestions')} hint={tr('admin.quizzes.editor.noQuestionsHint')}>
              <button type="button" class="btn-primary" onclick={addQuestion}>{tr('admin.quizzes.list.add')}</button>
            </EmptyState>
          {:else}
            <div class="mx-auto flex max-w-[760px] flex-col gap-6">
              <div class="flex flex-wrap items-baseline justify-between gap-3">
                <h1 class="admin-label text-ink">
                  {tr('admin.quizzes.editor.questionOf', { n: questionNumber(index), total: draft.questions.length })}
                </h1>
                <div class="flex items-center gap-4">
                  <button
                    type="button"
                    class="admin-link"
                    disabled={draft.questions.length >= QUIZ_LIMITS.questions}
                    onclick={duplicateQuestion}
                  >
                    {tr('admin.quizzes.editor.duplicate')}
                  </button>
                  <button type="button" class="admin-link text-danger" onclick={removeQuestion}>
                    {tr('admin.quizzes.editor.remove')}
                  </button>
                </div>
              </div>

              <!-- The kind. -->
              <div class="flex flex-wrap border border-line" role="radiogroup" aria-label={tr('admin.quizzes.editor.kind')}>
                {#each KIND_ORDER as kind (kind)}
                  {@const on = current.kind === kind}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={on}
                    class={cn(
                      'min-h-10 flex-[1_1_auto] border-l border-line px-3 text-2xs first:border-l-0 transition-colors duration-quick',
                      on ? 'bg-ink font-bold text-canvas' : 'bg-canvas text-ink hover:bg-raised',
                    )}
                    onclick={() => setKind(kind)}
                  >
                    {kindWords(kind)}
                  </button>
                {/each}
              </div>

              {#if currentProblems.length > 0}
                <div class="flex items-start gap-2.5 border border-warning/40 bg-warning/5 px-4 py-3">
                  <Icon name="alert" size={15} class="mt-0.5 shrink-0 text-warning" />
                  <div class="flex min-w-0 flex-col gap-0.5">
                    <p class="text-ui font-semibold text-ink">{tr('admin.quizzes.editor.notReady')}</p>
                    <ul class="text-micro text-muted">
                      {#each currentProblems as problem (problem)}
                        <li>{problemWords(problem)}</li>
                      {/each}
                    </ul>
                  </div>
                </div>
              {/if}

              <!-- The prompt. -->
              <div class="flex flex-col gap-2">
                <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <label class="admin-label text-ink" for="quiz-prompt">{tr('admin.quizzes.editor.prompt')}</label>
                  <span class="text-micro text-muted">{tr('admin.quizzes.editor.promptHint')}</span>
                </div>
                <textarea
                  id="quiz-prompt"
                  bind:this={promptField}
                  class="field min-h-[96px] resize-y text-title font-semibold"
                  rows="3"
                  maxlength={QUIZ_LIMITS.prompt}
                  placeholder={tr('admin.quizzes.editor.promptPlaceholder')}
                  bind:value={draft.questions[index].prompt}
                ></textarea>
                <div class="flex items-start justify-between gap-3">
                  {#if /[$`]/.test(current.prompt)}
                    <p class="min-w-0 flex-1 text-ui text-ink">
                      <span class="admin-label mr-2">{tr('admin.quizzes.editor.looks')}</span>
                      <QuizText text={current.prompt} />
                    </p>
                  {:else}
                    <span class="flex-1"></span>
                  {/if}
                  <span class="shrink-0 font-mono text-micro text-faint">{current.prompt.length} / {QUIZ_LIMITS.prompt}</span>
                </div>
              </div>

              <!-- The visualization. -->
              <div class="flex flex-col gap-2">
                <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h2 class="admin-label text-ink">{tr('admin.quizzes.editor.media')}</h2>
                  <span class="text-micro text-muted">{tr('admin.quizzes.editor.mediaHint')}</span>
                </div>
                {#if current.media}
                  {@const media = current.media}
                  <div class="flex flex-wrap items-stretch gap-4 border border-line p-3">
                    <div class="w-[280px] max-w-full shrink-0 bg-canvas p-3 text-ink" style={NIGHT_PALETTE}>
                      <QuizMediaView {media} {mediaUrl} surface="editor" chartLabel={chartLabel(media)} />
                    </div>
                    <div class="flex min-w-0 flex-[1_1_200px] flex-col gap-1">
                      <p class="text-ui font-semibold text-ink">{mediaTitle(media)}</p>
                      <p class="line-clamp-2 break-words font-mono text-micro text-muted">{mediaNote(media)}</p>
                      {#if media.kind === 'chart'}
                        <p class="text-micro text-muted">
                          {media.chart.phones ? tr('admin.quizzes.sheet.phonesOn') : tr('admin.quizzes.sheet.phonesOff')}
                        </p>
                      {/if}
                      <div class="mt-auto flex flex-wrap gap-4 pt-2">
                        <button type="button" class="admin-link font-semibold" onclick={() => openSheet(media.kind)}>
                          {tr('admin.quizzes.editor.mediaEdit')}
                        </button>
                        <button
                          type="button"
                          class="admin-link text-danger"
                          onclick={() => {
                            if (current) current.media = null
                          }}
                        >
                          {tr('admin.quizzes.editor.mediaRemove')}
                        </button>
                      </div>
                    </div>
                  </div>
                {:else}
                  <div class="flex flex-wrap gap-2">
                    {#each ADD_MEDIA as one (one.kind)}
                      <button
                        type="button"
                        class="btn flex-[1_1_120px] gap-2 border border-dashed border-faint text-ink hover:bg-raised"
                        onclick={() => openSheet(one.kind)}
                      >
                        <Icon name={one.icon} size={14} class="text-muted" />
                        {tr(`admin.quizzes.media.${one.kind}`)}
                      </button>
                    {/each}
                  </div>
                {/if}
              </div>

              <!-- The answer. -->
              {#key `${loads}:${current.id}:${current.kind}`}
                <AnswerEditor bind:question={draft.questions[index]} />
              {/key}

              <!-- The explanation. -->
              <div class="flex flex-col gap-2">
                <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <label class="admin-label text-ink" for="quiz-explanation">{tr('admin.quizzes.editor.explanation')}</label>
                  <span class="text-micro text-muted">{tr('admin.quizzes.editor.explanationHint')}</span>
                </div>
                <textarea
                  id="quiz-explanation"
                  class="field min-h-[72px] resize-y"
                  rows="2"
                  maxlength={QUIZ_LIMITS.explanation}
                  placeholder={tr('admin.quizzes.editor.explanationPlaceholder')}
                  bind:value={draft.questions[index].explanation}
                ></textarea>
              </div>
            </div>
          {/if}
        </main>

        <!-- Right: the question's time and points, the quiz's settings, the projector. -->
        <aside
          class="flex flex-col gap-7 border-line bg-surface px-6 py-6 max-lg:border-t lg:min-h-0 lg:overflow-y-auto lg:border-l"
          aria-label={tr('admin.quizzes.settings.head')}
        >
          {#if current}
            {#key `${loads}:${current.id}`}
              <QuestionSettings bind:question={draft.questions[index]} />
            {/key}
          {/if}

          <div class="flex flex-col gap-4 border-t border-line pt-6">
            <h2 class="admin-label text-ink">{tr('admin.quizzes.settings.quiz')}</h2>
            <label class="flex flex-col gap-1.5">
              <span class="text-micro text-muted">{tr('admin.quizzes.settings.description')}</span>
              <textarea
                class="field min-h-[64px] resize-y text-2xs"
                rows="2"
                maxlength={QUIZ_LIMITS.description}
                placeholder={tr('admin.quizzes.settings.descriptionPlaceholder')}
                bind:value={draft.description}
              ></textarea>
            </label>
            <label class="flex cursor-pointer items-start gap-2.5">
              <span class="pt-0.5"><Check bind:checked={draft.settings.shuffle} /></span>
              <span class="flex flex-col gap-0.5">
                <span class="text-ui font-semibold text-ink">{tr('admin.quizzes.settings.shuffle')}</span>
                <span class="text-micro text-muted">{tr('admin.quizzes.settings.shuffleHint')}</span>
              </span>
            </label>
            <div class="flex flex-col gap-2">
              <span class="text-micro text-muted">{tr('admin.quizzes.settings.board')}</span>
              <Choice
                options={[
                  { value: 'every', label: tr('admin.quizzes.settings.boardEvery') },
                  { value: 'end', label: tr('admin.quizzes.settings.boardEnd') },
                ]}
                value={draft.settings.board}
                onchange={(value) => {
                  if (draft) draft.settings.board = value === 'end' ? 'end' : 'every'
                }}
              />
            </div>
          </div>

          {#if current}
            <div class="flex flex-col gap-2 border-t border-line pt-6">
              <div class="flex items-baseline justify-between gap-3">
                <h2 class="admin-label text-ink">{tr('admin.quizzes.settings.projector')}</h2>
                <button type="button" class="admin-link text-micro" onclick={() => (previewing = true)}>
                  {tr('admin.quizzes.editor.previewOpen')}
                </button>
              </div>
              <ProjectorSlide
                question={current}
                {index}
                total={draft.questions.length}
                title={draft.title}
                {mediaUrl}
                decorative
                class="border border-line"
              />
              {#if notReady > 0}
                <p class="text-micro text-warning">{tr('admin.quizzes.editor.notReadyCount', { count: notReady })}</p>
              {/if}
            </div>
          {/if}
        </aside>
      </div>
    {/if}
  </div>
</div>

{#if sheet && draft}
  {@const target = draft.questions.findIndex((one) => one.id === sheet?.questionId)}
  {#if target >= 0}
    <MediaSheet
      number={target + 1}
      media={draft.questions[target].media}
      start={sheet.start}
      {mediaUrl}
      {upload}
      onapply={applyMedia}
      oncancel={() => (sheet = null)}
    />
  {/if}
{/if}

{#if previewing && draft && draft.questions.length > 0}
  <PreviewDialog
    questions={draft.questions}
    start={Math.max(0, index)}
    title={draft.title}
    {mediaUrl}
    onclose={(at) => {
      previewing = false
      if (draft?.questions[at]) selectedId = draft.questions[at].id
    }}
  />
{/if}
