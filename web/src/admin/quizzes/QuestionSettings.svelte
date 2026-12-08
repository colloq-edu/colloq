<!--
  The editor's right column, its question half (Paper Q2): the time the
  options stay open, what a right answer is worth, whether speed pays, and
  the pause in which the hall reads the question before the options appear.

  The question is bound, as in AnswerEditor: a press writes into the draft.
  The custom time keeps its text while typed («1», «12», «120») and goes into
  the draft once it reads as a number in range.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import { POINTS_BASE, QUIZ_LIMITS, TIME_PRESETS, type QuizPointsMode, type QuizQuestion } from '@shared/quizzes'
  import { untrack } from 'svelte'
  import Check from '@/admin/ui/Check.svelte'
  import { cn } from '@/lib/utils'

  interface Props {
    question: QuizQuestion
  }

  let { question = $bindable() }: Props = $props()

  const poll = $derived(question.kind === 'poll')
  const preset = $derived(TIME_PRESETS.includes(question.timeLimit))

  let customText = $state(untrack(() => (TIME_PRESETS.includes(question.timeLimit) ? '' : String(question.timeLimit))))
  const customValue = $derived(/^\d{1,3}$/.test(customText.trim()) ? Number(customText.trim()) : null)
  const customBad = $derived(
    customText.trim() !== '' && (customValue === null || customValue < QUIZ_LIMITS.timeMin || customValue > QUIZ_LIMITS.timeMax),
  )

  function setCustom(text: string): void {
    customText = text
    const value = /^\d{1,3}$/.test(text.trim()) ? Number(text.trim()) : null
    if (value !== null && value >= QUIZ_LIMITS.timeMin && value <= QUIZ_LIMITS.timeMax) question.timeLimit = value
  }

  const POINTS: readonly QuizPointsMode[] = ['standard', 'double', 'none']

  const SEGMENT =
    'min-h-10 flex-1 border-l border-line px-1.5 font-mono text-ui first:border-l-0 transition-colors duration-quick disabled:cursor-not-allowed disabled:opacity-50'
</script>

<div class="flex flex-col gap-6">
  <!-- Time. -->
  <div class="flex flex-col gap-2">
    <span class="admin-label text-ink" id="quiz-time-{question.id}">{tr('admin.quizzes.settings.time')}</span>
    <div class="flex border border-line" role="radiogroup" aria-labelledby="quiz-time-{question.id}">
      {#each TIME_PRESETS as seconds (seconds)}
        {@const on = question.timeLimit === seconds}
        <button
          type="button"
          role="radio"
          aria-checked={on}
          aria-label={tr('admin.quizzes.seconds', { count: seconds })}
          class={cn(SEGMENT, on ? 'bg-ink font-bold text-canvas' : 'bg-canvas text-ink hover:bg-raised')}
          onclick={() => {
            question.timeLimit = seconds
            customText = ''
          }}
        >
          {seconds}
        </button>
      {/each}
    </div>
    <label class="flex items-center gap-2.5">
      <span class="text-micro text-muted">{tr('admin.quizzes.settings.custom')}</span>
      <input
        class={cn('field w-20 font-mono', !preset && !customBad && 'border-ink')}
        inputmode="numeric"
        placeholder={preset ? '' : String(question.timeLimit)}
        aria-invalid={customBad ? 'true' : undefined}
        value={customText}
        oninput={(event) => setCustom(event.currentTarget.value)}
      />
      <span class={cn('text-micro', customBad ? 'text-danger' : 'text-muted')}>
        {tr('admin.quizzes.settings.customRange', { min: QUIZ_LIMITS.timeMin, max: QUIZ_LIMITS.timeMax })}
      </span>
    </label>
  </div>

  <!-- Points. -->
  <div class="flex flex-col gap-2">
    <span class="admin-label text-ink" id="quiz-points-{question.id}">{tr('admin.quizzes.settings.points')}</span>
    {#if poll}
      <p class="text-micro text-muted">{tr('admin.quizzes.settings.pollPoints')}</p>
    {:else}
      <div class="flex flex-col border border-line" role="radiogroup" aria-labelledby="quiz-points-{question.id}">
        {#each POINTS as mode (mode)}
          {@const on = question.points === mode}
          <button
            type="button"
            role="radio"
            aria-checked={on}
            class={cn(
              'flex min-h-10 items-center justify-between gap-3 border-t border-line px-3.5 text-left text-ui first:border-t-0 transition-colors duration-quick',
              on ? 'bg-raised font-semibold text-ink' : 'bg-canvas text-ink hover:bg-raised/60',
            )}
            onclick={() => {
              question.points = mode
              if (mode === 'none') question.speed = false
            }}
          >
            <span class="flex items-center gap-2.5">
              <span
                class={cn('size-4 shrink-0 rounded-full border-[1.5px]', on ? 'border-[5px] border-ink' : 'border-faint')}
                aria-hidden="true"
              ></span>
              {tr(`admin.quizzes.settings.points.${mode}`)}
            </span>
            <span class="font-mono text-micro text-muted">{POINTS_BASE[mode]}</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <!-- Speed. -->
  <label class={cn('flex items-start gap-2.5', (poll || question.points === 'none') ? 'cursor-not-allowed' : 'cursor-pointer')}>
    <span class="pt-0.5">
      <Check bind:checked={question.speed} disabled={poll || question.points === 'none'} />
    </span>
    <span class="flex flex-col gap-0.5">
      <span class="text-ui font-semibold text-ink">{tr('admin.quizzes.settings.speed')}</span>
      <span class="text-micro text-muted">{tr('admin.quizzes.settings.speedHint')}</span>
    </span>
  </label>

  <!-- Reading pause. -->
  <label class="flex flex-col gap-2">
    <span class="flex items-baseline justify-between gap-3">
      <span class="admin-label text-ink">{tr('admin.quizzes.settings.reading')}</span>
      <span class="font-mono text-micro text-ink">{tr('admin.quizzes.seconds', { count: question.reading })}</span>
    </span>
    <input
      type="range"
      class="w-full accent-ink"
      min="0"
      max={QUIZ_LIMITS.readingMax}
      step="1"
      bind:value={question.reading}
      aria-valuetext={tr('admin.quizzes.seconds', { count: question.reading })}
    />
    <span class="text-micro text-muted">{tr('admin.quizzes.settings.readingHint')}</span>
  </label>
</div>
