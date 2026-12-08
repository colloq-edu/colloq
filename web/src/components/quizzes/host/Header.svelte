<!--
  The projector's top line (P2–P5): the question's number, the quiz's title,
  and on the right the address and the PIN, small — a latecomer can still join
  from what is on the wall without the lobby coming back.
-->
<script lang="ts">
  import { pinSpaced } from '@shared/quizzes'
  import type { Snippet } from 'svelte'
  import { questionNumber, shortUrl } from './host'

  interface Props {
    index: number | null
    total: number
    title: string
    joinUrl: string
    pin: string | null
    /** Something else on the right instead of the address (P5's summary). */
    right?: Snippet
  }

  let { index, total, title, joinUrl, pin, right }: Props = $props()
</script>

<header class="flex items-center justify-between gap-10 pb-9">
  <div class="flex min-w-0 items-center gap-5">
    {#if index !== null}
      <span class="shrink-0 font-mono text-[18px] font-bold leading-[22px] tracking-[0.02em] text-ink">{questionNumber(index, total)}</span>
      <span class="h-[18px] w-px shrink-0 bg-brand-2/60" aria-hidden="true"></span>
    {/if}
    <span class="truncate text-[15px] font-black uppercase leading-[18px] tracking-section text-muted">{title}</span>
  </div>
  {#if right}
    {@render right()}
  {:else if pin}
    <div class="flex shrink-0 items-center gap-[14px]">
      <span class="text-[15px] leading-[18px] text-muted">{shortUrl(joinUrl)}</span>
      <span class="font-mono text-[22px] font-bold leading-[28px] tracking-[0.08em] text-ink">{pinSpaced(pin)}</span>
    </div>
  {/if}
</header>
