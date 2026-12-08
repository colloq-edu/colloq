<!--
  Quizzes: the list (Paper «22 · Квизы», Q1).

  What a teacher comes here for a minute before a lecture: which quiz is
  ready to put on the projector, which is still a draft and why, and — if a
  run is already going in some hall — its PIN and the way back to its
  projector page. The live runs head the page as a strip of their own (a
  live run is a thing happening, not a property of a row); the quizzes
  follow in two groups, ГОТОВЫЕ and ЧЕРНОВИКИ.

  «Запустить» starts a run and opens its projector page in a new tab; a quiz
  the server will not start yet opens in the editor on its first bad
  question. A quiz itself opens in the editor (Q2), which has a page of its
  own, without the rail.
-->
<script lang="ts">
  // The quiz screens' utilities live in their own sheet, not in every room's (tailwind.config.js · quizSources).
  import '@/quizzes.css'
  import { formatNumber, tr } from '@shared/i18n'
  import { onMount } from 'svelte'
  import { pinSpaced } from '@shared/quizzes'
  import type { QuizList, QuizListRow } from '@shared/quizzes-api'
  import AdminPage from '@/admin/ui/AdminPage.svelte'
  import EmptyState from '@/admin/ui/EmptyState.svelte'
  import SearchField from '@/admin/ui/SearchField.svelte'
  import Badge from '@/admin/screens/competitions/Badge.svelte'
  import ConfirmDialog from '@/admin/screens/contests/ConfirmDialog.svelte'
  import RowsSkeleton from '@/components/ui/RowsSkeleton.svelte'
  import Icon from '@/components/ui/Icon.svelte'
  import { navCounts } from '@/admin/AdminShell.svelte'
  import { adminAuth } from '@/admin/auth.svelte'
  import { AdminApiError } from '@/lib/adminApi'
  import { cn } from '@/lib/utils'
  import {
    clockOf,
    draftNote,
    editedWords,
    groupQuizzes,
    hostPath,
    isDraft,
    launchRun,
    liveByQuiz,
    liveProgress,
    momentWords,
    percent,
    quizMeta,
    quizPath,
    quizzesApi,
    type LaunchOutcome,
  } from '@/admin/quizzes'

  interface Props {
    navigate: (path: string) => void
  }

  let { navigate }: Props = $props()

  let list = $state<QuizList | null>(null)
  let loading = $state(true)
  let errorText = $state<(() => string) | null>(null)
  const error = $derived(errorText?.() ?? null)
  let busy = $state<string | null>(null)
  let query = $state('')
  let openMenu = $state<string | null>(null)
  let now = $state(Date.now())
  /** A run whose projector tab the browser kept shut: its address, offered as a link. */
  let blocked = $state<Extract<LaunchOutcome, { kind: 'blocked' }> | null>(null)

  const explain = (cause: unknown): string =>
    cause instanceof AdminApiError ? cause.message : tr('admin.quizzes.requestFailed')

  function lost(cause: unknown): void {
    if (cause instanceof AdminApiError && cause.reason === 'unauthenticated') void adminAuth.refresh('revoked')
  }

  async function load(quiet = false): Promise<void> {
    if (!quiet) loading = true
    try {
      list = await quizzesApi.list()
      // The rail's number comes from here: the shell skips the tab whose list is open.
      navCounts.quizzes = list.quizzes.length
      errorText = null
    } catch (cause) {
      lost(cause)
      if (!quiet || list === null) errorText = () => explain(cause)
    } finally {
      loading = false
    }
  }

  const groups = $derived(groupQuizzes(list?.quizzes ?? [], query))
  const shownCount = $derived(groups.reduce((sum, group) => sum + group.rows.length, 0))
  const live = $derived(liveByQuiz(list?.live ?? []))

  /* ------------------------------------------------------------- creating */

  async function create(): Promise<void> {
    if (busy) return
    busy = 'new'
    errorText = null
    try {
      const made = await quizzesApi.create({ title: tr('admin.quizzes.untitled') })
      navCounts.quizzes = (navCounts.quizzes ?? 0) + 1
      navigate(quizPath(made.id))
    } catch (cause) {
      lost(cause)
      errorText = () => explain(cause)
    } finally {
      busy = null
    }
  }

  /* ------------------------------------------------------------ launching */

  async function launch(row: QuizListRow): Promise<void> {
    if (busy) return
    busy = row.quiz.id
    errorText = null
    blocked = null
    try {
      const outcome = await launchRun(row.quiz.id)
      if (outcome.kind === 'invalid') {
        navigate(quizPath(row.quiz.id, outcome.question ? { question: outcome.question } : { check: true }))
        return
      }
      if (outcome.kind === 'empty') {
        navigate(quizPath(row.quiz.id))
        return
      }
      if (outcome.kind === 'failed') {
        if (outcome.signedOut) void adminAuth.refresh('revoked')
        const said = outcome.message
        errorText = () => said
        return
      }
      if (outcome.kind === 'blocked') blocked = outcome
      await load(true)
    } finally {
      busy = null
    }
  }

  /* ------------------------------------------------- duplicating, deleting */

  async function duplicate(row: QuizListRow): Promise<void> {
    if (busy) return
    busy = row.quiz.id
    try {
      await quizzesApi.duplicate(row.quiz.id)
      await load(true)
    } catch (cause) {
      lost(cause)
      errorText = () => explain(cause)
    } finally {
      busy = null
    }
  }

  /** The server's rule (creator or owner), so the item is not offered to be refused. */
  function mayDelete(row: QuizListRow): boolean {
    return adminAuth.isOwner || (row.quiz.createdBy !== null && row.quiz.createdBy === adminAuth.me?.teacher.id)
  }

  let doomed = $state<QuizListRow | null>(null)
  let deleteError = $state<string | null>(null)

  async function destroy(): Promise<void> {
    const going = doomed
    if (!going || busy) return
    busy = going.quiz.id
    deleteError = null
    try {
      await quizzesApi.remove(going.quiz.id)
      doomed = null
      await load(true)
    } catch (cause) {
      lost(cause)
      deleteError = explain(cause)
    } finally {
      busy = null
    }
  }

  onMount(() => {
    void load()
    const clock = window.setInterval(() => (now = Date.now()), 30_000)
    /*
     * A live run moves on by itself — players join, questions pass. The list
     * is read again while one is on screen and the tab is in front, quietly:
     * a hiccup keeps the last numbers rather than an error over them.
     */
    const poll = window.setInterval(() => {
      if (document.visibilityState === 'visible' && (list?.live.length ?? 0) > 0) void load(true)
    }, 15_000)
    const close = () => (openMenu = null)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') openMenu = null
    }
    window.addEventListener('click', close)
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearInterval(clock)
      window.clearInterval(poll)
      window.removeEventListener('click', close)
      window.removeEventListener('keydown', onKey)
    }
  })

  const joinAddress = $derived(`${location.host}/q`)
