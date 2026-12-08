<!--
  P4 · the top five after a question: places, who climbed and who fell, the
  points this question brought, a streak where there is one. Only five: the
  rest of the hall has its own place on its own phone, and a long table on a
  wall is a list nobody finds themselves in.
-->
<script lang="ts">
  import { formatNumber, tr } from '@shared/i18n'
  import type { QuizBoardRow } from '@shared/quiz-protocol'
  import type { Snippet } from 'svelte'
  import Header from './Header.svelte'
  import RichLine from './RichLine.svelte'

  interface Props {
    index: number
    rows: QuizBoardRow[]
    total: number
    title: string
    joinUrl: string
    pin: string | null
    /** The fastest fully right answer to the last question. */
    fastest: { name: string; timeMs: number } | null
    controls: Snippet
  }

  let { index, rows, total, title, joinUrl, pin, fastest, controls }: Props = $props()

  const top = $derived(rows.slice(0, 5))
</script>

<div class="flex h-full flex-col px-16 pb-10 pt-12">
  <Header {index} {total} {title} {joinUrl} {pin} />

  <section class="flex items-end justify-between gap-10 pb-7">
    <div class="flex flex-col gap-[10px]">
      <p class="text-[15px] font-black uppercase leading-[18px] tracking-section text-muted">
        {tr('quiz.host.boardAfter', { count: index + 1, total })}
      </p>
      <h1 class="text-[56px] font-black leading-[60px] tracking-[-0.03em] text-ink">{tr('quiz.board.title')}</h1>
    </div>
    <p class="pb-[6px] text-[15px] leading-[18px] text-muted">{tr('quiz.host.boardHint')}</p>
  </section>

  <div class="flex min-h-0 grow basis-0 flex-col" role="table">
    <div class="flex items-center border-b border-brand-2/60 pb-3" role="row">
      <span class="w-24 shrink-0 text-[13px] font-black uppercase leading-4 tracking-label text-muted" role="columnheader">{tr('quiz.host.colPlace')}</span>
      <span class="w-[110px] shrink-0 text-[13px] font-black uppercase leading-4 tracking-label text-muted" role="columnheader">{tr('quiz.host.colMove')}</span>
      <span class="grow text-[13px] font-black uppercase leading-4 tracking-label text-muted" role="columnheader">{tr('quiz.host.colPlayer')}</span>
      <span class="w-[200px] shrink-0 text-right text-[13px] font-black uppercase leading-4 tracking-label text-muted" role="columnheader">{tr('quiz.host.colGained')}</span>
      <span class="w-[220px] shrink-0 text-right text-[13px] font-black uppercase leading-4 tracking-label text-muted" role="columnheader">{tr('quiz.host.colScore')}</span>
    </div>
    {#each top as row, i (row.playerId)}
      {@const first = i === 0}
      <div class="flex shrink-0 items-center border-b border-line {first ? 'h-[116px]' : 'h-24'}" role="row">
        <span class="w-24 shrink-0 font-mono font-bold {first ? 'text-[44px] leading-[54px] text-ink' : 'text-[32px] leading-10 text-muted'}" role="cell">
          {row.place}
        </span>
        <span
          class="w-[110px] shrink-0 font-mono text-[20px] font-bold leading-6 {row.move > 0 ? 'text-positive' : row.move < 0 ? 'text-danger' : 'text-faint'}"
          role="cell"
        >
          {row.move > 0 ? `▲ ${row.move}` : row.move < 0 ? `▼ ${-row.move}` : '—'}
        </span>
        <span class="flex min-w-0 grow items-center gap-4" role="cell">
          <span
            class="truncate tracking-[-0.02em] text-ink {first ? 'text-[34px] font-black leading-[42px]' : 'text-[30px] font-bold leading-9'}"
          >
            {row.name}
          </span>
          {#if row.streak >= 2}
            <span class="shrink-0 border border-accent px-[10px] py-[5px] text-[14px] font-black uppercase leading-[18px] tracking-[0.12em] text-accent">
              {tr('quiz.reveal.streak', { count: row.streak })}
            </span>
          {/if}
        </span>
        <span class="w-[200px] shrink-0 text-right font-mono text-[24px] font-bold leading-[30px] {row.gained > 0 ? 'text-positive' : 'text-faint'}" role="cell">
          {row.gained > 0 ? `+${formatNumber(row.gained)}` : '0'}
        </span>
        <span class="w-[220px] shrink-0 text-right font-mono font-bold text-ink {first ? 'text-[40px] leading-[48px]' : 'text-[32px] leading-10'}" role="cell">
          {formatNumber(row.score)}
        </span>
      </div>
    {:else}
      <p class="pt-10 text-[30px] font-bold text-muted">{tr('quiz.host.emptyBoard')}</p>
    {/each}
  </div>

  <footer class="flex items-center justify-between gap-8 pt-6">
    <p class="min-w-0 truncate text-[20px] leading-6 text-muted">
      {#if fastest}
        <!-- Not «ответила/ответил»: the name does not say which. -->
        <RichLine
          template={tr('quiz.host.fastest')}
          values={{
            name: { text: fastest.name, class: 'font-bold text-ink' },
            time: {
              text: tr('quiz.seconds', { value: formatNumber(fastest.timeMs / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) }),
            },
          }}
        />
      {/if}
    </p>
    {@render controls()}
  </footer>
</div>
