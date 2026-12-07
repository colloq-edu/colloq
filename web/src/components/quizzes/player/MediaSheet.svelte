<!--
  S3 · «развернуть»: a question's chart over the whole phone, at the
  projector's height and with its full axes (QuizMedia's `projector` surface:
  400 px, five ticks a side, the larger type). The 200 px thumbnail under the
  prompt is enough to recognise the chart, not always to read a value off it.

  Closed by the button, by Esc, and by the phone's own «back»: the sheet puts
  an entry of its own in the history — same address, a mark in the state, as
  the council's console does (council/pult/PultWindow.svelte · toWork) — so
  the gesture people use to close things closes it instead of leaving the
  game. App's popstate listener sees the same path and changes nothing.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import type { QuizMedia as Media } from '@shared/quizzes'
  import { untrack } from 'svelte'
  import QuizMedia from '../QuizMedia.svelte'

  interface Props {
    media: Media
    mediaUrl: (file: string) => string
    onclose: () => void
  }

  let { media, mediaUrl, onclose }: Props = $props()

  let closeButton: HTMLButtonElement | undefined = $state()
  /** Our history entry is gone: popped by «back», or being removed by us. */
  let left = false

  $effect(() => {
    history.pushState({ ...(history.state ?? {}), quizSheet: true }, '', location.href)
    const onPop = (): void => {
      left = true
      onclose()
    }
    window.addEventListener('popstate', onPop)
    // Untracked: the entry is pushed once, whatever the button does later.
    untrack(() => closeButton?.focus())
    return () => {
      window.removeEventListener('popstate', onPop)
      // Closed some other way — the question moved on under the sheet: take
      // our entry back out, or the next «back» would be a step to nowhere.
      if (!left) {
        left = true
        history.back()
      }
    }
  })

  function close(): void {
    if (left) return onclose()
    left = true
    // Through history, so the entry does not stay behind. The sheet is gone
    // by the time that popstate arrives, so it is closed here.
    history.back()
    onclose()
  }

  function onkeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="fixed inset-0 z-40 flex flex-col bg-canvas" role="dialog" aria-modal="true" aria-label={tr('quiz.chartLabel')}>
  <div class="flex shrink-0 items-center justify-end border-b border-line">
    <button
      type="button"
      bind:this={closeButton}
      class="flex h-14 items-center gap-2 px-5 text-[15px] font-black uppercase leading-[18px] tracking-label text-ink"
      onclick={close}
    >
      {tr('quiz.media.close')}
      <svg class="size-4" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" />
      </svg>
    </button>
  </div>
  <div class="flex min-h-0 grow items-center overflow-auto bg-surface px-3 py-6">
    <QuizMedia {media} {mediaUrl} surface="projector" chartLabel={tr('quiz.chartLabel')} class="w-full" />
  </div>
</div>
