<!--
  «Предпросмотр» (Paper Q2): the current question at the size of the room's
  screen, as the hall will see it — and, a press away, as it sees the answer.
  ← and → walk the questions without leaving it.

  A native modal <dialog>: the browser keeps the focus inside it and makes
  the editor behind it inert; Esc closes it, as every sheet of the panel.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import type { QuizQuestion } from '@shared/quizzes'
  import { onMount } from 'svelte'
  import Icon from '@/components/ui/Icon.svelte'
  import ProjectorSlide from './ProjectorSlide.svelte'

  interface Props {
    questions: readonly QuizQuestion[]
    start: number
    title: string
    mediaUrl: (id: string) => string
    onclose: (index: number) => void
  }

  let { questions, start, title, mediaUrl, onclose }: Props = $props()

  let dialog: HTMLDialogElement
  let index = $state(0)
  let reveal = $state(false)
  const question = $derived(questions[Math.min(index, questions.length - 1)])

  function go(step: number): void {
    const next = index + step
    if (next < 0 || next >= questions.length) return
    index = next
    reveal = false
  }

  onMount(() => {
    index = Math.max(0, Math.min(start, questions.length - 1))
    dialog.showModal()
    return () => dialog.close()
  })
</script>

<dialog
  bind:this={dialog}
  class="m-auto h-[min(94dvh,1040px)] max-h-none w-[min(96vw,1680px)] max-w-none overflow-hidden border border-line bg-canvas p-0 text-ink shadow-pop backdrop:bg-brand/60"
  aria-labelledby="quiz-preview-title"
  oncancel={(event) => {
    event.preventDefault()
    onclose(index)
  }}
  onkeydown={(event) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
    if (event.key === 'ArrowLeft') go(-1)
    else if (event.key === 'ArrowRight') go(1)
  }}
>
  <div class="flex h-full flex-col">
    <header class="flex shrink-0 flex-wrap items-center gap-3 border-b border-line px-5 py-3">
      <h2 id="quiz-preview-title" class="min-w-0 flex-1 truncate text-title font-bold">
        {tr('admin.quizzes.preview.title', { n: index + 1, total: questions.length })}
      </h2>
      <button type="button" class="btn-outline" disabled={index === 0} onclick={() => go(-1)}>
        <Icon name="chevron-left" size={14} />
        {tr('admin.quizzes.preview.previous')}
      </button>
      <button type="button" class="btn-outline" disabled={index >= questions.length - 1} onclick={() => go(1)}>
        {tr('admin.quizzes.preview.next')}
        <Icon name="chevron-right" size={14} />
      </button>
      <button type="button" class="btn-outline" aria-pressed={reveal} onclick={() => (reveal = !reveal)}>
        {reveal ? tr('admin.quizzes.preview.hideAnswer') : tr('admin.quizzes.preview.showAnswer')}
      </button>
      <button
        type="button"
        class="admin-icon-btn"
        aria-label={tr('admin.quizzes.preview.close')}
        onclick={() => onclose(index)}
      >
        <Icon name="x" size={16} />
      </button>
    </header>
    <div class="flex min-h-0 flex-1 items-center justify-center bg-surface p-5">
      {#if question}
        <div class="w-full" style="max-width: calc((min(94dvh, 1040px) - 120px) * 16 / 9)">
          <ProjectorSlide {question} {index} total={questions.length} {title} {mediaUrl} {reveal} />
        </div>
      {/if}
    </div>
    <p class="shrink-0 border-t border-line px-5 py-2.5 text-micro text-muted">{tr('admin.quizzes.preview.keys')}</p>
  </div>
</dialog>
