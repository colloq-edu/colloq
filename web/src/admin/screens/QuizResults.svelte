<!--
  The results of one run (Paper «22 · Квизы», R1): what the teacher reads
  after the lecture — how many played, how well, which question the hall
  stumbled on and what it answered there, and who answered what.

  The four tiles first, then the questions by difficulty in their own order
  (the easiest green, the hardest red, so the eye finds both without reading
  the numbers), then the players. A question opens its distribution — the
  options and how many chose each, or the most frequent answers to a number
  or a text question — which is the thing to go through with the class next
  time. The files are plain links: the browser saves them.
-->
<script lang="ts">
  // The quiz screens' utilities live in their own sheet, not in every room's (tailwind.config.js · quizSources).
  import '@/quizzes.css'
  import { formatNumber, tr } from '@shared/i18n'
  import { onMount } from 'svelte'
  import { pinSpaced } from '@shared/quizzes'
  import type { QuizRunResults } from '@shared/quizzes-api'
  import AdminPage from '@/admin/ui/AdminPage.svelte'
  import EmptyState from '@/admin/ui/EmptyState.svelte'
  import Badge from '@/admin/screens/competitions/Badge.svelte'
  import RowsSkeleton from '@/components/ui/RowsSkeleton.svelte'
  import Icon from '@/components/ui/Icon.svelte'
  import QuizText from '@/components/quizzes/QuizText.svelte'
  import { adminAuth } from '@/admin/auth.svelte'
  import { AdminApiError } from '@/lib/adminApi'
  import { cn } from '@/lib/utils'
  import {
    QUIZZES_PATH,
    cellLook,
    difficultyBars,
    hostPath,
    kindWords,
    percent,
    plainText,
    questionNumber,
    quizPath,
    quizzesApi,
    rightPerPlayer,
    runIsLive,
    runWhen,
    secondsWords,
  } from '@/admin/quizzes'

  interface Props {
    quizId: string
    runId: string
    navigate: (path: string) => void
  }

  let { quizId, runId, navigate }: Props = $props()

  let results = $state<QuizRunResults | null>(null)
  let loading = $state(true)
  let error = $state<string | null>(null)
  let missing = $state(false)

  async function load(quiet = false): Promise<void> {
    if (!quiet) loading = true
    try {
      results = await quizzesApi.results(runId)
      error = null
      missing = false
    } catch (cause) {
      if (cause instanceof AdminApiError && cause.status === 401) void adminAuth.refresh('revoked')
      if (cause instanceof AdminApiError && cause.status === 404) missing = true
      else if (!quiet || results === null) error = cause instanceof AdminApiError ? cause.message : tr('admin.quizzes.requestFailed')
    } finally {
      loading = false
    }
  }

  const live = $derived(results ? runIsLive(results.run) : false)
  const bars = $derived(results ? difficultyBars(results.questions) : [])
  const perPlayer = $derived(results ? rightPerPlayer(results.players, results.questions) : null)

  /* The question whose distribution is open; the hardest one to begin with. */
  let chosen = $state<string | null>(null)
  const opened = $derived.by(() => {
    if (!results) return null
    const id = chosen ?? bars.find((bar) => bar.tone === 'hardest')?.id ?? results.questions[0]?.id
    return results.questions.find((question) => question.id === id) ?? null
  })
  const openedMax = $derived(opened ? Math.max(1, ...opened.rows.map((row) => row.count)) : 1)

  /* The players: the first ten, then all of them on request. */
  const FIRST = 10
  let everyone = $state(false)
  const shownPlayers = $derived(results ? (everyone ? results.players : results.players.slice(0, FIRST)) : [])

  onMount(() => {
    void load()
    // A run still being played fills in by itself while the page is in front.
    const poll = window.setInterval(() => {
      if (live && document.visibilityState === 'visible') void load(true)
    }, 10_000)
    return () => window.clearInterval(poll)
  })

  const TONE: Record<string, string> = {
    right: 'text-positive',
    wrong: 'text-danger',
    none: 'text-faint',
    poll: 'text-muted',
  }
</script>

