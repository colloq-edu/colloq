<!--
  One question as the projector shows it (Paper «22 · Квизы», P2–P3), for
  the editor: the thumbnail «НА ПРОЕКТОРЕ» and «Предпросмотр».

  Drawn on the projector's own 1600×900 canvas in its night palette and
  scaled to the box it is given, so the thumbnail is the slide in miniature
  rather than a second layout that only resembles it: a prompt that wraps
  into a fourth line here wraps there. The text, the visualization and the
  letters are the shared components the projector page draws with
  (components/quizzes), so the author sees what the hall will.

  `reveal` shows the answer the way the hall sees it after the timer: the
  right options lit, the others dimmed, the explanation under them.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import { POINTS_BASE, optionLetter, optionsFor, type QuizOption, type QuizQuestion } from '@shared/quizzes'
  import QuizText from '@/components/quizzes/QuizText.svelte'
  import QuizMedia from '@/components/quizzes/QuizMedia.svelte'
  import OptionLetter from '@/components/quizzes/OptionLetter.svelte'
  import { cn } from '@/lib/utils'
  import { NIGHT_PALETTE, chartLabel, kindWords, numberWords, questionNumber } from '@/admin/quizzes'

  interface Props {
    question: QuizQuestion
    index: number
    total: number
    title: string
    mediaUrl: (id: string) => string
    reveal?: boolean
    /** The thumbnail repeats the form beside it: hidden from a screen reader. */
    decorative?: boolean
    class?: string
  }

  let { question, index, total, title, mediaUrl, reveal = false, decorative = false, class: className = '' }: Props = $props()

  let width = $state(0)
  const scale = $derived(width > 0 ? width / 1600 : 0)

  const choices = $derived.by((): QuizOption[] => {
    if (question.kind === 'truefalse') {
      return [
        { id: 'true', text: tr('admin.quizzes.answer.true') },
        { id: 'false', text: tr('admin.quizzes.answer.false') },
      ]
    }
    // The hall gets the items of «Порядок» shuffled; the reveal shows the right order.
    if (question.kind === 'order') return reveal ? question.options : optionsFor(question, null, false)
    return question.options
  })
  const right = $derived(
    question.kind === 'truefalse'
      ? [String(question.truth)]
      : question.kind === 'single' || question.kind === 'multiple'
        ? question.correct
        : question.kind === 'order'
          ? question.options.map((option) => option.id)
          : [],
  )
  const hasChoices = $derived(question.kind !== 'number' && question.kind !== 'text')
  const points = $derived(
    question.kind === 'poll' || question.points === 'none'
      ? tr('admin.quizzes.slide.noPoints')
      : tr('admin.quizzes.slide.points', { count: POINTS_BASE[question.points] }),
  )
  const label = $derived(chartLabel(question.media))

  function letterOf(position: number, option: QuizOption): string {
    if (question.kind === 'order' && reveal) return String(position + 1)
    return optionLetter(position) || option.id
  }
</script>

<div
  class={cn('relative w-full overflow-hidden', className)}
  style="aspect-ratio: 16 / 9"
  bind:clientWidth={width}
  aria-hidden={decorative ? 'true' : undefined}
