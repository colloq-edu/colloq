<!--
  «Визуализация» of one question (Paper «22 · Квизы», Q3): a sheet from the
  right with four tabs — a chart from a small table, code, a formula, a
  picture — and beside the fields the visualization as the hall will see it.

  A chart is data, not a screenshot: a table of x and y (or labels and
  values) the teacher types or pastes — CSV, TSV, the output of
  `df.to_csv()` — and the product draws it crisp on the projector and on
  the phones alike (shared/quizzes.ts · chartFromText reads the paste).

  Nothing here touches the question until «Готово»: the tabs keep their own
  drafts, so a look at «Код» does not cost the table typed in «График», and
  «Отмена» or Esc leave the question as it was. A native modal <dialog>
  keeps the focus inside the sheet while it is open.
-->
<script lang="ts">
  import { formatNumber, tr } from '@shared/i18n'
  import { onMount, untrack } from 'svelte'
  import {
    MEDIA_TYPES,
    QUIZ_CODE_LANGUAGES,
    QUIZ_LIMITS,
    type QuizChartType,
    type QuizCodeLanguage,
    type QuizMedia,
  } from '@shared/quizzes'
  import type { QuizMediaUploaded } from '@shared/quizzes-api'
  import QuizMediaView from '@/components/quizzes/QuizMedia.svelte'
  import Check from '@/admin/ui/Check.svelte'
  import Icon from '@/components/ui/Icon.svelte'
  import { AdminApiError } from '@/lib/adminApi'
  import { cn } from '@/lib/utils'
  import {
    NIGHT_PALETTE,
    chartFromRows,
    chartLabel,
    chartRows,
    chartTypeWords,
    codeLanguageWords,
    emptyChart,
    imageRefusal,
    mediaProblem,
    pastedChart,
    type ChartRow,
  } from '@/admin/quizzes'

  type Tab = QuizMedia['kind']

  interface Props {
    /** «Вопрос 7». */
    number: number
    /** The question's visualization now; null — none yet. */
    media: QuizMedia | null
    /** The tab to open on: the kind the teacher pressed «+ добавить» for. */
    start: Tab
    mediaUrl: (id: string) => string
    upload: (file: File) => Promise<QuizMediaUploaded>
    onapply: (media: QuizMedia | null) => void
    oncancel: () => void
  }

  let { number, media, start, mediaUrl, upload, onapply, oncancel }: Props = $props()

  let dialog: HTMLDialogElement
  const TABS: readonly Tab[] = ['chart', 'code', 'formula', 'image']
  let tab = $state<Tab>(untrack(() => start))

  /* The drafts, one per tab, seeded from the question's own visualization. */
  const seed = untrack(() => media)
  const seedChart = seed?.kind === 'chart' ? seed.chart : emptyChart()
  let chartType = $state<QuizChartType>(seedChart.type)
  let axisX = $state(seedChart.x)
  let axisY = $state(seedChart.y)
  let phones = $state(seedChart.phones)
  let rows = $state<ChartRow[]>(seed?.kind === 'chart' ? chartRows(seedChart) : [{ a: '', b: '' }, { a: '', b: '' }, { a: '', b: '' }])
  let language = $state<QuizCodeLanguage>(seed?.kind === 'code' ? seed.language : 'python')
  let code = $state(seed?.kind === 'code' ? seed.text : '')
  let tex = $state(seed?.kind === 'formula' ? seed.tex : '')
  let imageId = $state(seed?.kind === 'image' ? seed.id : '')
  let alt = $state(seed?.kind === 'image' ? seed.alt : '')

  const built = $derived(chartFromRows({ type: chartType, x: axisX, y: axisY, phones }, rows))
  const draft = $derived.by((): QuizMedia => {
    if (tab === 'chart') return { kind: 'chart', chart: built.chart }
    if (tab === 'code') return { kind: 'code', language, text: code }
    if (tab === 'formula') return { kind: 'formula', tex }
    return { kind: 'image', id: imageId, alt }
  })
  const problem = $derived(mediaProblem(draft, tab === 'chart' ? built.bad.length : 0))
  const rowLimit = $derived(chartType === 'bar' ? QUIZ_LIMITS.chartBars : QUIZ_LIMITS.chartPoints)
  const isBars = $derived(chartType === 'bar')

  /* ---------------------------------------------------------------- table */

  function addRow(): void {
    if (rows.length >= rowLimit) return
    rows.push({ a: '', b: '' })
  }

  function removeRow(index: number): void {
    rows.splice(index, 1)
    if (rows.length === 0) rows.push({ a: '', b: '' })
  }

  let pasteText = $state('')
  let pasteNote = $state<{ text: string; bad: boolean } | null>(null)

  /** A paste replaces the table: it is how a whole `df.to_csv()` arrives. */
  function takePaste(text: string): void {
    const read = pastedChart(text)
    if (!read || read.rows.length === 0) {
      pasteNote = { text: tr('admin.quizzes.sheet.pasteFailed'), bad: true }
      return
    }
    if (read.bars) chartType = 'bar'
    else if (chartType === 'bar') chartType = 'scatter'
    rows = read.rows
    if (read.x) axisX = read.x
    if (read.y) axisY = read.y
    pasteText = ''
    pasteNote = { text: tr('admin.quizzes.sheet.pasted', { count: read.rows.length }), bad: false }
  }

  /* --------------------------------------------------------------- picture */

  let uploading = $state(false)
  let uploadError = $state<string | null>(null)
  let fileInput = $state<HTMLInputElement | null>(null)
  let dropping = $state(false)

  async function takeFile(file: File | undefined | null): Promise<void> {
    if (!file || uploading) return
    const refusal = imageRefusal(file)
    if (refusal) {
      uploadError = refusal
      return
    }
    uploading = true
    uploadError = null
    try {
      const made = await upload(file)
      imageId = made.id
    } catch (cause) {
      uploadError = cause instanceof AdminApiError ? cause.message : tr('admin.quizzes.requestFailed')
    } finally {
      uploading = false
      if (fileInput) fileInput.value = ''
    }
  }

  /* ----------------------------------------------------------------- frame */

  function apply(): void {
    if (problem) return
    onapply(tab === 'chart' ? { kind: 'chart', chart: built.chart } : draft)
  }

  onMount(() => {
    dialog.showModal()
    return () => dialog.close()
  })

  const problemText = $derived(problem ? tr(`admin.quizzes.sheet.problem.${problem}`, { rows: built.bad.map((i) => i + 1).join(', ') }) : null)
  const accept = Object.values(MEDIA_TYPES).join(',')
  const LABEL = 'admin-label'
