<!--
  "End the lecture?" — asked by the cross on a running lecture's tab
  (SessionScreen · `closeTab`). The same plate as the bell's question, with a
  danger rule on top: "yes" erases the ink of every page for good.

  A chunk of its own, loaded only when the question is asked: a running
  lecture's cross is pressed by one person in a hundred rooms, and the plate
  and its words would otherwise ride in every cold room's first transfer
  (tests/browser/room-loading.spec.ts).

  Focus lands on "Cancel": the act cannot be undone, so Enter must not be the
  way to it. The plate swallows its keys, or the presenter's Space and arrows
  would turn the hall's slide under the question (LectureView listens on the
  window). A click on the dimmed room answers "no".
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import { fade } from 'svelte/transition'
  import { controlDisabled } from '@/lib/controls'
  import { prefersReducedMotion } from '@/lib/utils'

  interface Props {
    /** The asker is the presenter: the text speaks of their own lecture. */
    leading: boolean
    /** Who presents, for a host closing someone else's lecture. */
    byName: string
    connected: boolean
    onyes: () => void
    onno: () => void
  }

  let { leading, byName, connected, onyes, onno }: Props = $props()

  /*
   * Focus goes to "Cancel" by hand, not by `autofocus`: Svelte honours that
   * only when nothing is focused, and here the cross that asked still is. Left
   * there, Space and the arrows would reach the presenter's slide under the
   * question, and Space would ask again.
   */
  let cancel = $state<HTMLButtonElement | null>(null)
  $effect(() => {
    cancel?.focus()
  })
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<div
  role="alertdialog"
  aria-modal="true"
  aria-labelledby="end-lecture-title"
  aria-describedby="end-lecture-text"
  tabindex="-1"
  class="fixed inset-0 z-[80] flex items-center justify-center bg-brand/40 p-4"
  transition:fade|global={{ duration: prefersReducedMotion() ? 0 : 140 }}
  onclick={(event) => {
    if (event.target === event.currentTarget) onno()
  }}
  onkeydown={(event) => {
    event.stopPropagation()
    if (event.key === 'Escape') {
      event.preventDefault()
      onno()
    }
  }}
>
  <div class="flex w-full max-w-[460px] flex-col border border-t-2 border-line border-t-danger bg-canvas p-6 shadow-pop">
    <h2 id="end-lecture-title" class="text-head font-black tracking-[-0.01em] text-ink">
      {tr('room.lecture.closeAsk.title')}
    </h2>
    <p id="end-lecture-text" class="pt-2.5 text-ui-lg text-muted">
      {leading ? tr('room.lecture.closeAsk.text') : tr('room.lecture.closeAsk.other', { name: byName })}
    </p>
    {#if !connected}
      <p class="pt-3 text-ui text-danger" role="status">{tr('room.lecture.closeAsk.offline')}</p>
    {/if}
    <div class="flex flex-wrap items-center gap-x-5 gap-y-2 pt-6">
      <button
        type="button"
        class="btn-danger-solid h-11 px-5 text-ui-lg font-bold"
        disabled={controlDisabled(connected)}
        onclick={onyes}
      >
        {tr('room.lecture.closeAsk.yes')}
      </button>
      <button
        type="button"
        bind:this={cancel}
        class="press inline-flex h-11 items-center text-ui-lg font-semibold text-muted hover:text-ink
               focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent
               focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        onclick={onno}
      >
        {tr('room.lecture.closeAsk.no')}
      </button>
    </div>
  </div>
</div>
