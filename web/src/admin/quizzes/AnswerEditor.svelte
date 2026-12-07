<!--
  The answer of one question, by its kind (Paper Q2, «ВАРИАНТЫ»).

  Options A–F with their right ones marked — a radio for «Один ответ»,
  boxes for «Несколько», no mark at all for a poll; the two buttons of
  «Верно / неверно»; the value and its tolerance of «Число»; the accepted
  variants of «Текст»; the items of «Порядок» in the right order, which the
  players get shuffled.

  The question is bound: every field writes straight into the draft, and
  the editor's autosave takes it from there. The numbers are the one
  exception — «0,», «−» and «1e» are on the way to a number, not numbers,
  so the field keeps the text as typed and the draft gets the value once it
  reads.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import { QUIZ_LIMITS, optionLetter, quizId, type QuizQuestion } from '@shared/quizzes'
  import { tick, untrack } from 'svelte'
  import Icon from '@/components/ui/Icon.svelte'
  import { cn } from '@/lib/utils'
  import { numberField, numberWords, readNumber } from '@/admin/quizzes'

  interface Props {
    question: QuizQuestion
  }

  let { question = $bindable() }: Props = $props()

  const kind = $derived(question.kind)
  const isOrder = $derived(kind === 'order')
  const minOptions = $derived(isOrder ? QUIZ_LIMITS.orderMin : QUIZ_LIMITS.optionsMin)
  const maxOptions = $derived(isOrder ? QUIZ_LIMITS.orderMax : QUIZ_LIMITS.optionsMax)
  const inputs: Record<string, HTMLInputElement | null> = {}

  /* -------------------------------------------------------------- options */

  async function addOption(): Promise<void> {
    if (question.options.length >= maxOptions) return
    const id = quizId()
    question.options.push({ id, text: '' })
    await tick()
    inputs[id]?.focus()
  }

  function removeOption(id: string): void {
    if (question.options.length <= minOptions) return
    question.options = question.options.filter((option) => option.id !== id)
    question.correct = question.correct.filter((one) => one !== id)
  }

  function mark(id: string, on: boolean): void {
    if (kind === 'single') question.correct = on ? [id] : []
    else if (kind === 'multiple') {
      question.correct = on
        ? [...question.correct.filter((one) => one !== id), id]
        : question.correct.filter((one) => one !== id)
    }
  }

  function moveOption(index: number, step: number): void {
    const to = index + step
    if (to < 0 || to >= question.options.length) return
    const next = [...question.options]
    ;[next[index], next[to]] = [next[to], next[index]]
    question.options = next
  }

  /** Enter in the last option makes the next one: a list is typed, not clicked. */
  function onOptionKey(event: KeyboardEvent, index: number): void {
    if (event.key !== 'Enter' || event.isComposing) return
    event.preventDefault()
    if (index === question.options.length - 1) void addOption()
    else inputs[question.options[index + 1].id]?.focus()
  }

  /* ------------------------------------------------------------- numbers */

  // Read once: the editor mounts this anew for every question (keyed by its
  // id), and a value typed here must not be rewritten under the cursor.
  let valueText = $state(untrack(() => numberField(question.number.value)))
  let toleranceText = $state(untrack(() => numberField(question.number.tolerance)))
  const valueBad = $derived(readNumber(valueText) === null)
  const toleranceRead = $derived(readNumber(toleranceText))
  const toleranceBad = $derived(toleranceRead === null || toleranceRead < 0)

  function setValue(text: string): void {
    valueText = text
    const value = readNumber(text)
    if (value !== null) question.number = { ...question.number, value }
  }

  function setTolerance(text: string): void {
    toleranceText = text
    const tolerance = readNumber(text)
    if (tolerance !== null && tolerance >= 0) question.number = { ...question.number, tolerance }
  }

  const range = $derived(
    question.number.tolerance > 0
      ? tr('admin.quizzes.answer.numberRange', {
          from: numberWords(question.number.value - question.number.tolerance),
          to: numberWords(question.number.value + question.number.tolerance),
        })
      : tr('admin.quizzes.answer.numberExact', { value: numberWords(question.number.value) }),
  )

  /* -------------------------------------------------------------- texts */

  async function addAccepted(): Promise<void> {
    if (question.accepted.length >= QUIZ_LIMITS.accepted) return
    question.accepted.push('')
    await tick()
    inputs[`accepted-${question.accepted.length - 1}`]?.focus()
  }

  function onAcceptedKey(event: KeyboardEvent, index: number): void {
    if (event.key !== 'Enter' || event.isComposing) return
    event.preventDefault()
    if (index === question.accepted.length - 1) void addAccepted()
    else inputs[`accepted-${index + 1}`]?.focus()
  }

  const ROW = 'flex border transition-colors duration-quick focus-within:border-accent focus-within:shadow-[0_0_0_4px_var(--ring)]'
  const FIELD = 'min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-ui text-ink placeholder:text-faint focus-visible:outline-none'
