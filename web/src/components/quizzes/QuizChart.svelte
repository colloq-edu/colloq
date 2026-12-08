<script lang="ts">
  /**
   * A question's chart: points, a line or bars, drawn as SVG at the pixel
   * size of its box (Paper «22 · Квизы» P2, S3, Q3).
   *
   * Plain SVG rather than the notebook's Plotly: a chart in a quiz is a figure
   * to read in twenty seconds, not to zoom, and Plotly is three megabytes on a
   * phone that came for a name field and four buttons. The colours are the
   * theme's tokens, so the same component is night on the projector and white
   * on a light phone.
   */
  import { niceTicks, tickLabel, type QuizChart } from '@shared/quizzes'
  import { cn } from '@/lib/utils'

  interface Props {
    chart: QuizChart
    /** Height in px; the width is the box's. */
    height?: number
    /** Fewer ticks and smaller type: the phone and the editor's thumbnail. */
    dense?: boolean
    /** What a screen reader says instead of the picture. */
    label: string
    class?: string
  }

  let { chart, height = 320, dense = false, label, class: className = '' }: Props = $props()

  let width = $state(0)

  const font = $derived(dense ? 11 : 14)
  // The bottom holds the tick values and, under them, the x caption on a row
  // of its own: at the end of the axis it ran into the last tick's value.
  const pad = $derived({
    left: dense ? 36 : 56,
    right: dense ? 8 : 16,
    top: dense ? 18 : 26,
    bottom: (dense ? 22 : 32) + (chart.x ? font + 4 : 0),
  })
  const plotW = $derived(Math.max(10, width - pad.left - pad.right))
  const plotH = $derived(Math.max(10, height - pad.top - pad.bottom))

  const isBars = $derived(chart.type === 'bar')
  const xs = $derived(chart.points.map((p) => p[0]))
  const ys = $derived(isBars ? chart.bars.map((b) => b.value) : chart.points.map((p) => p[1]))

  const xTicks = $derived(isBars || xs.length === 0 ? [] : niceTicks(Math.min(...xs), Math.max(...xs), dense ? 3 : 5))
  const yTicks = $derived.by(() => {
    if (ys.length === 0) return [0, 1]
    const lo = isBars ? Math.min(0, ...ys) : Math.min(...ys)
    const hi = isBars ? Math.max(0, ...ys) : Math.max(...ys)
    return niceTicks(lo, hi, dense ? 3 : 5)
  })
  const x0 = $derived(xTicks[0] ?? 0)
  const x1 = $derived(xTicks.at(-1) ?? 1)
  const y0 = $derived(yTicks[0])
  const y1 = $derived(yTicks.at(-1) ?? y0 + 1)

  const sx = (v: number) => pad.left + ((v - x0) / (x1 - x0 || 1)) * plotW
  const sy = (v: number) => pad.top + plotH - ((v - y0) / (y1 - y0 || 1)) * plotH

  const line = $derived(
    chart.type === 'line'
      ? [...chart.points]
          .sort((a, b) => a[0] - b[0])
          .map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`)
          .join(' ')
      : '',
  )
  const dot = $derived(dense ? 3 : chart.points.length > 150 ? 3.5 : 5)

  const band = $derived(isBars && chart.bars.length > 0 ? plotW / chart.bars.length : 0)
  // Every k-th bar label, so labels never overlap.
  const labelEvery = $derived(band > 0 ? Math.max(1, Math.ceil((font * 4) / band)) : 1)
  const cut = (text: string, room: number) => {
    const max = Math.max(1, Math.floor(room / (font * 0.55)))
    return text.length > max ? `${text.slice(0, Math.max(1, max - 1))}…` : text
  }
</script>

<div class={cn('w-full', className)} bind:clientWidth={width} style:height="{height}px">
  {#if width > 0}
    <svg role="img" aria-label={label} {width} {height} viewBox="0 0 {width} {height}" class="block overflow-visible">
      <!-- the grid and its values -->
      {#each yTicks as tick (tick)}
        <line x1={pad.left} x2={pad.left + plotW} y1={sy(tick)} y2={sy(tick)} class="stroke-line" stroke-width="1" />
        <text
          x={pad.left - 8}
          y={sy(tick)}
          dy="0.35em"
          text-anchor="end"
          class="fill-muted font-mono"
          font-size={font}>{tickLabel(tick)}</text
        >
      {/each}
      {#each xTicks as tick (tick)}
        <text
          x={sx(tick)}
          y={pad.top + plotH + font + 6}
          text-anchor="middle"
          class="fill-muted font-mono"
          font-size={font}>{tickLabel(tick)}</text
        >
      {/each}
      <line x1={pad.left} x2={pad.left} y1={pad.top} y2={pad.top + plotH} class="stroke-muted" stroke-width="1" />
      <line x1={pad.left} x2={pad.left + plotW} y1={pad.top + plotH} y2={pad.top + plotH} class="stroke-muted" stroke-width="1" />

      {#if isBars}
        {#each chart.bars as bar, i (i)}
          {@const top = sy(Math.max(0, bar.value))}
          {@const bottom = sy(Math.min(0, bar.value))}
          <rect
            x={pad.left + i * band + band * 0.15}
            y={top}
            width={Math.max(1, band * 0.7)}
            height={Math.max(1, bottom - top)}
            class="fill-ink/80"
          />
          {#if i % labelEvery === 0}
            <text
              x={pad.left + i * band + band / 2}
              y={pad.top + plotH + font + 6}
              text-anchor="middle"
              class="fill-muted"
              font-size={font}>{cut(bar.label, band * labelEvery)}</text
            >
          {/if}
        {/each}
      {:else}
        {#if line}
          <polyline points={line} fill="none" class="stroke-accent" stroke-width={dense ? 2 : 3} stroke-linejoin="round" />
        {/if}
        {#each chart.points as [x, y], i (i)}
          <circle cx={sx(x)} cy={sy(y)} r={dot} class="fill-ink" />
        {/each}
      {/if}

      <!-- axis captions: y above its axis, x at the end of its own -->
      {#if chart.y}
        <text x={pad.left} y={pad.top - 8} class="fill-muted font-mono" font-size={font}>{chart.y}</text>
      {/if}
      {#if chart.x}
        <text x={pad.left + plotW} y={height - 2} text-anchor="end" class="fill-muted font-mono" font-size={font}
          >{chart.x}</text
        >
      {/if}
    </svg>
  {/if}
</div>
