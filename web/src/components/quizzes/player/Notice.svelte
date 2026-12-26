<!--
  The two ends a game can reach without a final: the host removed this player,
  or the run is gone. Calm on purpose — a phone in a lecture hall that turns
  red and shouts is read by the neighbours too.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import Wordmark from '@/components/ui/Wordmark.svelte'

  interface Props {
    kind: 'kicked' | 'gone'
    /** Back to the PIN boxes; only for a run that is gone. */
    onagain?: () => void
  }

  let { kind, onagain }: Props = $props()
</script>

<main class="mx-auto flex min-h-full w-full max-w-[1000px] reading-ui flex-col bg-canvas px-6 pb-10 pt-5">
  <Wordmark tone="onLight" />
  <section class="flex flex-col gap-4 pt-[18vh]" role="status">
    <h1 class="text-[34px] font-black leading-[38px] tracking-[-0.03em] text-ink">
      {kind === 'kicked' ? tr('quiz.kicked.title') : tr('quiz.gone.title')}
    </h1>
    <p class="max-w-[50ch] text-[17px] leading-[26px] text-muted">
      {kind === 'kicked' ? tr('quiz.kicked.note') : tr('quiz.gone.note')}
    </p>
  </section>
  {#if kind === 'gone' && onagain}
    <button
      type="button"
      class="mt-10 flex h-14 items-center justify-center border border-primary text-[15px] font-black uppercase leading-[18px] tracking-label text-ink"
      onclick={onagain}
    >
      {tr('quiz.gone.again')}
    </button>
  {/if}
</main>
