<!--
  P5 · the final: a podium 2 — 1 — 3 with names and scores, the easiest and
  the hardest question, and the way to the results and the download in the
  teacher's panel. The run is over; the projector keeps this until the
  teacher closes it.
-->
<script lang="ts">
  import { formatNumber, tr } from '@shared/i18n'
  import type { QuizBoardRow, QuizFacts } from '@shared/quiz-protocol'
  import type { Snippet } from 'svelte'
  import RichLine from './RichLine.svelte'
  import { durationWords, podiumOrder, questionNumber } from './host'

  interface Props {
    rows: QuizBoardRow[]
    facts: QuizFacts
    total: number
    title: string
    /** `/admin/quizzes/<quizId>/runs/<runId>`. */
    resultsHref: string
    controls: Snippet
  }

  let { rows, facts, total, title, resultsHref, controls }: Props = $props()

  const podium = $derived(podiumOrder(rows))
  const length = $derived(facts.durationMs === null ? null : durationWords(facts.durationMs))

  const STEP = {
    1: { width: 'w-[360px]', height: 'h-[340px]', block: 'bg-brand-2/30 border-t-[3px] border-accent', digit: 'text-[88px] leading-[88px] text-ink', name: 'text-[38px] leading-[46px]', score: 'text-[28px] leading-[34px] text-accent' },
    2: { width: 'w-[320px]', height: 'h-[250px]', block: 'bg-raised border-t-2 border-muted', digit: 'text-[64px] leading-[64px] text-muted', name: 'text-[30px] leading-9', score: 'text-[24px] leading-[30px] text-muted' },
    3: { width: 'w-[320px]', height: 'h-[180px]', block: 'bg-raised border-t-2 border-faint', digit: 'text-[64px] leading-[64px] text-muted', name: 'text-[30px] leading-9', score: 'text-[24px] leading-[30px] text-muted' },
  } as const

  const pct = (share: number) => formatNumber(share, { style: 'percent' })
</script>

<div class="flex h-full flex-col px-16 pb-10 pt-12">
  <header class="flex items-center justify-between gap-10 pb-9">
    <div class="flex min-w-0 items-center gap-5">
      <span class="shrink-0 font-mono text-[18px] font-bold leading-[22px] tracking-[0.02em] text-ink">
        {total > 0 ? questionNumber(total - 1, total) : ''}
      </span>
      <span class="h-[18px] w-px shrink-0 bg-brand-2/60" aria-hidden="true"></span>
      <span class="truncate text-[15px] font-black uppercase leading-[18px] tracking-section text-muted">{title}</span>
    </div>
    <span class="shrink-0 text-[15px] leading-[18px] text-muted">
      {tr('quiz.host.players', { count: facts.players })} · {tr('quiz.host.questions', { count: total })}{#if length}{' · '}{tr(length.key, length.params)}{/if}
    </span>
  </header>

  <section class="flex flex-col items-center gap-[10px] pb-2">
    <p class="text-[15px] font-black uppercase leading-[18px] tracking-section text-muted">{tr('quiz.host.finalKicker')}</p>
    <h1 class="text-[64px] font-black leading-[68px] tracking-[-0.03em] text-ink">{tr('quiz.host.podium')}</h1>
  </section>

  <section class="flex min-h-0 grow basis-0 items-end justify-center gap-5 border-b border-brand-2/60">
    {#each podium as row (row.playerId)}
      {@const step = STEP[row.place as 1 | 2 | 3]}
      <div class="flex shrink-0 flex-col gap-4 {step.width}">
        <div class="flex flex-col items-center gap-1">
          {#if row.place === 1}
            <svg width="120" height="34" viewBox="0 0 120 34" class="text-accent" aria-hidden="true">
              <g stroke="currentColor" stroke-width="2.5" stroke-linecap="square">
                <line x1="60" y1="2" x2="60" y2="16" /><line x1="36" y1="8" x2="42" y2="20" /><line x1="84" y1="8" x2="78" y2="20" />
                <line x1="14" y1="20" x2="26" y2="26" /><line x1="106" y1="20" x2="94" y2="26" />
              </g>
            </svg>
          {/if}
          <span class="max-w-full truncate font-black tracking-[-0.02em] text-ink {step.name}">{row.name}</span>
          <span class="font-mono font-bold {step.score}">{formatNumber(row.score)}</span>
        </div>
        <div class="flex shrink-0 justify-center pt-5 {step.height} {step.block}">
          <span class="font-mono font-extrabold {step.digit}">{row.place}</span>
        </div>
      </div>
    {:else}
      <p class="self-center text-[34px] font-bold text-muted">{tr('quiz.host.nobodyPlayed')}</p>
    {/each}
  </section>

  <footer class="flex items-center justify-between gap-8 pt-6">
    <p class="min-w-0 text-[20px] leading-6 text-muted">
      {#if facts.easiest && facts.hardest}
        <RichLine
          template={tr('quiz.host.facts')}
          values={{
            easy: { text: tr('quiz.host.questionNo', { n: facts.easiest.index }), class: 'font-bold text-ink' },
            easyShare: { text: pct(facts.easiest.share), class: 'font-mono font-bold text-positive' },
            hard: { text: tr('quiz.host.questionNo', { n: facts.hardest.index }), class: 'font-bold text-ink' },
            hardShare: { text: pct(facts.hardest.share), class: 'font-mono font-bold text-danger' },
          }}
        />
      {:else if facts.averageShare !== null}
        <RichLine template={tr('quiz.host.factsAverage')} values={{ share: { text: pct(facts.averageShare) } }} />
      {/if}
    </p>
    <div class="flex shrink-0 items-center gap-8">
      <a href={resultsHref} class="text-[15px] leading-[18px] text-muted underline decoration-brand-2 underline-offset-4 transition-colors duration-quick hover:text-ink">
        {tr('quiz.host.results')}
      </a>
      {@render controls()}
    </div>
  </footer>
</div>
