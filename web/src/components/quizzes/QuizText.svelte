<script lang="ts">
  /**
   * A line of quiz text: a prompt, an option, an explanation.
   *
   * The only markup is `$…$` for a formula and `` `…` `` for code
   * (shared/quizzes.ts · quizTextParts). Everything else is text, never HTML:
   * whatever an author types reaches thirty phones as characters.
   */
  import { quizTextParts } from '@shared/quizzes'
  import { loadKatex, texHtml } from '@/lib/katex.svelte'

  interface Props {
    text: string
    class?: string
  }

  let { text, class: className = '' }: Props = $props()

  const parts = $derived(quizTextParts(text))
  const hasMath = $derived(parts.some((part) => part.kind === 'math'))

  $effect(() => {
    if (hasMath) void loadKatex().catch(() => {})
  })
</script>

<span class={className}
  >{#each parts as part, i (i)}{#if part.kind === 'text'}{part.value}{:else if part.kind === 'code'}<code
        class="quiz-code font-mono text-[0.92em]">{part.value}</code
      >{:else}{@const html = texHtml(part.value, false)}{#if html !== null}<span class="quiz-math">{@html html}</span
        >{:else}<span class="font-mono text-[0.92em]">{part.value}</span>{/if}{/if}{/each}</span
>

<style>
  .quiz-code {
    padding: 0 0.25em;
    background: rgb(var(--raised));
  }
  .quiz-math :global(.katex) {
    font-size: 1.05em;
  }
</style>
