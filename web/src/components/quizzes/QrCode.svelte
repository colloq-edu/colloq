<script lang="ts">
  /**
   * A QR code for an address (shared/qr.ts), as one SVG path.
   *
   * Always dark modules on white with the standard's four-module margin,
   * whatever the page's theme: an inverted code is one some phone cameras do
   * not read, and the projector's night canvas around it is exactly where a
   * light quiet zone matters.
   */
  import { qrMatrix, qrPath } from '@shared/qr'

  interface Props {
    text: string
    /** Read aloud by a screen reader instead of the picture. */
    label: string
    class?: string
  }

  let { text, label, class: className = '' }: Props = $props()

  const shape = $derived.by(() => {
    try {
      return qrPath(qrMatrix(text))
    } catch {
      return null
    }
  })
</script>

{#if shape}
  <svg
    role="img"
    aria-label={label}
    class={className}
    viewBox="0 0 {shape.size} {shape.size}"
    shape-rendering="crispEdges"
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect width={shape.size} height={shape.size} fill="#FFFFFF" />
    <path d={shape.d} fill="#060C1C" />
  </svg>
{/if}
