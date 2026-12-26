<!--
  S3, S7 · a question on the phone: the whole prompt, the visualization unless
  it is the projector's alone, and every option with its full text — the back
  row reads its own screen, not the wall (docs/architecture/quizzes.md · §0).

  While the question is `reading`, the options are not there yet and a line
  counts down to them. Once the player has answered, the controls give way to
  «Ответ принят» with the answer as it was sent, so nobody wonders whether the
  tap counted.

  Keyed by the question in the parent: a new question is a new draft. Not by
  the phase — the reading view carries no options, and they arrive with `open`
  for the same question; the chart sheet a player opened while reading stays.
-->
<script lang="ts">
  import { formatNumber, tr } from '@shared/i18n'
  import type { QuizQuestionPublic } from '@shared/quiz-protocol'
  import { QUIZ_LIMITS, type QuizAnswer } from '@shared/quizzes'
  import { untrack } from 'svelte'
  import { countdownSeconds, type AnswerState } from '@/lib/quiz-live.svelte'
  import OptionLetter from '../OptionLetter.svelte'
  import QuizMedia from '../QuizMedia.svelte'
  import QuizText from '../QuizText.svelte'
  import AnswerRows from './AnswerRows.svelte'
  import MediaSheet from './MediaSheet.svelte'
  import OrderInput from './OrderInput.svelte'
  import { answerLines, draftAnswer, freshDraft, letterOf, numberInput, parseNumberAnswer, toggleOption } from './answer'

  interface Props {
    question: QuizQuestionPublic
    index: number
    /** `reading` — options not yet; `open` — answer now. */
    phase: 'reading' | 'open'
    /** When the options appear (reading). */
    opensAt: number
    answered: number
    players: number
    answer: AnswerState
    now: number
    mediaUrl: (file: string) => string
    onanswer: (answer: QuizAnswer) => void
  }

  let { question, index, phase, opensAt, answered, players, answer, now, mediaUrl, onanswer }: Props = $props()

  let draft = $state(untrack(() => freshDraft(question)))
  let numberTouched = $state(false)
  let expanded = $state(false)

  // The options arrive with `open` (the reading view has none): an order
  // question's draft starts from them then, not from the empty list.
  $effect(() => {
    const ids = question.options.map((option) => option.id)
    untrack(() => {
      if (draft.order.length !== ids.length) draft.order = ids
    })
  })

  const mine = $derived(answer.question === index ? answer : null)
  const sent = $derived(mine !== null && (mine.status === 'sending' || mine.status === 'taken'))
  const late = $derived(mine?.status === 'late')
  const readingLeft = $derived(countdownSeconds(opensAt, now))
  const numberValue = $derived(parseNumberAnswer(draft.number))
  const ready = $derived(draftAnswer(question.kind, draft) !== null)

  const words = {
    right: tr('quiz.answer.true'),
    wrong: tr('quiz.answer.false'),
    number: (value: number) => formatNumber(value, { maximumFractionDigits: 10 }),
  }
  const sentLines = $derived(mine?.answer ? answerLines(question, mine.answer, words) : [])
  const tolerance = $derived(
    question.kind === 'number' && question.tolerance !== null && question.tolerance > 0
      ? tr('quiz.answer.tolerance', { value: formatNumber(question.tolerance, { maximumFractionDigits: 10 }) })
      : null,
  )

  const label = $derived(question.kind === 'single' ? null : tr(`quiz.kind.${question.kind}`))
  const hint = $derived(
    question.kind === 'text' ? tr('quiz.hint.text', { max: QUIZ_LIMITS.textAnswer }) : tr(`quiz.hint.${question.kind}`),
  )
  const problemText = $derived(
    mine?.problem === 'bad_answer' || mine?.problem === 'too_fast'
      ? tr(`quiz.answer.problem.${mine.problem}`)
      : mine?.problem && mine.status === 'idle'
        ? tr('quiz.answer.problem.other')
        : null,
  )

  function pick(id: string): void {
    if (sent) return
    if (question.kind === 'multiple') draft.picked = toggleOption(draft.picked, id)
    else if (question.kind === 'single' || question.kind === 'poll') onanswer({ kind: question.kind, option: id })
  }

  function submit(event?: SubmitEvent): void {
    event?.preventDefault()
    numberTouched = true
    if (sent) return
    const built = draftAnswer(question.kind, draft)
    if (built) onanswer(built)
  }

  /** The decimal keypad of iOS has no minus: the sign is a button of its own. */
  function flipSign(): void {
    const text = draft.number.trim()
    draft.number = text.startsWith('-') || text.startsWith('−') ? text.slice(1) : `-${text}`
  }
  /**
   * The field holds what the answer can be, whatever was typed or pasted:
   * the filtered text goes back into it. Only into the draft, the field kept
   * «12abc» on screen while the answer said 12 — and `value={draft.number}`
   * does not repaint when the filter leaves the draft as it was.
   */
  function onNumberInput(event: Event & { currentTarget: HTMLInputElement }): void {
    const field = event.currentTarget
    const next = numberInput(field.value)
    if (field.value !== next) field.value = next
    draft.number = next
  }
