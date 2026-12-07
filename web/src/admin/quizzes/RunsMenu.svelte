<!--
  «Прошлые запуски» in the editor's top bar: the runs of this quiz, the
  newest first, each a link to its results (R1). Read when opened — the list
  is wanted once in a while, and a run started a minute ago from this very
  editor must be in it.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import type { QuizRunSummary } from '@shared/quizzes-api'
  import { onMount } from 'svelte'
  import Icon from '@/components/ui/Icon.svelte'
  import { AdminApiError } from '@/lib/adminApi'
  import { cn } from '@/lib/utils'
  import { momentWords, percent, quizzesApi, runIsLive, runPath } from '@/admin/quizzes'

  interface Props {
    quizId: string
    navigate: (path: string) => void
  }

  let { quizId, navigate }: Props = $props()

  let open = $state(false)
  let runs = $state<QuizRunSummary[] | null>(null)
  let error = $state<string | null>(null)
  let root: HTMLDivElement

  async function read(): Promise<void> {
    error = null
    try {
      runs = (await quizzesApi.runs(quizId)).runs
    } catch (cause) {
      error = cause instanceof AdminApiError ? cause.message : tr('admin.quizzes.requestFailed')
    }
  }

  function toggle(): void {
    open = !open
    if (open) void read()
  }

  onMount(() => {
    const away = (event: MouseEvent) => {
      if (open && !root.contains(event.target as Node)) open = false
    }
    const key = (event: KeyboardEvent) => {
      if (open && event.key === 'Escape') {
        open = false
        root.querySelector<HTMLButtonElement>('button')?.focus()
      }
    }
    window.addEventListener('click', away)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('click', away)
      window.removeEventListener('keydown', key)
    }
  })
</script>

<div class="relative" bind:this={root}>
  <button
    type="button"
    class="btn btn-caps gap-1.5 border border-white/30 bg-transparent px-3 text-white hover:bg-white/10"
    aria-haspopup="true"
    aria-expanded={open}
    onclick={toggle}
  >
    {tr('admin.quizzes.runs.button')}
    <Icon name="chevron-down" size={13} />
  </button>
  {#if open}
    <div class="admin-menu absolute right-0 top-full z-30 mt-1.5 w-[340px] max-w-[90vw] text-ink">
      <p class="admin-label px-3 pb-1.5 pt-2">{tr('admin.quizzes.runs.head')}</p>
      {#if error}
        <p class="px-3 py-2 text-micro text-danger" role="alert">{error}</p>
      {:else if runs === null}
        <p class="px-3 py-2 text-micro text-muted" role="status">{tr('admin.quizzes.runs.loading')}</p>
      {:else if runs.length === 0}
        <p class="px-3 py-2 text-micro text-muted">{tr('admin.quizzes.runs.none')}</p>
      {:else}
        <ul class="max-h-[360px] overflow-y-auto">
          {#each runs as run (run.runId)}
            {@const live = runIsLive(run)}
            <li>
              <a
                class="admin-menu-item flex items-baseline gap-3"
                href={runPath(quizId, run.runId)}
                onclick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
                  event.preventDefault()
                  open = false
                  navigate(runPath(quizId, run.runId))
                }}
              >
                <span class="min-w-0 flex-1 truncate">{momentWords(run.startedAt, Date.now())}</span>
                <span class={cn('shrink-0 font-mono text-micro', live ? 'text-accent-text' : 'text-muted')}>
                  {live ? tr('admin.quizzes.runs.live') : tr('admin.quizzes.runs.players', { count: run.players })}
                </span>
                <span class="w-12 shrink-0 text-right font-mono text-micro text-muted">
                  {run.accuracy !== null ? percent(run.accuracy) : '—'}
                </span>
              </a>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {/if}
</div>
