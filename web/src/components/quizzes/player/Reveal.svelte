<!--
  S4, S5 · how the player's answer turned out: a coloured block with the
  verdict and the points, the place it put them in, their answer and — when it
  was not right — the right one, and the author's «why».

  Five tones, not two: right, partly right (multiple and order give partial
  credit, and «Неверно» over 600 points would be a lie), wrong, a poll (there
  is nothing to be right about) and no answer at all («Не успели» — the quiet
  one, neither green nor red).
-->
<script lang="ts">
  import { formatNumber, getLocale, tr } from '@shared/i18n'
  import type { QuizView } from '@shared/quiz-protocol'
  import QuizText from '../QuizText.svelte'
  import { questionNumber } from '../host/host'
  import AnswerRows from './AnswerRows.svelte'
  import { answerLines, gapToLeader, keyLines, placeOrdinal, revealTone, streakBroke } from './answer'

  interface Props {
    view: Extract<QuizView, { phase: 'reveal' }>
    total: number
    /** The streak before this reveal (lib/quiz-live.svelte.ts · remember). */
    streakBefore: number
  }

  let { view, total, streakBefore }: Props = $props()

  const mine = $derived(view.mine)
  const tone = $derived(revealTone(view.question.kind, mine))
  const broke = $derived(tone !== 'poll' && streakBroke(streakBefore, mine))

  const words = $derived({
    right: tr('quiz.answer.true'),
    wrong: tr('quiz.answer.false'),
    number: (value: number) => formatNumber(value, { maximumFractionDigits: 10 }),
    tolerance: (value: number, tolerance: number) =>
      tr('quiz.tolerance', {
        value: formatNumber(value, { maximumFractionDigits: 10 }),
        tolerance: formatNumber(tolerance, { maximumFractionDigits: 10 }),
      }),
  })
  const yours = $derived(mine?.answer ? answerLines(view.question, mine.answer, words) : [])
  const key = $derived(keyLines(view.question, view.key, words))

  const block = $derived(
    {
      right: 'bg-positive text-canvas',
      partial: 'bg-warning text-canvas',
      wrong: 'bg-danger text-canvas',
      poll: 'bg-primary text-primary-ink',
      missed: 'bg-raised text-ink',
    }[tone],
  )
  const verdict = $derived(tr(`quiz.reveal.${tone}`))
  const gap = $derived(gapToLeader(mine))
  const time = $derived(
    mine?.timeMs != null
      ? tr('quiz.reveal.time', {
          time: tr('quiz.seconds', { value: formatNumber(mine.timeMs / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) }),
        })
      : null,
  )
</script>

<div class="flex grow flex-col reveal">
  <section class="flex flex-col gap-[6px] px-6 pb-8 pt-7 {block}" aria-live="polite">
    <p class="font-mono text-[14px] font-bold leading-4 opacity-75">{questionNumber(view.index, total)}</p>
    <p class="flex items-center gap-3 pt-5 text-[clamp(32px,8vw,44px)] font-black leading-[48px] tracking-[-0.03em]">
      {#if tone === 'right' || tone === 'partial'}
        <svg class="size-[34px] shrink-0" viewBox="0 0 34 34" aria-hidden="true">
          <path d="M6 18l7 7L28 9" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="square" />
        </svg>
      {:else if tone === 'wrong'}
        <svg class="size-[34px] shrink-0" viewBox="0 0 34 34" aria-hidden="true">
          <path d="M8 8l18 18M26 8L8 26" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="square" />
        </svg>
      {/if}
      {verdict}
    </p>
    {#if tone === 'right' || tone === 'partial' || tone === 'wrong'}
      <p class="font-mono text-[clamp(52px,16vw,76px)] font-bold leading-[92px] tracking-[-0.04em]">+{formatNumber(mine?.points ?? 0)}</p>
      {#if (mine && mine.streak >= 2) || broke || time}
        <div class="flex flex-wrap items-center gap-[10px]">
          {#if (mine && mine.streak >= 2) || broke}
            <span class="border border-canvas/60 px-2 py-1 text-[13px] font-black uppercase leading-4 tracking-label">
              {broke ? tr('quiz.reveal.streakBroke') : tr('quiz.reveal.streak', { count: mine?.streak ?? 0 })}
            </span>
          {/if}
          {#if time}
            <span class="text-[14px] leading-[18px] opacity-80">{time}</span>
          {/if}
        </div>
      {/if}
    {:else}
      <p class="max-w-[320px] pt-2 text-[17px] leading-6 opacity-90">
        {tone === 'poll' ? tr('quiz.reveal.pollNote') : tr('quiz.reveal.missedNote')}
      </p>
    {/if}
  </section>

  <div class="min-w-0">
    {#if mine && mine.place > 0}
      <div class="flex items-baseline justify-between gap-3 border-b border-line px-6 pb-5 pt-6">
        <p class="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <span class="text-[28px] font-black leading-[34px] tracking-[-0.02em] text-ink">
            {tr('quiz.place', { place: placeOrdinal(mine.place, getLocale()) })}
          </span>
          <span class="text-[15px] leading-[18px] text-muted">
            {tr('quiz.of', { count: mine.of })}{#if gap !== null}{' · '}{tr('quiz.toLeader', { count: gap, points: formatNumber(gap) })}{/if}
          </span>
        </p>
        <span class="shrink-0 font-mono text-[15px] font-bold leading-[18px] text-ink">{formatNumber(mine.score)}</span>
      </div>
    {/if}

    {#if yours.length > 0}
      <section class="flex flex-col gap-[10px] px-6 pt-5">
        <p class="text-sm font-bold uppercase leading-5 tracking-label text-muted">{tr('quiz.reveal.yours')}</p>
        <AnswerRows lines={yours} tone={tone === 'right' ? 'right' : tone === 'wrong' ? 'wrong' : 'picked'} />
      </section>
    {/if}

    {#if tone !== 'right' && tone !== 'poll' && key.length > 0}
      <section class="flex flex-col gap-[10px] px-6 pt-6">
        <p class="text-sm font-bold uppercase leading-5 tracking-label text-muted">{tr('quiz.reveal.key')}</p>
        <AnswerRows lines={key} tone="key" />
      </section>
    {/if}

    {#if view.explanation.trim()}
      <section class="flex flex-col gap-2 px-6 pt-6">
        <p class="text-sm font-bold uppercase leading-5 tracking-label text-muted">{tr('quiz.reveal.why')}</p>
        <p class="text-[18px] leading-[24px] text-ink [overflow-wrap:anywhere]"><QuizText text={view.explanation} /></p>
      </section>
    {/if}

  </div>
  <p class="next-step mt-auto px-6 pb-10 pt-10 text-center text-[15px] leading-[18px] text-muted">{tr('quiz.reveal.next')}</p>
</div>

<style>
  @media (min-width: 1024px) {
    .reveal { display: grid; grid-template-columns: 2fr 3fr; padding-top: 2rem; grid-template-rows: 1fr auto; align-items: start; gap: 1.5rem; }
    .next-step { grid-column: span 2; }
  }
</style>
