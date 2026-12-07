/**
 * KaTeX on demand, for the screens that show formulas outside a notebook:
 * the quiz projector, the player's phone and the quiz editor.
 *
 * The same lazy shape as the highlighter (syntax.svelte.ts): the chunk and
 * its fonts arrive once, the first time a formula is on screen, and a
 * reactive read repaints whatever was showing the TeX source meanwhile. A
 * failed fetch is not cached, so the next formula tries again.
 */
type Katex = typeof import('katex').default

let loaded = $state<Katex | null>(null)
let inFlight: Promise<Katex> | null = null

export function loadKatex(): Promise<Katex> {
  return (inFlight ??= Promise.all([
    import('katex').then((m) => m.default),
    // @ts-expect-error — css has no types, and only the side effect is needed
    import('katex/dist/katex.min.css'),
  ])
    .then(([katex]) => {
      loaded = katex
      return katex
    })
    .catch((err: unknown) => {
      inFlight = null
      throw err
    }))
}

/**
 * A formula as HTML, or null while KaTeX is in flight (show the source).
 *
 * Safe for {@html}: `trust` is off, so no \href, \url or \htmlClass can put
 * markup of the author's choosing on a player's phone, and a parse error comes
 * back as the source in red rather than as an exception.
 */
export function texHtml(tex: string, display: boolean): string | null {
  const katex = loaded
  if (!katex) return null
  try {
    return katex.renderToString(tex, {
      throwOnError: false,
      displayMode: display,
      output: 'htmlAndMathml',
      trust: false,
      strict: 'ignore',
      maxSize: 20,
      maxExpand: 200,
    })
  } catch {
    return null
  }
}