</script>

<div class="question-layout">
  <section class="flex min-w-0 flex-col gap-[14px] px-5 pb-5 pt-6 prompt">
    {#if label}
      <p class="text-sm font-bold uppercase leading-5 tracking-label text-accent-text">{label}</p>
    {/if}
    <h1 class="text-[24px] font-black leading-[28px] question-title tracking-[-0.02em] text-ink [overflow-wrap:anywhere]">
      <QuizText text={question.prompt} />
    </h1>
    {#if question.media?.kind === 'chart'}
      <!-- The whole thumbnail is the tap target; «развернуть» says so (S3). -->
      <button type="button" class="flex flex-col gap-1 bg-surface px-3 pb-2 pt-3 text-left" onclick={() => (expanded = true)}>
        <QuizMedia media={question.media} {mediaUrl} surface="phone" chartLabel={tr('quiz.chartLabel')} class="pointer-events-none w-full" />
        <span class="self-end font-mono text-sm font-bold leading-5 text-accent-text">{tr('quiz.media.expand')}</span>
      </button>
    {:else if question.media}
      <QuizMedia media={question.media} {mediaUrl} surface="phone" chartLabel={tr('quiz.chartLabel')} />
    {/if}
  </section>

  {#if expanded && question.media}
    <MediaSheet media={question.media} {mediaUrl} onclose={() => (expanded = false)} />
  {/if}

  <div class="min-w-0 answers">
    {#if phase === 'reading'}
      <p class="px-5 pt-2 text-[20px] font-bold leading-7 text-muted" aria-live="polite">
        {readingLeft > 0 ? tr('quiz.reading.options', { count: readingLeft }) : tr('quiz.reading.soon')}
      </p>
    {:else if sent && mine}
      <section class="flex flex-col gap-4 px-5 pt-1" aria-live="polite">
        <p class="flex items-center gap-3 text-[28px] font-black leading-[34px] tracking-[-0.02em] {mine.status === 'taken' ? 'text-ink' : 'text-muted'}">
          <svg class="size-7 shrink-0 {mine.status === 'taken' ? 'text-positive' : 'text-faint'}" viewBox="0 0 34 34" aria-hidden="true">
            <path d="M6 18l7 7L28 9" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="square" />
          </svg>
          {mine.status === 'taken' ? tr('quiz.answer.taken') : tr('quiz.answer.sending')}
        </p>
        <p class="text-sm font-bold uppercase leading-5 tracking-label text-muted">{tr('quiz.answer.yours')}</p>
        <AnswerRows lines={sentLines} tone="picked" />
        <p class="text-[14px] leading-[18px] text-muted">{tr('quiz.answer.waiting', { answered, players })}</p>
      </section>
    {:else if late}
      <p class="px-5 pt-2 text-[20px] font-bold leading-7 text-danger" role="status">{tr('quiz.answer.late')}</p>
    {:else}
      {#if question.kind === 'single' || question.kind === 'multiple' || question.kind === 'poll'}
        <ul class="flex flex-col gap-2 px-5">
          {#each question.options as option, i (option.id)}
            {@const on = draft.picked.includes(option.id)}
            <li>
              <button
                type="button"
                class="flex min-h-[68px] w-full bg-canvas hover:bg-raised focus-visible:outline-primary choice text-left transition-colors duration-quick active:bg-surface {on ? 'border-2 border-primary' : 'border border-line'}"
                aria-pressed={question.kind === 'multiple' ? on : undefined}
                onclick={() => pick(option.id)}
              >
                <OptionLetter letter={letterOf(question, option.id, i)} state={on ? 'picked' : 'idle'} />
                <span class="flex min-w-0 grow items-center px-[14px] py-2 text-[17px] font-bold leading-[22px] choice-label text-ink [overflow-wrap:anywhere]">
                  <QuizText text={option.text} />
                </span>
              </button>
            </li>
          {/each}
        </ul>
        {#if question.kind === 'multiple'}
          <div class="px-5 pt-4">
            <button
              type="button"
              class="flex h-14 w-full items-center justify-center bg-primary text-[15px] font-black uppercase leading-[18px] tracking-label text-primary-ink disabled:opacity-40"
              disabled={!ready}
              onclick={() => submit()}
            >
              {tr('quiz.answer.submit')}
            </button>
          </div>
        {/if}
      {:else if question.kind === 'truefalse'}
        <div class="grid grid-cols-2 gap-2 px-5">
          {#each [true, false] as value (value)}
            <button
              type="button"
              class="flex min-h-[132px] hover:bg-raised flex-col items-center justify-center gap-3 border border-line bg-canvas text-[22px] font-black leading-7 text-ink active:bg-surface"
              onclick={() => onanswer({ kind: 'truefalse', value })}
            >
              <svg class="size-9 {value ? 'text-positive' : 'text-danger'}" viewBox="0 0 34 34" aria-hidden="true">
                {#if value}
                  <path d="M6 18l7 7L28 9" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="square" />
                {:else}
                  <path d="M8 8l18 18M26 8L8 26" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="square" />
                {/if}
              </svg>
              {value ? tr('quiz.answer.true') : tr('quiz.answer.false')}
            </button>
          {/each}
        </div>
      {:else if question.kind === 'number'}
        <form class="flex flex-col gap-4 px-5" onsubmit={submit} novalidate>
          <div class="flex h-[84px] items-center border border-primary bg-surface pl-5">
            <input
              class="h-full min-w-0 grow bg-transparent font-mono text-[32px] font-bold leading-[40px] numeric text-ink placeholder:text-faint focus:outline-none"
              value={draft.number}
              oninput={onNumberInput}
              inputmode="decimal"
              enterkeyhint="send"
              autocomplete="off"
              placeholder="0"
              aria-label={tr('quiz.answer.numberLabel')}
              aria-describedby={tolerance ? 'quiz-number-tolerance' : undefined}
              aria-invalid={numberTouched && draft.number !== '' && numberValue === null}
            />
            {#if tolerance}
              <span id="quiz-number-tolerance" class="max-w-[40%] shrink-0 px-2 text-[14px] leading-4 text-muted">{tolerance}</span>
            {/if}
            <button
              type="button"
              class="flex h-full w-14 shrink-0 items-center justify-center border-l border-line font-mono text-[24px] font-bold text-ink"
              aria-label="±"
              onclick={flipSign}>±</button
            >
          </div>
          {#if numberTouched && draft.number.trim() !== '' && numberValue === null}
            <p class="text-[14px] leading-[18px] text-danger" role="alert">{tr('quiz.answer.numberBad')}</p>
          {/if}
          <button
            type="submit"
            class="flex h-14 items-center justify-center bg-primary text-[15px] font-black uppercase leading-[18px] tracking-label text-primary-ink disabled:opacity-40"
            disabled={!ready}
          >
            {tr('quiz.answer.submit')}
          </button>
        </form>
      {:else if question.kind === 'text'}
        <form class="flex flex-col gap-4 px-5" onsubmit={submit} novalidate>
          <input
            class="h-16 w-full border border-primary bg-canvas px-4 text-[20px] font-bold leading-6 text-ink placeholder:font-normal placeholder:text-faint focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            bind:value={draft.text}
            maxlength={QUIZ_LIMITS.textAnswer}
            enterkeyhint="send"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            placeholder={tr('quiz.answer.textPlaceholder')}
            aria-label={tr('quiz.answer.textLabel')}
          />
          <button
            type="submit"
            class="flex h-14 items-center justify-center bg-primary text-[15px] font-black uppercase leading-[18px] tracking-label text-primary-ink disabled:opacity-40"
            disabled={!ready}
          >
            {tr('quiz.answer.submit')}
          </button>
        </form>
      {:else if question.kind === 'order'}
        <div class="flex flex-col gap-4 px-5">
          <OrderInput options={question.options} order={draft.order} onchange={(next) => (draft.order = next)} />
          <button
            type="button"
            class="mt-1 flex h-14 items-center justify-center bg-primary text-[15px] font-black uppercase leading-[18px] tracking-label text-primary-ink disabled:opacity-40"
            disabled={!ready}
            onclick={() => submit()}
          >
            {tr('quiz.answer.done')}
          </button>
        </div>
      {/if}

      {#if problemText}
        <p class="px-5 pt-3 text-[14px] leading-[18px] text-danger" role="alert">{problemText}</p>
      {/if}
      <p class="px-5 pt-4 text-center text-[15px] leading-[22px] text-muted hint">{hint}</p>
    {/if}
  </div>
</div>

<style>
  @media (min-width: 640px) {
    .numeric { font-size: 44px; line-height: 54px; }
  }
  @media (min-width: 768px) {
    .question-title { font-size: 32px; line-height: 38px; }
    .choice-label { font-size: 20px; line-height: 1.75rem; }
  }
  @media (min-width: 1024px) {
    .question-layout {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-items: start;
      gap: 2.5rem;
      padding-top: 2.5rem;
    }
    .prompt { gap: 1.5rem; padding-top: 0; }
    .answers { border-left: 1px solid rgb(var(--line)); padding-left: 1.25rem; }
    .choice { min-height: 84px; }
    .hint { text-align: left; }
  }
  @media (min-width: 1280px) {
    .question-title { font-size: 40px; line-height: 46px; }
  }
</style>
