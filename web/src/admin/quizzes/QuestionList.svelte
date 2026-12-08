<!--
  The editor's left column (Paper Q2): the questions in the order the hall
  gets them — number, the prompt's first words, the kind and its
  visualization, the time — and the way to add one.

  The order is changed by dragging a row, or from the keyboard with Alt+↑/↓
  on a focused row (the same press moves it again; focus stays on it, and a
  live region says where it went). ↑/↓ alone walk the rows. A question that
  cannot be played yet carries its mark here, so a draft's gaps are visible
  without opening every question.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import { QUIZ_LIMITS, type QuizProblem, type QuizQuestion } from '@shared/quizzes'
  import { tick } from 'svelte'
  import Icon from '@/components/ui/Icon.svelte'
  import { cn } from '@/lib/utils'
  import { clockWords, plainText, problemWords, questionNote, questionNumber, quizSeconds, secondsShort } from '@/admin/quizzes'

  interface Props {
    questions: readonly QuizQuestion[]
    selected: string | null
    problems: Record<string, QuizProblem[]>
    onselect: (id: string) => void
    onmove: (from: number, to: number) => void
    onadd: () => void
  }

  let { questions, selected, problems, onselect, onmove, onadd }: Props = $props()

  let dragging = $state<string | null>(null)
  let over = $state<string | null>(null)
  /** What the last keyboard move did, for a screen reader. */
  let said = $state('')
  const rows: Record<string, HTMLButtonElement | null> = {}

  const full = $derived(questions.length >= QUIZ_LIMITS.questions)

  async function focusRow(id: string): Promise<void> {
    await tick()
    rows[id]?.focus()
  }

  function onkey(event: KeyboardEvent, index: number, id: string): void {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    const step = event.key === 'ArrowUp' ? -1 : 1
    const to = index + step
    if (to < 0 || to >= questions.length) return
    event.preventDefault()
    if (event.altKey) {
      onmove(index, to)
      said = tr('admin.quizzes.list.moved', { from: index + 1, to: to + 1 })
      void focusRow(id)
    } else {
      void focusRow(questions[to].id)
    }
  }

  function drop(target: number): void {
    const id = dragging
    dragging = null
    over = null
    if (id === null) return
    const from = questions.findIndex((question) => question.id === id)
    if (from >= 0 && from !== target) onmove(from, target)
  }
</script>

<div class="flex h-full flex-col">
  <div class="flex items-baseline justify-between gap-3 px-5 pb-2.5 pt-5">
    <h2 class="admin-label text-ink">{tr('admin.quizzes.list.head')}</h2>
    <span class="font-mono text-micro text-muted">
      {questions.length} · {clockWords(quizSeconds(questions))}
    </span>
  </div>

  <!-- The list scrolls inside the column: without it a long quiz spills past the
       column's height and the add button below is drawn over the rows. -->
  <ol class="min-h-0 flex-1 overflow-y-auto overscroll-contain" aria-label={tr('admin.quizzes.list.head')}>
    {#each questions as question, index (question.id)}
      {@const on = question.id === selected}
      {@const wrong = problems[question.id] ?? []}
      <li
        class={cn(
          'relative',
          dragging === question.id && 'opacity-50',
          over === question.id && dragging !== question.id && 'shadow-[inset_0_2px_0_rgb(var(--accent))]',
        )}
        draggable="true"
        ondragstart={(event) => {
          dragging = question.id
          event.dataTransfer?.setData('text/plain', question.id)
          if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
        }}
        ondragover={(event) => {
          if (dragging === null) return
          event.preventDefault()
          over = question.id
        }}
        ondragleave={() => {
          if (over === question.id) over = null
        }}
        ondrop={(event) => {
          event.preventDefault()
          drop(index)
        }}
        ondragend={() => {
          dragging = null
          over = null
        }}
      >
        <button
          type="button"
          bind:this={rows[question.id]}
          aria-current={on ? 'true' : undefined}
          aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
          class={cn(
            'flex w-full cursor-grab items-start gap-2.5 border-l-[3px] py-2.5 pl-[17px] pr-4 text-left transition-colors duration-quick',
            'focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-accent/30',
            on ? 'border-accent bg-canvas' : 'border-transparent hover:bg-raised/60',
          )}
          onclick={() => onselect(question.id)}
          onkeydown={(event) => onkey(event, index, question.id)}
        >
          <span
            class={cn(
              'w-7 shrink-0 font-mono text-2xs font-bold',
              wrong.length > 0 ? 'text-warning' : on ? 'text-accent-text' : 'text-muted',
            )}
          >
            {questionNumber(index)}
          </span>
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class={cn('quiz-excerpt text-2xs text-ink', on && 'font-semibold', !question.prompt.trim() && 'italic text-faint')}>
              {plainText(question.prompt) || tr('admin.quizzes.list.noPrompt')}
            </span>
            <span class="truncate text-micro text-muted">{questionNote(question)}</span>
            {#if wrong.length > 0}
              <span class="flex items-center gap-1 text-micro text-warning">
                <Icon name="alert" size={12} class="shrink-0" />
                <span class="truncate">{problemWords(wrong[0])}</span>
              </span>
            {/if}
          </span>
          <span class="w-11 shrink-0 text-right font-mono text-micro text-muted">{secondsShort(question.timeLimit)}</span>
        </button>
      </li>
    {/each}
  </ol>

  <div class="flex flex-col gap-2 border-t border-line px-5 pb-5 pt-3.5">
    <button
      type="button"
      class="btn btn-caps w-full gap-2 border border-dashed border-faint text-brand hover:bg-raised dark:text-accent"
      disabled={full}
      onclick={onadd}
    >
      <Icon name="plus" size={14} />
      {tr('admin.quizzes.list.add')}
    </button>
    <p class="text-micro text-muted">
      {full ? tr('admin.quizzes.list.full', { max: QUIZ_LIMITS.questions }) : tr('admin.quizzes.list.dragHint')}
    </p>
  </div>
  <p class="sr-only" aria-live="polite">{said}</p>
</div>

<style>
  /* Two lines of the prompt at most: the column is a list to find a question in, not to read it. */
  .quiz-excerpt {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
</style>
