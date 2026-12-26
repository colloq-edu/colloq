<!--
  The phone's top strip (S3, S7): the question's number, the player's name and
  score, and the time left as a bar with seconds.

  The bar is drawn from the server's `closesAt` through the corrected clock
  (lib/quiz-live.svelte.ts · serverClock), never from when this phone happened
  to receive the question: a phone that woke up late must show the time the
  server will actually allow, not a fresh twenty seconds.
-->
<script lang="ts">
  import { formatNumber, tr } from '@shared/i18n'
  import { countdownSeconds, timeLeftShare } from '@/lib/quiz-live.svelte'
  import { questionNumber } from '../host/host'

  interface Props {
    index: number | null
    total: number
    name: string
    score: number
    /** The open window of the question; null — no timer (reading, reveal, board). */
    window: { opensAt: number; closesAt: number } | null
    /** The server's clock, ticking. */
    now: number
  }

  let { index, total, name, score, window: open, now }: Props = $props()

  const share = $derived(open ? timeLeftShare(open.opensAt, open.closesAt, now) : 1)
  const seconds = $derived(open ? countdownSeconds(open.closesAt, now) : null)
  const urgent = $derived(seconds !== null && seconds <= 5)
</script>

<div class="sticky top-0 z-10 flex flex-col gap-[10px] bg-canvas px-5 pb-2 pt-4 strip">
  <div class="flex items-baseline justify-between gap-4">
    <span class="shrink-0 font-mono text-[14px] stat font-bold leading-4 text-ink">
      {index !== null ? questionNumber(index, total) : ''}
    </span>
    <span class="flex min-w-0 items-baseline gap-2">
      <span class="truncate text-[14px] stat font-semibold leading-4 text-muted">{name}</span>
      <span class="shrink-0 font-mono text-[14px] stat font-bold leading-4 text-ink">{formatNumber(score)}</span>
    </span>
  </div>
  <div class="flex h-4 shrink-0 items-center gap-[10px]">
    <div class="flex h-1 grow track bg-raised" aria-hidden="true">
      <div
        class="h-full transition-[width] duration-200 ease-linear {open === null ? 'bg-line' : urgent ? 'bg-warning' : 'bg-accent'}"
        style:width="{(share * 100).toFixed(2)}%"
      ></div>
    </div>
    <span
      class="w-14 shrink-0 timer text-right font-mono text-[14px] stat font-bold leading-4 {urgent ? 'text-warning' : 'text-accent-text'}"
      role="timer"
      aria-live="off"
    >
      {seconds !== null ? tr('quiz.seconds', { value: seconds }) : ''}
    </span>
  </div>
</div>

<style>
  @media (min-width: 1024px) {
    .strip { gap: 1.25rem; padding-bottom: 1rem; }
    .stat { font-size: 18px; line-height: 1.5rem; }
    .timer { width: 5rem; }
    .track { height: 0.5rem; }
  }
</style>