{#snippet tile(label: string, value: string, note: string)}
  <div class="flex flex-col gap-1 bg-canvas px-5 py-4">
    <span class="admin-label">{label}</span>
    <span class="font-mono text-head font-bold text-ink">{value}</span>
    <span class="text-micro text-muted">{note}</span>
  </div>
{/snippet}

<AdminPage title={results?.run.title || tr('admin.quizzes.results.title')}>
  {#snippet eyebrow()}
    <nav class="flex flex-wrap items-center gap-1.5 text-micro text-muted" aria-label={tr('admin.quizzes.results.path')}>
      <a
        class="admin-link"
        href={QUIZZES_PATH}
        onclick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
          event.preventDefault()
          navigate(QUIZZES_PATH)
        }}
      >
        {tr('admin.quizzes.title')}
      </a>
      <span aria-hidden="true">/</span>
      <a
        class="admin-link"
        href={quizPath(quizId)}
        onclick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
          event.preventDefault()
          navigate(quizPath(quizId))
        }}
      >
        {tr('admin.quizzes.results.toQuiz')}
      </a>
    </nav>
  {/snippet}
  {#snippet lede()}
    {#if results}
      <p class="admin-meta mt-1">
        {runWhen(results.run)}{#if results.run.pin}
          · {tr('admin.quizzes.pin')} <span class="font-mono text-ink">{pinSpaced(results.run.pin)}</span>{/if}
      </p>
    {/if}
  {/snippet}
  {#snippet beside()}
    {#if live}
      <Badge word={tr('admin.quizzes.liveBadge')} tone="accent" form="outline" />
    {/if}
  {/snippet}
  {#snippet actions()}
    {#if results}
      <a class="btn-outline btn-caps gap-2 px-3.5" href={quizzesApi.csvUrl(runId)} download>
        <Icon name="download" size={14} />
        {tr('admin.quizzes.results.csv')}
      </a>
      <a class="btn-outline btn-caps gap-2 px-3.5" href={quizzesApi.xlsxUrl(runId)} download>
        <Icon name="download" size={14} />
        {tr('admin.quizzes.results.xlsx')}
      </a>
    {/if}
  {/snippet}

  {#if loading && !results}
    <RowsSkeleton label={tr('admin.quizzes.results.loading')} />
  {:else if missing}
    <EmptyState title={tr('admin.quizzes.results.missing')} hint={tr('admin.quizzes.results.missingHint')}>
      <button type="button" class="btn-primary" onclick={() => navigate(quizPath(quizId))}>{tr('admin.quizzes.results.toQuiz')}</button>
    </EmptyState>
  {:else if error && !results}
    <div class="flex flex-wrap items-center gap-3 py-4" role="alert">
      <p class="min-w-0 flex-1 text-ui text-danger">{error}</p>
      <button type="button" class="btn-outline shrink-0" onclick={() => void load()}>{tr('admin.try.again')}</button>
    </div>
  {:else if results}
    {#if live}
      <div class="mt-5 flex flex-wrap items-center gap-3 bg-brand px-5 py-3.5 text-white" role="status">
        <span class="size-2 shrink-0 bg-accent" aria-hidden="true"></span>
        <p class="min-w-0 flex-1 text-ui">{tr('admin.quizzes.results.liveNote')}</p>
        <a class="btn btn-caps shrink-0 bg-white px-4 text-brand hover:bg-white/90" href={hostPath(runId)} target="_blank" rel="noopener">
          {tr('admin.quizzes.openHost')}
        </a>
      </div>
    {/if}

    <!-- The tiles: one pixel of the rule between them, from the grid's own gaps. -->
    <div class="mt-6 grid grid-cols-4 gap-px border border-line bg-line max-[900px]:grid-cols-2">
      {@render tile(
        tr('admin.quizzes.results.players'),
        formatNumber(results.players.length),
        results.players.some((one) => one.removed)
          ? tr('admin.quizzes.results.playersRemoved', { count: results.players.filter((one) => one.removed).length })
          : tr('admin.quizzes.results.playersNote'),
      )}
      {@render tile(tr('admin.quizzes.results.accuracy'), percent(results.run.accuracy), perPlayer ?? '—')}
      {@render tile(tr('admin.quizzes.results.median'), secondsWords(results.medianMs), tr('admin.quizzes.results.medianNote'))}
      {@render tile(
        tr('admin.quizzes.results.finished'),
        formatNumber(results.finished),
        tr('admin.quizzes.results.finishedOf', { count: results.players.length }),
      )}
    </div>

    {#if results.questions.length > 0}
      <!-- The questions by difficulty. -->
      <section class="mt-8 flex flex-col gap-3" aria-labelledby="quiz-difficulty-head">
        <div class="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="quiz-difficulty-head" class="admin-label text-ink">{tr('admin.quizzes.results.difficulty')}</h2>
          <span class="text-micro text-muted">{tr('admin.quizzes.results.difficultyHint')}</span>
        </div>
        <div class="flex items-end gap-1.5 overflow-x-auto pb-1" role="list">
          {#each bars as bar (bar.id)}
            {@const on = opened?.id === bar.id}
            <div class="flex min-w-[36px] flex-1 flex-col items-center gap-1.5" role="listitem">
              <span
                class={cn(
                  'h-4 whitespace-nowrap text-micro font-semibold',
                  bar.tone === 'easiest' ? 'text-positive' : bar.tone === 'hardest' ? 'text-danger' : 'text-transparent',
                )}
              >
                {bar.tone === 'easiest' ? tr('admin.quizzes.results.easiest') : bar.tone === 'hardest' ? tr('admin.quizzes.results.hardest') : ''}
              </span>
              <button
                type="button"
                class={cn(
                  'relative flex h-[120px] w-full items-end bg-surface transition-[box-shadow] duration-quick',
                  on && 'shadow-[0_0_0_2px_rgb(var(--ink))]',
                )}
                aria-pressed={on}
                aria-label={tr('admin.quizzes.results.barLabel', {
                  n: bar.index + 1,
                  share: bar.share === null ? tr('admin.quizzes.results.pollShare') : percent(bar.share),
                })}
                onclick={() => (chosen = bar.id)}
              >
                <span
                  class={cn(
                    'block w-full',
                    bar.tone === 'easiest' && 'bg-positive',
                    bar.tone === 'hardest' && 'bg-danger',
                    bar.tone === 'plain' && 'bg-brand/70 dark:bg-accent/70',
                    bar.tone === 'poll' && 'bg-line',
                  )}
                  style:height="{bar.share === null ? 100 : Math.max(2, Math.round(bar.share * 100))}%"
                ></span>
              </button>
              <span class={cn('font-mono text-micro', on ? 'font-bold text-ink' : 'text-muted')}>{questionNumber(bar.index)}</span>
              <span class="font-mono text-micro text-muted">{bar.share === null ? '—' : percent(bar.share)}</span>
            </div>
          {/each}
        </div>
      </section>

      {#if opened}
        <!-- The distribution of the open question. -->
        <section class="mt-5 border border-line px-5 py-4" aria-labelledby="quiz-distribution-head">
          <div class="flex flex-wrap items-baseline justify-between gap-3">
            <h3 id="quiz-distribution-head" class="admin-label text-ink">
              {tr('admin.quizzes.results.questionHead', { n: questionNumber(opened.index), kind: kindWords(opened.kind) })}
            </h3>
            <span class="font-mono text-micro text-muted">
              {tr('admin.quizzes.results.answered', { count: opened.answered })} · {secondsWords(opened.averageMs)}
            </span>
          </div>
          <p class="mt-2 text-title font-semibold text-ink"><QuizText text={opened.prompt} /></p>
          {#if opened.rows.length === 0}
            <p class="mt-3 text-micro text-muted">{tr('admin.quizzes.results.noAnswers')}</p>
          {:else}
            <ul class="mt-4 flex flex-col gap-2">
              {#each opened.rows as row, position (position)}
                <li class="flex items-center gap-3">
                  <span
                    class={cn(
                      'flex size-7 shrink-0 items-center justify-center font-mono text-micro font-bold',
                      row.correct ? 'bg-positive text-white dark:text-canvas' : 'bg-surface text-ink',
                    )}
                  >
                    {row.label || '·'}
                  </span>
                  <span class="w-[38%] min-w-0 truncate text-ui text-ink" title={plainText(row.text)}>
                    <QuizText text={row.text} />
                  </span>
                  <span class="relative h-5 min-w-0 flex-1 bg-surface" aria-hidden="true">
                    <span
                      class={cn('absolute inset-y-0 left-0', row.correct ? 'bg-positive' : row.correct === false ? 'bg-faint/60' : 'bg-brand/60 dark:bg-accent/60')}
                      style:width="{Math.round((row.count / openedMax) * 100)}%"
                    ></span>
                  </span>
                  <span class="w-12 shrink-0 text-right font-mono text-ui text-ink">{formatNumber(row.count)}</span>
                </li>
              {/each}
            </ul>
          {/if}
        </section>
      {/if}
    {/if}

    <!-- The players. -->
    <section class="mt-8 flex flex-col gap-3 pb-8" aria-labelledby="quiz-players-head">
      <div class="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="quiz-players-head" class="admin-label text-ink">{tr('admin.quizzes.results.playersHead')}</h2>
        <span class="text-micro text-muted">{tr('admin.quizzes.results.cellsHint')}</span>
      </div>
      {#if results.players.length === 0}
        <p class="py-4 text-ui text-muted">{tr('admin.quizzes.results.nobody')}</p>
      {:else}
        <div class="overflow-x-auto border border-line">
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="border-b border-ink">
                <th scope="col" class="admin-label w-14 px-3 py-2.5">{tr('admin.quizzes.results.col.place')}</th>
                <th scope="col" class="admin-label min-w-[160px] px-3 py-2.5">{tr('admin.quizzes.results.col.name')}</th>
                <th scope="col" class="admin-label px-3 py-2.5 text-right">{tr('admin.quizzes.results.col.score')}</th>
                <th scope="col" class="admin-label px-3 py-2.5 text-right">{tr('admin.quizzes.results.col.right')}</th>
                <th scope="col" class="admin-label px-3 py-2.5 text-right">{tr('admin.quizzes.results.col.time')}</th>
                {#each results.questions as question (question.id)}
                  <th scope="col" class="w-9 px-1 py-2.5 text-center">
                    <button
                      type="button"
                      class={cn('font-mono text-micro', opened?.id === question.id ? 'font-bold text-ink' : 'text-muted hover:text-ink')}
                      aria-label={tr('admin.quizzes.results.openQuestion', { n: question.index + 1 })}
                      onclick={() => (chosen = question.id)}
                    >
                      {question.index + 1}
                    </button>
                  </th>
                {/each}
              </tr>
            </thead>
            <tbody>
              {#each shownPlayers as player (player.playerId)}
                <tr class={cn('border-b border-line last:border-b-0', player.removed && 'opacity-60')}>
                  <td class="px-3 py-2 font-mono text-ui text-ink">{player.place}</td>
                  <td class="px-3 py-2 text-ui text-ink">
                    <span class="font-semibold">{player.name}</span>
                    {#if player.removed}
                      <span class="ml-1.5 text-micro text-muted">{tr('admin.quizzes.results.removed')}</span>
                    {/if}
                  </td>
                  <td class="px-3 py-2 text-right font-mono text-ui font-bold text-ink">{formatNumber(player.score)}</td>
                  <td class="px-3 py-2 text-right font-mono text-ui text-ink">{player.right}/{results.questions.filter((one) => one.kind !== 'poll').length}</td>
                  <td class="px-3 py-2 text-right font-mono text-micro text-muted">{secondsWords(player.averageMs)}</td>
                  {#each player.cells as cell, at (at)}
                    {@const look = cellLook(cell)}
                    <td class={cn('px-1 py-2 text-center font-mono text-ui font-bold', TONE[look.tone])}>
                      <span aria-hidden="true">{look.mark}</span>
                      <span class="sr-only">{tr(`admin.quizzes.results.cell.${look.tone}`, { n: at + 1 })}</span>
                    </td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        {#if !everyone && results.players.length > FIRST}
          <button type="button" class="btn-outline self-start" onclick={() => (everyone = true)}>
            {tr('admin.quizzes.results.showAll', { count: results.players.length })}
          </button>
        {/if}
      {/if}
    </section>
  {/if}
</AdminPage>