</script>

{#if kind === 'single' || kind === 'multiple' || kind === 'poll' || kind === 'order'}
  <div class="flex flex-col gap-2">
    <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h3 class="admin-label text-ink">{isOrder ? tr('admin.quizzes.answer.itemsHead') : tr('admin.quizzes.answer.optionsHead')}</h3>
      <p class="text-micro text-muted">{tr(`admin.quizzes.answer.hint.${kind}`, { min: minOptions, max: maxOptions })}</p>
    </div>

    {#if isOrder}
      <p class="text-micro text-muted">{tr('admin.quizzes.answer.orderNote')}</p>
    {/if}

    <div class="flex flex-col gap-2" role={kind === 'single' ? 'radiogroup' : undefined} aria-label={kind === 'single' ? tr('admin.quizzes.answer.rightOne') : undefined}>
      {#each question.options as option, index (option.id)}
        {@const right = (kind === 'single' || kind === 'multiple') && question.correct.includes(option.id)}
        {@const letter = isOrder ? String(index + 1) : optionLetter(index)}
        <div class={cn(ROW, right ? 'border-positive' : 'border-line')}>
          <span
            class={cn(
              'flex w-11 shrink-0 items-center justify-center font-mono text-title font-bold',
              right ? 'bg-positive text-white dark:text-canvas' : 'bg-surface text-brand dark:text-accent',
            )}
            aria-hidden="true"
          >
            {letter}
          </span>
          <input
            bind:this={inputs[option.id]}
            class={cn(FIELD, 'font-semibold')}
            maxlength={QUIZ_LIMITS.option}
            placeholder={isOrder ? tr('admin.quizzes.answer.itemPlaceholder') : tr('admin.quizzes.answer.optionPlaceholder')}
            aria-label={isOrder ? tr('admin.quizzes.answer.itemLabel', { n: letter }) : tr('admin.quizzes.answer.optionLabel', { letter })}
            aria-invalid={!option.text.trim() ? 'true' : undefined}
            bind:value={option.text}
            onkeydown={(event) => onOptionKey(event, index)}
          />
          {#if kind === 'single' || kind === 'multiple'}
            <label
              class={cn(
                'flex w-[120px] shrink-0 cursor-pointer items-center gap-2 border-l px-3.5',
                right ? 'border-positive/40' : 'border-line',
              )}
            >
              <input
                type={kind === 'single' ? 'radio' : 'checkbox'}
                name="quiz-correct-{question.id}"
                class="size-4 shrink-0 cursor-pointer accent-positive"
                checked={right}
                aria-label={tr('admin.quizzes.answer.markRight', { letter })}
                onchange={(event) => mark(option.id, event.currentTarget.checked)}
              />
              <span class={cn('text-micro', right ? 'font-bold text-positive' : 'text-muted')}>
                {tr('admin.quizzes.answer.right')}
              </span>
            </label>
          {/if}
          {#if isOrder}
            <div class="flex shrink-0 items-center border-l border-line">
              <button
                type="button"
                class="admin-icon-btn"
                disabled={index === 0}
                aria-label={tr('admin.quizzes.answer.itemUp', { n: letter })}
                onclick={() => moveOption(index, -1)}
              >
                <Icon name="chevron-up" size={15} />
              </button>
              <button
                type="button"
                class="admin-icon-btn"
                disabled={index === question.options.length - 1}
                aria-label={tr('admin.quizzes.answer.itemDown', { n: letter })}
                onclick={() => moveOption(index, 1)}
              >
                <Icon name="chevron-down" size={15} />
              </button>
            </div>
          {/if}
          <button
            type="button"
            class="admin-icon-btn self-center"
            disabled={question.options.length <= minOptions}
            aria-label={tr('admin.quizzes.answer.removeOption', { letter })}
            onclick={() => removeOption(option.id)}
          >
            <Icon name="x" size={14} />
          </button>
        </div>
      {/each}
    </div>

    <div class="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
      <button type="button" class="admin-link" disabled={question.options.length >= maxOptions} onclick={() => void addOption()}>
        {isOrder ? tr('admin.quizzes.answer.addItem') : tr('admin.quizzes.answer.addOption')}
      </button>
      <span class="text-micro text-muted">{tr('admin.quizzes.answer.marksHint')}</span>
    </div>
  </div>
{:else if kind === 'truefalse'}
  <div class="flex flex-col gap-2">
    <h3 class="admin-label text-ink" id="quiz-truth-{question.id}">{tr('admin.quizzes.answer.truthHead')}</h3>
    <div class="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="quiz-truth-{question.id}">
      {#each [true, false] as value (value)}
        {@const on = question.truth === value}
        <button
          type="button"
          role="radio"
          aria-checked={on}
          class={cn(
            'inline-flex min-h-12 min-w-[180px] items-center gap-3 border px-4 text-ui font-semibold transition-colors duration-quick',
            on ? 'border-positive bg-positive/10 text-positive' : 'border-line bg-surface text-ink hover:bg-raised',
          )}
          onclick={() => (question.truth = value)}
        >
          <span class={cn('flex size-4 shrink-0 items-center justify-center rounded-full border-[1.5px]', on ? 'border-[5px] border-positive' : 'border-faint')} aria-hidden="true"></span>
          {value ? tr('admin.quizzes.answer.true') : tr('admin.quizzes.answer.false')}
        </button>
      {/each}
    </div>
  </div>
{:else if kind === 'number'}
  <div class="flex flex-col gap-2">
    <h3 class="admin-label text-ink">{tr('admin.quizzes.answer.numberHead')}</h3>
    <div class="flex flex-wrap items-start gap-3">
      <label class="flex min-w-0 flex-[1_1_200px] flex-col gap-1.5">
        <span class="text-micro text-muted">{tr('admin.quizzes.answer.value')}</span>
        <input
          class="field font-mono"
          inputmode="decimal"
          aria-invalid={valueBad ? 'true' : undefined}
          value={valueText}
          oninput={(event) => setValue(event.currentTarget.value)}
        />
      </label>
      <label class="flex min-w-0 flex-[1_1_160px] flex-col gap-1.5">
        <span class="text-micro text-muted">{tr('admin.quizzes.answer.tolerance')}</span>
        <input
          class="field font-mono"
          inputmode="decimal"
          aria-invalid={toleranceBad ? 'true' : undefined}
          value={toleranceText}
          oninput={(event) => setTolerance(event.currentTarget.value)}
        />
      </label>
    </div>
    {#if valueBad || toleranceBad}
      <p class="text-micro text-danger" role="alert">{tr('admin.quizzes.answer.notNumber')}</p>
    {:else}
      <p class="text-micro text-muted">{range}</p>
    {/if}
  </div>
{:else if kind === 'text'}
  <div class="flex flex-col gap-2">
    <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h3 class="admin-label text-ink">{tr('admin.quizzes.answer.acceptedHead')}</h3>
      <p class="text-micro text-muted">{tr('admin.quizzes.answer.acceptedHint', { max: QUIZ_LIMITS.accepted })}</p>
    </div>
    {#each question.accepted as _, index (index)}
      <div class={cn(ROW, 'border-line')}>
        <span class="flex w-11 shrink-0 items-center justify-center bg-surface text-positive" aria-hidden="true">
          <Icon name="check" size={15} />
        </span>
        <input
          bind:this={inputs[`accepted-${index}`]}
          class={FIELD}
          maxlength={QUIZ_LIMITS.textAnswer}
          placeholder={tr('admin.quizzes.answer.acceptedPlaceholder')}
          aria-label={tr('admin.quizzes.answer.acceptedLabel', { n: index + 1 })}
          bind:value={question.accepted[index]}
          onkeydown={(event) => onAcceptedKey(event, index)}
        />
        <button
          type="button"
          class="admin-icon-btn self-center"
          aria-label={tr('admin.quizzes.answer.removeAccepted', { n: index + 1 })}
          onclick={() => (question.accepted = question.accepted.filter((__, i) => i !== index))}
        >
          <Icon name="x" size={14} />
        </button>
      </div>
    {/each}
    <div class="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
      <button type="button" class="admin-link" disabled={question.accepted.length >= QUIZ_LIMITS.accepted} onclick={() => void addAccepted()}>
        {tr('admin.quizzes.answer.addAccepted')}
      </button>
      <span class="text-micro text-muted">{tr('admin.quizzes.answer.normalized')}</span>
    </div>
  </div>
{/if}
