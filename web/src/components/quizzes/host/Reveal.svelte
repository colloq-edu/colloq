<!--
  P3 · how the hall answered: a bar per option with its count and share, the
  right one green with a tick, the share of right answers large, and the
  author's explanation beside it.

  Each kind shows its own truth: options and true/false as bars, a number or a
  word as the answers the hall gave most (with the accepted value named), an
  order as the right order, a poll as bars with no right one.
-->
<script lang="ts">
  import { formatNumber, tr } from '@shared/i18n'
  import type { QuizDistribution, QuizKey, QuizQuestionPublic } from '@shared/quiz-protocol'
  import type { Snippet } from 'svelte'
  import OptionLetter from '../OptionLetter.svelte'
  import QuizText from '../QuizText.svelte'
  import Header from './Header.svelte'
  import RichLine from './RichLine.svelte'
  import { letterOf } from '../player/answer'
  import { barWidth, percent } from './host'

  interface Props {
    index: number
    question: QuizQuestionPublic
    quizKey: QuizKey
    distribution: QuizDistribution
    explanation: string
    total: number
    title: string
    joinUrl: string
    pin: string | null
    controls: Snippet
  }

  let { index, question, quizKey, distribution, explanation, total, title, joinUrl, pin, controls }: Props = $props()

  interface Row {
    id: string
    letter: string | null
    text: string
    rich: boolean
    count: number
    correct: boolean | null
  }

  const players = $derived(distribution.players)
  const poll = $derived(question.kind === 'poll')

  const rows = $derived.by((): Row[] => {
    const counts = distribution.options
    if (question.kind === 'truefalse') {
      const right = quizKey.kind === 'truefalse' ? quizKey.value : null
      return [true, false].map((value) => ({
        id: String(value),
        letter: null,
        text: value ? tr('quiz.answer.true') : tr('quiz.answer.false'),
        rich: false,
        count: counts[String(value)] ?? 0,
        correct: right === null ? null : right === value,
      }))
    }
    if (question.kind === 'number' || question.kind === 'text') {
      return distribution.top.map((top, i) => ({
        id: `${i}:${top.value}`,
        letter: null,
        text: top.value,
        rich: false,
        count: top.count,
        correct: top.correct,
      }))
    }
    if (question.kind === 'order') return []
    const right = quizKey.kind === 'options' ? new Set(quizKey.ids) : null
    return question.options.map((option, i) => ({
      id: option.id,
      letter: letterOf(question, option.id, i),
      text: option.text,
      rich: true,
      count: counts[option.id] ?? 0,
      correct: right === null ? null : right.has(option.id),
    }))
  })

  /** The right order, as letters of the options as the hall saw them on the wall. */
  const order = $derived.by(() => {
    if (quizKey.kind !== 'order') return []
    const at = new Map(question.options.map((option, i) => [option.id, i]))
    return quizKey.ids.flatMap((id) => {
      const i = at.get(id)
      return i === undefined ? [] : [{ id, letter: letterOf(question, id, i), text: question.options[i].text }]
    })
  })

  const keyText = $derived.by(() => {
    const number = (value: number) => formatNumber(value, { maximumFractionDigits: 10 })
    if (quizKey.kind === 'number') {
      return quizKey.tolerance > 0
        ? tr('quiz.tolerance', { value: number(quizKey.value), tolerance: number(quizKey.tolerance) })
        : number(quizKey.value)
    }
    if (quizKey.kind === 'text') return quizKey.accepted.join(' · ')
    return null
  })

  const share = $derived(percent(distribution.right, players))
  const seconds = $derived(
    distribution.averageMs === null
      ? '—'
      : tr('quiz.seconds', { value: formatNumber(distribution.averageMs / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) }),
  )
  const heading = $derived(players > 0 && distribution.answered >= players ? tr('quiz.host.allAnswered') : tr('quiz.host.closed'))
  const pct = (count: number) => formatNumber(percent(count, players) / 100, { style: 'percent' })
</script>

