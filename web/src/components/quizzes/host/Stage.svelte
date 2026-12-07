<!--
  The projector's stage: every host screen is laid out at the mockups' frame
  (1600×900, Paper «22 · Квизы» P1–P5) and scaled to the window.

  Scaled, not reflowed, because the sizes ARE the design: a 150 px PIN and a
  56 px prompt are what the back row reads, and they must stay in the same
  proportion to the wall whether the laptop drives the projector at 1280×720
  or 1920×1200. A window of another shape gains design width or height
  (host.ts · stageFit), so there are no bars, only more room.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import { stageFit } from './host'

  interface Props {
    children: Snippet<[{ width: number; height: number }]>
  }

  let { children }: Props = $props()

  let fit = $state(typeof window === 'undefined' ? stageFit(1600, 900) : stageFit(window.innerWidth, window.innerHeight))

  $effect(() => {
    const measure = (): void => {
      fit = stageFit(window.innerWidth, window.innerHeight)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  })
</script>

<div class="fixed inset-0 overflow-hidden bg-canvas text-ink antialiased">
  <div
    class="absolute left-0 top-0 origin-top-left"
    style:width="{fit.width}px"
    style:height="{fit.height}px"
    style:transform="scale({fit.scale})"
  >
    {@render children({ width: fit.width, height: fit.height })}
  </div>
</div>
