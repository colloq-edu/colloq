<!--
  S6 · the end of the game on the phone: the place, the score, how many were
  right, the average time, and the player's own answers question by question.

  The final view carries numbers and points per question, not the prompts;
  the phone remembers the prompts it was shown (lib/quiz-live.svelte.ts ·
  remember), and a question it never saw — joined late, reloaded — is named by
  its number.
-->
<script lang="ts">
  import { formatNumber, getLocale, tr } from '@shared/i18n'
  import type { QuizView } from '@shared/quiz-protocol'
  import QuizText from '../QuizText.svelte'
  import { gapToLeader, historyMark, placeOrdinal, type HistoryMark } from './answer'

  interface Props {
    view: Extract<QuizView, { phase: 'final' }>
    title: string
    prompts: Record<number, string>
    /** «Новая игра»: back to an empty PIN form. */
    onagain?: () => void
  }

  let { view, title, prompts, onagain }: Props = $props()

  /** The rows S6 shows before «Показать ещё». */
  const FOLD = 8

  const mine = $derived(view.mine)
  const MARKS: Record<HistoryMark, { sign: string; tone: string; label: string }> = {
    right: { sign: '✓', tone: 'text-positive', label: 'quiz.mark.right' },
    wrong: { sign: '✗', tone: 'text-danger', label: 'quiz.mark.wrong' },
    none: { sign: '—', tone: 'text-muted', label: 'quiz.mark.none' },
    poll: { sign: '·', tone: 'text-muted', label: 'quiz.mark.poll' },
  }
  const gap = $derived(gapToLeader(mine))
  const history = $derived(view.history ?? [])
  let unfolded = $state(false)
  const shown = $derived(unfolded ? history : history.slice(0, FOLD))

  function seconds(ms: number): string {
    return tr('quiz.seconds', { value: formatNumber(ms / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })
  }

  const pad = (n: number) => String(n).padStart(2, '0')
</script>

<div class="flex grow flex-col results">
  <section class="flex flex-col gap-[6px] border-b border-line px-6 pb-6 pt-5">
    <p class="text-sm font-bold uppercase leading-5 tracking-label text-muted">{tr('quiz.final.kicker', { title })}</p>
    {#if mine && mine.place > 0}
      <h1 class="pt-3 text-[56px] font-black leading-[56px] tracking-[-0.04em] text-ink">
        {tr('quiz.place', { place: placeOrdinal(mine.place, getLocale()) })}
      </h1>
      <p class="text-[16px] leading-5 text-muted">
        {tr('quiz.of', { count: mine.of })} ·
        {gap !== null ? tr('quiz.toLeader', { count: gap, points: formatNumber(gap) }) : tr('quiz.leading')}
      </p>
    {:else}
      <h1 class="pt-3 text-[44px] font-black leading-[48px] tracking-[-0.03em] text-ink">{tr('quiz.final.top')}</h1>
    {/if}
  </section>

  {#if mine}
    <section class="flex flex-wrap gap-3 border-b border-line px-6 py-5">
      <div class="flex grow basis-20 flex-col gap-1">
        <span class="font-mono text-[24px] font-bold leading-[30px] text-accent-text">{formatNumber(mine.score)}</span>
        <span class="text-[13px] leading-4 text-muted">{tr('quiz.final.points', { count: mine.score })}</span>
      </div>
      <div class="flex grow basis-20 flex-col gap-1">
        <span class="font-mono text-[24px] font-bold leading-[30px] text-ink">{mine.right}<span class="text-muted">/{mine.scored}</span></span>
        <span class="text-[13px] leading-4 text-muted">{tr('quiz.final.right')}</span>
      </div>
      <div class="flex grow basis-20 flex-col gap-1">
        <span class="font-mono text-[24px] font-bold leading-[30px] text-ink">{mine.averageMs !== null ? seconds(mine.averageMs) : '—'}</span>
        <span class="text-[13px] leading-4 text-muted">{tr('quiz.final.average')}</span>
      </div>
    </section>
  {/if}

  <div class="min-w-0 ranking">
    {#if history.length > 0}
      <section class="flex flex-col px-6 pt-4">
        <p class="pb-[6px] text-sm font-bold uppercase leading-5 tracking-label text-muted">{tr('quiz.final.history')}</p>
        <ol>
          {#each shown as item (item.index)}
            {@const mark = MARKS[historyMark(item)]}
            <li class="flex min-h-12 items-center border-b border-line py-1">
              <span class="w-9 shrink-0 font-mono text-[14px] leading-4 text-muted">{pad(item.index + 1)}</span>
              <span
                class="w-7 shrink-0 font-mono text-[15px] font-bold leading-[18px] {mark.tone}"
                aria-label={tr(mark.label)}
              >
                {mark.sign}
              </span>
              <span class="min-w-0 grow text-[16px] leading-[23px] text-ink">
                {#if prompts[item.index]}<QuizText text={prompts[item.index]} />{:else}{tr('quiz.final.question', { n: item.index + 1 })}{/if}
              </span>
              <span class="w-[60px] shrink-0 text-right font-mono text-[14px] font-bold leading-4 {item.points > 0 ? 'text-ink' : 'text-muted'}">
                {formatNumber(item.points)}
              </span>
            </li>
          {/each}
        </ol>
        {#if !unfolded && history.length > FOLD}
          <button type="button" class="min-h-14 self-start text-[15px] font-bold leading-[18px] text-accent-text" onclick={() => (unfolded = true)}>
            {tr('quiz.final.more', { count: history.length - FOLD })}
          </button>
        {/if}
      </section>
    {:else if view.rows.length > 0}
      <ol class="flex flex-col px-6 pt-3">
        {#each view.rows.slice(0, 5) as row (row.playerId)}
          <li class="flex h-12 items-center gap-3 border-b border-line">
            <span class="w-7 shrink-0 font-mono text-[15px] font-bold text-muted">{row.place}</span>
            <span class="min-w-0 grow truncate text-[16px] font-bold leading-5 text-ink">{row.name}</span>
            <span class="shrink-0 font-mono text-[15px] font-bold text-ink">{formatNumber(row.score)}</span>
          </li>
        {/each}
      </ol>
    {/if}

  </div>
  <div class="mt-auto flex actions flex-col gap-4 px-6 pb-9 pt-10">
    <p class="text-[14px] leading-4 text-muted">{tr('quiz.final.saved')}</p>
    {#if onagain}
      <button
        type="button"
        class="flex h-14 items-center px-6 justify-center border border-primary text-[15px] font-black uppercase leading-[18px] tracking-label text-ink"
        onclick={onagain}
      >
        {tr('quiz.final.again')}
      </button>
    {/if}
  </div>
</div>

<style>
  @media (min-width: 1024px) {
    .results { display: grid; grid-template-columns: 2fr 3fr; padding-top: 2rem; grid-template-rows: auto 1fr; align-items: start; column-gap: 2rem; }
    .ranking { grid-column: 2; grid-row: 1 / span 2; border-left: 1px solid rgb(var(--line)); }
    .actions { grid-column: span 2; flex-direction: row; align-items: center; justify-content: space-between; }
  }
</style>