<div class="flex h-full flex-col px-16 pb-10 pt-12">
  <Header {index} {total} {title} {joinUrl} {pin} />

  <section class="flex items-end justify-between gap-16 pb-9">
    <div class="flex min-w-0 grow basis-0 flex-col gap-3">
      <p class="text-[14px] font-black uppercase leading-[18px] tracking-section text-muted">{heading}</p>
      <h1 class="line-clamp-2 text-[40px] font-black leading-[44px] tracking-[-0.03em] text-ink [overflow-wrap:anywhere]">
        <QuizText text={question.prompt} />
      </h1>
    </div>
    <p class="flex shrink-0 items-baseline gap-3">
      {#if poll}
        <span class="font-mono text-[64px] font-bold leading-[64px] text-ink">{distribution.answered}</span>
        <span class="text-[15px] font-black uppercase leading-[18px] tracking-label text-muted">
          {tr('quiz.host.answers', { count: distribution.answered })}
        </span>
      {:else}
        <span class="font-mono text-[64px] font-bold leading-[64px] text-positive">{formatNumber(share / 100, { style: 'percent' })}</span>
        <span class="text-[15px] font-black uppercase leading-[18px] tracking-label text-muted">{tr('quiz.host.right')}</span>
      {/if}
    </p>
  </section>

  <section class="flex min-h-0 grow basis-0 gap-12">
    <div class="flex min-w-0 grow basis-0 flex-col gap-3">
      {#if question.kind === 'order'}
        <p class="text-[14px] font-black uppercase leading-[18px] tracking-section text-muted">{tr('quiz.host.rightOrder')}</p>
        <ol class="grid min-h-0 grow gap-3" style:grid-auto-rows="minmax(0, 1fr)">
          {#each order as item, place (item.id)}
            <li class="flex min-h-0 items-center gap-6 overflow-hidden border border-positive/60 pr-7">
              <span class="flex w-[84px] shrink-0 items-center justify-center self-stretch bg-positive/10 font-mono text-[36px] font-bold text-positive">{place + 1}</span>
              <span class="shrink-0 font-mono text-[24px] font-bold text-muted">{item.letter}</span>
              <span class="min-w-0 text-[26px] font-bold leading-[32px] text-ink [overflow-wrap:anywhere]"><QuizText text={item.text} /></span>
            </li>
          {/each}
        </ol>
      {:else}
        {#if keyText}
          <p class="flex items-baseline gap-4 pb-1">
            <span class="shrink-0 text-[14px] font-black uppercase leading-[18px] tracking-section text-muted">
              {quizKey.kind === 'text' ? tr('quiz.host.accepted') : tr('quiz.host.keyLabel')}
            </span>
            <span class="min-w-0 truncate font-mono text-[30px] font-bold leading-9 text-positive">{keyText}</span>
          </p>
        {/if}
        {#if (question.kind === 'number' || question.kind === 'text') && rows.length > 0}
          <p class="text-[14px] font-black uppercase leading-[18px] tracking-section text-muted">{tr('quiz.host.topAnswers')}</p>
        {/if}
        {#if rows.length === 0}
          <div class="flex grow items-center justify-center border border-line">
            <p class="text-[30px] font-bold text-muted">{tr('quiz.host.noAnswers')}</p>
          </div>
        {:else}
          <ul class="grid min-h-0 grow gap-3" style:grid-auto-rows="minmax(0, 1fr)">
            {#each rows as row (row.id)}
              {@const right = row.correct === true}
              <li class="flex min-h-0 overflow-hidden {right ? 'border-2 border-positive' : 'border border-line'}">
                {#if row.letter}
                  <OptionLetter
                    letter={row.letter}
                    size="lg"
                    state={right ? 'correct' : poll ? 'idle' : 'muted'}
                    class="!w-[84px] !text-[36px] {right ? '!text-canvas' : ''}"
                  />
                {/if}
                <div class="flex min-w-0 grow flex-col justify-center gap-3 px-7">
                  <div class="flex items-baseline justify-between gap-6">
                    <span class="flex min-w-0 items-center gap-[14px] text-[24px] font-bold leading-[30px] {right || poll ? 'text-ink' : 'text-muted'}">
                      {#if right}
                        <svg class="size-[26px] shrink-0 text-positive" viewBox="0 0 26 26" aria-hidden="true">
                          <path d="M5 13.5l5.5 5.5L21 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="square" />
                        </svg>
                      {/if}
                      <span class="line-clamp-2 min-w-0 [overflow-wrap:anywhere]">
                        {#if row.rich}<QuizText text={row.text} />{:else}{row.text}{/if}
                      </span>
                    </span>
                    <span class="shrink-0 font-mono text-[22px] font-bold leading-7 {right || poll ? 'text-ink' : 'text-muted'}">
                      {row.count} <span class="text-faint">· {pct(row.count)}</span>
                    </span>
                  </div>
                  <div class="flex h-[10px] shrink-0 {right ? 'bg-positive/15' : 'bg-raised'}" aria-hidden="true">
                    <div
                      class="h-[10px] {right ? 'bg-positive' : poll ? 'bg-accent' : 'bg-faint'}"
                      style:width="{barWidth(row.count, players)}%"
                    ></div>
                  </div>
                </div>
              </li>
            {/each}
          </ul>
        {/if}
      {/if}
    </div>

    {#if explanation.trim()}
      <aside class="flex w-[440px] shrink-0 flex-col gap-[18px] border-t-2 bg-surface px-8 pb-7 pt-8 {poll ? 'border-accent' : 'border-positive'}">
        <p class="text-[14px] font-black uppercase leading-[18px] tracking-section text-muted">{tr('quiz.host.explanation')}</p>
        <p class="min-h-0 overflow-hidden text-[24px] leading-8 text-ink [overflow-wrap:anywhere]"><QuizText text={explanation} /></p>
      </aside>
    {/if}
  </section>

  <footer class="flex items-center justify-between gap-8 pt-7">
    <p class="min-w-0 text-[20px] leading-6 text-muted">
      {#if poll}
        <RichLine
          template={tr('quiz.host.revealLinePoll')}
          values={{ answered: { text: String(distribution.answered) }, players: { text: String(players) }, time: { text: seconds } }}
        />
      {:else}
        <RichLine
          template={tr('quiz.host.revealLine')}
          values={{
            right: { text: String(distribution.right) },
            players: { text: String(players) },
            time: { text: seconds },
            missing: { text: String(Math.max(0, players - distribution.answered)) },
          }}
        />
      {/if}
    </p>
    {@render controls()}
  </footer>
</div>
