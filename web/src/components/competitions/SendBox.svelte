<script lang="ts">
  /**
   * The notebook drop zone: drag-and-drop plus a button (P2), a single button
   * (P4).
   *
   * There is no upload "from the notebook in the class" here — the owner
   * removed it from the mockup, and that is not a simplification but a rule:
   * the check runs the notebook FROM SCRATCH, while the notebook in the room
   * lives with saved variables and other people's edits. The only way is a
   * file the person chose and saw themselves.
   *
   * The extension is checked here, before the network: twenty megabytes over
   * mobile internet just to hear "only an .ipynb notebook is accepted" is not
   * a check, it is a punishment.
   */
  import { onMount } from 'svelte'
  import {
    answerExtension,
    competitionAnswerFile,
    isCsvAnswer,
    isFileCompetition,
    LIMITS,
  } from '@shared/competitions'
  import { dependencyErrorText, dependencySize, packagesFit, packagesMemoryParams, packagesRoomMb, type DependencyOverview } from '@shared/dependencies'
  import { entrantApi } from '@/lib/entrantApi'
  import {
    acceptsUploads,
    attemptsExhausted,
    attemptsNote,
    attemptsSpentWords,
    fileSize,
    lastScoringNote,
    ownOrdinals,
    passedDeadline,
    phoneQuota,
    quotaCells,
    quotaLead,
    quotaMeterWords,
    rowsWords,
    submissionOrdinal,
  } from '@/lib/competition-words'
  import { tr } from '@shared/i18n'
  import type {
    EntrantCompetitionView,
    EntrantSubmissions,
    SubmissionAccepted,
  } from '@shared/competitions-entrant'

  interface Props {
    view: EntrantCompetitionView
    mine: EntrantSubmissions
    phone: boolean
    busy: boolean
    /** A send refusal — in the server's words, or our own about the extension. */
    refusal: string | null
    /** The server's answer once the notebook is in — with "My submissions" already reloaded; null — refused. */
    onsend: (file: File, bundleId?: string | null) => Promise<SubmissionAccepted | null>
    onrefuse: (message: string) => void
    /** The page clock: "the deadline passed today at 12:00" reads off it. */
    now?: number
  }

  const { view, mine, phone, busy, refusal, onsend, onrefuse, now = Date.now() }: Props = $props()

  const fileMode = $derived(isFileCompetition(view.competition))
  const expectedFile = $derived(competitionAnswerFile(view.competition))
  const expectedExt = $derived(answerExtension(view.competition))
  const csvFile = $derived(isCsvAnswer(view.competition))
  const maxFileMb = Math.round(LIMITS.submissionBytes / (1024 * 1024))

  interface AnswerFilePreview {
    sizeWords: string
    rows: number | null
    columns: string[] | null
  }

  let chosenFile = $state<File | null>(null)
  let filePreview = $state<AnswerFilePreview | null>(null)
  let dependencies = $state<DependencyOverview | null>(null)
  let bundleId = $state('')
  let packageError = $state('')
  let loadingPackages = $state(true)
  const readyBundles = $derived(dependencies?.bundles.filter((bundle) => bundle.state === 'ready' && bundle.revisionId === dependencies?.revision?.id) ?? [])
  const selectionReset = $derived(!!dependencies?.draft.selectedBundleId && !readyBundles.some((bundle) => bundle.id === dependencies?.draft.selectedBundleId))
  /*
   * The chosen set is installed into the submission's own memory: the box says
   * how much of it the set takes, and one that cannot fit is refused here, in
   * the same words the server would answer the upload with.
   */
  const chosenBundle = $derived(readyBundles.find((bundle) => bundle.id === bundleId) ?? null)
  const memoryMb = $derived(view.competition.limits.memoryMb)
  const chosenFits = $derived(!chosenBundle || packagesFit(chosenBundle.installedBytes, memoryMb))
  async function loadPackages(): Promise<void> {
    if (fileMode) {
      loadingPackages = false
      return
    }
    loadingPackages = true
    try {
      const next = await entrantApi.dependencies(view.competition.slug)
      dependencies = next
      bundleId = next.bundles.some((bundle) => bundle.id === next.draft.selectedBundleId && bundle.state === 'ready' && bundle.revisionId === next.revision?.id) ? next.draft.selectedBundleId ?? '' : ''
      packageError = ''
    } catch (cause) { packageError = cause instanceof Error ? cause.message : tr('common.networkError') }
    finally { loadingPackages = false }
  }
  onMount(() => { void loadPackages() })
  function parseDelimitedPreview(bytes: Uint8Array, sep: ',' | '\t'): { rows: number; columns: string[] } | null {
    if (bytes.length === 0) return null
    let startIdx = 0
    if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
      startIdx = 3
    }
    const sepByte = sep === '\t' ? 0x09 : 0x2c
    let inQuote = false
    let records = 0
    let headerEnd = -1
    let started = false
    for (let i = startIdx; i < bytes.length; i++) {
      const b = bytes[i]
      if (b === 0) return null
      if (b === 0x22) {
        if (inQuote && bytes[i + 1] === 0x22) {
          i++
          started = true
          continue
        }
        inQuote = !inQuote
        started = true
        continue
      }
      if (!inQuote && b === 0x0a) {
        if (started) {
          if (headerEnd < 0) headerEnd = bytes[i - 1] === 0x0d ? i - 1 : i
          else records++
        }
        started = false
        continue
      }
      if (b !== 0x0d) started = true
    }
    if (started) {
      if (headerEnd < 0) headerEnd = bytes.length
      else records++
    }
    if (headerEnd < 0) return null
    const headerLine = new TextDecoder('utf-8').decode(bytes.subarray(startIdx, headerEnd))
    const cols: string[] = []
    let field = ''
    let q = false
    for (let i = 0; i < headerLine.length; i++) {
      const ch = headerLine[i]
      if (ch === '"') {
        if (q && headerLine[i + 1] === '"') {
          field += '"'
          i++
          continue
        }
        q = !q
        continue
      }
      if (!q && ch.charCodeAt(0) === sepByte) {
        cols.push(field.trim())
        field = ''
        continue
      }
      field += ch
    }
    cols.push(field.trim())
    return { rows: records, columns: cols.length === 1 && cols[0] === '' ? [] : cols }
  }

  async function inspectAnswerFile(file: File): Promise<void> {
    const base: AnswerFilePreview = { sizeWords: fileSize(file.size), rows: null, columns: null }
    filePreview = base
    const lower = file.name.toLowerCase()
    if (!lower.endsWith('.csv') && !lower.endsWith('.tsv')) return
    try {
      const buf = new Uint8Array(await file.arrayBuffer())
      if (chosenFile !== file) return
      const parsed = parseDelimitedPreview(buf, lower.endsWith('.tsv') ? '\t' : ',')
      if (parsed) {
        filePreview = {
          sizeWords: base.sizeWords,
          rows: parsed.rows,
          columns: parsed.columns,
        }
      }
    } catch {
      // Server-side intake performs the authoritative check on submit.
    }
  }

  async function confirmFileSend(): Promise<void> {
    if (!chosenFile || blocked) return
    const answer = await onsend(chosenFile, null)
    if (!answer) return
    chosenFile = null
    filePreview = null
    sent = { id: answer.submission.id, number: answer.submission.number }
  }
  async function confirmSend(): Promise<void> {
    if (!chosenFile || blocked || loadingPackages || packageError || !chosenFits) return
    const answer = await onsend(chosenFile, bundleId || null)
    if (!answer) return
    chosenFile = null
    filePreview = null
    sent = { id: answer.submission.id, number: answer.submission.number }
  }

  /*
   * What was just sent, said the way the person counts: "your 3rd
   * submission", with the competition-wide "#28" small after it. The "#" is
   * shared by the whole class, and read alone it made students ask where
   * their other submissions had gone. The ordinal comes from the reloaded
   * list, so it is the same one the new row shows below.
   */
  let sent = $state<{ id: string; number: number } | null>(null)
  const sentOrdinal = $derived(sent ? (ownOrdinals(mine.submissions).get(sent.id) ?? null) : null)

  /*
   * Scoring "last": sending replaces the counted result as soon as the new
   * one scores, worse or not. Said next to the button that does it — but not
   * after the deadline: a late notebook replaces nothing, whatever it scores.
   */
  const lastNote = $derived(mine.accepting === 'late' ? null : lastScoringNote(view.competition, mine.submissions))

  let dragging = $state(false)
  let input = $state<HTMLInputElement | null>(null)

  const minutes = $derived(Math.max(1, Math.round(view.competition.limits.wallSeconds / 60)))
  /*
   * «Поздние посылки»: the deadline has passed and the door still takes a
   * notebook — run, scored, shown to its author and kept out of the
   * standings. The box says so before the click (C1, C3): a student sending
   * a fix after the bell must not find out from the leaderboard.
   */
  const late = $derived(mine.accepting === 'late')
  const takes = $derived(acceptsUploads(mine.accepting))
  const passed = $derived(passedDeadline(view.competition.deadlineAt, now))
  /*
   * The hidden test, named where the notebook is chosen: "during the check
   * data/test.csv is the hidden test". Said here as well as on the task tab,
   * because this is the tab people send from.
   */
  const sealedSentence = $derived.by(() => {
    if (fileMode) return ''
    const names = (view.sealedFiles ?? []).map((file) => `data/${file.name}`)
    return names.length === 0 ? '' : tr('competitions.p.sealedAtCheck', { count: names.length, files: names.join(', ') })
  })
  /*
   * Closed submissions have no daily quota.
   *
   * "You can send 4 more submissions today, out of 5" above a button that
   * will not accept anything any more is a promise, and it can be read in
   * exactly one way: "so something is broken". Under the zone there is
   * already a sentence saying why submissions are closed, and it is the only
   * truth here. And a replacement costs no submission: once the day is spent,
   * the replace note says that instead.
   */
  const showQuota = $derived(takes && !(mine.replaceable && mine.leftToday !== null && mine.leftToday <= 0))
  /*
   * The strip under the zone (C1): the rule and the count, what is free, and
   * the quiet ceiling on failures. "Today" is the server's day, not the
   * phone's: the midnight it ends at is named with its zone.
   */
  const lead = $derived(showQuota ? quotaLead(mine) : '')
  const free = $derived(
    showQuota && mine.leftToday !== null
      ? tr(fileMode ? 'competitions.p.quotaFreeFile' : 'competitions.p.quotaFree')
      : '',
  )
  const cells = $derived(showQuota ? quotaCells(mine.leftToday, mine.perDay) : null)
  const exhausted = $derived(attemptsExhausted(mine.failedAttempts))
  /*
   * Failures are free, but not endless (failedAttemptsCeiling): once the day's
   * ceiling is reached, the box says the door's own words before the click
   * rather than after an upload that is refused anyway.
   */
  const attemptsWords = $derived(
    !takes
      ? ''
      : exhausted
        ? attemptsSpentWords(mine.failedAttempts, mine.resetsAt, mine.dayZone)
        : (mine.failedAttempts?.used ?? 0) > 0
          ? attemptsNote(mine.failedAttempts)
          : '',
  )
  const phoneLine = $derived(showQuota ? phoneQuota(mine) : '')
  const unavailable = $derived(view.capabilities?.execution.available === false)
  /*
   * A submission still WAITING does not block the zone: the new notebook takes
   * its place in the queue (the server says so in `replaceable`, and only
   * when it will actually accept the upload), and it costs no extra attempt.
   */
  const replaces = $derived(mine.replaceable ?? null)
  const blocked = $derived(
    unavailable || busy || !takes || exhausted || (!replaces && (mine.inFlight > 0 || mine.leftToday === 0)),
  )
  /** The zone is in "replace" mode: a drop takes the waiting submission's place. */
  const replacing = $derived(!!replaces && takes && !unavailable)
  /*
   * The button is drawn as an outline in the late state (C1, C3): the action
   * is still there, but it is no longer the page's main one — the standings
   * are settled.
   */
  const button = $derived(
    late
      ? 'border-[1.5px] border-brand text-brand hover:bg-brand/5 dark:border-accent dark:text-accent dark:hover:bg-accent/10 disabled:border-faint disabled:text-faint disabled:hover:bg-transparent dark:disabled:border-faint dark:disabled:text-faint'
      : 'bg-brand text-white hover:bg-brand-2 disabled:bg-faint',
  )

  const dropTitleWords = $derived(
    fileMode ? tr('competitions.p.dropFileTitle', { ext: expectedExt }) : tr('competitions.p.dropTitle'),
  )
  const dropSubtitleWords = $derived(
    fileMode
      ? csvFile
        ? tr('competitions.p.dropFileNoteCsv', { ext: expectedExt, mb: maxFileMb })
        : tr('competitions.p.dropFileNoteAny', { ext: expectedExt, mb: maxFileMb, file: expectedFile })
      : [tr('competitions.p.dropNeedsCsv'), sealedSentence].filter(Boolean).join(' '),
  )
  const sendingWords = $derived(tr(fileMode ? 'competitions.p.sendingFile' : 'competitions.p.sending'))
  const phoneButtonWords = $derived(
    fileMode
      ? tr('competitions.p.pickAnswerPhone', { ext: expectedExt.toUpperCase() })
      : tr('competitions.p.pickFilePhone'),
  )

  function take(list: FileList | null | undefined): void {
    if (blocked) return
    const file = list?.[0]
    if (!file) return
    if (fileMode) {
      if (!file.name.toLowerCase().endsWith(expectedExt)) {
        onrefuse(tr('competitions.refusal.wrongExtension', { ext: expectedExt }))
        return
      }
      if (file.size === 0) {
        onrefuse(tr('competitions.refusal.emptyFile', { ext: expectedExt }))
        return
      }
      if (file.size > LIMITS.submissionBytes) {
        onrefuse(tr('competitions.refusal.fileTooBig', { count: maxFileMb }))
        return
      }
      chosenFile = file
      sent = null
      onrefuse('')
      void inspectAnswerFile(file)
      return
    }
    if (!file.name.toLowerCase().endsWith('.ipynb')) {
      onrefuse(tr('competitions.refusal.notIpynb'))
      return
    }
    chosenFile = file
    filePreview = null
    sent = null
    onrefuse('')
  }
