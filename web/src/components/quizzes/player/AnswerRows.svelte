<!--
  An answer as rows (S4 «ВАШ ОТВЕТ», S5 «ВЕРНЫЙ»): a letter or a place in its
  square and the option's whole text. The tone says what the answer turned
  out to be; colour comes only with an outcome, as on the projector.
-->
<script lang="ts">
  import QuizText from '../QuizText.svelte'
  import type { AnswerLine } from './answer'

  interface Props {
    lines: AnswerLine[]
    /** picked — sent, not judged yet; right / wrong — the player's, judged; key — the right answer. */
    tone: 'picked' | 'right' | 'wrong' | 'key'
  }

  let { lines, tone }: Props = $props()

  const frame = $derived(
    tone === 'right' ? 'border-2 border-positive' : tone === 'wrong' ? 'border-2 border-danger' : tone === 'key' ? 'border border-positive' : 'border-2 border-primary',
  )
  const square = $derived(
    tone === 'right'
      ? 'bg-positive text-canvas'
      : tone === 'wrong'
        ? 'bg-danger text-canvas'
        : tone === 'key'
          ? 'bg-positive/10 text-positive'
          : 'bg-primary text-primary-ink',
  )
</script>

<ul class="flex flex-col gap-2">
  {#each lines as line, i (i)}
    <li class="flex min-h-[60px] bg-canvas {frame}">
      <span class="flex w-[52px] shrink-0 items-center justify-center font-mono text-[20px] font-bold leading-6 {square}" aria-hidden="true">
        {line.mark}
      </span>
      <span class="flex min-w-0 grow items-center px-[14px] py-2 text-[17px] font-bold leading-[22px] text-ink [overflow-wrap:anywhere]">
        {#if line.rich}<QuizText text={line.text} />{:else}{line.text}{/if}
      </span>
    </li>
  {/each}
</ul>