>
  {#if scale > 0}
    <div
      class="absolute left-0 top-0 flex h-[900px] w-[1600px] origin-top-left flex-col bg-canvas px-16 pb-12 pt-10 text-ink"
      style="{NIGHT_PALETTE}; transform: scale({scale})"
    >
      <div class="flex items-center justify-between gap-8 font-mono text-[20px] text-muted">
        <span class="flex min-w-0 items-center gap-4">
          <span class="shrink-0 text-ink">{questionNumber(index)} / {total}</span>
          <span class="h-5 w-px shrink-0 bg-line" aria-hidden="true"></span>
          <span class="truncate uppercase tracking-[0.12em]">{title}</span>
        </span>
        <span class="shrink-0 uppercase tracking-[0.12em]">{tr('admin.quizzes.slide.preview')}</span>
      </div>

      <div class="mt-8 flex items-start gap-10">
        <div class="min-w-0 flex-1">
          <p class="text-[18px] font-black uppercase tracking-[0.12em] text-accent">
            {kindWords(question.kind)} · {points}
          </p>
          <h2 class="slide-prompt mt-3 text-[52px] font-black leading-[60px] tracking-[-0.02em]">
            {#if question.prompt.trim()}
              <QuizText text={question.prompt} />
            {:else}
              <span class="text-faint">{tr('admin.quizzes.slide.noPrompt')}</span>
            {/if}
          </h2>
        </div>
        <div class="flex shrink-0 flex-col items-center gap-2">
          <span class="flex size-[120px] items-center justify-center rounded-full border-[6px] border-accent font-mono text-[44px] font-bold">
            {question.timeLimit}
          </span>
          <span class="text-[14px] font-black uppercase tracking-[0.14em] text-muted">{tr('admin.quizzes.slide.seconds')}</span>
        </div>
      </div>

      <div class={cn('mt-10 flex min-h-0 flex-1 gap-8', !question.media && 'flex-col')}>
        {#if question.media}
          <div class="flex min-w-0 flex-1 items-center justify-center overflow-hidden bg-surface p-6">
            <QuizMedia media={question.media} {mediaUrl} surface="projector" chartLabel={label} class="w-full" />
          </div>
        {/if}

        {#if hasChoices}
          <div
            class={cn(
              'grid min-w-0 content-start gap-4',
              question.media ? 'flex-1 grid-cols-1' : question.kind === 'order' ? 'grid-cols-1' : 'grid-cols-2',
            )}
          >
            {#each choices as option, position (option.id)}
              {@const lit = reveal && right.includes(option.id)}
              <div
                class={cn(
                  'flex min-h-[84px] border bg-surface',
                  lit ? 'border-positive' : 'border-line',
                  reveal && !lit && question.kind !== 'poll' && 'opacity-45',
                )}
              >
                <OptionLetter
                  letter={letterOf(position, option)}
                  size="lg"
                  state={reveal && question.kind !== 'poll' ? (lit ? 'correct' : 'muted') : 'idle'}
                />
                <span class="flex min-w-0 flex-1 items-center px-6 py-4 text-[30px] font-semibold leading-[38px]">
                  {#if option.text.trim()}
                    <QuizText text={option.text} />
                  {:else}
                    <span class="text-faint">{tr('admin.quizzes.slide.emptyOption')}</span>
                  {/if}
                </span>
              </div>
            {/each}
          </div>
        {:else}
          <div class="flex min-w-0 flex-1 flex-col items-center justify-center gap-4 border-2 border-dashed border-line px-10 text-center">
            {#if reveal}
              <p class="text-[22px] font-black uppercase tracking-[0.12em] text-positive">{tr('admin.quizzes.slide.rightAnswer')}</p>
              <p class="text-[44px] font-bold leading-[52px]">
                {#if question.kind === 'number'}
                  {numberWords(question.number.value)}{question.number.tolerance > 0 ? ` ± ${numberWords(question.number.tolerance)}` : ''}
                {:else}
                  {question.accepted.filter((text) => text.trim()).join(' · ') || '—'}
                {/if}
              </p>
            {:else}
              <p class="text-[32px] font-semibold leading-[40px] text-muted">
                {question.kind === 'number' ? tr('admin.quizzes.slide.typeNumber') : tr('admin.quizzes.slide.typeText')}
              </p>
            {/if}
          </div>
        {/if}
      </div>

      {#if reveal && question.explanation.trim()}
        <p class="mt-6 border-l-4 border-accent pl-5 text-[24px] leading-[32px] text-muted">
          <QuizText text={question.explanation} />
        </p>
      {/if}
    </div>
  {/if}
</div>

<style>
  /* Three lines of the prompt, as the projector allows before it shrinks its type. */
  .slide-prompt {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
</style>