</script>

<!-- A column caption that moves into the row once there are no columns. -->
{#snippet caption(label: string)}
  <span class="quiz-label admin-label mr-1.5 font-sans">{label}</span>
{/snippet}

<AdminPage title={tr('admin.quizzes.title')} subtitle={tr('admin.quizzes.lede')}>
  {#snippet actions()}
    <SearchField label={tr('admin.quizzes.search')} placeholder={tr('admin.quizzes.searchPlaceholder')} bind:value={query} />
    <button
      type="button"
      class="btn-primary btn-caps gap-2 px-4 max-[640px]:w-full"
      disabled={busy !== null}
      onclick={() => void create()}
    >
      <Icon name="plus" size={14} />
      {tr('admin.quizzes.new')}
    </button>
  {/snippet}

  {#if list && list.live.length > 0}
    <!-- ИДЁТ СЕЙЧАС: one navy strip per live run (Q1). -->
    <section class="flex flex-col gap-2.5 pt-5" aria-labelledby="quizzes-live-head">
      <h2 id="quizzes-live-head" class="flex items-center gap-2.5">
        <span class="size-2 shrink-0 bg-accent" aria-hidden="true"></span>
        <span class="admin-label text-brand dark:text-accent">{tr('admin.quizzes.liveHead')}</span>
      </h2>
      {#each list.live as run (run.runId)}
        {@const progress = liveProgress(run)}
        <div class="quiz-live flex flex-wrap items-center gap-x-8 gap-y-3 bg-brand py-4 pl-6 pr-5 text-white">
          <div class="flex min-w-0 flex-[1_1_240px] flex-col gap-1">
            <p class="truncate text-title font-bold">{run.title}</p>
            <p class="text-micro text-white/75">{tr('admin.quizzes.liveSince', { time: clockOf(run.startedAt) })}</p>
          </div>
          <div class="flex shrink-0 flex-col gap-0.5">
            <span class="admin-label text-white/60">{tr('admin.quizzes.pin')}</span>
            <span class="font-mono text-head font-bold tracking-caps">{pinSpaced(run.pin)}</span>
          </div>
          <div class="flex w-[84px] shrink-0 flex-col gap-0.5">
            <span class="admin-label text-white/60">{tr('admin.quizzes.inGame')}</span>
            <span class="font-mono text-head font-bold">{formatNumber(run.players)}</span>
          </div>
          <div class="flex w-[160px] shrink-0 flex-col gap-1.5">
            <div class="flex items-baseline justify-between gap-2">
              <span class="admin-label text-white/60">{tr('admin.quizzes.question')}</span>
              <span class="font-mono text-ui font-bold">{progress.label}</span>
            </div>
            <div class="h-1 bg-white/20" aria-hidden="true">
              <div class="h-1 bg-accent" style:width="{Math.round(progress.share * 100)}%"></div>
            </div>
          </div>
          <a
            class="btn btn-caps shrink-0 bg-white px-4 text-brand hover:bg-white/90 max-[640px]:w-full"
            href={hostPath(run.runId)}
            target="_blank"
            rel="noopener"
          >
            {tr('admin.quizzes.openHost')}
          </a>
        </div>
      {/each}
    </section>
  {/if}

  <div class="py-1">
    {#if error}
      <div class="flex flex-wrap items-center gap-3 py-4" role="alert">
        <p class="min-w-0 flex-1 text-ui text-danger">{error}</p>
        <button type="button" class="btn-outline shrink-0" onclick={() => void load()}>{tr('admin.try.again')}</button>
      </div>
    {/if}

    {#if blocked}
      <!-- The browser kept the projector tab shut: the address, to open by hand. -->
      <div class="mt-4 flex flex-wrap items-center gap-3 border border-warning/40 bg-warning/5 px-4 py-3" role="status">
        <p class="min-w-0 flex-1 text-ui text-ink">
          {tr('admin.quizzes.blocked', { pin: pinSpaced(blocked.pin) })}
        </p>
        <a class="btn-primary btn-caps shrink-0" href={blocked.url} target="_blank" rel="noopener" onclick={() => (blocked = null)}>
          {tr('admin.quizzes.openHost')}
        </a>
      </div>
    {/if}

    {#if loading && !list}
      <RowsSkeleton label={tr('admin.quizzes.loading')} />
    {:else if list && shownCount === 0}
      {#if query.trim()}
        <EmptyState title={tr('admin.quizzes.noMatch', { query: query.trim() })} />
      {:else}
        <EmptyState title={tr('admin.quizzes.none')} hint={tr('admin.quizzes.noneHint')}>
          <button type="button" class="btn-primary" disabled={busy !== null} onclick={() => void create()}>
            {tr('admin.quizzes.new')}
          </button>
        </EmptyState>
      {/if}
    {:else if list}
      <div class="quiz-rows pt-2">
        <div class="quiz-head admin-list-head">
          <span class="admin-label min-w-0 flex-1">{tr('admin.quizzes.col.quiz')}</span>
          <span class="quiz-cell admin-label w-[84px] shrink-0 text-right">{tr('admin.quizzes.col.questions')}</span>
          <span class="quiz-cell admin-label w-[84px] shrink-0 text-right">{tr('admin.quizzes.col.runs')}</span>
          <span class="quiz-cell admin-label w-[170px] shrink-0">{tr('admin.quizzes.col.lastRun')}</span>
          <span class="quiz-cell admin-label w-[130px] shrink-0 text-right">{tr('admin.quizzes.col.accuracy')}</span>
          <span class="w-[176px] shrink-0" aria-hidden="true"></span>
        </div>

        {#each groups as group (group.key)}
          <div class="quiz-group">
            <span class="admin-label text-ink">{tr(`admin.quizzes.group.${group.key}`)}</span>
            <span class="font-mono text-micro text-muted">{group.rows.length}</span>
          </div>
          {#each group.rows as row (row.quiz.id)}
            {@const q = row.quiz}
            {@const draft = isDraft(row)}
            {@const playing = live.get(q.id) ?? null}
            <div class="quiz-row admin-list-row">
              <button
                type="button"
                class="quiz-name min-w-0 flex-1 text-left"
                onclick={() => navigate(quizPath(q.id))}
              >
                <p class="admin-row-title truncate">{q.title || tr('admin.quizzes.untitled')}</p>
                <p class={cn('admin-meta mt-1 truncate', draft && 'text-warning')}>
                  {draft ? draftNote(row) : quizMeta(row)}
                </p>
              </button>

              <span class="quiz-cell admin-num w-[84px] shrink-0 text-right">
                {@render caption(tr('admin.quizzes.col.questions'))}{formatNumber(row.questions)}
              </span>
              <span class={cn('quiz-cell admin-num w-[84px] shrink-0 text-right', row.runs === 0 && 'text-faint')}>
                {@render caption(tr('admin.quizzes.col.runs'))}{row.runs > 0 ? formatNumber(row.runs) : '—'}
              </span>
              <div class="quiz-cell w-[170px] shrink-0">
                {#if playing}
                  <p class="text-2xs text-ink">{momentWords(playing.startedAt, now)}</p>
                  <p class="mt-0.5 text-micro text-accent-text">
                    {tr('admin.quizzes.playingNow', { count: playing.players })}
                  </p>
                {:else if row.lastRunAt !== null}
                  <p class="text-2xs text-ink">{momentWords(row.lastRunAt, now)}</p>
                {:else}
                  <p class="text-2xs text-faint">{tr('admin.quizzes.neverRun')}</p>
                  <p class="mt-0.5 text-micro text-muted">{editedWords(q.updatedAt, now)}</p>
                {/if}
              </div>
              <div class="quiz-cell w-[130px] shrink-0 text-right">
                {#if row.accuracy !== null}
                  <p class="admin-num font-bold">{@render caption(tr('admin.quizzes.col.accuracy'))}{percent(row.accuracy)}</p>
                  <p class="mt-0.5 text-micro text-muted">
                    {playing ? tr('admin.quizzes.accuracyPast') : tr('admin.quizzes.accuracyAverage')}
                  </p>
                {:else}
                  <p class="admin-num text-faint">{@render caption(tr('admin.quizzes.col.accuracy'))}—</p>
                {/if}
              </div>

              <div class="flex w-[176px] shrink-0 items-center justify-end gap-2">
                {#if playing}
                  <Badge word={tr('admin.quizzes.liveBadge')} tone="accent" form="outline" />
                {:else if draft}
                  <button type="button" class="btn-outline btn-caps px-3" onclick={() => navigate(quizPath(q.id, { check: row.questions > 0 }))}>
                    {tr('admin.quizzes.open')}
                  </button>
                {:else}
                  <button
                    type="button"
                    class="btn-primary btn-caps px-3"
                    disabled={busy !== null}
                    aria-label={tr('admin.quizzes.launchNamed', { name: q.title })}
                    onclick={() => void launch(row)}
                  >
                    {busy === q.id ? tr('admin.quizzes.launching') : tr('admin.quizzes.launch')}
                  </button>
                {/if}
                <div class="relative">
                  <button
                    type="button"
                    class="admin-icon-btn"
                    aria-haspopup="menu"
                    aria-expanded={openMenu === q.id}
                    aria-label={tr('admin.quizzes.rowMenu', { name: q.title })}
                    onclick={(event) => {
                      event.stopPropagation()
                      openMenu = openMenu === q.id ? null : q.id
                    }}
                  >
                    <Icon name="more" size={15} />
                  </button>
                  {#if openMenu === q.id}
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <div
                      role="menu"
                      tabindex="-1"
                      class="row-menu admin-menu absolute right-0 top-full z-20 mt-1 w-[240px]"
                      onclick={(event) => event.stopPropagation()}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        class="admin-menu-item"
                        onclick={() => {
                          openMenu = null
                          navigate(quizPath(q.id))
                        }}
                      >
                        {tr('admin.quizzes.menu.open')}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        class="admin-menu-item"
                        disabled={busy !== null}
                        onclick={() => {
                          openMenu = null
                          void duplicate(row)
                        }}
                      >
                        {tr('admin.quizzes.menu.duplicate')}
                      </button>
                      {#if mayDelete(row)}
                        <div class="admin-menu-sep"></div>
                        <button
                          type="button"
                          role="menuitem"
                          class="admin-menu-item text-danger"
                          onclick={() => {
                            openMenu = null
                            doomed = row
                            deleteError = null
                          }}
                        >
                          {tr('admin.quizzes.menu.delete')}
                        </button>
                      {/if}
                    </div>
                  {/if}
                </div>
              </div>
            </div>
          {/each}
        {/each}
      </div>
    {/if}

    <p class="admin-meta py-5">
      {tr('admin.quizzes.footBefore')}
      <span class="font-mono text-ink">{joinAddress}</span>
      {tr('admin.quizzes.footAfter')}
    </p>
  </div>
</AdminPage>

{#if doomed}
  <ConfirmDialog
    title={tr('admin.quizzes.deleteHeading', { name: doomed.quiz.title })}
    body={doomed.runs > 0
      ? tr('admin.quizzes.deleteBody', { count: doomed.runs })
      : tr('admin.quizzes.deleteBodyEmpty')}
    confirm={tr('admin.quizzes.deleteConfirm')}
    danger
    busy={busy !== null}
    error={deleteError}
    onconfirm={() => void destroy()}
    oncancel={() => (doomed = null)}
  />
{/if}

<style>
  /*
   * The narrow table: the title on its own line, the rest under it, the
   * captions moved into the cells — the threshold is the list's own width,
   * not the window's, as on «Контесты».
   */
  .quiz-rows {
    container-type: inline-size;
  }

  /* A group's heading: a word and a count over an ink rule (Q1). */
  .quiz-group {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    padding: 1.375rem 0 0.625rem;
    border-bottom: 1px solid rgb(var(--ink));
  }

  .quiz-label {
    display: none;
  }

  @container (max-width: 860px) {
    .quiz-row {
      flex-wrap: wrap;
      align-items: flex-start;
      row-gap: 0.5rem;
    }

    .quiz-name {
      flex-basis: 100%;
    }

    .quiz-cell {
      width: auto;
      min-width: 0;
      text-align: left;
    }

    .quiz-head {
      display: none;
    }

    .quiz-label {
      display: inline;
    }
  }
</style>
