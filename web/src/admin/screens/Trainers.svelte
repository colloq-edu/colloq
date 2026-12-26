<!--
  Staff console for Trainers & Tests (`/admin/trainers`), Paper 23:
  - `A1`: List, starter packs (`NumPy 100`, `Pandas 100`, post-class 20-min check),
    `.ipynb` / `.json` importer, and code runner strip.
  - `A2`: 3-pane builder (chapters & items rail, Python `code` / 1-line `expr` / question
    editor with AST rules, open examples, Zygote-verified teacher reference & hidden checks,
    and transparent scoring/timer formula).
  - `A3`: Live SSE gradebook with chapter summary & drill-down, hardest-item highlight,
    per-item solve-rate bar, timer controls (`+5 min`), and CSV / 3-sheet XLSX export.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import {
    DEFAULT_SCORING_BY_PRESET,
    TRAINER_ITEM_KINDS,
    computeItemPoints,
    isExecutableItemKind,
    trainerId,
    type TrainerChapter,
    type TrainerItemKind,
    type TrainerOpenExample,
    type TrainerOption,
    type TrainerPreset,
  } from '@shared/trainers'
  import type {
    AdminTrainerAttemptRow,
    AdminTrainerGradebook,
    AdminTrainerGradebookRow,
    AdminTrainerItemView,
    AdminTrainerList,
    AdminTrainerListRow,
    AdminTrainerView,
  } from '@shared/trainers-api'
  import AdminPage from '@/admin/ui/AdminPage.svelte'
  import EmptyState from '@/admin/ui/EmptyState.svelte'
  import SearchField from '@/admin/ui/SearchField.svelte'
  import Badge from '@/admin/screens/competitions/Badge.svelte'
  import RowsSkeleton from '@/components/ui/RowsSkeleton.svelte'
  import { navCounts } from '@/admin/AdminShell.svelte'
  import { adminAuth } from '@/admin/auth.svelte'
  import { AdminApiError, adminApi } from '@/lib/adminApi'
  import {
    adminTrainerPath,
    trainersAdminApi,
    type AdminTrainerTab,
  } from '@/admin/trainers'

  interface Props {
    open: string | null
    tab: AdminTrainerTab
    navigate: (path: string) => void
  }

  let { open, tab, navigate }: Props = $props()

  let listData = $state<AdminTrainerList | null>(null)
  let detail = $state<AdminTrainerView | null>(null)
  let gradebook = $state<AdminTrainerGradebook | null>(null)
  let attempts = $state<AdminTrainerAttemptRow[]>([])
  let environments = $state<string[]>(['base'])

  let loading = $state(true)
  let busy = $state(false)
  let errorMsg = $state<string | null>(null)
  let statusNote = $state<string | null>(null)
  let searchQuery = $state('')

  let importInput = $state<HTMLInputElement | null>(null)
  let selectedItemId = $state<string | null>(null)
  let expandedAttemptId = $state<string | null>(null)
  let confirmLiveDeleteAttempts = $state<number | null>(null)
  let gbColumnMode = $state<string>('auto')

  // Editable item fields synced when selectedItemId changes
  let editKind = $state<TrainerItemKind>('code')
  let editTitle = $state('')
  let editChapterId = $state<string | null>(null)
  let editPoints = $state(15)
  let editMaxSubmits = $state('')
  let editDifficulty = $state<1 | 2 | 3>(1)
  let editPrompt = $state('')
  let editHint = $state('')
  let editExplanation = $state('')

  // Executable (`code` / `expr`) item fields
  let editEntryName = $state('solve')
  let editSetupCode = $state('')
  let editStarterCode = $state('')
  let editOpenExamples = $state<TrainerOpenExample[]>([])
  let editReferenceCode = $state('')
  let editHiddenChecks = $state('')
  let editForbidLoops = $state(false)
  let editForbidComp = $state(false)
  let editForbidImports = $state('')
  let editTimeLimitMs = $state(3000)
  let editMemoryMb = $state(512)

  // Question item fields
  let editOptions = $state<TrainerOption[]>([])
  let editCorrect = $state<string[]>([])
  let editPartialCredit = $state(false)
  let editNumValue = $state(0)
  let editNumTol = $state(0)
  let editAccepted = $state('')

  // Trainer metadata & scoring fields
  let metaTitle = $state('')
  let metaSlug = $state('')
  let metaBlurb = $state('')
  let metaDescription = $state('')
  let metaEnvironment = $state('base')
  let metaPreset = $state<TrainerPreset>('trainer')
  let metaUpsolving = $state(true)
  let metaBoardVis = $state<'public' | 'entrants'>('public')

  let scWrongPct = $state(0)
  let scMaxSubmits = $state('')
  let scFreeRuns = $state('')
  let scExtraRunPct = $state(0)
  let scHintPct = $state(10)
  let scFloorPct = $state(60)
  let scDurationMin = $state('')
  let scSpeedPct = $state(0)

  function handleAuthLoss(err: unknown): void {
    if (err instanceof AdminApiError && err.reason === 'unauthenticated') {
      void adminAuth.refresh('revoked')
    }
  }

  function applyPresetDefaults(nextPreset: TrainerPreset): void {
    metaPreset = nextPreset
    const def = DEFAULT_SCORING_BY_PRESET[nextPreset]
    scWrongPct = def.wrongSubmitPenaltyPct
    scMaxSubmits = def.maxSubmits === null ? '' : String(def.maxSubmits)
    scFreeRuns = def.freeRuns === null ? '' : String(def.freeRuns)
    scExtraRunPct = def.extraRunPenaltyPct
    scHintPct = def.hintPenaltyPct
    scFloorPct = def.floorPct
    scDurationMin = def.durationMinutes === null ? '' : String(def.durationMinutes)
    scSpeedPct = def.speedBonusPct
  }

  function syncTrainerMeta(v: AdminTrainerView): void {
    metaTitle = v.trainer.title
    metaSlug = v.trainer.slug
    metaBlurb = v.trainer.blurb
    metaDescription = v.trainer.description
    metaEnvironment = v.trainer.environment
    metaPreset = v.trainer.preset
    metaUpsolving = v.trainer.upsolving
    metaBoardVis = v.trainer.boardVisibility

    const sc = v.trainer.scoring
    scWrongPct = sc.wrongSubmitPenaltyPct
    scMaxSubmits = sc.maxSubmits === null ? '' : String(sc.maxSubmits)
    scFreeRuns = sc.freeRuns === null ? '' : String(sc.freeRuns)
    scExtraRunPct = sc.extraRunPenaltyPct
    scHintPct = sc.hintPenaltyPct
    scFloorPct = sc.floorPct
    scDurationMin = sc.durationMinutes === null ? '' : String(sc.durationMinutes)
    scSpeedPct = sc.speedBonusPct
  }

  function syncSelectedItem(item: AdminTrainerItemView): void {
    selectedItemId = item.id
    confirmLiveDeleteAttempts = null
    editKind = item.kind
    editTitle = item.title
    editChapterId = item.chapterId
    editPoints = item.points
    editMaxSubmits = item.maxSubmits === null ? '' : String(item.maxSubmits)
    editDifficulty = item.difficulty
    editPrompt = item.prompt
    editHint = item.hint
    editExplanation = item.explanation

    editEntryName = item.config.entryName
    editSetupCode = item.config.setupCode ?? ''
    editStarterCode = item.config.starterCode
    editOpenExamples = item.config.openExamples.map((e) => ({ ...e }))
    editReferenceCode = item.secret.referenceCode
    editHiddenChecks = item.secret.hiddenChecks
    editForbidLoops = item.config.ast.forbidLoops
    editForbidComp = item.config.ast.forbidComprehensions
    editForbidImports = item.config.ast.forbidImports.join(', ')
    editTimeLimitMs = item.config.timeLimitMs
    editMemoryMb = item.config.memoryMb

    editOptions = item.config.options.map((o) => ({ ...o }))
    editCorrect = [...item.secret.correct]
    editPartialCredit = item.config.partialCredit
    editNumValue = item.secret.number.value
    editNumTol = item.secret.number.tolerance
    editAccepted = item.secret.accepted.join(' | ')
  }

  async function loadList(quiet = false): Promise<void> {
    if (!quiet) loading = true
    try {
      const res = await trainersAdminApi.list()
      listData = res
      navCounts.trainers = res.trainers.length
      errorMsg = null
    } catch (err) {
      handleAuthLoss(err)
      errorMsg = err instanceof Error ? err.message : tr('common.notFound')
    } finally {
      loading = false
    }
  }

  async function refreshTabPayloads(
    id: string,
    activeTab: AdminTrainerTab,
    includeView: boolean,
    preserveForm: boolean,
  ): Promise<void> {
    try {
      const viewPromise = includeView ? trainersAdminApi.get(id) : Promise.resolve(null)
      const gbPromise =
        activeTab === 'gradebook' || !gradebook
          ? trainersAdminApi.results(id)
          : Promise.resolve(null)
      const attPromise =
        activeTab === 'attempts'
          ? trainersAdminApi.attempts(id, 100)
          : Promise.resolve(null)

      const [v, gb, att] = await Promise.all([viewPromise, gbPromise, attPromise])
      if (v) {
        detail = v
        if (!preserveForm) {
          syncTrainerMeta(v)
        }
        if (v.items.length > 0) {
          const current = v.items.find((x) => x.id === selectedItemId) ?? v.items[0]
          if (!preserveForm || selectedItemId !== current.id) {
            syncSelectedItem(current)
          }
        } else {
          selectedItemId = null
        }
      }
      if (gb) gradebook = gb
      if (att) attempts = att.attempts
      errorMsg = null
    } catch (err) {
      handleAuthLoss(err)
      errorMsg = err instanceof Error ? err.message : tr('common.notFound')
    } finally {
      loading = false
    }
  }

  $effect(() => {
    void adminApi
      .listEnvironments()
      .then((res) => {
        const names = res.environments.map((e) => e.name)
        if (names.length > 0) environments = names
      })
      .catch(() => undefined)
  })

  // Initial load when `open` changes
  $effect(() => {
    const currentOpen = open
    errorMsg = null
    statusNote = null
    confirmLiveDeleteAttempts = null
    gbColumnMode = 'auto'
    if (currentOpen === null) {
      detail = null
      gradebook = null
      void loadList(false)
    } else {
      loading = true
      void refreshTabPayloads(currentOpen, tab, true, false)
    }
  })

  // Load tab-specific data immediately when switching tabs inside an open trainer
  $effect(() => {
    const currentOpen = open
    const activeTab = tab
    if (!currentOpen || !detail || detail.trainer.id !== currentOpen) return
    if (activeTab === 'gradebook') {
      void trainersAdminApi
        .results(currentOpen)
        .then((gb) => {
          gradebook = gb
        })
        .catch(handleAuthLoss)
    } else if (activeTab === 'attempts') {
      void trainersAdminApi
        .attempts(currentOpen, 100)
        .then((att) => {
          attempts = att.attempts
        })
        .catch(handleAuthLoss)
    }
  })

  // Reactive SSE subscription (`/api/admin/trainers/:id/stream`) with debounced tab refresh
  // and fallback polling only when SSE errors or is unavailable
  $effect(() => {
    const currentOpen = open
    if (!currentOpen) return

    let debounceTimer: ReturnType<typeof setTimeout> | null = null
    let fallbackTimer: ReturnType<typeof setInterval> | null = null

    const scheduleRefresh = (includeView: boolean) => {
      if (debounceTimer) clearTimeout(debounceTimer)
      debounceTimer = setTimeout(() => {
        void refreshTabPayloads(currentOpen, tab, includeView, true)
      }, 350)
    }

    if (typeof EventSource === 'undefined') {
      fallbackTimer = setInterval(() => {
        void refreshTabPayloads(currentOpen, tab, true, true)
      }, 8000)
      return () => {
        if (fallbackTimer) clearInterval(fallbackTimer)
      }
    }

    const es = new EventSource(trainersAdminApi.streamUrl(currentOpen), {
      withCredentials: true,
    })

    const onChange = (ev: MessageEvent) => {
      let change = 'attempt'
      try {
        const parsed = JSON.parse(String(ev.data ?? '{}')) as { change?: string }
        if (parsed?.change) change = parsed.change
      } catch {}
      const includeView = change === 'revision' || tab === 'builder'
      scheduleRefresh(includeView)
    }

    const onError = () => {
      if (!fallbackTimer) {
        fallbackTimer = setInterval(() => {
          void refreshTabPayloads(currentOpen, tab, true, true)
        }, 12_000)
      }
    }

    es.addEventListener('change', onChange)
    es.addEventListener('error', onError)

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer)
      if (fallbackTimer) clearInterval(fallbackTimer)
      es.removeEventListener('change', onChange)
      es.removeEventListener('error', onError)
      es.close()
    }
  })

  async function handleCreateBlank(preset: TrainerPreset = 'trainer'): Promise<void> {
    if (busy) return
    busy = true
    errorMsg = null
    try {
      const created = await trainersAdminApi.create({
        title:
          preset === 'check'
            ? tr('admin.trainers.default.checkTitle')
            : tr('admin.trainers.default.trainerTitle'),
        preset,
      })
      navCounts.trainers = (navCounts.trainers ?? 0) + 1
      navigate(adminTrainerPath(created.trainer.id, 'builder'))
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      busy = false
    }
  }

  async function handleDeployPack(packId: string): Promise<void> {
    if (busy) return
    busy = true
    errorMsg = null
    try {
      const created = await trainersAdminApi.create({ packId })
      navCounts.trainers = (navCounts.trainers ?? 0) + 1
      navigate(adminTrainerPath(created.trainer.id, 'builder'))
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      busy = false
    }
  }

  async function handleImportFile(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file || busy) return
    busy = true
    errorMsg = null
    try {
      const content = await file.text()
      const format = file.name.toLowerCase().endsWith('.json') ? 'json' : 'ipynb'
      const created = await trainersAdminApi.importFile({
        format,
        filename: file.name,
        content,
      })
      navCounts.trainers = (navCounts.trainers ?? 0) + 1
      navigate(adminTrainerPath(created.trainer.id, 'builder'))
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : tr('admin.trainers.err.importFailed')
    } finally {
      busy = false
    }
  }

  async function saveTrainerSettings(): Promise<void> {
    if (!detail || busy) return
    busy = true
    errorMsg = null
    try {
      const updated = await trainersAdminApi.patch(detail.trainer.id, {
        title: metaTitle,
        slug: metaSlug,
        blurb: metaBlurb,
        description: metaDescription,
        environment: metaEnvironment,
        preset: metaPreset,
        upsolving: metaUpsolving,
        boardVisibility: metaBoardVis,
        scoring: {
          wrongSubmitPenaltyPct: Number(scWrongPct) || 0,
          maxSubmits: scMaxSubmits.trim() ? Number(scMaxSubmits) : null,
          freeRuns: scFreeRuns.trim() ? Number(scFreeRuns) : null,
          extraRunPenaltyPct: Number(scExtraRunPct) || 0,
          hintPenaltyPct: Number(scHintPct) || 0,
          floorPct: Number(scFloorPct) || 0,
          durationMinutes: scDurationMin.trim() ? Number(scDurationMin) : null,
          speedBonusPct: Number(scSpeedPct) || 0,
        },
      })
      detail = updated
      syncTrainerMeta(updated)
      statusNote = tr('admin.trainers.note.settingsSaved')
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      busy = false
    }
  }

  async function saveActiveItem(andVerify = false): Promise<void> {
    if (!detail || !selectedItemId || busy) return
    busy = true
    errorMsg = null
    try {
      const updated = await trainersAdminApi.patchItem(detail.trainer.id, selectedItemId, {
        chapterId: editChapterId,
        kind: editKind,
        title: editTitle,
        difficulty: editDifficulty,
        points: Number(editPoints) || 10,
        maxSubmits: editMaxSubmits.trim() ? Number(editMaxSubmits) : null,
        prompt: editPrompt,
        hint: editHint,
        explanation: editExplanation,
        config: {
          entryName: editKind === 'expr' ? '' : editEntryName.trim() || 'solve',
          setupCode: editSetupCode,
          starterCode: editStarterCode,
          timeLimitMs: Number(editTimeLimitMs) || 3000,
          memoryMb: Number(editMemoryMb) || 512,
          ast: {
            forbidLoops: editForbidLoops,
            forbidComprehensions: editForbidComp,
            forbidImports: editForbidImports
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            maxStatements: null,
          },
          openExamples: editOpenExamples,
          options: editOptions,
          partialCredit: editPartialCredit,
        },
        secret: {
          referenceCode: editReferenceCode,
          hiddenChecks: editHiddenChecks,
          correct: editKind === 'order' ? editOptions.map((o) => o.id) : editCorrect,
          number: {
            value: Number(editNumValue) || 0,
            tolerance: Math.max(0, Number(editNumTol) || 0),
          },
          accepted: editAccepted
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean),
        },
      })
      detail = updated
      const refreshed = updated.items.find((x) => x.id === selectedItemId)
      if (refreshed) syncSelectedItem(refreshed)
      statusNote = tr('admin.trainers.note.itemSaved')

      if (andVerify && isExecutableItemKind(editKind)) {
        detail = await trainersAdminApi.verifyItem(detail.trainer.id, selectedItemId)
        statusNote = tr('admin.trainers.note.verifyQueued')
      }
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      busy = false
    }
  }

  async function handleAddChapter(): Promise<void> {
    if (!detail || busy) return
    const nextNum = detail.trainer.chapters.length + 1
    const numStr = nextNum < 10 ? `0${nextNum}` : String(nextNum)
    const nextChapters: TrainerChapter[] = [
      ...detail.trainer.chapters,
      {
        id: trainerId('ch', 8),
        title: tr('admin.trainers.default.chapterTitle', { num: numStr }),
      },
    ]
    busy = true
    try {
      detail = await trainersAdminApi.patch(detail.trainer.id, { chapters: nextChapters })
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      busy = false
    }
  }

  async function handleAddNewItem(kind: TrainerItemKind): Promise<void> {
    if (!detail || busy) return
    busy = true
    errorMsg = null
    try {
      const updated = await trainersAdminApi.addItem(detail.trainer.id, {
        kind,
        chapterId: editChapterId ?? detail.trainer.chapters[0]?.id ?? null,
      })
      detail = updated
      const last = updated.items[updated.items.length - 1]
      if (last) syncSelectedItem(last)
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      busy = false
    }
  }

  async function handleDeleteCurrentItem(force = false): Promise<void> {
    if (!detail || !selectedItemId || busy) return
    busy = true
    errorMsg = null
    try {
      const updated = await trainersAdminApi.deleteItem(detail.trainer.id, selectedItemId, force)
      confirmLiveDeleteAttempts = null
      detail = updated
      if (updated.items[0]) syncSelectedItem(updated.items[0])
      else selectedItemId = null
    } catch (err) {
      if (err instanceof AdminApiError && String(err.reason) === 'has_attempts') {
        confirmLiveDeleteAttempts = Math.max(1, detail.entrants)
      } else {
        errorMsg = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
      }
    } finally {
      busy = false
    }
  }

  async function handleVerifyAll(): Promise<void> {
    if (!detail || busy) return
    busy = true
    errorMsg = null
    try {
      detail = await trainersAdminApi.verifyAll(detail.trainer.id)
      statusNote = tr('admin.trainers.note.verifyAllQueued')
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      busy = false
    }
  }

  async function handleLifecycle(action: 'open' | 'finish' | 'reopen'): Promise<void> {
    if (!detail || busy) return
    busy = true
    errorMsg = null
    try {
      detail = await trainersAdminApi.lifecycle(detail.trainer.id, action)
      statusNote =
        action === 'finish'
          ? tr('admin.trainers.note.finished')
          : tr('admin.trainers.note.opened')
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      busy = false
    }
  }

  async function handleDeleteTrainer(): Promise<void> {
    if (!detail || busy) return
    busy = true
    try {
      await trainersAdminApi.remove(detail.trainer.id)
      navCounts.trainers = Math.max(0, (navCounts.trainers ?? 1) - 1)
      navigate('/admin/trainers')
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      busy = false
    }
  }

  async function handleTimerAction(entrantId: string, action: 'add' | 'reset'): Promise<void> {
    if (!detail) return
    try {
      gradebook = await trainersAdminApi.adjustTimer(detail.trainer.id, entrantId, action, 5)
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    }
  }

  function addOpenExample(): void {
    editOpenExamples = [
      ...editOpenExamples,
      {
        id: trainerId('ex', 6),
        label: tr('admin.trainers.default.exampleLabel', {
          num: editOpenExamples.length + 1,
        }),
        code: `out = ${editEntryName || 'solve'}(1)\nassert out == 1\n`,
      },
    ]
  }

  function removeOpenExample(id: string): void {
    editOpenExamples = editOpenExamples.filter((e) => e.id !== id)
  }

  function addQuestionOption(): void {
    const nextLetter = String.fromCharCode(97 + editOptions.length)
    editOptions = [
      ...editOptions,
      {
        id: `${nextLetter}_${trainerId('', 4)}`,
        text: tr('admin.trainers.default.optionText', { num: editOptions.length + 1 }),
      },
    ]
  }

  function removeQuestionOption(id: string): void {
    editOptions = editOptions.filter((o) => o.id !== id)
    editCorrect = editCorrect.filter((c) => c !== id)
  }

  function toggleCorrectOption(id: string): void {
    if (editKind === 'single') {
      editCorrect = [id]
    } else if (editCorrect.includes(id)) {
      editCorrect = editCorrect.filter((c) => c !== id)
    } else {
      editCorrect = [...editCorrect, id]
    }
  }

  function formatDurationShort(ms: number | null): string {
    if (ms === null || ms <= 0) return '—'
    const totalSec = Math.floor(ms / 1000)
    const m = Math.floor(totalSec / 60)
    const s = totalSec % 60
    return `${m < 10 ? `0${m}` : m}:${s < 10 ? `0${s}` : s}`
  }

  function kindShortMark(kind: TrainerItemKind): string {
    if (kind === 'code') return tr('admin.trainers.gradebook.kindCodeShort')
    if (kind === 'expr') return tr('admin.trainers.gradebook.kindExprShort')
    return tr('admin.trainers.gradebook.kindQuestionShort')
  }

  const filteredRows = $derived.by(() => {
    const rows = listData?.trainers ?? []
    const q = searchQuery.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(
      (r) =>
        r.trainer.title.toLowerCase().includes(q) ||
        r.trainer.slug.toLowerCase().includes(q),
    )
  })

  const liveGroup = $derived(filteredRows.filter((r) => r.phase === 'open'))
  const soonGroup = $derived(filteredRows.filter((r) => r.phase === 'soon'))
  const draftGroup = $derived(filteredRows.filter((r) => r.phase === 'draft'))
  const overGroup = $derived(filteredRows.filter((r) => r.phase === 'over'))

  const activeItemView = $derived(
    detail?.items.find((x) => x.id === selectedItemId) ?? null,
  )

  // Gradebook scalable chapter/task column mode (for 100-item packs)
  const gbHasChaptersMode = $derived(
    Boolean(
      gradebook &&
        gradebook.itemStats.length > 16 &&
        gradebook.trainer.chapters.length > 1,
    ),
  )

  const activeGbMode = $derived.by(() => {
    if (!gradebook) return 'all'
    if (gbColumnMode === 'auto') {
      return gbHasChaptersMode ? 'chapters' : 'all'
    }
    if (
      gbColumnMode !== 'chapters' &&
      gbColumnMode !== 'all' &&
      !gradebook.trainer.chapters.some((c) => c.id === gbColumnMode)
    ) {
      return gbHasChaptersMode ? 'chapters' : 'all'
    }
    return gbColumnMode
  })

  const gbChapters = $derived.by(() => {
    if (!gradebook) return []
    return gradebook.trainer.chapters
      .map((ch) => {
        const indices: number[] = []
        let maxPoints = 0
        let solvePctSum = 0
        gradebook!.itemStats.forEach((st, idx) => {
          if (st.chapterId === ch.id) {
            indices.push(idx)
            maxPoints += st.points
            solvePctSum += st.solvePct
          }
        })
        const avgSolvePct = indices.length > 0 ? Math.round(solvePctSum / indices.length) : 0
        const shortLabel = ch.title.length > 15 ? `${ch.title.slice(0, 14)}…` : ch.title
        return {
          id: ch.id,
          title: ch.title,
          shortLabel,
          indices,
          maxPoints,
          avgSolvePct,
        }
      })
      .filter((c) => c.indices.length > 0)
  })

  const visibleGbItems = $derived.by(() => {
    if (!gradebook || activeGbMode === 'chapters') return []
    if (activeGbMode === 'all') {
      return gradebook.itemStats.map((stat, idx) => ({ stat, idx }))
    }
    return gradebook.itemStats
      .map((stat, idx) => ({ stat, idx }))
      .filter((x) => x.stat.chapterId === activeGbMode)
  })

  function summarizeGbChapter(
    row: AdminTrainerGradebookRow,
    indices: number[],
  ): { earned: number; solved: number; pending: boolean } {
    let earned = 0
    let solved = 0
    let pending = false
    for (const i of indices) {
      const c = row.cells[i]
      if (!c) continue
      earned += c.earnedPoints
      if (c.solved) solved++
      if (c.pending) pending = true
    }
    return { earned, solved, pending }
  }

  const liveExampleCalc = $derived(
    computeItemPoints({
      basePoints: Number(editPoints) || 20,
      rules: {
        wrongSubmitPenaltyPct: Number(scWrongPct) || 0,
        maxSubmits: scMaxSubmits.trim() ? Number(scMaxSubmits) : null,
        freeRuns: scFreeRuns.trim() ? Number(scFreeRuns) : null,
        extraRunPenaltyPct: Number(scExtraRunPct) || 0,
        hintPenaltyPct: Number(scHintPct) || 0,
        floorPct: Number(scFloorPct) || 0,
        durationMinutes: scDurationMin.trim() ? Number(scDurationMin) : null,
        speedBonusPct: Number(scSpeedPct) || 0,
      },
      wrongSubmits: 1,
      runsUsed: (scFreeRuns.trim() ? Number(scFreeRuns) : 3) + 1,
      hintOpened: false,
    }),
  )
