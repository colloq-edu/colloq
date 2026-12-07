<!--
  A sentence of the catalog with its values set apart: «Верно **19** из
  **31** · в среднем **7,4 с**». The template is the translation with its
  `{placeholders}` left in (tr without params keeps them), so word order stays
  the language's own and only the values change weight.
-->
<script lang="ts">
  interface Props {
    template: string
    values: Record<string, { text: string; class?: string }>
  }

  let { template, values }: Props = $props()

  const parts = $derived(template.split(/\{([a-zA-Z0-9_]+)\}/))
</script>

{#each parts as part, i (i)}{#if i % 2 === 0}{part}{:else}<span class={values[part]?.class ?? 'font-mono font-bold text-ink'}
      >{values[part]?.text ?? ''}</span
    >{/if}{/each}
