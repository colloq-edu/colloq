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

<div class={cn('min-w-0', className)}>
  {#if media.kind === 'chart'}
    <QuizChart chart={media.chart} height={chartHeight} dense={surface !== 'projector'} label={chartLabel} />
  {:else if media.kind === 'code'}
    <Code
      code={media.text}
      lang={media.language === 'python' ? 'python' : media.language}
      class={cn(
        'border-l-2 border-accent bg-surface',
        // `!`: Code sets its own 13 px (text-code), and cn() does not merge.
        surface === 'projector' ? 'px-6 py-5 !text-[24px] !leading-[34px]' : 'px-3 py-2.5 !text-[14px] !leading-[20px] lg:!text-[16px] lg:!leading-6',
      )}
    />
  {:else if media.kind === 'formula'}
    {@const html = texHtml(media.tex, true)}
    <div
      class={cn(
        'overflow-x-auto text-ink',
        surface === 'projector' ? 'text-[34px]' : surface === 'phone' ? 'text-[17px] lg:text-[24px]' : 'text-[20px]',
      )}
    >
      {#if html !== null}{@html html}{:else}<p class="py-2 text-center font-mono text-[0.6em]">{media.tex}</p>{/if}
    </div>
  {:else if media.kind === 'image'}
    <img
      src={mediaUrl(media.id)}
      alt={media.alt}
      loading="eager"
      decoding="async"
      class={cn(
        'mx-auto block max-w-full object-contain',
        surface === 'projector' ? 'max-h-[440px]' : surface === 'phone' ? 'max-h-[240px] lg:max-h-[400px]' : 'max-h-[260px]',
      )}
    />
  {/if}
</div>
