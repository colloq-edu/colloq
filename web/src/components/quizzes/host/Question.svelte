<!--
  P2 · a question on the projector: what kind it is and what it is worth, the
  prompt huge, the visualization, every option with its letter and full text,
  the ring of seconds, and how many have answered.

  During the reading pause the same screen stands without the options: the
  hall reads the question and the chart first, and a countdown says when the
  options come — and the ring stays grey, because the clock that scores has
  not started.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import type { QuizQuestionPublic } from '@shared/quiz-protocol'
  import { POINTS_BASE } from '@shared/quizzes'
  import type { Snippet } from 'svelte'
  import { countdownSeconds } from '@/lib/quiz-live.svelte'
  import OptionLetter from '../OptionLetter.svelte'
  import QuizMedia from '../QuizMedia.svelte'
  import QuizText from '../QuizText.svelte'
  import Header from './Header.svelte'
  import TimerRing from './TimerRing.svelte'
  import { letterOf } from '../player/answer'
  import { promptSize } from './host'

  interface Props {
    phase: 'reading' | 'open'
    index: number
    question: QuizQuestionPublic
    opensAt: number
    closesAt: number | null
    answered: number
    players: number
    total: number
    title: string
    joinUrl: string
    pin: string | null
    now: number
    mediaUrl: (file: string) => string
    controls: Snippet
  }

  let { phase, index, question, opensAt, closesAt, answered, players, total, title, joinUrl, pin, now, mediaUrl, controls }: Props = $props()

  const media = $derived(question.media)
  const prompt = $derived(promptSize(question.prompt, media !== null))
  const kindLine = $derived.by(() => {
    const parts = [tr(`quiz.kind.${question.kind}`)]
    if (question.kind === 'multiple' && question.rightCount !== null) parts.push(tr('quiz.rights', { count: question.rightCount }))
    if (question.kind !== 'poll') {
      if (question.points === 'none') parts.push(tr('quiz.points.none'))
      else if (question.points === 'double') parts.push(tr('quiz.points.double'), tr('quiz.points', { count: POINTS_BASE.double }))
      else parts.push(tr('quiz.points', { count: POINTS_BASE.standard }))
    }
    return parts.join(' · ')
  })
  const longest = $derived(Math.max(0, ...question.options.map((option) => option.text.length)))
  const optionType = $derived(longest > 90 ? 'text-[22px] leading-[28px]' : longest > 45 ? 'text-[26px] leading-[32px]' : 'text-[30px] leading-[36px]')
  const twoColumns = $derived(media === null && question.options.length >= 3)
  const readingLeft = $derived(countdownSeconds(opensAt, now))
  const share = $derived(players > 0 ? Math.min(1, answered / players) : 0)
</script>

<div class="flex h-full flex-col px-16 pb-10 pt-12">
  <Header {index} {total} {title} {joinUrl} {pin} />

  <section class="flex items-start justify-between gap-16 pb-8">
    <div class="flex min-w-0 grow basis-0 flex-col gap-[14px]">
      <p class="text-[14px] font-black uppercase leading-[18px] tracking-section text-accent">{kindLine}</p>
      <h1
        class="font-black tracking-[-0.03em] text-ink [overflow-wrap:anywhere]"
        style:font-size="{prompt.size}px"
        style:line-height="{prompt.leading}px"
      >
        <QuizText text={question.prompt} />
      </h1>
    </div>
    {#if phase === 'open' && closesAt !== null}
      <TimerRing from={opensAt} until={closesAt} {now} />
    {:else}
      <TimerRing from={opensAt - question.reading * 1000} until={opensAt} {now} idle />
    {/if}
  </section>

  <section class="flex min-h-0 grow basis-0 gap-12">
    {#if media}
      <div class="flex w-[640px] shrink-0 flex-col justify-center overflow-hidden bg-surface px-5 py-6">
        <QuizMedia {media} {mediaUrl} surface="projector" chartLabel={tr('quiz.chartLabel')} />
      </div>
    {/if}

    {#if phase === 'reading'}
      <div class="flex min-w-0 grow items-center justify-center border border-dashed border-brand-2/40">
        <p class="text-[40px] font-black leading-[48px] tracking-[-0.02em] text-muted" aria-live="polite">
          {readingLeft > 0 ? tr('quiz.reading.options', { count: readingLeft }) : tr('quiz.reading.soon')}
        </p>
      </div>
    {:else if question.kind === 'number' || question.kind === 'text'}
      <div class="flex min-w-0 grow items-center justify-center border border-brand-2/60 px-12">
        <p class="text-center text-[34px] font-bold leading-[42px] text-muted">
          {question.kind === 'number' ? tr('quiz.host.typeNumber') : tr('quiz.host.typeText')}
        </p>
      </div>
    {:else if question.kind === 'truefalse'}
      <ul class="grid min-w-0 grow grid-cols-2 gap-3">
        {#each [true, false] as value (value)}
          <li class="flex items-center justify-center gap-6 border border-brand-2/60">
            <svg class="size-[56px] {value ? 'text-positive' : 'text-danger'}" viewBox="0 0 34 34" aria-hidden="true">
              {#if value}
                <path d="M6 18l7 7L28 9" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="square" />
              {:else}
                <path d="M8 8l18 18M26 8L8 26" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="square" />
              {/if}
            </svg>
            <span class="text-[44px] font-black leading-[52px] text-ink">{value ? tr('quiz.answer.true') : tr('quiz.answer.false')}</span>
          </li>
        {/each}
      </ul>
    {:else}
      <ul
        class="grid min-w-0 grow gap-3 {twoColumns ? 'grid-cols-2' : 'grid-cols-1'}"
        style:grid-auto-rows="minmax(0, 1fr)"
      >
        {#each question.options as option, i (option.id)}
          <li class="flex min-h-0 items-center gap-6 overflow-hidden border border-brand-2/60 pr-7">
            <OptionLetter letter={letterOf(question, option.id, i)} size="lg" class="!w-[84px] !text-[36px]" />
            <span class="min-w-0 py-2 font-bold text-ink [overflow-wrap:anywhere] {optionType}"><QuizText text={option.text} /></span>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <footer class="flex items-center gap-6 pt-7">
    {#if phase === 'open'}
      <span class="shrink-0 text-[13px] font-black uppercase leading-4 tracking-label text-muted">{tr('quiz.host.answered')}</span>
      <div class="flex h-[6px] grow bg-line" aria-hidden="true">
        <div class="h-[6px] bg-ink transition-[width] duration-300 ease-out" style:width="{(share * 100).toFixed(2)}%"></div>
      </div>
      <span class="shrink-0 font-mono text-[24px] font-bold leading-[30px] text-ink">
        {answered} <span class="text-faint">/ {players}</span>
      </span>
    {:else}
      <span class="grow"></span>
    {/if}
    {@render controls()}
  </footer>
</div>
