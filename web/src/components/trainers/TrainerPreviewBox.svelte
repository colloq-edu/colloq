<script lang="ts">
  import { tr } from '@shared/i18n'
  import type { TrainerDataPreview } from '@shared/trainers'
  import type { EntrantTrainerAttempt } from '@shared/trainers-entrant'

  interface Props {
    attempt: EntrantTrainerAttempt
  }

  const { attempt }: Props = $props()

  const astViolation = $derived(attempt.report?.astViolation ?? null)
  const cases = $derived(attempt.report?.cases ?? [])

  function verdictLabel(v: EntrantTrainerAttempt['verdict']): string {
    if (!v) {
      return attempt.state === 'queued'
        ? tr('trainers.output.queued')
        : tr('trainers.output.runningState')
    }
    return tr(`trainers.verdict.${v}`)
  }

  function verdictTone(v: EntrantTrainerAttempt['verdict']): string {
    if (!v) return 'bg-[#DDF3FB] text-accent-text'
    if (v === 'OK') return 'bg-positive text-white'
    if (v === 'PARTIAL' || v === 'STYLE' || v === 'CE') {
      return 'bg-warning/15 text-warning border border-warning/40'
    }
    return 'bg-danger/10 text-danger border border-danger/30'
  }
</script>

{#snippet richPreviewCard(preview: TrainerDataPreview, heading: string | null = null)}
  <div class="flex min-w-0 flex-col gap-1">
    {#if heading}
      <span class="text-micro font-black uppercase tracking-caps text-muted">{heading}</span>
    {/if}
    {#if preview.kind === 'ndarray'}
      <div class="flex flex-col border border-line bg-surface">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-1.5">
          <span class="font-mono text-micro font-bold text-primary">
            ndarray ({preview.shape.join(', ')}) · {preview.dtype}
          </span>
          <span class="font-mono text-micro text-muted">{preview.summary}</span>
        </div>
        <div class="overflow-x-auto p-2.5">
          <table class="border-collapse font-mono text-2xs text-ink">
            <thead>
              <tr>
                <th class="border border-line bg-canvas px-2 py-1 text-left text-micro text-muted">
                  i \ j
                </th>
                {#each preview.rows[0] ?? [] as _, colIdx}
                  <th
                    class="border border-line bg-canvas px-2.5 py-1 text-right text-micro text-muted"
                  >
                    {colIdx}
                  </th>
                {/each}
              </tr>
            </thead>
            <tbody>
              {#each preview.rows as row, rowIdx}
                <tr>
                  <td class="border border-line bg-canvas px-2 py-1 text-micro text-muted">
                    {rowIdx}
                  </td>
                  {#each row as cell}
                    <td class="border border-line bg-canvas px-2.5 py-1 text-right">{cell}</td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
          {#if preview.truncated}
            <div class="mt-1.5 font-mono text-micro text-muted">
              {tr('trainers.output.arrayTruncated')}
            </div>
          {/if}
        </div>
      </div>
    {:else if preview.kind === 'dataframe'}
      <div class="flex flex-col border border-line bg-surface">
        <div class="flex items-center justify-between border-b border-line px-3 py-1.5">
          <span class="font-mono text-micro font-bold text-primary">
            DATAFRAME ({preview.shape[0]}, {preview.shape[1]})
          </span>
          {#if preview.truncated}
            <span class="font-mono text-micro text-muted">
              {tr('trainers.output.dfTruncated')}
            </span>
          {/if}
        </div>
        <div class="overflow-x-auto p-2.5">
          <table class="border-collapse font-mono text-2xs text-ink">
            <thead>
              <tr>
                <th class="border border-line bg-canvas px-2 py-1 text-left text-micro text-muted">
                  #
                </th>
                {#each preview.columns as col}
                  <th class="border border-line bg-canvas px-2.5 py-1 text-left">
                    <div class="font-bold text-ink">{col.name}</div>
                    <div class="text-micro font-normal text-muted">{col.dtype}</div>
                  </th>
                {/each}
              </tr>
            </thead>
            <tbody>
              {#each preview.rows as row, rIdx}
                <tr>
                  <td class="border border-line bg-canvas px-2 py-1 text-micro text-muted">
                    {preview.index[rIdx] ?? rIdx}
                  </td>
                  {#each row as cell}
                    <td class="border border-line bg-canvas px-2.5 py-1">{cell}</td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    {:else if preview.kind === 'series'}
      <div class="flex flex-col border border-line bg-surface p-2.5 font-mono text-2xs text-ink">
        <div class="mb-1 text-micro font-bold text-primary">
          Series ({preview.length}) · {preview.dtype}
          {preview.name ? `· ${preview.name}` : ''}
        </div>
        <div class="flex flex-wrap gap-2">
          {#each preview.values as v, idx}
            <span class="border border-line bg-canvas px-2 py-0.5">
              {preview.index[idx]}: {v}
            </span>
          {/each}
        </div>
      </div>
    {:else}
      <div class="border border-line bg-surface px-3 py-2 font-mono text-2xs text-ink">
        <span class="text-muted">{preview.typeName}:</span>
        {preview.repr}
      </div>
    {/if}
  </div>
{/snippet}

<section class="flex flex-col border border-line bg-canvas" aria-label={tr('trainers.output.title')}>
  <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-3.5 py-2.5">
    <div class="flex flex-wrap items-center gap-2.5">
      <span class="text-micro font-black uppercase tracking-caps text-muted">
        {attempt.kind === 'run'
          ? tr('trainers.output.title')
          : tr('trainers.output.submitNumber', { num: attempt.number })}
      </span>
      <span class="px-2 py-0.5 text-micro font-bold uppercase tracking-caps {verdictTone(attempt.verdict)}">
        {verdictLabel(attempt.verdict)}
      </span>
      {#if attempt.passed !== null && attempt.total !== null && !astViolation}
        <span class="font-mono text-2xs text-ink">
          {tr('trainers.output.checksCount', { passed: attempt.passed, total: attempt.total })}
        </span>
      {/if}
      {#if attempt.pointsDelta && attempt.pointsDelta > 0}
        <span class="font-mono text-2xs font-bold text-positive">
          {tr('trainers.output.pointsDelta', { pts: attempt.pointsDelta })}
        </span>
      {/if}
    </div>
    <div class="font-mono text-micro text-muted">
      {#if attempt.timeMs !== null}{tr('trainers.unit.ms', { ms: attempt.timeMs })}{/if}
      {#if attempt.memoryKb !== null}
        {' · '}{tr('trainers.unit.mb', { mb: Math.round(attempt.memoryKb / 1024) })}
      {/if}
    </div>
  </div>

  {#if attempt.state !== 'done'}
    <div class="px-4 py-5 text-ui text-muted">
      {tr('trainers.output.runningHint')}
    </div>
  {:else if astViolation}
    <div class="flex flex-col gap-1 bg-warning/5 px-4 py-3.5 text-ui text-ink">
      <div class="font-bold text-warning">
        {astViolation.message}
      </div>
      <div class="text-2xs text-muted">
        {tr('trainers.output.astFreeNote')}
      </div>
    </div>
  {:else}
    <div class="flex flex-col divide-y divide-line">
      {#each cases as c (c.ordinal)}
        <div class="flex flex-col gap-2.5 px-4 py-3">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span
                class="inline-block size-2 shrink-0 {c.passed ? 'bg-positive' : 'bg-danger'}"
                aria-hidden="true"
              ></span>
              <span class="text-2xs font-bold text-ink">{c.label}</span>
              <span class="font-mono text-micro {c.passed ? 'text-positive' : 'text-danger'}">
                {c.passed ? tr('trainers.output.caseOk') : tr('trainers.output.caseFail')}
              </span>
            </div>
            {#if c.timeMs !== null}
              <span class="font-mono text-micro text-muted">
                {tr('trainers.unit.ms', { ms: c.timeMs })}
              </span>
            {/if}
          </div>

          {#if c.error}
            <pre class="overflow-x-auto border border-danger/30 bg-danger/5 p-2.5 font-mono text-2xs text-danger">{c.error}</pre>
          {/if}

          {#if c.inputPreview || c.expectedPreview}
            <div class="grid grid-cols-1 gap-3 xl:grid-cols-2">
              {#if c.inputPreview}
                <div class={c.preview && c.expectedPreview ? 'xl:col-span-2' : ''}>
                  {@render richPreviewCard(c.inputPreview, tr('trainers.output.inputPreview'))}
                </div>
              {/if}
              {#if c.preview}
                {@render richPreviewCard(c.preview, tr('trainers.output.actualPreview'))}
              {/if}
              {#if c.expectedPreview}
                {@render richPreviewCard(c.expectedPreview, tr('trainers.output.expectedPreview'))}
              {/if}
            </div>
          {:else if c.preview}
            {@render richPreviewCard(c.preview, null)}
          {/if}

          {#if c.stdout}
            <div class="flex flex-col gap-1">
              <span class="text-micro font-black uppercase tracking-caps text-muted">
                {tr('trainers.output.stdout')}
              </span>
              <pre class="overflow-x-auto border border-line bg-surface p-2.5 font-mono text-2xs text-ink">{c.stdout}</pre>
            </div>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</section>