</script>

<dialog
  bind:this={dialog}
  class="m-0 ml-auto h-dvh max-h-none w-[760px] max-w-full overflow-hidden border-l border-line bg-canvas p-0 text-ink shadow-pop backdrop:bg-brand/40"
  aria-labelledby="quiz-sheet-title"
  oncancel={(event) => {
    event.preventDefault()
    oncancel()
  }}
>
  <div class="flex h-full flex-col">
    <header class="flex shrink-0 items-start justify-between gap-4 px-7 pt-5">
      <div class="flex flex-col gap-1">
        <p class={LABEL}>{tr('admin.quizzes.sheet.question', { n: number })}</p>
        <h2 id="quiz-sheet-title" class="text-head font-black text-ink">{tr('admin.quizzes.sheet.title')}</h2>
      </div>
      <button type="button" class="admin-icon-btn" aria-label={tr('admin.quizzes.sheet.close')} onclick={oncancel}>
        <Icon name="x" size={16} />
      </button>
    </header>

    <div class="admin-tabs mx-0 mt-4 shrink-0" role="tablist" aria-label={tr('admin.quizzes.sheet.title')}>
      {#each TABS as one (one)}
        <button
          type="button"
          role="tab"
          id="quiz-sheet-tab-{one}"
          aria-selected={tab === one}
          aria-controls="quiz-sheet-panel"
          class="admin-tab"
          onclick={() => (tab = one)}
        >
          {tr(`admin.quizzes.media.${one}`)}
        </button>
      {/each}
    </div>

    <div
      id="quiz-sheet-panel"
      role="tabpanel"
      aria-labelledby="quiz-sheet-tab-{tab}"
      class="flex min-h-0 flex-1 flex-wrap gap-6 overflow-y-auto px-7 py-6"
    >
      <!-- The fields of the open tab. -->
      <div class="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
        {#if tab === 'chart'}
          <div class="flex flex-col gap-2">
            <span class={LABEL} id="quiz-chart-type">{tr('admin.quizzes.sheet.type')}</span>
            <div class="flex border border-line" role="radiogroup" aria-labelledby="quiz-chart-type">
              {#each ['scatter', 'line', 'bar'] as const as type (type)}
                <button
                  type="button"
                  role="radio"
                  aria-checked={chartType === type}
                  class={cn(
                    'min-h-10 flex-1 border-l border-line px-2 text-ui first:border-l-0 transition-colors duration-quick',
                    chartType === type ? 'bg-ink font-semibold text-canvas' : 'bg-canvas text-ink hover:bg-raised',
                  )}
                  onclick={() => (chartType = type)}
                >
                  {tr(`admin.quizzes.sheet.chartType.${type}`)}
                </button>
              {/each}
            </div>
          </div>

          <div class="flex gap-2.5">
            <label class="flex min-w-0 flex-1 flex-col gap-1.5">
              <span class={LABEL}>{isBars ? tr('admin.quizzes.sheet.axisLabels') : tr('admin.quizzes.sheet.axisX')}</span>
              <input class="field font-mono" maxlength={QUIZ_LIMITS.axis} bind:value={axisX} />
            </label>
            <label class="flex min-w-0 flex-1 flex-col gap-1.5">
              <span class={LABEL}>{isBars ? tr('admin.quizzes.sheet.axisValues') : tr('admin.quizzes.sheet.axisY')}</span>
              <input class="field font-mono" maxlength={QUIZ_LIMITS.axis} bind:value={axisY} />
            </label>
          </div>

          <div class="flex flex-col gap-2">
            <div class="flex items-baseline justify-between gap-3">
              <span class={LABEL}>{tr('admin.quizzes.sheet.data')}</span>
              <span class="font-mono text-micro text-muted">{tr('admin.quizzes.sheet.rows', { count: rows.length })}</span>
            </div>
            <div class="border border-line">
              <div class="flex h-9 border-b border-line bg-surface">
                <span class="w-9 shrink-0" aria-hidden="true"></span>
                <span class="flex min-w-0 flex-1 items-center border-l border-line px-2.5 font-mono text-micro font-bold">
                  {isBars ? tr('admin.quizzes.sheet.colLabel') : axisX || 'x'}
                </span>
                <span class="flex min-w-0 flex-1 items-center border-l border-line px-2.5 font-mono text-micro font-bold">
                  {isBars ? tr('admin.quizzes.sheet.colValue') : axisY || 'y'}
                </span>
                <span class="w-9 shrink-0" aria-hidden="true"></span>
              </div>
              <div class="max-h-[320px] overflow-y-auto">
                {#each rows as row, index (index)}
                  {@const bad = built.bad.includes(index)}
                  <div class={cn('flex h-9 border-b border-line last:border-b-0', bad && 'bg-danger/5')}>
                    <span class="flex w-9 shrink-0 items-center justify-center font-mono text-micro text-faint">{index + 1}</span>
                    <input
                      class="quiz-cell min-w-0 flex-1 border-l border-line bg-transparent px-2.5 font-mono text-micro text-ink"
                      inputmode={isBars ? 'text' : 'decimal'}
                      maxlength={isBars ? QUIZ_LIMITS.axis : 40}
                      aria-label={tr('admin.quizzes.sheet.cellA', { n: index + 1 })}
                      aria-invalid={bad && !isBars ? 'true' : undefined}
                      bind:value={row.a}
                    />
                    <input
                      class="quiz-cell min-w-0 flex-1 border-l border-line bg-transparent px-2.5 font-mono text-micro text-ink"
                      inputmode="decimal"
                      maxlength={40}
                      aria-label={tr('admin.quizzes.sheet.cellB', { n: index + 1 })}
                      aria-invalid={bad ? 'true' : undefined}
                      bind:value={row.b}
                    />
                    <button
                      type="button"
                      class="flex w-9 shrink-0 items-center justify-center text-faint hover:bg-raised hover:text-ink"
                      aria-label={tr('admin.quizzes.sheet.removeRow', { n: index + 1 })}
                      onclick={() => removeRow(index)}
                    >
                      <Icon name="x" size={12} />
                    </button>
                  </div>
                {/each}
              </div>
              <div class="flex h-10 items-center justify-between border-t border-line bg-surface px-2.5">
                <span class="text-micro text-muted">
                  {tr('admin.quizzes.sheet.rowLimit', { max: formatNumber(rowLimit) })}
                </span>
                <button type="button" class="admin-link font-semibold" disabled={rows.length >= rowLimit} onclick={addRow}>
                  {tr('admin.quizzes.sheet.addRow')}
                </button>
              </div>
            </div>

            <label class="mt-1 flex flex-col gap-1.5">
              <span class="flex items-start gap-2 text-micro text-muted">
                <Icon name="table" size={14} class="mt-0.5 shrink-0 text-accent-text" />
                <span>
                  {tr('admin.quizzes.sheet.pasteBefore')}
                  <span class="font-mono text-ink">df.to_csv()</span>
                  {tr('admin.quizzes.sheet.pasteAfter')}
                </span>
              </span>
              <textarea
                class="field min-h-[72px] resize-y font-mono text-micro"
                rows="3"
                placeholder={'x,y\n0.5,1.3\n1.0,0.9'}
                bind:value={pasteText}
                onpaste={(event) => {
                  const text = event.clipboardData?.getData('text/plain') ?? ''
                  if (!text.includes('\n')) return
                  event.preventDefault()
                  takePaste(text)
                }}
              ></textarea>
            </label>
            <div class="flex flex-wrap items-center gap-3">
              <button type="button" class="btn-outline" disabled={!pasteText.trim()} onclick={() => takePaste(pasteText)}>
                {tr('admin.quizzes.sheet.pasteRead')}
              </button>
              {#if pasteNote}
                <span class={cn('text-micro', pasteNote.bad ? 'text-danger' : 'text-positive')} role="status">{pasteNote.text}</span>
              {/if}
            </div>
          </div>
        {:else if tab === 'code'}
          <label class="flex flex-col gap-1.5">
            <span class={LABEL}>{tr('admin.quizzes.sheet.language')}</span>
            <select class="field" bind:value={language}>
              {#each QUIZ_CODE_LANGUAGES as one (one)}
                <option value={one}>{codeLanguageWords(one)}</option>
              {/each}
            </select>
          </label>
          <label class="flex flex-col gap-1.5">
            <span class="flex items-baseline justify-between gap-3">
              <span class={LABEL}>{tr('admin.quizzes.sheet.code')}</span>
              <span class="font-mono text-micro text-faint">{code.length} / {QUIZ_LIMITS.code}</span>
            </span>
            <textarea
              class="field min-h-[260px] resize-y font-mono text-micro"
              spellcheck="false"
              autocapitalize="none"
              maxlength={QUIZ_LIMITS.code}
              bind:value={code}
            ></textarea>
          </label>
          <p class="text-micro text-muted">{tr('admin.quizzes.sheet.codeHint')}</p>
        {:else if tab === 'formula'}
          <label class="flex flex-col gap-1.5">
            <span class={LABEL}>{tr('admin.quizzes.sheet.tex')}</span>
            <textarea
              class="field min-h-[160px] resize-y font-mono text-micro"
              spellcheck="false"
              autocapitalize="none"
              maxlength={QUIZ_LIMITS.formula}
              placeholder={'\\hat{y} = \\beta_0 + \\beta_1 x'}
              bind:value={tex}
            ></textarea>
          </label>
          <p class="text-micro text-muted">{tr('admin.quizzes.sheet.texHint')}</p>
        {:else}
          <div class="flex flex-col gap-1.5">
            <span class={LABEL}>{tr('admin.quizzes.sheet.picture')}</span>
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div
              class={cn(
                'flex flex-col items-center justify-center gap-3 border-2 border-dashed px-5 py-7 text-center transition-colors duration-quick',
                dropping ? 'border-accent bg-accent/5' : 'border-line bg-surface',
              )}
              ondragover={(event) => {
                event.preventDefault()
                dropping = true
              }}
              ondragleave={() => (dropping = false)}
              ondrop={(event) => {
                event.preventDefault()
                dropping = false
                void takeFile(event.dataTransfer?.files?.[0])
              }}
            >
              <Icon name="image" size={22} class="text-muted" />
              <p class="text-micro text-muted">{tr('admin.quizzes.sheet.pictureHint', { mb: formatNumber(QUIZ_LIMITS.imageBytes / (1024 * 1024)) })}</p>
              <button type="button" class="btn-outline gap-2" disabled={uploading} onclick={() => fileInput?.click()}>
                <Icon name="upload" size={14} />
                {uploading ? tr('admin.quizzes.sheet.uploading') : imageId ? tr('admin.quizzes.sheet.replace') : tr('admin.quizzes.sheet.choose')}
              </button>
              <input
                bind:this={fileInput}
                type="file"
                class="sr-only"
                tabindex="-1"
                aria-hidden="true"
                {accept}
                onchange={(event) => void takeFile(event.currentTarget.files?.[0])}
              />
            </div>
            {#if uploadError}
              <p class="text-micro text-danger" role="alert">{uploadError}</p>
            {/if}
          </div>
          <label class="flex flex-col gap-1.5">
            <span class={LABEL}>{tr('admin.quizzes.sheet.alt')}</span>
            <input
              class="field"
              maxlength={QUIZ_LIMITS.alt}
              placeholder={tr('admin.quizzes.sheet.altPlaceholder')}
              aria-invalid={imageId && !alt.trim() ? 'true' : undefined}
              aria-required="true"
              bind:value={alt}
            />
            <span class="text-micro text-muted">{tr('admin.quizzes.sheet.altHint')}</span>
          </label>
        {/if}
      </div>

      <!-- How the hall will see it. -->
      <div class="flex min-w-0 flex-[1_1_280px] flex-col gap-2">
        <div class="flex items-baseline justify-between gap-3">
          <span class={LABEL}>{tr('admin.quizzes.sheet.hallSees')}</span>
          <span class="font-mono text-micro text-faint">{tr('admin.quizzes.sheet.projector')}</span>
        </div>
        <div class="bg-canvas px-4 py-4 text-ink" style={NIGHT_PALETTE}>
          {#if problem === null || (tab === 'chart' && (built.chart.points.length > 0 || built.chart.bars.length > 0)) || (tab === 'image' && imageId)}
            <QuizMediaView media={draft} {mediaUrl} surface="editor" chartLabel={chartLabel(draft)} />
          {:else}
            <p class="py-12 text-center text-micro text-muted">{tr('admin.quizzes.sheet.nothingYet')}</p>
          {/if}
        </div>
        {#if tab === 'chart'}
          <p class="font-mono text-micro text-muted">{chartTypeWords(chartType)}</p>
          <label class="mt-2 flex cursor-pointer items-start gap-2.5">
            <span class="pt-0.5"><Check bind:checked={phones} /></span>
            <span class="flex flex-col gap-0.5">
              <span class="text-ui font-semibold text-ink">{tr('admin.quizzes.sheet.phones')}</span>
              <span class="text-micro text-muted">
                {phones ? tr('admin.quizzes.sheet.phonesOn') : tr('admin.quizzes.sheet.phonesOff')}
              </span>
            </span>
          </label>
          {#if phones && (built.chart.points.length > 0 || built.chart.bars.length > 0)}
            <div class="mt-3 flex items-end gap-3.5">
              <div class="w-[180px] shrink-0 border border-line bg-canvas p-2">
                <QuizMediaView media={draft} {mediaUrl} surface="phone" chartLabel={chartLabel(draft)} />
              </div>
              <div class="flex flex-col gap-1 pb-1">
                <span class={LABEL}>{tr('admin.quizzes.sheet.onPhone')}</span>
                <span class="text-micro text-muted">{tr('admin.quizzes.sheet.onPhoneHint')}</span>
              </div>
            </div>
          {/if}
        {/if}
      </div>
    </div>

    <footer class="flex shrink-0 flex-wrap items-center gap-4 border-t border-line px-7 py-4">
      <button type="button" class="btn-primary btn-caps px-5" disabled={problem !== null || uploading} onclick={apply}>
        {tr('admin.quizzes.sheet.done')}
      </button>
      <button type="button" class="btn-ghost" onclick={oncancel}>{tr('admin.cancel')}</button>
      {#if problemText}
        <p class="min-w-0 flex-1 text-micro text-warning" role="status">{problemText}</p>
      {:else}
        <span class="flex-1"></span>
      {/if}
      {#if media}
        <button type="button" class="admin-link text-danger" onclick={() => onapply(null)}>
          {tr('admin.quizzes.sheet.remove')}
        </button>
      {/if}
    </footer>
  </div>
</dialog>

<style>
  /* A cell's focus is drawn inside it: the table's rules are its frame. */
  .quiz-cell:focus-visible {
    outline: 2px solid rgb(var(--accent-text));
    outline-offset: -2px;
  }
</style>