</script>

<div class="flex flex-col gap-2">
  {#if phone && late}
    <!-- A late notebook on a phone (C3): the box names what it is before the
         button, since the phone has no zone title to carry it. -->
    <div class="flex flex-col gap-3 border border-dashed border-brand-2/60 bg-surface p-4">
      <div class="flex flex-col gap-1">
        <p class="text-ui font-bold text-ink">{tr('competitions.p.lateTitle')}</p>
        <p class="text-2xs text-muted">
          {[passed ? tr('competitions.p.deadlinePassed', passed) : '', tr(fileMode ? 'competitions.p.lateNotePhoneFile' : 'competitions.p.lateNotePhone')]
            .filter(Boolean)
            .join(' ')}
        </p>
      </div>
      <button
        class="flex h-12 w-full items-center justify-center text-2xs font-black uppercase tracking-label {button}"
        type="button"
        disabled={blocked}
        onclick={() => input?.click()}
      >
        {busy ? sendingWords : phoneButtonWords}
      </button>
      {#if phoneLine || attemptsWords}
        <p class="text-2xs text-muted">
          {phoneLine}{#if attemptsWords}{#if phoneLine}<br />{/if}<span class={exhausted ? 'text-warning' : ''}>{attemptsWords}</span>{/if}
        </p>
      {/if}
    </div>
  {:else if phone}
    <button
      class="flex h-12 w-full items-center justify-center text-2xs font-black uppercase tracking-label {button}"
      type="button"
      disabled={blocked}
      onclick={() => input?.click()}
    >
      {busy
        ? sendingWords
        : replacing
          ? tr('competitions.p.replaceButton', { number: replaces!.number })
          : phoneButtonWords}
    </button>
    <p class="text-2xs leading-[18px] text-muted">
      {fileMode
        ? tr('competitions.p.phoneAnswerNote', { ext: expectedExt, mb: maxFileMb })
        : [tr('competitions.p.phoneNeedsCsv'), sealedSentence].filter(Boolean).join(' ')}{#if fileMode && lastNote}<br />{lastNote}{/if}{#if phoneLine}<br />{phoneLine}{/if}{#if attemptsWords}<br /><span
          class={exhausted ? 'text-warning' : ''}>{attemptsWords}</span
        >{/if}{#if !fileMode}<br />{tr('competitions.p.phoneLimits', { count: minutes })}{/if}
    </p>
  {:else}
    <div
      class="flex flex-col border-[1.5px] border-dashed bg-surface {dragging
        ? 'border-accent bg-accent/5'
        : 'border-brand-2'}"
      role="region"
      aria-label={dropTitleWords}
      ondragover={(event) => {
        event.preventDefault()
        dragging = true
      }}
      ondragleave={() => (dragging = false)}
      ondrop={(event) => {
        event.preventDefault()
        dragging = false
        if (!blocked) take(event.dataTransfer?.files)
      }}
    >
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div class="flex min-w-0 grow items-center gap-[18px] px-6 pb-5 pt-[22px]">
          <svg width="28" height="32" viewBox="0 0 28 32" class="shrink-0 text-primary" aria-hidden="true">
            <path d="M2 2h15l9 9v19H2V2Z" fill="none" stroke="currentColor" stroke-width="2" />
            <path d="M17 2v9h9" fill="none" stroke="currentColor" stroke-width="2" />
            <path d="M14 25V15m0 0-4 4m4-4 4 4" fill="none" stroke="rgb(var(--accent))" stroke-width="2" />
          </svg>
          <div class="flex min-w-0 flex-col gap-1">
            <!--
              The zone itself says what a drop will do. In the last minutes a
              student re-sending a fix must not wonder whether it counts as a
              second attempt or waits behind the first: it takes the waiting
              one's place, and the title names which.
            -->
            <p class="text-title font-bold leading-6 text-ink">
              {dragging
                ? tr(fileMode ? 'competitions.p.dropFileHere' : 'competitions.p.dropHere')
                : replacing
                  ? tr('competitions.p.dropReplaceTitle', { number: replaces!.number })
                  : dropTitleWords}
            </p>
            {#if replacing}
              <p class="text-ui leading-5 text-muted">{tr('competitions.p.dropReplaceNote', { number: replaces!.number })}</p>
            {:else}
              {#if late}
                <p class="text-ui leading-5 text-ink">{tr('competitions.p.lateDropNote')}</p>
              {/if}
              <p class="text-ui leading-5 text-muted">
                {dropSubtitleWords}
              </p>
              {#if fileMode && lastNote}
                <p class="text-2xs leading-5 text-ink">{lastNote}</p>
              {/if}
            {/if}
          </div>
        </div>
        <div class="flex shrink-0 items-center justify-center px-6 pb-[22px] sm:w-[238px] sm:pb-0">
          <button
            class="h-11 w-[190px] max-w-full px-[18px] text-micro font-black uppercase tracking-label {button}"
            type="button"
            disabled={blocked}
            onclick={() => input?.click()}
          >
            {busy
              ? sendingWords
              : replacing
                ? tr('competitions.p.replaceButton', { number: replaces!.number })
                : tr('competitions.p.pickFile')}
          </button>
        </div>
      </div>
      {#if lead || attemptsWords}
        <!-- The day in one strip (C1): the rule and the count, what is free,
             and the ceiling on failures, quietest last; the meter beside them
             says the count again for the eye that does not read. -->
        <div
          class="flex flex-col gap-3 border-t border-dashed border-line px-6 pb-4 pt-3.5 sm:flex-row sm:items-start sm:pl-[70px] {cells && mine.leftToday !== null ? 'sm:pr-0' : 'sm:pr-6'}"
        >
          <div class="flex min-w-0 grow flex-col gap-1">
            {#if lead}
              <p class="text-ui leading-5 text-ink">{lead}</p>
            {/if}
            {#if free}
              <p class="text-2xs text-muted">{free}</p>
            {/if}
            {#if attemptsWords}
              <p class="pt-0.5 text-micro {exhausted ? 'text-warning' : 'text-faint'}">{attemptsWords}</p>
            {/if}
          </div>
          {#if cells && mine.leftToday !== null}
            <div class="flex shrink-0 flex-col items-start gap-2 pt-1 sm:w-[238px] sm:items-center sm:px-6">
              <div
                class="grid w-full max-w-[190px] gap-1 sm:justify-center"
                style:grid-template-columns="repeat({cells.length}, minmax(0, 34px))"
                aria-hidden="true"
              >
                {#each cells as filled, index (index)}
                  <span class="h-2 {filled ? 'bg-brand-2 dark:bg-accent' : 'border border-line'}"></span>
                {/each}
              </div>
              <span class="font-mono text-2xs font-bold text-ink">{quotaMeterWords(mine.leftToday, mine.perDay)}</span>
            </div>
          {/if}
        </div>
      {/if}
    </div>
  {/if}

  {#if chosenFile && fileMode}
    <div class="space-y-2.5 border border-line bg-surface p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="min-w-0">
          <strong class="block break-all font-mono text-ui text-ink">{chosenFile.name}</strong>
          {#if filePreview}
            <p class="pt-0.5 text-2xs text-muted">
              {#if filePreview.rows !== null && filePreview.columns !== null}
                {tr('competitions.p.filePreviewMeta', {
                  size: filePreview.sizeWords,
                  rows: rowsWords(filePreview.rows),
                  columns: filePreview.columns.slice(0, 6).join(', ') + (filePreview.columns.length > 6 ? ' …' : ''),
                })}
              {:else}
                {filePreview.sizeWords}
              {/if}
            </p>
          {/if}
        </div>
        <button
          type="button"
          class="min-h-9 text-2xs text-accent-text underline"
          disabled={busy}
          onclick={() => {
            chosenFile = null
            filePreview = null
          }}
        >
          {tr('competitions.p.pickAnotherFile')}
        </button>
      </div>
      <p class="text-2xs text-muted">{tr('competitions.p.fileConfirmHint')}</p>
      {#if lastNote}
        <p class="text-2xs text-ink">{lastNote}</p>
      {/if}
      <div class="flex flex-wrap items-center gap-3 pt-0.5">
        <button
          type="button"
          class="min-h-10 px-5 text-micro font-black uppercase tracking-label {button}"
          disabled={blocked}
          onclick={confirmFileSend}
        >
          {busy
            ? sendingWords
            : replacing
              ? tr('competitions.p.sendReplacing', { number: replaces!.number })
              : tr('competitions.p.sendAnswerButton')}
        </button>
      </div>
    </div>
  {:else if chosenFile}
    <div class="space-y-3 border border-line bg-surface p-4 text-[15px]">
      <div class="flex flex-wrap items-center justify-between gap-2"><strong class="break-all text-ink">{chosenFile.name}</strong><button type="button" class="min-h-10 text-[14px] text-accent-text underline" disabled={busy} onclick={() => (chosenFile = null)}>{tr('dependencies.removeFile')}</button></div>
      <label class="block text-[14px] font-bold text-ink" for="submission-packages">{tr('dependencies.sendWith')}</label>
      <select id="submission-packages" class="min-h-11 w-full max-w-full border border-line bg-canvas px-3 text-[15px] text-ink" bind:value={bundleId} disabled={busy || loadingPackages}>
        <option value="">{tr('dependencies.base')}</option>
        {#each readyBundles as bundle (bundle.id)}<option value={bundle.id}>{tr('dependencies.set', { number: bundle.number })}</option>{/each}
      </select>
      {#if dependencies?.revision}<p class="break-words text-[14px] text-muted">{dependencies.revision.environmentName} · Python {dependencies.revision.pythonVersion}</p>{/if}
      {#if chosenBundle}
        {#if chosenFits}
          <p class="text-[14px] text-muted">{tr('dependencies.memoryNote', { size: dependencySize(packagesRoomMb(chosenBundle.installedBytes) * 1024 * 1024), memory: dependencySize(memoryMb * 1024 * 1024) })}</p>
        {:else}
          <p class="text-[14px] text-danger" role="alert">{dependencyErrorText({ code: 'dependency_memory', params: packagesMemoryParams(chosenBundle.installedBytes, memoryMb) })}</p>
        {/if}
      {/if}
      {#if selectionReset && !bundleId}<p class="text-[14px] text-warning" role="status">{tr('dependencies.selectionReset')}</p>{/if}
      {#if loadingPackages}<p class="text-[14px] text-muted" role="status">{tr('dependencies.loading')}</p>{/if}
      {#if packageError}<p class="text-[14px] text-danger" role="alert">{packageError}</p><button type="button" class="min-h-10 text-accent-text underline" onclick={loadPackages}>{tr('dependencies.reload')}</button>{/if}
      <p class="text-[14px] text-muted">{tr('dependencies.sendHint')}</p>
      {#if lastNote}<p class="text-[14px] text-ink">{lastNote}</p>{/if}
      <div class="flex flex-wrap items-center gap-4"><button type="button" class="min-h-11 bg-brand px-5 font-bold text-white disabled:opacity-50" disabled={blocked || loadingPackages || !!packageError || !chosenFits} onclick={confirmSend}>{busy ? tr('competitions.p.sending') : replacing ? tr('competitions.p.sendReplacing', { number: replaces!.number }) : tr('dependencies.send')}</button><a class="text-[14px] text-accent-text underline" href={`/k/${view.competition.slug}/dependencies`}>{tr('dependencies.manage')}</a></div>
    </div>
  {/if}

  {#if sent && sentOrdinal !== null && !chosenFile && !refusal}
    <p class="text-2xs leading-[18px] text-positive" role="status">
      {tr('competitions.p.sentOk', { ordinal: submissionOrdinal(sentOrdinal) })}
      <span class="font-mono text-micro text-muted">#{sent.number}</span>
    </p>
  {/if}

  {#if unavailable}
    <p class="text-2xs leading-[18px] text-warning" role="status">{view.capabilities?.execution.reason}</p>
  {/if}
  {#if refusal}
    <p class="text-2xs leading-[18px] text-danger" role="alert">{refusal}</p>
  {:else if replaces && takes}
    <!-- The zone itself says it on a desktop; a phone has no zone to carry the sentence. -->
    {#if phone}
      <p class="text-2xs leading-[18px] text-muted">{tr('competitions.p.replacesHint', { number: replaces.number })}</p>
    {/if}
  {:else if mine.inFlight > 0}
    <p class="text-2xs leading-[18px] text-muted">{tr('competitions.refusal.inFlight')}</p>
  {:else if mine.accepting === 'closed'}
    <p class="text-2xs leading-[18px] text-muted">{tr('competitions.refusal.closed')}</p>
  {:else if mine.accepting === 'not_open'}
    <p class="text-2xs leading-[18px] text-muted">{tr('competitions.refusal.notOpen')}</p>
  {/if}

  <input
    class="hidden"
    type="file"
    disabled={blocked}
    accept={fileMode ? expectedExt : '.ipynb,application/x-ipynb+json'}
    bind:this={input}
    onchange={(event) => {
      const target = event.currentTarget
      take(target.files)
      // The field is reset, otherwise choosing THE SAME file again does not
      // fire the event at all: a person edits the notebook and sends it again
      // — the usual case.
      target.value = ''
    }}
  />
</div>
