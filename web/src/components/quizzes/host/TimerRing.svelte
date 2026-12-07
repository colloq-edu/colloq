<!--
  P2's timer: the seconds left in a ring that empties, amber for the last five.
  Counted from the server's times through the corrected clock, like every
  timer of a quiz.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import { countdownSeconds, timeLeftShare } from '@/lib/quiz-live.svelte'
  import { timerUrgent } from './host'

  interface Props {
    from: number
    until: number
    now: number
    /** The ring is not counting (the reading pause shows its own seconds, dimmed). */
    idle?: boolean
  }

  let { from, until, now, idle = false }: Props = $props()

  const R = 60
  const LENGTH = 2 * Math.PI * R
  const seconds = $derived(countdownSeconds(until, now))
  const share = $derived(timeLeftShare(from, until, now))
  const urgent = $derived(!idle && timerUrgent(seconds))
</script>

<div class="flex w-[132px] shrink-0 flex-col items-center gap-[6px]">
  <div class="relative flex size-[132px] items-center justify-center">
    <svg class="absolute inset-0" width="132" height="132" viewBox="0 0 132 132" aria-hidden="true">
      <circle cx="66" cy="66" r={R} fill="none" class="stroke-line" stroke-width="8" />
      <circle
        cx="66"
        cy="66"
        r={R}
        transform="rotate(-90 66 66)"
        fill="none"
        class="transition-[stroke-dashoffset] duration-100 ease-linear {idle ? 'stroke-faint' : urgent ? 'stroke-warning' : 'stroke-accent'}"
        stroke-width="8"
        stroke-dasharray={LENGTH}
        stroke-dashoffset={LENGTH * (1 - share)}
      />
    </svg>
    <span
      class="font-mono text-[52px] font-bold leading-[64px] {idle ? 'text-muted' : urgent ? 'text-warning' : 'text-ink'}"
      role="timer"
    >
      {seconds}
    </span>
  </div>
  <span class="text-[13px] font-black uppercase leading-4 tracking-label text-muted">{tr('quiz.host.seconds')}</span>
</div>
