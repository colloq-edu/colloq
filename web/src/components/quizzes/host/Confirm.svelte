<!--
  A question the projector asks before an act that cannot be taken back:
  removing a player, ending the quiz. On the stage, so it scales with
  everything else and is readable from the lectern; the safe answer has the
  focus, so a reflexive Enter cancels.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'

  interface Props {
    title: string
    note: string
    confirm: string
    onconfirm: () => void
    oncancel: () => void
  }

  let { title, note, confirm, onconfirm, oncancel }: Props = $props()

  let cancelButton: HTMLButtonElement | undefined = $state()

  $effect(() => {
    cancelButton?.focus()
  })

  function onkeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault()
      oncancel()
    }
  }

  /**
   * Keys inside the dialog stay in it — Space on «Отмена» must not also move
   * the quiz on — and that stop keeps them from the window too, Escape
   * included: so Escape is answered here as well, not only by the window
   * (which still takes it when the focus is outside the dialog).
   */
  function onDialogKeydown(event: KeyboardEvent): void {
    onkeydown(event)
    event.stopPropagation()
  }
</script>

<svelte:window {onkeydown} />

<div class="absolute inset-0 z-30 flex items-center justify-center bg-canvas/85" role="presentation" onclick={oncancel}>
  <div
    class="flex w-[680px] flex-col gap-5 border border-brand-2/60 bg-surface p-12"
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="quiz-confirm-title"
    aria-describedby="quiz-confirm-note"
    tabindex="-1"
    onclick={(event) => event.stopPropagation()}
    onkeydown={onDialogKeydown}
  >
    <h2 id="quiz-confirm-title" class="text-[34px] font-black leading-[42px] tracking-[-0.02em] text-ink [overflow-wrap:anywhere]">{title}</h2>
    <p id="quiz-confirm-note" class="text-[20px] leading-7 text-muted">{note}</p>
    <div class="flex items-center gap-4 pt-4">
      <button type="button" class="h-14 bg-danger px-8 text-[16px] font-black uppercase tracking-label text-canvas" onclick={onconfirm}>
        {confirm}
      </button>
      <button
        type="button"
        bind:this={cancelButton}
        class="h-14 border border-brand-2/60 px-8 text-[16px] font-black uppercase tracking-label text-ink"
        onclick={oncancel}
      >
        {tr('quiz.host.cancel')}
      </button>
    </div>
  </div>
</div>
