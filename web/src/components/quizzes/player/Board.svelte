<!--
  The board on the phone: the player's own place and score first (the
  projector shows only the top five, and most of the hall is not in it), then
  the top rows, compact, with the player's own row marked when it is there.
-->
<script lang="ts">
  import { formatNumber, getLocale, tr } from '@shared/i18n'
  import type { QuizView } from '@shared/quiz-protocol'
  import { gapToLeader, placeOrdinal } from './answer'

  interface Props {
    view: Extract<QuizView, { phase: 'board' }>
    total: number
    playerId: string | null
  }

  let { view, total, playerId }: Props = $props()

  const mine = $derived(view.mine)
  const gap = $derived(gapToLeader(mine))
</script>

<div class="flex grow flex-col lg:grid lg:grid-cols-[2fr_3fr] lg:grid-rows-[1fr_auto] lg:gap-6 lg:pt-8">
  <section class="flex flex-col gap-[6px] border-b border-line px-6 lg:border-b-0 lg:border-r pb-6 pt-6">
    <p class="text-sm font-bold uppercase leading-5 tracking-label text-muted">
      {tr('quiz.board.title')} · {tr('quiz.host.boardAfter', { count: view.index + 1, total })}
    </p>
    {#if mine && mine.place > 0}
      <h1 class="pt-3 text-[44px] font-black leading-[48px] tracking-[-0.03em] text-ink">
        {tr('quiz.place', { place: placeOrdinal(mine.place, getLocale()) })}
      </h1>
      <p class="text-[16px] leading-5 text-muted">
        {tr('quiz.of', { count: mine.of })} ·
        {gap !== null
          ? tr('quiz.toLeader', { count: gap, points: formatNumber(gap) })
          : tr('quiz.leading')}
      </p>
    {/if}
  </section>

  <ol class="flex flex-col px-6 pt-3">
    {#each view.rows.slice(0, 5) as row (row.playerId)}
      {@const own = row.playerId === playerId}
      <li class="flex h-12 lg:h-16 items-center gap-3 border-b border-line {own ? '-mx-3 bg-raised px-3' : ''}">
        <span class="w-7 shrink-0 font-mono text-[15px] font-bold text-muted">{row.place}</span>
        <span class="min-w-0 grow truncate text-[16px] lg:text-[20px] font-bold leading-5 text-ink">
          {row.name}{#if own}<span class="pl-2 text-[13px] font-normal text-muted">{tr('quiz.board.you')}</span>{/if}
        </span>
        <span class="shrink-0 font-mono text-[15px] font-bold text-ink">{formatNumber(row.score)}</span>
      </li>
    {/each}
  </ol>

  <p class="mt-auto px-6 lg:col-span-2 pb-10 pt-10 text-center text-[15px] leading-[18px] text-muted">{tr('quiz.reveal.next')}</p>
</div>
