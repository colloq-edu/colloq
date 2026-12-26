<script lang="ts">
  /**
   * A question's visualization: a chart, code, a formula or a picture
   * (shared/quizzes.ts · QuizMedia). One component for the projector, the
   * phone and the editor's preview, so the author sees what the hall sees.
   */
  import type { QuizMedia } from '@shared/quizzes'
  import Code from '@/components/ui/Code.svelte'
  import { loadKatex, texHtml } from '@/lib/katex.svelte'
  import { cn } from '@/lib/utils'
  import QuizChart from './QuizChart.svelte'

  interface Props {
    media: QuizMedia
    /** The address of a picture by its file name. */
    mediaUrl: (id: string) => string
    surface: 'projector' | 'phone' | 'editor'
    /** A screen reader's words for a chart (the caller's catalog has them). */
    chartLabel: string
    class?: string
  }

  let { media, mediaUrl, surface, chartLabel, class: className = '' }: Props = $props()

  $effect(() => {
    if (media.kind === 'formula') void loadKatex().catch(() => {})
  })

  const chartHeight = $derived(surface === 'projector' ? 400 : surface === 'phone' ? 200 : 240)
</script>

<div class={cn('min-w-0', className)} data-surface={surface}>
  {#if media.kind === 'chart'}
    <QuizChart chart={media.chart} height={chartHeight} dense={surface !== 'projector'} label={chartLabel} />
  {:else if media.kind === 'code'}
    <Code
      code={media.text}
      lang={media.language === 'python' ? 'python' : media.language}
      class="quiz-code border-l-2 border-accent bg-surface"
    />
  {:else if media.kind === 'formula'}
    {@const html = texHtml(media.tex, true)}
    <div
      class="formula overflow-x-auto text-ink"
    >
      {#if html !== null}{@html html}{:else}<p class="py-2 text-center font-mono text-[0.6em]">{media.tex}</p>{/if}
    </div>
  {:else if media.kind === 'image'}
    <img
      src={mediaUrl(media.id)}
      alt={media.alt}
      loading="eager"
      decoding="async"
      class="mx-auto block max-w-full object-contain"
    />
  {/if}
</div>

<style>
  [data-surface] > :global(.quiz-code) { padding: 0.625rem 0.75rem; font-size: 14px; line-height: 20px; }
  [data-surface="projector"] > :global(.quiz-code) { padding: 1.25rem 1.5rem; font-size: 24px; line-height: 34px; }
  .formula { font-size: 20px; }
  [data-surface="projector"] > .formula { font-size: 34px; }
  [data-surface="phone"] > .formula { font-size: 17px; }
  img { max-height: 260px; }
  [data-surface="projector"] > img { max-height: 440px; }
  [data-surface="phone"] > img { max-height: 240px; }
  @media (min-width: 1024px) {
    [data-surface]:not([data-surface="projector"]) > :global(.quiz-code) { font-size: 16px; line-height: 1.5rem; }
    [data-surface="phone"] > .formula { font-size: 24px; }
    [data-surface="phone"] > img { max-height: 400px; }
  }
</style>