</script>

{#snippet trainerListRow(row: AdminTrainerListRow)}
  <div class="admin-list-row flex flex-wrap items-center gap-4 py-4">
    <div class="flex min-w-0 flex-[1_1_280px] flex-col gap-1">
      <button
        type="button"
        class="admin-row-title text-left hover:text-accent-text"
        onclick={() =>
          navigate(
            adminTrainerPath(
              row.trainer.id,
              row.phase === 'draft' ? 'builder' : 'gradebook',
            ),
          )}
      >
        {row.trainer.title}
      </button>
      <div class="flex flex-wrap items-baseline gap-2">
        <span class="[overflow-wrap:anywhere] font-mono text-2xs text-ink">/t/{row.trainer.slug}</span>
        <span class="admin-meta truncate">
          {row.trainer.environment}
          {row.course ? ` · ${row.course.name}` : ''}
        </span>
      </div>
    </div>

    <div class="flex w-36 shrink-0 flex-col items-start gap-1">
      <Badge
        word={row.phase === 'open'
          ? row.trainer.preset === 'check'
            ? tr('trainers.preset.checkLive')
            : tr('trainers.preset.trainer')
          : tr(`trainers.phase.${row.phase}`)}
        tone={row.phase === 'open' ? 'accent' : row.phase === 'draft' ? 'warning' : 'neutral'}
      />
      {#if row.phase === 'draft' && row.notReady.length > 0}
        <span class="text-2xs text-warning">
          {tr('admin.trainers.row.unchecked', { list: row.notReady.slice(0, 3).join(', ') })}
        </span>
      {:else}
        <span class="admin-meta">
          {tr('admin.trainers.row.wrongPenalty', {
            pct: row.trainer.scoring.wrongSubmitPenaltyPct,
          })}
        </span>
      {/if}
    </div>

    <div class="flex w-40 shrink-0 flex-col gap-0.5">
      <span class="text-ui text-ink">
        {row.trainer.scoring.durationMinutes !== null
          ? tr('admin.trainers.row.personalTimer', {
              min: row.trainer.scoring.durationMinutes,
            })
          : tr('admin.trainers.row.noTimer')}
      </span>
      <span class="admin-meta">
        {#if row.phase === 'open' && row.entrants > 0}
          {tr('admin.trainers.row.liveCounts', {
            active: row.activeEntrants,
            done: row.finishedEntrants,
          })}
        {:else if row.trainer.upsolving && row.phase === 'over'}
          {tr('trainers.upsolving')}
        {:else}
          {row.phase !== 'open'
            ? tr('admin.trainers.row.closedDraft')
            : tr('admin.trainers.row.openIntake')}
        {/if}
      </span>
    </div>

    <div class="flex w-28 shrink-0 flex-col items-end gap-0.5">
      <span class="compact-label admin-meta">{tr('admin.trainers.col.items')}</span>
      <span class="admin-num">{row.items}</span>
      <span class="admin-meta">
        {tr('admin.trainers.row.itemMix', {
          questions: row.questionItems,
          code: row.codeItems,
        })}
      </span>
    </div>

    <div class="flex w-28 shrink-0 flex-col text-right">
      <span class="compact-label admin-meta">{tr('admin.trainers.col.entrants')}</span>
      <span class="admin-num">{row.entrants > 0 ? row.entrants : '—'}</span>
    </div>

    <div class="flex w-28 shrink-0 flex-col items-end gap-0.5">
      <span class="compact-label admin-meta">{tr('admin.trainers.col.median')}</span>
      {#if row.medianPoints !== null}
        <span class="admin-num font-bold">
          {tr('admin.trainers.row.pointsOf', { pts: row.medianPoints, max: row.maxPoints })}
        </span>
        <span class="admin-meta">
          {tr('admin.trainers.row.medianPct', {
            pct: row.maxPoints > 0 ? Math.round((row.medianPoints / row.maxPoints) * 100) : 0,
          })}
        </span>
      {:else}
        <span class="admin-num text-muted">—</span>
      {/if}
    </div>

    <div class="flex w-32 shrink-0 justify-end">
      <button
        type="button"
        class="btn"
        onclick={() =>
          navigate(
            adminTrainerPath(
              row.trainer.id,
              row.phase === 'draft' ? 'builder' : 'gradebook',
            ),
          )}
      >
        {row.phase === 'draft'
          ? tr('admin.trainers.action.builder')
          : tr('admin.trainers.action.gradebook')}
      </button>
    </div>
  </div>
{/snippet}

<input
  bind:this={importInput}
  type="file"
  accept=".ipynb,.json"
  class="sr-only"
  onchange={handleImportFile}
/>

{#if open === null}
  <!-- ==================== A1 · ADMIN LIST & STARTER TEMPLATES ==================== -->
  <AdminPage
    title={tr('admin.trainers.title')}
    subtitle={tr('admin.trainers.subtitle')}
  >
    {#snippet actions()}
      <SearchField bind:value={searchQuery} label={tr('admin.trainers.search')} />
      <button
        type="button"
        class="btn"
        disabled={busy}
        onclick={() => importInput?.click()}
      >
        {tr('admin.trainers.importIpynb')}
      </button>
      <button
        type="button"
        class="btn-primary btn-caps"
        disabled={busy}
        onclick={() => handleCreateBlank('trainer')}
      >
        {tr('admin.trainers.create')}
      </button>
    {/snippet}

    {#if errorMsg}
      <div class="mt-4 border border-danger/40 bg-danger/5 px-4 py-3 text-ui text-danger">
        {errorMsg}
      </div>
    {/if}

    {#if loading && !listData}
      <div class="mt-6">
        <RowsSkeleton />
      </div>
    {:else if listData}
      <!-- Starter Packs Strip (NumPy 100, Pandas 100, Post-class Check) -->
      <div class="mt-6 grid grid-cols-1 gap-3 md:grid-cols-3">
        {#each listData.packs as pack (pack.id)}
          <button
            type="button"
            disabled={busy}
            class="flex flex-col gap-1 border border-line bg-surface p-4 text-left hover:border-primary disabled:opacity-50"
            onclick={() => handleDeployPack(pack.id)}
          >
            <div class="flex w-full items-center justify-between gap-2">
              <span class="text-ui font-bold text-ink">{pack.title}</span>
              <span class="text-2xs font-bold text-accent-text">{tr('admin.trainers.deployPack')}</span>
            </div>
            <span class="text-2xs text-muted">{pack.subtitle}</span>
          </button>
        {/each}
      </div>

      <!-- Code Runner Status Strip -->
      <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-y border-line bg-surface px-4 py-2.5">
        <div class="flex flex-wrap items-center gap-3">
          <span class="inline-block size-2 bg-accent" aria-hidden="true"></span>
          <span class="admin-label">{tr('admin.trainers.runnerStrip')}</span>
          <span class="text-2xs font-bold text-ink">
            {tr('admin.trainers.runnerStats', {
              running: listData.runner.running,
              queued: listData.runner.queued,
            })}
          </span>
          <span class="admin-meta">
            {tr('admin.trainers.runnerMeta', {
              slots: listData.runner.slots,
              today: listData.runner.judgedToday,
            })}
            {listData.runner.medianMs !== null
              ? tr('admin.trainers.runnerMedian', {
                  sec: (listData.runner.medianMs / 1000).toFixed(2),
                })
              : ''}
          </span>
        </div>
      </div>

      {#if filteredRows.length === 0}
        <div class="mt-8">
          <EmptyState
            title={tr('admin.trainers.title')}
            hint={tr('admin.trainers.subtitle')}
          />
        </div>
      {:else}
        <div class="trainer-list mt-5 flex flex-col">
          <div class="admin-list-head admin-label">
            <div class="flex-1">{tr('admin.trainers.col.name')}</div>
            <div class="w-36">{tr('admin.trainers.col.mode')}</div>
            <div class="w-40">{tr('admin.trainers.col.window')}</div>
            <div class="w-28 text-right">{tr('admin.trainers.col.items')}</div>
            <div class="w-28 text-right">{tr('admin.trainers.col.entrants')}</div>
            <div class="w-28 text-right">{tr('admin.trainers.col.median')}</div>
            <div class="w-32 text-right">{tr('admin.trainers.col.gradebook')}</div>
          </div>

          {#if liveGroup.length > 0}
            <div class="admin-section mt-4 flex items-center gap-2 border-b border-ink pb-2">
              <span class="admin-section-title">{tr('admin.trainers.group.live')}</span>
              <span class="font-mono text-2xs text-muted">{liveGroup.length}</span>
            </div>
            {#each liveGroup as row (row.trainer.id)}
              {@render trainerListRow(row)}
            {/each}
          {/if}

          {#if soonGroup.length > 0}
            <div class="admin-section mt-5 flex items-center gap-2 border-b border-ink pb-2">
              <span class="admin-section-title">{tr('admin.trainers.group.soon')}</span>
              <span class="font-mono text-2xs text-muted">{soonGroup.length}</span>
            </div>
            {#each soonGroup as row (row.trainer.id)}
              {@render trainerListRow(row)}
            {/each}
          {/if}

          {#if draftGroup.length > 0}
            <div class="admin-section mt-5 flex items-center gap-2 border-b border-ink pb-2">
              <span class="admin-section-title">{tr('admin.trainers.group.draft')}</span>
              <span class="font-mono text-2xs text-muted">{draftGroup.length}</span>
            </div>
            {#each draftGroup as row (row.trainer.id)}
              {@render trainerListRow(row)}
            {/each}
          {/if}

          {#if overGroup.length > 0}
            <div class="admin-section mt-5 flex items-center gap-2 border-b border-ink pb-2">
              <span class="admin-section-title">{tr('admin.trainers.group.over')}</span>
              <span class="font-mono text-2xs text-muted">{overGroup.length}</span>
            </div>
            {#each overGroup as row (row.trainer.id)}
              {@render trainerListRow(row)}
            {/each}
          {/if}
        </div>
      {/if}
    {/if}
  </AdminPage>
{:else if loading && !detail}
  <AdminPage title={tr('admin.trainers.title')}>
    <div class="mt-6">
      <RowsSkeleton />
    </div>
  </AdminPage>
{:else if !detail}
  <AdminPage title={tr('common.notFound')}>
    <div class="mt-6 flex flex-col gap-3">
      <p class="text-ui text-muted">{errorMsg ?? tr('common.notFound')}</p>
      <div>
        <button type="button" class="btn" onclick={() => navigate('/admin/trainers')}>
          ← {tr('admin.trainers.title')}
        </button>
      </div>
    </div>
  </AdminPage>
{:else}
  {@const d = detail}
  <!-- ==================== A2 & A3 · BUILDER + LIVE GRADEBOOK ==================== -->
  <AdminPage title={d.trainer.title}>
    {#snippet eyebrow()}
      <button
        type="button"
        class="admin-link"
        onclick={() => navigate('/admin/trainers')}
      >
        ← {tr('admin.trainers.title')}
      </button>
    {/snippet}

    {#snippet beside()}
      <Badge
        word={d.phase === 'open'
          ? d.trainer.preset === 'check'
            ? tr('trainers.preset.checkLive')
            : tr('trainers.preset.trainer')
          : tr(`trainers.phase.${d.phase}`)}
        tone={d.phase === 'open' ? 'accent' : d.phase === 'draft' ? 'warning' : 'neutral'}
      />
    {/snippet}

    {#snippet lede()}
      <a
        href="/t/{d.trainer.slug}"
        target="_blank"
        rel="noreferrer"
        class="admin-link font-mono text-2xs [overflow-wrap:anywhere]"
      >
        /t/{d.trainer.slug} ↗
      </a>
      <span class="admin-meta">
        {tr('admin.trainers.ledeMeta', {
          items: tr('trainers.itemsCount', { count: d.items.length }),
          points: d.maxPoints,
          env: d.trainer.environment,
        })}
      </span>
      {#if statusNote}
        <span class="text-2xs font-bold text-positive">{statusNote}</span>
      {/if}
    {/snippet}

    {#snippet actions()}
      {#if tab === 'gradebook'}
        <a
          href="/t/{d.trainer.slug}/leaderboard/screen"
          target="_blank"
          rel="noreferrer"
          class="btn no-underline"
        >
          {tr('trainers.nav.screen')}
        </a>
        <a
          href={trainersAdminApi.csvUrl(d.trainer.id)}
          class="btn no-underline"
        >
          {tr('admin.trainers.action.exportCsv')}
        </a>
        <a
          href={trainersAdminApi.xlsxUrl(d.trainer.id)}
          class="btn-primary btn-caps no-underline"
        >
          {tr('admin.trainers.action.exportXlsx')}
        </a>
      {:else}
        <a
          href={trainersAdminApi.exportJsonUrl(d.trainer.id)}
          class="btn no-underline"
        >
          {tr('admin.trainers.action.exportJson')}
        </a>
        <button
          type="button"
          class="btn"
          disabled={busy}
          onclick={handleVerifyAll}
        >
          {tr('admin.trainers.action.verifyAll')}
        </button>
      {/if}

      {#if d.trainer.state === 'draft'}
        <button
          type="button"
          class="btn-primary btn-caps"
          disabled={busy}
          onclick={() => handleLifecycle('open')}
        >
          {tr('admin.trainers.action.open')}
        </button>
      {:else if d.trainer.state === 'live'}
        <button
          type="button"
          class="btn-danger"
          disabled={busy}
          onclick={() => handleLifecycle('finish')}
        >
          {tr('admin.trainers.action.finish')}
        </button>
      {:else}
        <button
          type="button"
          class="btn"
          disabled={busy}
          onclick={() => handleLifecycle('reopen')}
        >
          {tr('admin.trainers.action.reopen')}
        </button>
      {/if}
    {/snippet}

    <!-- Sub-tabs: Gradebook (A3) | Builder (A2) | Attempts Feed -->
    <div class="admin-tabs mt-4" role="tablist">
      <button
        type="button"
        role="tab"
        class="admin-tab"
        aria-selected={tab === 'gradebook'}
        onclick={() => navigate(adminTrainerPath(detail!.trainer.id, 'gradebook'))}
      >
        {tr('admin.trainers.tab.gradebook')}
        <span class="ml-1.5 font-mono text-2xs text-muted">{detail.entrants}</span>
      </button>
      <button
        type="button"
        role="tab"
        class="admin-tab"
        aria-selected={tab === 'builder'}
        onclick={() => navigate(adminTrainerPath(detail!.trainer.id, 'builder'))}
      >
        {tr('admin.trainers.tab.builder')}
        <span class="ml-1.5 font-mono text-2xs text-muted">{detail.items.length}</span>
      </button>
      <button
        type="button"
        role="tab"
        class="admin-tab"
        aria-selected={tab === 'attempts'}
        onclick={() => navigate(adminTrainerPath(detail!.trainer.id, 'attempts'))}
      >
        {tr('admin.trainers.tab.attempts')}
        <span class="ml-1.5 font-mono text-2xs text-muted">{detail.attempts}</span>
      </button>
    </div>

    {#if errorMsg}
      <div class="mt-4 border border-danger/40 bg-danger/5 px-4 py-3 text-ui text-danger">
        {errorMsg}
      </div>
    {/if}

    {#if detail.readiness.length > 0 && detail.trainer.state === 'draft'}
      <div class="mt-4 border border-warning/40 bg-warning/5 px-4 py-3 text-2xs text-ink">
        <span class="font-bold text-warning">{tr('admin.trainers.readinessPrefix')}</span>
        {' '}{detail.readiness.slice(0, 3).join(' · ')}
      </div>
    {/if}

    {#if tab === 'gradebook' && gradebook}
      <!-- ==================== A3 · LIVE GRADEBOOK & ITEM ACCURACY ==================== -->
      <div class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div class="flex flex-col gap-1 border border-line bg-surface p-4">
          <span class="admin-label">{tr('admin.trainers.col.entrants')}</span>
          <span class="font-mono text-head font-bold text-ink">{gradebook.totalEntrants}</span>
          <span class="text-2xs text-accent-text">
            {tr('admin.trainers.gradebook.doneWriting', {
              done: gradebook.finishedEntrants,
              writing: gradebook.writingEntrants,
            })}
          </span>
        </div>
        <div class="flex flex-col gap-1 border border-line bg-surface p-4">
          <span class="admin-label">{tr('admin.trainers.col.median')}</span>
          <span class="font-mono text-head font-bold text-ink">
            {gradebook.medianPoints ?? '—'} / {gradebook.maxPoints}
          </span>
          <span class="admin-meta">
            {gradebook.medianPoints !== null && gradebook.maxPoints > 0
              ? `${Math.round((gradebook.medianPoints / gradebook.maxPoints) * 100)}%`
              : tr('admin.trainers.gradebook.noResults')}
            {gradebook.maxEarnedPoints !== null
              ? tr('admin.trainers.gradebook.leaderPts', { pts: gradebook.maxEarnedPoints })
              : ''}
          </span>
        </div>
        <div class="flex flex-col gap-1 border border-line bg-surface p-4">
          <span class="admin-label">{tr('admin.trainers.gradebook.avgTime')}</span>
          <span class="font-mono text-head font-bold text-ink">
            {formatDurationShort(gradebook.averageTimeMs)}
          </span>
          <span class="admin-meta">
            {gradebook.trainer.scoring.durationMinutes !== null
              ? tr('admin.trainers.gradebook.ofPersonalTimer', {
                  min: gradebook.trainer.scoring.durationMinutes,
                })
              : tr('admin.trainers.gradebook.activeSolveSum')}
          </span>
        </div>
        <div class="flex flex-col gap-1 border border-warning/40 bg-warning/5 p-4">
          <span class="admin-label text-warning">{tr('admin.trainers.gradebook.hardest')}</span>
          {#if gradebook.hardestItem}
            <span class="truncate font-mono text-title font-bold text-ink">
              {gradebook.hardestItem.ordinalLabel} · {gradebook.hardestItem.title} ({gradebook.hardestItem.solvePct}%)
            </span>
            <span class="text-2xs text-warning">
              {tr('admin.trainers.gradebook.hardestMeta', {
                err: gradebook.hardestItem.avgWrongSubmits,
                runs: gradebook.hardestItem.avgRuns,
              })}
            </span>
          {:else}
            <span class="font-mono text-title font-bold text-muted">—</span>
            <span class="admin-meta">{tr('admin.trainers.gradebook.noAttemptsYet')}</span>
          {/if}
        </div>
      </div>

      <!-- Column Scope Selector for Multi-Chapter / 100-Item Trainers -->
      {#if gbHasChaptersMode}
        <div class="mt-4 flex flex-wrap items-center justify-between gap-3 border border-line bg-surface px-4 py-2.5">
          <span class="admin-label">{tr('admin.trainers.gradebook.viewLabel')}</span>
          <select
            class="field w-auto"
            value={activeGbMode}
            onchange={(e) => (gbColumnMode = (e.currentTarget as HTMLSelectElement).value)}
          >
            <option value="chapters">
              {tr('admin.trainers.gradebook.chapterSummaryOpt', { count: gbChapters.length })}
            </option>
            {#each gbChapters as ch (ch.id)}
              <option value={ch.id}>
                {tr('admin.trainers.gradebook.chapterOpt', { title: ch.title })}
              </option>
            {/each}
            <option value="all">
              {tr('admin.trainers.gradebook.allTasksOpt', {
                count: gradebook.itemStats.length,
              })}
            </option>
          </select>
        </div>
      {/if}

      <!-- Per-Chapter or Per-Item Solve Rate Strip -->
      {#if gradebook.itemStats.length > 0}
        <div class="mt-4 flex flex-wrap items-center gap-2 border border-line bg-canvas px-4 py-2.5">
          <span class="admin-label mr-1">{tr('admin.trainers.gradebook.solveRate')}</span>
          {#if activeGbMode === 'chapters'}
            {#each gbChapters as ch (ch.id)}
              <button
                type="button"
                class="flex items-center gap-2 border border-line bg-surface px-2.5 py-1 font-mono text-2xs text-ink hover:border-primary"
                onclick={() => (gbColumnMode = ch.id)}
              >
                <span>{ch.shortLabel}</span>
                <span class="font-bold">{ch.avgSolvePct}%</span>
              </button>
            {/each}
          {:else}
            {#each visibleGbItems as { stat } (stat.itemId)}
              <div
                class="flex items-center gap-2 border px-2.5 py-1 font-mono text-2xs {stat.attemptedCount > 0 && stat.solvePct < 60
                  ? 'border-warning/50 bg-warning/10 text-warning'
                  : 'border-line bg-surface text-ink'}"
              >
                <span>{stat.ordinalLabel}·{kindShortMark(stat.kind)}</span>
                <span class="font-bold">{stat.solvePct}%</span>
              </div>
            {/each}
          {/if}
        </div>
      {/if}

      <!-- Student × Chapter / Item Gradebook Matrix -->
      {#if gradebook.rows.length === 0}
        <div class="mt-6">
          <EmptyState
            title={tr('admin.trainers.gradebook.emptyTitle')}
            hint={tr('admin.trainers.gradebook.emptyHint', { slug: d.trainer.slug })}
          />
        </div>
      {:else}
        <div class="mt-5 overflow-x-auto border border-line bg-canvas">
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="border-b border-ink bg-surface">
                <th class="admin-label w-12 px-3 py-3">#</th>
                <th class="admin-label min-w-[200px] px-3 py-3">
                  {tr('admin.trainers.gradebook.colStudent')}
                </th>
                <th class="admin-label w-36 px-3 py-3">
                  {tr('admin.trainers.gradebook.colTimer')}
                </th>
                {#if activeGbMode === 'chapters'}
                  {#each gbChapters as ch (ch.id)}
                    <th class="min-w-[88px] px-2 py-2 text-center" title={ch.title}>
                      <button
                        type="button"
                        class="truncate font-mono text-2xs font-bold text-primary hover:underline"
                        onclick={() => (gbColumnMode = ch.id)}
                      >
                        {ch.shortLabel}
                      </button>
                      <div class="font-mono text-micro font-normal text-muted">/{ch.maxPoints}</div>
                    </th>
                  {/each}
                {:else}
                  {#each visibleGbItems as { stat } (stat.itemId)}
                    <th class="w-12 px-1 py-2 text-center font-mono text-2xs font-bold text-muted">
                      {stat.ordinalLabel}
                    </th>
                  {/each}
                {/if}
                <th class="admin-label w-28 px-3 py-3 text-right">
                  {tr('admin.trainers.gradebook.colErrRuns')}
                </th>
                <th class="admin-label w-28 px-3 py-3 text-right">
                  {tr('admin.trainers.gradebook.colTotal')}
                </th>
                <th class="admin-label w-28 px-3 py-3 text-right">
                  {tr('admin.trainers.gradebook.colAction')}
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-line">
              {#each gradebook.rows as r (r.entrantId)}
                {@const pct =
                  gradebook.maxPoints > 0
                    ? Math.round((r.totalPoints / gradebook.maxPoints) * 100)
                    : 0}
                <tr class="hover:bg-surface/60">
                  <td class="px-3 py-3 font-mono text-ui font-bold text-ink">{r.place}</td>
                  <td class="px-3 py-3">
                    <div class="text-ui font-bold text-ink">{r.name}</div>
                    {#if r.currentItemOrdinal && r.status === 'writing'}
                      <div class="admin-meta">
                        {tr('admin.trainers.gradebook.solvingItem', {
                          ord: r.currentItemOrdinal,
                        })}
                      </div>
                    {/if}
                  </td>
                  <td class="px-3 py-3">
                    {#if r.status === 'finished'}
                      <div class="font-mono text-2xs font-bold text-positive">
                        {tr('admin.trainers.gradebook.statusDone', {
                          time: formatDurationShort(r.effectiveTimeMs),
                        })}
                      </div>
                    {:else if r.status === 'writing' && r.remainingMs !== null}
                      <div
                        class="font-mono text-2xs font-bold {r.remainingMs < 180_000
                          ? 'text-warning'
                          : 'text-accent-text'}"
                      >
                        {tr('admin.trainers.gradebook.statusLeft', {
                          time: formatDurationShort(r.remainingMs),
                        })}
                      </div>
                    {:else if r.status === 'expired'}
                      <div class="font-mono text-2xs font-bold text-warning">
                        {tr('admin.trainers.gradebook.statusExpired')}
                      </div>
                    {:else}
                      <div class="font-mono text-2xs text-muted">
                        {formatDurationShort(r.effectiveTimeMs)}
                      </div>
                    {/if}
                  </td>

                  {#if activeGbMode === 'chapters'}
                    {#each gbChapters as ch (ch.id)}
                      {@const sum = summarizeGbChapter(r, ch.indices)}
                      <td class="px-1.5 py-2 text-center">
                        {#if sum.pending}
                          <div class="mx-auto flex min-h-12 min-w-[64px] items-center justify-center border border-accent bg-[#DDF3FB] px-1.5 font-mono text-2xs font-bold text-accent-text">
                            •••
                          </div>
                        {:else if sum.earned > 0 || sum.solved > 0}
                          <div class="mx-auto flex min-h-12 min-w-[64px] flex-col items-center justify-center bg-positive/10 px-1.5">
                            <span class="font-mono text-2xs font-bold text-positive">{sum.earned}</span>
                            <span class="font-mono text-micro leading-none text-muted">
                              {sum.solved}/{ch.indices.length}
                            </span>
                          </div>
                        {:else}
                          <div class="mx-auto flex min-h-12 min-w-[64px] items-center justify-center font-mono text-2xs text-muted">
                            —
                          </div>
                        {/if}
                      </td>
                    {/each}
                  {:else}
                    {#each visibleGbItems as { idx } (gradebook.itemStats[idx]?.itemId)}
                      {@const c = r.cells[idx]}
                      <td class="px-1 py-2 text-center">
                        {#if c?.pending}
                          <div class="mx-auto flex h-8 w-10 items-center justify-center border border-accent bg-[#DDF3FB] font-mono text-2xs font-bold text-accent-text">
                            •••
                          </div>
                        {:else if c && (c.solved || c.earnedPoints > 0)}
                          <div class="mx-auto flex h-8 w-10 items-center justify-center bg-positive/10 font-mono text-2xs font-bold text-positive">
                            {c.earnedPoints}
                          </div>
                        {:else if c && c.wrongSubmits > 0}
                          <div class="mx-auto flex h-8 w-10 items-center justify-center bg-danger/10 font-mono text-2xs font-bold text-danger">
                            −{c.wrongSubmits}
                          </div>
                        {:else}
                          <div class="mx-auto flex h-8 w-10 items-center justify-center font-mono text-2xs text-muted">
                            —
                          </div>
                        {/if}
                      </td>
                    {/each}
                  {/if}

                  <td class="whitespace-nowrap px-3 py-3 text-right font-mono text-2xs text-muted">
                    {tr('trainers.board.errRunsCell', {
                      err: r.wrongSubmits,
                      runs: r.runsUsed,
                    })}
                  </td>
                  <td class="whitespace-nowrap px-3 py-3 text-right">
                    <div class="font-mono text-ui font-bold text-ink">
                      {r.totalPoints} / {gradebook.maxPoints}
                    </div>
                    <div class="font-mono text-micro text-positive">{pct}%</div>
                  </td>
                  <td class="px-3 py-3 text-right">
                    {#if gradebook.trainer.scoring.durationMinutes !== null}
                      <button
                        type="button"
                        class="btn"
                        onclick={() => handleTimerAction(r.entrantId, 'add')}
                      >
                        {tr('admin.trainers.action.addMinutes')}
                      </button>
                    {/if}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <p class="mt-3 text-2xs text-muted">{tr('admin.trainers.gradebook.xlsxNote')}</p>
      {/if}
    {:else if tab === 'attempts'}
      <!-- ==================== ATTEMPTS & CODE RUNS FEED ==================== -->
      {#if attempts.length === 0}
        <div class="mt-6">
          <EmptyState
            title={tr('admin.trainers.tab.attempts')}
            hint={tr('admin.trainers.attempts.emptyHint')}
          />
        </div>
      {:else}
        <div class="mt-5 flex flex-col divide-y divide-line border border-line bg-canvas">
          {#each attempts as att (att.id)}
            <div class="flex flex-col px-4 py-3">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex flex-wrap items-center gap-3">
                  <span class="font-mono text-2xs text-muted">#{att.number}</span>
                  <span class="text-ui font-bold text-ink">
                    {att.entrantName ?? tr('admin.trainers.attempts.teacherRef')}
                  </span>
                  <span class="font-mono text-2xs text-primary">
                    {att.ordinalLabel} · {att.itemTitle}
                  </span>
                  <Badge
                    word={att.verdict ?? att.state}
                    tone={att.verdict === 'OK'
                      ? 'positive'
                      : att.verdict === 'STYLE' || att.verdict === 'CE'
                        ? 'warning'
                        : att.verdict
                          ? 'danger'
                          : 'accent'}
                  />
                  <span class="admin-meta">{att.kind}</span>
                </div>
                <div class="flex items-center gap-3">
                  {#if att.timeMs !== null}
                    <span class="font-mono text-2xs text-muted">
                      {tr('trainers.unit.ms', { ms: att.timeMs })}
                    </span>
                  {/if}
                  {#if att.code || att.answer}
                    <button
                      type="button"
                      class="admin-link text-2xs"
                      onclick={() =>
                        (expandedAttemptId = expandedAttemptId === att.id ? null : att.id)}
                    >
                      {expandedAttemptId === att.id
                        ? tr('admin.trainers.attempts.hideCode')
                        : tr('admin.trainers.attempts.showCode')}
                    </button>
                  {/if}
                </div>
              </div>
              {#if expandedAttemptId === att.id}
                <pre class="mt-2.5 overflow-x-auto border border-line bg-surface p-3 font-mono text-2xs text-ink">{att.code ?? JSON.stringify(att.answer, null, 2)}</pre>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
    {:else}
      <!-- ==================== A2 · 3-PANE BUILDER & SCORING FORMULA ==================== -->
      <div class="trainer-builder mt-5 grid grid-cols-1 gap-6 xl:grid-cols-[256px_minmax(0,1fr)_300px]">
        <!-- LEFT PANE: Chapters & Items Rail -->
        <div class="flex flex-col border border-line bg-surface">
          <div class="flex items-center justify-between border-b border-line px-3.5 py-2.5">
            <span class="admin-label">{tr('admin.trainers.builder.chapters')}</span>
            <button
              type="button"
              class="admin-link text-2xs"
              disabled={busy}
              onclick={handleAddChapter}
            >
              {tr('admin.trainers.builder.addChapter')}
            </button>
          </div>

          <div class="flex max-h-[680px] flex-col overflow-y-auto">
            {#each detail.trainer.chapters as ch (ch.id)}
              <div class="border-b border-line bg-raised/60 px-3.5 py-2 text-2xs font-bold text-ink">
                {ch.title}
              </div>
              {#each detail.items.filter((it) => it.chapterId === ch.id) as it (it.id)}
                {@const isSelected = it.id === selectedItemId}
                <button
                  type="button"
                  class="flex items-start gap-2.5 border-b border-line border-l-[3px] px-3 py-2.5 text-left {isSelected
                    ? 'border-l-primary bg-canvas'
                    : 'border-l-transparent hover:bg-canvas/60'}"
                  onclick={() => syncSelectedItem(it)}
                >
                  <span
                    class="w-6 shrink-0 font-mono text-2xs font-bold {it.issues.length === 0 &&
                    (!isExecutableItemKind(it.kind) || it.reference.state === 'passes')
                      ? 'text-positive'
                      : 'text-warning'}"
                  >
                    {it.ordinalLabel}
                  </span>
                  <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span class="truncate text-2xs {isSelected ? 'font-bold text-ink' : 'text-ink'}">
                      {it.title}
                    </span>
                    <span class="text-micro text-muted">
                      {tr(`trainers.kind.${it.kind}`)}
                      {isExecutableItemKind(it.kind)
                        ? it.reference.state === 'passes'
                          ? ' · ✓'
                          : ' · !'
                        : ''}
                    </span>
                  </span>
                  <span class="shrink-0 font-mono text-micro text-muted">
                    {it.points} {tr('trainers.unit.ptsShort')}
                  </span>
                </button>
              {/each}
            {/each}

            {#each detail.items.filter((it) => !detail?.trainer.chapters.some((c) => c.id === it.chapterId)) as it (it.id)}
              {@const isSelected = it.id === selectedItemId}
              <button
                type="button"
                class="flex items-start gap-2.5 border-b border-line border-l-[3px] px-3 py-2.5 text-left {isSelected
                  ? 'border-l-primary bg-canvas'
                  : 'border-l-transparent hover:bg-canvas/60'}"
                onclick={() => syncSelectedItem(it)}
              >
                <span class="w-6 shrink-0 font-mono text-2xs font-bold text-ink">{it.ordinalLabel}</span>
                <span class="truncate text-2xs text-ink">{it.title}</span>
              </button>
            {/each}
          </div>

          <div class="flex flex-col gap-2 p-3">
            <button
              type="button"
              class="btn btn-caps w-full justify-center"
              disabled={busy}
              onclick={() => handleAddNewItem('code')}
            >
              {tr('admin.trainers.builder.addCode')}
            </button>
            <button
              type="button"
              class="btn btn-caps w-full justify-center"
              disabled={busy}
              onclick={() => handleAddNewItem('expr')}
            >
              {tr('admin.trainers.builder.addExpr')}
            </button>
            <button
              type="button"
              class="btn btn-caps w-full justify-center"
              disabled={busy}
              onclick={() => handleAddNewItem('single')}
            >
              {tr('admin.trainers.builder.addQuestion')}
            </button>
          </div>
        </div>

        <!-- CENTER PANE: Active Item Editor -->
        <div class="item-editor flex min-w-0 flex-col gap-4">
          {#if activeItemView}
            <div class="flex flex-wrap items-center justify-between gap-3 border border-line bg-surface px-4 py-3">
              <span class="admin-label">
                {tr('admin.trainers.builder.itemHeader', { ord: activeItemView.ordinalLabel })}
              </span>
              <div class="flex flex-wrap gap-1">
                {#each TRAINER_ITEM_KINDS as k (k)}
                  <button
                    type="button"
                    class="border px-2.5 py-1 text-2xs font-bold {editKind === k
                      ? 'border-primary bg-brand text-white'
                      : 'border-line bg-canvas text-ink'}"
                    onclick={() => (editKind = k)}
                  >
                    {tr(`trainers.kind.${k}`)}
                  </button>
                {/each}
              </div>
            </div>

            <div class="editor-pair grid gap-3">
              <label class="flex flex-col gap-1">
                <span class="admin-label">{tr('admin.trainers.builder.itemTitle')}</span>
                <input type="text" class="field" bind:value={editTitle} />
              </label>
              <label class="flex flex-col gap-1">
                <span class="admin-label">{tr('admin.trainers.builder.chapterLabel')}</span>
                <select class="field" bind:value={editChapterId}>
                  {#each detail.trainer.chapters as ch (ch.id)}
                    <option value={ch.id}>{ch.title}</option>
                  {/each}
                </select>
              </label>
            </div>

            <label class="flex flex-col gap-1">
              <span class="admin-label">{tr('admin.trainers.builder.promptLabel')}</span>
              <textarea
                rows={4}
                class="field h-auto py-2.5 font-sans text-ui"
                bind:value={editPrompt}
              ></textarea>
            </label>

            {#if isExecutableItemKind(editKind)}
              <!-- AST & Sandbox Rules -->
              <div class="flex flex-wrap items-center gap-4 border border-line bg-surface px-4 py-3">
                <span class="admin-label">{tr('admin.trainers.builder.astRules')}</span>
                <label class="flex items-center gap-2 text-2xs font-bold text-ink">
                  <input type="checkbox" bind:checked={editForbidLoops} />
                  {tr('admin.trainers.builder.noLoops')}
                </label>
                <label class="flex items-center gap-2 text-2xs font-bold text-ink">
                  <input type="checkbox" bind:checked={editForbidComp} />
                  {tr('admin.trainers.builder.noComp')}
                </label>
                {#if editKind === 'code'}
                  <label class="flex items-center gap-2 text-2xs text-ink">
                    <span class="text-muted">{tr('admin.trainers.builder.fnName')}</span>
                    <input
                      type="text"
                      class="field w-36 font-mono text-2xs"
                      bind:value={editEntryName}
                    />
                  </label>
                {/if}
                <label class="flex items-center gap-2 text-2xs text-ink">
                  <span class="text-muted">{tr('admin.trainers.builder.banImports')}</span>
                  <input
                    type="text"
                    placeholder="scipy.spatial, sklearn"
                    class="field w-44 font-mono text-2xs"
                    bind:value={editForbidImports}
                  />
                </label>
              </div>

              {#if editKind === 'expr'}
                <!-- 1-Line Expression: Input Fixture (`setupCode`) + Starter Expression -->
                <div class="editor-pair grid gap-4">
                  <div class="flex flex-col border border-line bg-canvas">
                    <div class="border-b border-line bg-surface px-3 py-2">
                      <span class="admin-label">{tr('admin.trainers.builder.setupFixture')}</span>
                    </div>
                    <textarea
                      rows={5}
                      class="w-full resize-y bg-canvas p-3 font-mono text-2xs text-ink focus:outline-none"
                      bind:value={editSetupCode}
                    ></textarea>
                  </div>

                  <div class="flex flex-col border border-line bg-canvas">
                    <div class="border-b border-line bg-surface px-3 py-2">
                      <span class="admin-label">{tr('admin.trainers.builder.starterExpr')}</span>
                    </div>
                    <textarea
                      rows={5}
                      class="w-full resize-y bg-canvas p-3 font-mono text-2xs text-ink focus:outline-none"
                      bind:value={editStarterCode}
                    ></textarea>
                  </div>
                </div>
              {:else}
                <!-- Starter Code + Open Examples (`code`) -->
                <div class="editor-pair grid gap-4">
                  <div class="flex flex-col border border-line bg-canvas">
                    <div class="border-b border-line bg-surface px-3 py-2">
                      <span class="admin-label">{tr('admin.trainers.builder.starterCode')}</span>
                    </div>
                    <textarea
                      rows={7}
                      class="w-full resize-y bg-canvas p-3 font-mono text-2xs text-ink focus:outline-none"
                      bind:value={editStarterCode}
                    ></textarea>
                  </div>

                  <div class="flex flex-col border border-line bg-canvas">
                    <div class="flex items-center justify-between border-b border-line bg-surface px-3 py-2">
                      <span class="admin-label">{tr('admin.trainers.builder.openExamples')}</span>
                      <button type="button" class="admin-link text-2xs" onclick={addOpenExample}>
                        {tr('admin.trainers.builder.addExample')}
                      </button>
                    </div>
                    <div class="flex flex-col divide-y divide-line p-2.5">
                      {#each editOpenExamples as ex (ex.id)}
                        <div class="flex flex-col gap-1.5 py-2 first:pt-0 last:pb-0">
                          <div class="flex items-center justify-between gap-2">
                            <input
                              type="text"
                              class="field font-mono text-2xs"
                              bind:value={ex.label}
                            />
                            <button
                              type="button"
                              class="text-2xs text-danger hover:underline"
                              onclick={() => removeOpenExample(ex.id)}
                            >
                              {tr('admin.trainers.builder.remove')}
                            </button>
                          </div>
                          <textarea
                            rows={3}
                            class="w-full border border-line bg-surface p-2 font-mono text-2xs text-ink"
                            bind:value={ex.code}
                          ></textarea>
                        </div>
                      {/each}
                    </div>
                  </div>
                </div>
              {/if}

              <!-- Hidden Checks / Fixtures & Verified Teacher Reference (A2 dark-framed block) -->
              <div class="flex flex-col border border-primary bg-canvas">
                <div class="flex flex-wrap items-center justify-between gap-2 bg-brand px-4 py-2.5 text-white">
                  <span class="text-micro font-black uppercase tracking-caps">
                    {tr('admin.trainers.builder.hiddenAndRef')}
                  </span>
                  <span class="text-micro text-white/75">
                    {tr('admin.trainers.builder.rootOnlyNote')}
                  </span>
                </div>
                <div class="editor-pair grid divide-y divide-line">
                  <div class="flex flex-col">
                    <div class="border-b border-line bg-surface px-3 py-1.5 font-mono text-micro font-bold text-muted">
                      {editKind === 'expr'
                        ? tr('admin.trainers.builder.refExprLabel')
                        : tr('admin.trainers.builder.refFileLabel')}
                    </div>
                    <textarea
                      rows={6}
                      class="w-full resize-y bg-canvas p-3 font-mono text-2xs text-ink focus:outline-none"
                      bind:value={editReferenceCode}
                    ></textarea>
                  </div>
                  <div class="flex flex-col">
                    <div class="border-b border-line bg-surface px-3 py-1.5 font-mono text-micro font-bold text-muted">
                      {editKind === 'expr'
                        ? tr('admin.trainers.builder.hiddenFixturesLabel')
                        : tr('admin.trainers.builder.hiddenFileLabel')}
                    </div>
                    <textarea
                      rows={6}
                      class="w-full resize-y bg-canvas p-3 font-mono text-2xs text-ink focus:outline-none"
                      bind:value={editHiddenChecks}
                    ></textarea>
                  </div>
                </div>
                <div
                  class="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-2.5 {activeItemView.reference.state === 'passes'
                    ? 'bg-positive/10'
                    : activeItemView.reference.state === 'fails'
                      ? 'bg-danger/10'
                      : 'bg-warning/10'}"
                >
                  <div class="flex flex-wrap items-center gap-2.5 text-2xs">
                    {#if activeItemView.reference.state === 'passes'}
                      <span class="font-black uppercase tracking-caps text-positive">
                        {tr('admin.trainers.builder.refPassed')}
                      </span>
                      <span class="font-mono text-ink">
                        {tr('admin.trainers.builder.refStats', {
                          passed: activeItemView.reference.passed ?? '✓',
                          total: activeItemView.reference.total ?? '✓',
                        })}
                        {activeItemView.reference.timeMs !== null
                          ? ` · ${tr('trainers.unit.ms', { ms: activeItemView.reference.timeMs })}`
                          : ''}
                      </span>
                    {:else if activeItemView.reference.state === 'fails'}
                      <span class="font-black uppercase tracking-caps text-danger">
                        {tr('admin.trainers.builder.refFailed')}
                      </span>
                      <span class="font-mono text-danger">{activeItemView.reference.error ?? ''}</span>
                    {:else}
                      <span class="font-black uppercase tracking-caps text-warning">
                        {tr('admin.trainers.builder.refUnchecked')}
                      </span>
                    {/if}
                  </div>
                  <button
                    type="button"
                    class="btn"
                    disabled={busy}
                    onclick={() => saveActiveItem(true)}
                  >
                    {tr('admin.trainers.action.verifyOne')}
                  </button>
                </div>
              </div>
            {:else if editKind === 'single' || editKind === 'multiple' || editKind === 'order'}
              <!-- Options / Steps Editor -->
              <div class="flex flex-col gap-2.5 border border-line bg-surface p-4">
                <div class="flex items-center justify-between">
                  <span class="admin-label">
                    {editKind === 'order'
                      ? tr('admin.trainers.builder.orderStepsLabel')
                      : tr('admin.trainers.builder.optionsLabel')}
                  </span>
                  <button type="button" class="admin-link text-2xs" onclick={addQuestionOption}>
                    {tr('admin.trainers.builder.addOption')}
                  </button>
                </div>
                {#each editOptions as opt, idx (opt.id)}
                  <div class="flex items-center gap-2.5">
                    {#if editKind !== 'order'}
                      <button
                        type="button"
                        class="flex size-8 shrink-0 items-center justify-center border font-mono text-2xs font-bold {editCorrect.includes(opt.id)
                          ? 'border-positive bg-positive text-white'
                          : 'border-line bg-canvas text-muted'}"
                        onclick={() => toggleCorrectOption(opt.id)}
                      >
                        {editCorrect.includes(opt.id) ? '✓' : String.fromCharCode(65 + idx)}
                      </button>
                    {:else}
                      <span class="w-6 text-center font-mono text-2xs font-bold text-primary">
                        {idx + 1}
                      </span>
                    {/if}
                    <input type="text" class="field flex-1" bind:value={opt.text} />
                    <button
                      type="button"
                      class="text-2xs text-danger hover:underline"
                      onclick={() => removeQuestionOption(opt.id)}
                    >
                      ✕
                    </button>
                  </div>
                {/each}
                {#if editKind === 'multiple' || editKind === 'order'}
                  <label class="mt-1 flex items-center gap-2 text-2xs text-ink">
                    <input type="checkbox" bind:checked={editPartialCredit} />
                    {tr('admin.trainers.builder.partialCredit')}
                  </label>
                {/if}
              </div>
            {:else if editKind === 'number'}
              <div class="grid grid-cols-1 gap-3 border border-line bg-surface p-4 sm:grid-cols-2">
                <label class="flex flex-col gap-1">
                  <span class="admin-label">{tr('admin.trainers.builder.correctNumber')}</span>
                  <input type="number" step="any" class="field font-mono" bind:value={editNumValue} />
                </label>
                <label class="flex flex-col gap-1">
                  <span class="admin-label">{tr('admin.trainers.builder.tolerance')}</span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    class="field font-mono"
                    bind:value={editNumTol}
                  />
                </label>
              </div>
            {:else if editKind === 'text'}
              <label class="flex flex-col gap-1 border border-line bg-surface p-4">
                <span class="admin-label">{tr('admin.trainers.builder.acceptedVariants')}</span>
                <input
                  type="text"
                  placeholder="(5, 3, 4) | 5, 3, 4"
                  class="field font-mono"
                  bind:value={editAccepted}
                />
              </label>
            {/if}

            <!-- Hint & Post-Solve Explanation -->
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label class="flex flex-col gap-1">
                <span class="admin-label">{tr('admin.trainers.builder.hintLabel')}</span>
                <input type="text" class="field" bind:value={editHint} />
              </label>
              <label class="flex flex-col gap-1">
                <span class="admin-label">{tr('admin.trainers.builder.explanationLabel')}</span>
                <input type="text" class="field" bind:value={editExplanation} />
              </label>
            </div>

            {#if confirmLiveDeleteAttempts !== null}
              <div class="flex flex-wrap items-center justify-between gap-3 border border-danger/40 bg-danger/5 px-4 py-3 text-2xs text-ink">
                <span class="font-bold text-danger">
                  {tr('admin.trainers.builder.confirmLiveDelete', {
                    count: confirmLiveDeleteAttempts,
                  })}
                </span>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    class="btn"
                    disabled={busy}
                    onclick={() => (confirmLiveDeleteAttempts = null)}
                  >
                    {tr('admin.trainers.action.cancel')}
                  </button>
                  <button
                    type="button"
                    class="btn-danger-solid"
                    disabled={busy}
                    onclick={() => handleDeleteCurrentItem(true)}
                  >
                    {tr('admin.trainers.builder.deleteItem')}
                  </button>
                </div>
              </div>
            {/if}

            <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                class="btn-danger"
                disabled={busy || detail.items.length <= 1}
                onclick={() => handleDeleteCurrentItem(false)}
              >
                {tr('admin.trainers.builder.deleteItem')}
              </button>
              <button
                type="button"
                class="btn-primary btn-caps"
                disabled={busy}
                onclick={() => saveActiveItem(false)}
              >
                {tr('admin.trainers.builder.saveItem')}
              </button>
            </div>
          {/if}
        </div>

        <!-- RIGHT PANE: Scoring Formula, Timer & Trainer Settings (A2 Right Rail) -->
        <div class="flex flex-col gap-4 border border-line bg-surface p-4">
          <div class="flex flex-col gap-2">
            <span class="admin-label">{tr('admin.trainers.settings.modeAndSlug')}</span>
            <div class="flex border border-line bg-canvas">
              <button
                type="button"
                class="flex-1 py-2 text-2xs font-bold {metaPreset === 'check'
                  ? 'bg-brand text-white'
                  : 'text-ink'}"
                onclick={() => applyPresetDefaults('check')}
              >
                {tr('admin.trainers.settings.presetCheck')}
              </button>
              <button
                type="button"
                class="flex-1 py-2 text-2xs font-bold {metaPreset === 'trainer'
                  ? 'bg-brand text-white'
                  : 'text-ink'}"
                onclick={() => applyPresetDefaults('trainer')}
              >
                {tr('admin.trainers.settings.presetTrainer')}
              </button>
            </div>
            <label class="flex flex-col gap-1 pt-1">
              <span class="admin-label">{tr('admin.trainers.settings.titleLabel')}</span>
              <input type="text" class="field" bind:value={metaTitle} />
            </label>
            <label class="flex flex-col gap-1">
              <span class="admin-label">{tr('admin.trainers.settings.slugLabel')}</span>
              <input type="text" class="field font-mono" bind:value={metaSlug} />
            </label>
            <label class="flex flex-col gap-1">
              <span class="admin-label">{tr('admin.trainers.settings.envLabel')}</span>
              <select class="field font-mono" bind:value={metaEnvironment}>
                {#each environments as env (env)}
                  <option value={env}>{env}</option>
                {/each}
              </select>
            </label>
          </div>

          {#if activeItemView}
            <div class="flex flex-col gap-2 border-t border-line pt-3">
              <div class="flex items-center justify-between">
                <span class="admin-label">
                  {tr('admin.trainers.settings.itemPoints', {
                    ord: activeItemView.ordinalLabel,
                  })}
                </span>
                <span class="font-mono text-2xs font-bold text-ink">
                  {editPoints} {tr('trainers.unit.ptsShort')}
                </span>
              </div>
              <div class="flex border border-line bg-canvas">
                {#each [10, 15, 20, 30] as pts (pts)}
                  <button
                    type="button"
                    class="flex-1 border-r border-line py-1.5 font-mono text-2xs last:border-r-0 {editPoints === pts
                      ? 'bg-brand font-bold text-white'
                      : 'text-ink'}"
                    onclick={() => (editPoints = pts)}
                  >
                    {pts}
                  </button>
                {/each}
              </div>
            </div>
          {/if}

          <div class="flex flex-col gap-2.5 border-t border-line pt-3">
            <span class="admin-label">{tr('admin.trainers.settings.scoringHeader')}</span>
            <label class="flex items-center justify-between gap-2 text-2xs">
              <span class="text-ink">{tr('admin.trainers.settings.wrongPenalty')}</span>
              <input
                type="number"
                min="0"
                max="100"
                class="field w-20 font-mono"
                bind:value={scWrongPct}
              />
            </label>
            <label class="flex items-center justify-between gap-2 text-2xs">
              <span class="text-ink">{tr('admin.trainers.settings.maxSubmits')}</span>
              <input
                type="text"
                placeholder="∞"
                class="field w-20 font-mono"
                bind:value={scMaxSubmits}
              />
            </label>
            <label class="flex items-center justify-between gap-2 text-2xs">
              <span class="text-ink">{tr('admin.trainers.settings.freeRuns')}</span>
              <input
                type="text"
                placeholder="∞"
                class="field w-20 font-mono"
                bind:value={scFreeRuns}
              />
            </label>
            <label class="flex items-center justify-between gap-2 text-2xs">
              <span class="text-ink">{tr('admin.trainers.settings.extraRunPenalty')}</span>
              <input
                type="number"
                min="0"
                max="50"
                class="field w-20 font-mono"
                bind:value={scExtraRunPct}
              />
            </label>
            <label class="flex items-center justify-between gap-2 text-2xs">
              <span class="text-ink">{tr('admin.trainers.settings.hintCost')}</span>
              <input
                type="number"
                min="0"
                max="100"
                class="field w-20 font-mono"
                bind:value={scHintPct}
              />
            </label>
            <label class="flex items-center justify-between gap-2 text-2xs">
              <span class="text-ink">{tr('admin.trainers.settings.floorPct')}</span>
              <input
                type="number"
                min="0"
                max="100"
                class="field w-20 font-mono"
                bind:value={scFloorPct}
              />
            </label>
            <label class="flex items-center justify-between gap-2 text-2xs">
              <span class="text-ink">{tr('admin.trainers.settings.durationMin')}</span>
              <input
                type="text"
                placeholder={tr('admin.trainers.settings.offPlaceholder')}
                class="field w-20 font-mono"
                bind:value={scDurationMin}
              />
            </label>
            <label class="flex items-center justify-between gap-2 text-2xs">
              <span class="text-ink">{tr('admin.trainers.settings.speedBonus')}</span>
              <input
                type="number"
                min="0"
                max="50"
                class="field w-20 font-mono"
                bind:value={scSpeedPct}
              />
            </label>
          </div>

          <div class="border border-line bg-canvas p-3 text-2xs">
            <div class="admin-label mb-1">{tr('admin.trainers.settings.previewTitle')}</div>
            <p class="text-muted">{tr('admin.trainers.settings.previewDesc')}</p>
            <p class="mt-1 font-mono font-bold text-primary">
              {tr('trainers.points.potential', {
                points: liveExampleCalc.potentialPoints,
                base: liveExampleCalc.basePoints,
              })}
            </p>
          </div>

          <button
            type="button"
            class="btn-primary btn-caps w-full justify-center"
            disabled={busy}
            onclick={saveTrainerSettings}
          >
            {tr('admin.trainers.settings.saveSettings')}
          </button>

          <button
            type="button"
            class="btn-danger w-full justify-center"
            disabled={busy}
            onclick={handleDeleteTrainer}
          >
            {tr('admin.trainers.settings.deleteTrainer')}
          </button>
        </div>
      </div>
    {/if}
  </AdminPage>
{/if}

<style>
  .trainer-list, .item-editor {
    container-type: inline-size;
  }

  .trainer-list .admin-list-row > :first-child {
    flex: 1 1 0;
    overflow-wrap: anywhere;
  }

  .compact-label {
    display: none;
  }

  @container (max-width: 1100px) {
    .trainer-list .admin-list-head {
      display: none;
    }

    .trainer-list .admin-list-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 155px), 1fr));
      align-items: start;
    }

    .trainer-list .admin-list-row > :first-child {
      grid-column: 1 / -1;
    }

    .trainer-list .admin-list-row > div {
      width: auto;
      align-items: start;
      justify-content: start;
      text-align: left;
    }

    .compact-label {
      display: block;
    }
  }

  .trainer-builder {
    overflow-wrap: anywhere;
  }

  .trainer-builder :is(input, select, textarea, button) {
    min-width: 0;
    max-width: 100%;
  }

  .trainer-builder button {
    white-space: normal;
  }

  .editor-pair {
    grid-template-columns: minmax(0, 1fr);
  }

  @container (min-width: 600px) {
    .editor-pair {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .editor-pair.divide-y > :last-child {
      border-top: 0;
      border-left-width: 1px;
    }
  }
</style>
