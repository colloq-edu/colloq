<script lang="ts">
  /**
   * Participant screen for Trainers & Tests (`/t/<slug>`), Paper «23 · Тесты и тренажёры»:
   * - `T1` / `T4`: Python exercise & 1-line expression (`expr`) workspace with AST badges,
   *   paid hint, transparent pre-click points calculator, dual «► Запустить» & «Отправить»,
   *   personal speed re-practice, random recall shuffle, mistakes/slow filter, and rich
   *   `ndarray` / `DataFrame` output preview.
   * - `T2`: Personal countdown timer, mixed questions (`single`, `multiple`, `number`,
   *   `text`, `order`) + rich tables, topic mastery map, scoring rules card & mini-board.
   * - `T3`: Scalable chapter/item leaderboard (`/t/<slug>/leaderboard`) & projector (`/screen`).
   */
  import { tr } from '@shared/i18n'
  import type { EntrantMe } from '@shared/competitions-entrant'
  import {
    isExecutableItemKind,
    trainerPhase,
    type TrainerItemMedia,
    type TrainerMediaTable,
    type TrainerQuestionAnswer,
  } from '@shared/trainers'
  import type {
    EntrantTrainerBoard,
    EntrantTrainerItemDetail,
    EntrantTrainerItemSummary,
    EntrantTrainerView,
  } from '@shared/trainers-entrant'
  import { firstScreenReady } from '@/lib/boot'
  import { entrantApi } from '@/lib/entrantApi'
  import { loadRenderers, renderers } from '@/lib/render.svelte'
  import { trainerRoutePath, type TrainerRoute } from '@/lib/routes'
  import { TrainerApiError, trainerApi } from '@/lib/trainerApi'
  import Badge from '@/components/competitions/Badge.svelte'
  import KeyPanel from '@/components/competitions/KeyPanel.svelte'
  import TopBar from '@/components/competitions/TopBar.svelte'
  import CodeEditor from '@/components/contests/CodeEditor.svelte'
  import Splash from '@/components/ui/Splash.svelte'
  import TrainerLeaderboard from '@/components/trainers/TrainerLeaderboard.svelte'
  import TrainerPreviewBox from '@/components/trainers/TrainerPreviewBox.svelte'

  interface Props {
    route: TrainerRoute
    onnavigate: (path: string) => void
  }

  const { route, onnavigate }: Props = $props()

  void loadRenderers().catch(() => undefined)
  const render = $derived(renderers())

  let me = $state<EntrantMe | null>(null)
  let justIssuedKey = $state<string | null>(null)
  let viewData = $state<EntrantTrainerView | null>(null)
  let itemDetail = $state<EntrantTrainerItemDetail | null>(null)
  let board = $state<EntrantTrainerBoard | null>(null)

  let loading = $state(true)
  let itemLoading = $state(false)
  let requestedItem: string | null = null
  let itemRequest = 0
  let errorMsg = $state<string | null>(null)
  let actionError = $state<string | null>(null)

  let clockOffset = $state(0)
  let now = $state(Date.now())

  let showKeyModal = $state(false)
  let signInBusy = $state(false)
  let signInRefusal = $state<string | null>(null)

  let joinName = $state('')
  let joinBusy = $state(false)
  let startBusy = $state(false)
  let runBusy = $state(false)
  let submitBusy = $state(false)
  let hintBusy = $state(false)
  let railFilter = $state<'all' | 'review'>('all')

  // Local editor / question state for the active item
  let currentCode = $state('')
  let singlePick = $state('')
  let multiPicks = $state<string[]>([])
  let numberInput = $state('')
  let textInput = $state('')
  let orderItems = $state<{ id: string; text: string }[]>([])

  let draftTimer: ReturnType<typeof setTimeout> | null = null

  // Tick 1s clock for personal countdown timer
  $effect(() => {
    const id = setInterval(() => {
      now = Date.now() + clockOffset
    }, 1000)
    return () => clearInterval(id)
  })

  function draftStorageKey(slug: string, itemId: string): string {
    return `colloq:trainer-draft:${slug}:${itemId}`
  }

  function syncAnswerControls(detail: EntrantTrainerItemDetail): void {
    let savedLocal: string | null = null
    try {
      savedLocal = localStorage.getItem(draftStorageKey(route.slug, detail.id))
    } catch {
      // Storage may be disabled. The server draft still works.
    }
    currentCode = savedLocal ?? detail.draftCode ?? detail.config.starterCode ?? ''

    const last = detail.lastAnswer
    singlePick = last?.kind === 'single' ? last.option : ''
    multiPicks = last?.kind === 'multiple' ? [...last.options] : []
    numberInput = last?.kind === 'number' ? String(last.value) : ''
    textInput = last?.kind === 'text' ? last.value : ''

    if (detail.kind === 'order') {
      if (last?.kind === 'order' && last.items.length === detail.config.options.length) {
        const byId = new Map(detail.config.options.map((o) => [o.id, o]))
        const restored = last.items.map((id) => byId.get(id)).filter(Boolean) as {
          id: string
          text: string
        }[]
        orderItems =
          restored.length === detail.config.options.length
            ? restored
            : detail.config.options.map((o) => ({ ...o }))
      } else {
        orderItems = detail.config.options.map((o) => ({ ...o }))
      }
    } else {
      orderItems = []
    }
  }

  const selectedIndex = $derived.by(() => {
    const items = viewData?.items ?? []
    if (items.length === 0) return -1
    if (route.ordinal !== null && route.ordinal >= 1 && route.ordinal <= items.length) {
      return route.ordinal - 1
    }
    return 0
  })

  const selectedSummary = $derived<EntrantTrainerItemSummary | null>(
    selectedIndex >= 0 && viewData ? (viewData.items[selectedIndex] ?? null) : null,
  )

  function itemNeedsReview(it: EntrantTrainerItemSummary): boolean {
    const m = it.mine
    if (!m) return false
    if (m.wrongSubmits > 0 || m.hintOpened) return true
    if (!m.solved && m.runsUsed > 0) return true
    if (m.solved && m.bestSolveMs != null && m.bestSolveMs >= 45_000) return true
    return false
  }

  const reviewItems = $derived((viewData?.items ?? []).filter(itemNeedsReview))
  const displayedItems = $derived(
    railFilter === 'review' ? reviewItems : (viewData?.items ?? []),
  )

  const chapterMastery = $derived.by(() => {
    if (!viewData || viewData.chapters.length <= 1 || !viewData.mine?.joined) return []
    return viewData.chapters
      .map((ch) => {
        const chItems = viewData!.items.filter((x) => x.chapterId === ch.id)
        const total = chItems.length
        let solved = 0
        let firstTry = 0
        const solveTimes: number[] = []
        for (const it of chItems) {
          if (it.mine?.solved) {
            solved++
            if (it.mine.solvedFirstTry) firstTry++
            const ms = it.mine.bestSolveMs ?? it.mine.lastSolveMs
            if (ms && ms > 0) solveTimes.push(ms)
          }
        }
        const avgSec =
          solveTimes.length > 0
            ? Math.round(solveTimes.reduce((a, b) => a + b, 0) / solveTimes.length / 100) / 10
            : null
        const firstTryPct = solved > 0 ? Math.round((firstTry / solved) * 100) : null
        return {
          id: ch.id,
          title: ch.title,
          total,
          solved,
          pct: total > 0 ? Math.round((solved / total) * 100) : 0,
          avgSec,
          firstTryPct,
          firstPosition: chItems[0]?.position ?? 0,
        }
      })
      .filter((c) => c.total > 0)
  })

  async function loadItem(slug: string, itemId: string, preserveEditor = false): Promise<void> {
    // A slow response for the previous task must never replace the active editor.
    const request = ++itemRequest
    requestedItem = itemId
    itemLoading = true
    try {
      const detail = await trainerApi.item(slug, itemId)
      if (request !== itemRequest || route.slug !== slug || selectedSummary?.id !== itemId) return
      const prevId = itemDetail?.id
      itemDetail = detail
      if (!preserveEditor || prevId !== detail.id) {
        syncAnswerControls(detail)
      }
    } catch (err) {
      if (request !== itemRequest || route.slug !== slug || selectedSummary?.id !== itemId) return
      if (err instanceof TrainerApiError && err.reason === 'not_started') {
        itemDetail = null
      } else {
        actionError = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
      }
    } finally {
      if (request === itemRequest) {
        requestedItem = null
        itemLoading = false
      }
    }
  }

  async function loadBoard(slug: string): Promise<void> {
    try {
      board = await trainerApi.leaderboard(slug)
    } catch {
      /* board may be restricted until join */
    }
  }

  async function refreshAll(slug: string, preserveEditor = false): Promise<void> {
    try {
      const [meRes, trainerRes] = await Promise.all([
        entrantApi.me().catch(() => ({ entrant: null, key: null, link: null })),
        trainerApi.trainer(slug),
      ])
      if (slug !== route.slug) return
      me = meRes
      if (meRes.entrant && !joinName) joinName = meRes.entrant.name
      clockOffset = trainerRes.now - Date.now()
      now = trainerRes.now
      viewData = trainerRes
      errorMsg = null

      void loadBoard(slug)

      if (!trainerRes.lockedBeforeStart && trainerRes.items.length > 0) {
        const idx =
          route.ordinal !== null &&
          route.ordinal >= 1 &&
          route.ordinal <= trainerRes.items.length
            ? route.ordinal - 1
            : 0
        const target = trainerRes.items[idx]
        if (target) await loadItem(slug, target.id, preserveEditor)
      } else {
        itemDetail = null
      }
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : tr('common.notFound')
    } finally {
      loading = false
      firstScreenReady()
    }
  }

  // Initial & slug-change load
  $effect(() => {
    const slug = route.slug
    loading = true
    justIssuedKey = null
    railFilter = 'all'
    void refreshAll(slug, false)
  })

  // Load selected item when ordinal changes inside the same trainer
  $effect(() => {
    const summary = selectedSummary
    if (!viewData || viewData.lockedBeforeStart || !summary) return
    if (itemDetail?.id !== summary.id && requestedItem !== summary.id) {
      actionError = null
      void loadItem(route.slug, summary.id, false)
    }
  })

  // Live SSE updates: reload ONLY the active item on preliminary `run`, full view on scored `attempt` / `revision`
  $effect(() => {
    const slug = route.slug
    if (typeof EventSource === 'undefined') return
    const es = new EventSource(trainerApi.streamUrl(slug), { withCredentials: true })
    const onChange = (ev: MessageEvent) => {
      let changeKind = 'attempt'
      try {
        const parsed = JSON.parse(String(ev.data ?? '{}')) as { change?: string }
        if (parsed?.change) changeKind = parsed.change
      } catch {}
      if (changeKind === 'run' && itemDetail && itemDetail.id === selectedSummary?.id) {
        void loadItem(slug, itemDetail.id, true)
        return
      }
      void refreshAll(slug, true)
    }
    es.addEventListener('change', onChange)
    return () => {
      es.removeEventListener('change', onChange)
      es.close()
    }
  })

  // Fallback poll ONLY while the active item has an in-flight (`queued` | `running`) code/expr attempt
  const hasPendingAttempt = $derived(
    Boolean(
      itemDetail?.mine?.pending ||
        itemDetail?.attempts.some((a) => a.state === 'queued' || a.state === 'running'),
    ),
  )

  $effect(() => {
    const slug = route.slug
    const activeId = itemDetail?.id
    if (!hasPendingAttempt || !activeId) return
    const timer = setInterval(() => {
      if (activeId === selectedSummary?.id) void loadItem(slug, activeId, true)
    }, 2500)
    return () => clearInterval(timer)
  })

  function handleCodeChange(next: string): void {
    currentCode = next
    if (!itemDetail) return
    try {
      localStorage.setItem(draftStorageKey(route.slug, itemDetail.id), next)
    } catch {}
    if (viewData?.mine?.joined) {
      if (draftTimer) clearTimeout(draftTimer)
      const itemId = itemDetail.id
      draftTimer = setTimeout(() => {
        void trainerApi.saveDraft(route.slug, itemId, next).catch(() => undefined)
      }, 900)
    }
  }

  function handleExprKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter') return
    if (event.metaKey || event.ctrlKey) {
      event.preventDefault()
      void handleSubmitCode()
      return
    }
    if (!event.shiftKey) {
      event.preventDefault()
      void handleRunCode()
    }
  }

  function pickRandomItem(): void {
    const all = viewData?.items ?? []
    if (all.length <= 1) return
    const poolBase = railFilter === 'review' && reviewItems.length > 0 ? reviewItems : all
    const unsolved = poolBase.filter((x) => !x.mine?.solved && x.position !== selectedIndex)
    const candidates =
      unsolved.length > 0
        ? unsolved
        : poolBase.filter((x) => x.position !== selectedIndex)
    const targetPool = candidates.length > 0 ? candidates : all
    const pick = targetPool[Math.floor(Math.random() * targetPool.length)]
    if (pick) selectItemIndex(pick.position)
  }

  async function handleJoin(event: SubmitEvent): Promise<void> {
    event.preventDefault()
    if (joinBusy) return
    joinBusy = true
    actionError = null
    try {
      const res = await trainerApi.join(route.slug, joinName)
      me = res
      // Show the newcomer key banner ONLY when a fresh participant key was just minted on join!
      if (res.key) justIssuedKey = res.key
      await refreshAll(route.slug, true)
    } catch (err) {
      actionError = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      joinBusy = false
    }
  }

  async function handleStartTimer(): Promise<void> {
    if (startBusy) return
    startBusy = true
    actionError = null
    try {
      await trainerApi.start(route.slug)
      await refreshAll(route.slug, false)
    } catch (err) {
      actionError = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      startBusy = false
    }
  }

  async function handleFinishEarly(): Promise<void> {
    try {
      await trainerApi.finish(route.slug)
      await refreshAll(route.slug, true)
    } catch (err) {
      actionError = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    }
  }

  async function handleRevealHint(): Promise<void> {
    if (!itemDetail || hintBusy) return
    hintBusy = true
    actionError = null
    try {
      const res = await trainerApi.revealHint(route.slug, itemDetail.id)
      if (res.item && res.item.id === selectedSummary?.id) itemDetail = res.item
      await refreshAll(route.slug, true)
    } catch (err) {
      actionError = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      hintBusy = false
    }
  }

  async function handleRunCode(): Promise<void> {
    if (!itemDetail || runBusy || submitBusy || !viewData?.mine?.joined) return
    runBusy = true
    actionError = null
    try {
      const res = await trainerApi.runCode(route.slug, itemDetail.id, currentCode)
      if (res.item && res.item.id === selectedSummary?.id) itemDetail = res.item
    } catch (err) {
      actionError = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      runBusy = false
    }
  }

  async function handleSubmitCode(): Promise<void> {
    if (!itemDetail || submitBusy || runBusy || !viewData?.mine?.joined) return
    if (!itemDetail.mine?.solved && itemDetail.mine?.submitsLeft === 0) return
    submitBusy = true
    actionError = null
    try {
      const res = await trainerApi.submitCode(route.slug, itemDetail.id, currentCode)
      if (res.item && res.item.id === selectedSummary?.id) itemDetail = res.item
    } catch (err) {
      actionError = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      submitBusy = false
    }
  }

  function buildQuestionPayload(detail: EntrantTrainerItemDetail): TrainerQuestionAnswer | null {
    switch (detail.kind) {
      case 'single':
        return singlePick ? { kind: 'single', option: singlePick } : null
      case 'multiple':
        return multiPicks.length > 0 ? { kind: 'multiple', options: multiPicks } : null
      case 'number': {
        if (!numberInput.trim()) return null
        const v = Number(numberInput.trim().replace(',', '.'))
        return Number.isFinite(v) ? { kind: 'number', value: v } : null
      }
      case 'text':
        return textInput.trim() ? { kind: 'text', value: textInput.trim() } : null
      case 'order':
        return orderItems.length > 0
          ? { kind: 'order', items: orderItems.map((o) => o.id) }
          : null
      default:
        return null
    }
  }

  async function handleSubmitQuestion(): Promise<void> {
    if (!itemDetail || submitBusy) return
    const payload = buildQuestionPayload(itemDetail)
    if (!payload) {
      actionError = tr('trainers.question.emptyError')
      return
    }
    submitBusy = true
    actionError = null
    try {
      const res = await trainerApi.submitAnswer(route.slug, itemDetail.id, payload)
      if (res.item && res.item.id === selectedSummary?.id) itemDetail = res.item
      viewData = res.trainerView
      void loadBoard(route.slug)
    } catch (err) {
      actionError = err instanceof Error ? err.message : tr('trainers.error.actionFailed')
    } finally {
      submitBusy = false
    }
  }

  function moveOrderItem(index: number, delta: -1 | 1): void {
    const target = index + delta
    if (target < 0 || target >= orderItems.length) return
    const copy = [...orderItems]
    const [moved] = copy.splice(index, 1)
    copy.splice(target, 0, moved)
    orderItems = copy
  }

  function toggleMultiOption(id: string): void {
    if (multiPicks.includes(id)) multiPicks = multiPicks.filter((x) => x !== id)
    else multiPicks = [...multiPicks, id]
  }

  async function signInWithKey(key: string): Promise<void> {
    signInBusy = true
    signInRefusal = null
    try {
      me = await entrantApi.signIn(key)
      justIssuedKey = null
      showKeyModal = false
      await refreshAll(route.slug, false)
    } catch (err) {
      signInRefusal = err instanceof Error ? err.message : tr('trainers.error.invalidKey')
    } finally {
      signInBusy = false
    }
  }

  async function signOutKey(): Promise<void> {
    signInBusy = true
    try {
      await entrantApi.signOut()
      me = { entrant: null, key: null, link: null }
      justIssuedKey = null
      showKeyModal = false
      await refreshAll(route.slug, false)
    } finally {
      signInBusy = false
    }
  }

  function formatCountdown(endsAt: number): string {
    const remSec = Math.max(0, Math.floor((endsAt - now) / 1000))
    const m = Math.floor(remSec / 60)
    const s = remSec % 60
    return `${m < 10 ? `0${m}` : m}:${s < 10 ? `0${s}` : s}`
  }

  function formatSec(ms: number | null | undefined): string {
    if (!ms || ms <= 0) return '0.0'
    return (ms / 1000).toFixed(1)
  }

  function selectItemIndex(idx: number): void {
    onnavigate(
      trainerRoutePath({
        slug: route.slug,
        view: 'tasks',
        ordinal: idx + 1,
      }),
    )
  }

  const latestAttempt = $derived(itemDetail?.attempts[0] ?? null)
  const astRevealLine = $derived(latestAttempt?.report?.astViolation?.line ?? null)
  const promptHtml = $derived(
    render && itemDetail?.prompt.trim() ? render.markdown(itemDetail.prompt) : null,
  )
</script>

{#snippet mediaTable(t: TrainerMediaTable)}
  <div class="flex flex-col border border-line bg-surface">
    {#if t.caption}
      <div class="border-b border-line px-3 py-1.5 font-mono text-micro font-bold uppercase text-primary">
        {t.caption}
      </div>
    {/if}
    <div class="overflow-x-auto p-2">
      <table class="w-full border-collapse font-mono text-2xs text-ink">
        <thead>
          <tr>
            {#each t.headers as h}
              <th class="border border-line bg-canvas px-2.5 py-1 text-left font-bold">{h}</th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each t.rows as r}
            <tr>
              {#each r as cell}
                <td class="border border-line bg-canvas px-2.5 py-1">{cell}</td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
{/snippet}

{#snippet itemMediaView(m: TrainerItemMedia)}
  {#if m.kind === 'tables'}
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {@render mediaTable(m.left)}
      {@render mediaTable(m.right)}
    </div>
  {:else if m.kind === 'table'}
    {@render mediaTable(m.table)}
  {:else if m.kind === 'code'}
    <pre class="overflow-x-auto border border-line bg-surface p-3 font-mono text-2xs text-ink">{m.text}</pre>
  {:else if m.kind === 'formula'}
    <div class="border border-line bg-surface px-4 py-3 font-mono text-ui text-ink">{m.tex}</div>
  {/if}
{/snippet}

{#snippet fluencyBadge(detail: EntrantTrainerItemDetail)}
  {#if detail.mine?.solved && detail.mine.lastSolveMs}
    {@const reps = detail.mine.practiceCount ?? 1}
    {#if reps > 1 && detail.mine.previousSolveMs && detail.mine.lastSolveMs < detail.mine.previousSolveMs}
      <span class="border border-positive/40 bg-positive/10 px-2 py-0.5 font-mono text-micro font-bold text-positive">
        {tr('trainers.fluency.improved', {
          prev: formatSec(detail.mine.previousSolveMs),
          curr: formatSec(detail.mine.lastSolveMs),
        })}
      </span>
    {:else if reps > 1}
      <span class="border border-line bg-canvas px-2 py-0.5 font-mono text-micro text-muted">
        {tr('trainers.fluency.practicedAgain', {
          curr: formatSec(detail.mine.lastSolveMs),
          best: formatSec(detail.mine.bestSolveMs ?? detail.mine.lastSolveMs),
          count: reps,
        })}
      </span>
    {:else}
      <span class="font-mono text-micro text-muted">
        {tr('trainers.fluency.solveSpeed', { sec: formatSec(detail.mine.lastSolveMs) })}
        {#if detail.mine.bestSolveMs && detail.mine.bestSolveMs < detail.mine.lastSolveMs}
          {' · '}{tr('trainers.fluency.bestSpeed', { sec: formatSec(detail.mine.bestSolveMs) })}
        {/if}
      </span>
    {/if}
  {/if}
{/snippet}

<div class="competition-ui flex h-full flex-col overflow-auto bg-canvas text-ink [overflow-wrap:anywhere] trainer-screen">
  {#if route.view !== 'screen'}
    <TopBar
      name={me?.entrant?.name ?? null}
      {onnavigate}
      onkey={() => (showKeyModal = !showKeyModal)}
    />
  {/if}

  {#if showKeyModal}
    <div class="border-b border-line bg-surface px-4 py-4 sm:px-10">
      <div class="mx-auto max-w-[560px]">
        <KeyPanel
          {me}
          busy={signInBusy}
          refusal={signInRefusal}
          onsignin={signInWithKey}
          onsignout={signOutKey}
        />
      </div>
    </div>
  {/if}

  {#if loading}
    <Splash size="screen" />
  {:else if errorMsg || !viewData}
    <main class="mx-auto flex max-w-[720px] flex-col gap-4 px-6 py-16">
      <h1 class="text-head font-black text-ink">{tr('common.notFound')}</h1>
      <p class="text-ui text-muted">{errorMsg ?? tr('common.notFound')}</p>
      <div>
        <button
          type="button"
          class="border border-primary px-4 py-2 text-micro font-bold uppercase tracking-caps text-primary"
          onclick={() => onnavigate('/k')}
        >
          {tr('trainers.nav.backToHub')}
        </button>
      </div>
    </main>
  {:else if route.view === 'screen'}
    <!-- T3 Projector Screen -->
    <header class="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-brand px-8 py-5 text-white">
      <div class="flex flex-col gap-1">
        <div class="text-micro font-black uppercase tracking-caps text-white/70">
          COLLOQ · {viewData.trainer.preset === 'check'
            ? tr('trainers.preset.check')
            : tr('trainers.preset.trainer')} · /t/{viewData.trainer.slug}
        </div>
        <h1 class="text-head font-black text-white">{viewData.trainer.title}</h1>
      </div>
      <div class="flex items-center gap-6">
        <div class="text-right">
          <div class="text-micro font-black uppercase tracking-caps text-white/70">
            {tr('trainers.screen.participants')}
          </div>
          <div class="font-mono text-head font-bold text-white">{viewData.entrants}</div>
        </div>
        <button
          type="button"
          class="border border-white/40 px-3.5 py-2 text-micro font-bold uppercase tracking-caps text-white hover:bg-white/10"
          onclick={() =>
            onnavigate(trainerRoutePath({ slug: route.slug, view: 'leaderboard', ordinal: null }))}
        >
          {tr('trainers.screen.exit')}
        </button>
      </div>
    </header>
    {#if board}
      <TrainerLeaderboard {board} projector={true} />
    {/if}
  {:else}
    {@const phase = trainerPhase(viewData.trainer, now)}
    <!-- Trainer Header (T1, T2, T3) -->
    <header class="border-b border-line bg-canvas px-4 pt-5 sm:px-10">
      <div class="flex flex-col gap-4">
        <div class="flex flex-wrap items-start justify-between gap-6">
          <div class="flex min-w-0 flex-col gap-1.5">
            <div class="flex flex-wrap items-center gap-2.5">
              <Badge
                word={phase === 'open'
                  ? viewData.trainer.preset === 'check'
                    ? tr('trainers.preset.checkLive')
                    : tr('trainers.preset.trainer')
                  : tr(`trainers.phase.${phase}`)}
                tone={phase === 'open' ? 'accent' : 'neutral'}
                form={phase === 'open' && viewData.trainer.preset === 'check' ? 'strong' : 'filled'}
              />
              <span class="font-mono text-micro text-muted">
                {tr('trainers.itemsCount', { count: viewData.items.length })} · {viewData.maxPoints} {tr('trainers.unit.ptsShort')} · {viewData.trainer.environment}
              </span>
              <span class="text-micro text-muted">
                · {tr('trainers.header.entrants', { count: viewData.entrants })}
              </span>
            </div>
            <h1 class="text-head font-black tracking-tight text-ink trainer-title">
              {viewData.trainer.title}
            </h1>
          </div>

          <!-- Timer + Points + Place counters -->
          <div class="flex flex-wrap items-center gap-6">
            {#if viewData.trainer.scoring.durationMinutes !== null && viewData.mine?.personalEndsAt}
              <div class="flex flex-col items-end">
                <span class="text-micro font-black uppercase tracking-caps text-muted">
                  {tr('trainers.header.timer')}
                </span>
                <span
                  class="font-mono text-head font-bold {viewData.mine.timerExpired
                    ? 'text-danger'
                    : 'text-accent-text'}"
                >
                  {formatCountdown(viewData.mine.personalEndsAt)}
                  <span class="text-2xs font-normal text-muted">
                    / {viewData.trainer.scoring.durationMinutes}:00
                  </span>
                </span>
              </div>
            {/if}
            {#if viewData.mine?.joined}
              <div class="flex flex-col items-end">
                <span class="text-micro font-black uppercase tracking-caps text-muted">
                  {tr('trainers.header.yourPoints')}
                </span>
                <span class="font-mono text-head font-bold text-ink">
                  {viewData.mine.totalPoints}
                  <span class="text-2xs font-normal text-muted">/ {viewData.maxPoints}</span>
                </span>
              </div>
              <div class="flex flex-col items-end">
                <span class="text-micro font-black uppercase tracking-caps text-muted">
                  {tr('trainers.header.yourPlace')}
                </span>
                <span class="font-mono text-head font-bold text-primary">
                  {viewData.mine.place ?? '—'}
                </span>
              </div>
            {/if}
          </div>
        </div>

        <!-- View Tabs -->
        <nav class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              class="border-b-2 pb-2.5 text-ui font-bold {route.view === 'tasks'
                ? 'border-primary text-ink'
                : 'border-transparent text-muted hover:text-ink'}"
              onclick={() =>
                onnavigate(
                  trainerRoutePath({ slug: route.slug, view: 'tasks', ordinal: route.ordinal }),
                )}
            >
              {tr('trainers.nav.tasks')}
              {#if viewData.mine?.joined}
                <span class="ml-1 font-mono text-2xs text-muted">
                  {viewData.mine.solvedCount}/{viewData.items.length}
                </span>
              {/if}
            </button>
            <button
              type="button"
              class="border-b-2 pb-2.5 text-ui font-bold {route.view === 'leaderboard'
                ? 'border-primary text-ink'
                : 'border-transparent text-muted hover:text-ink'}"
              onclick={() =>
                onnavigate(
                  trainerRoutePath({ slug: route.slug, view: 'leaderboard', ordinal: null }),
                )}
            >
              {tr('trainers.nav.leaderboard')}
              <span class="ml-1 font-mono text-2xs text-muted">{viewData.entrants}</span>
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-3 pb-2 empty:hidden">
            {#if viewData.trainer.preset === 'trainer' && route.view === 'tasks' && !viewData.lockedBeforeStart && viewData.items.length > 1}
              <button
                type="button"
                class="border border-line bg-surface px-2.5 py-1 text-micro font-bold text-primary hover:border-primary"
                onclick={pickRandomItem}
              >
                {tr('trainers.fluency.randomBtn')}
              </button>
            {/if}
            {#if viewData.trainer.scoring.durationMinutes !== null && viewData.mine?.startedAt && !viewData.mine.finishedAt && !viewData.mine.timerExpired}
              <button
                type="button"
                class="border border-line px-3 py-1 text-micro font-bold text-muted hover:text-ink"
                onclick={handleFinishEarly}
              >
                {tr('trainers.finish.button')}
              </button>
            {/if}
            {#if route.view === 'leaderboard'}
              <button
                type="button"
                class="border border-line px-3 py-1 text-micro font-bold text-ink hover:bg-surface"
                onclick={() =>
                  onnavigate(trainerRoutePath({ slug: route.slug, view: 'screen', ordinal: null }))}
              >
                {tr('trainers.nav.screen')}
              </button>
            {/if}
          </div>
        </nav>
      </div>
    </header>

    <!-- One-time newcomer key banner shown ONLY immediately after minting a fresh participant key on join -->
    {#if justIssuedKey}
      <div class="border-b border-accent bg-[#DDF3FB] px-4 py-2.5 sm:px-10">
        <div class="flex flex-wrap items-center justify-between gap-3 text-2xs text-ink">
          <span>
            {tr('trainers.keyBanner.text')}
            <strong class="ml-1 font-mono text-primary">{justIssuedKey}</strong>
          </span>
          <button
            type="button"
            class="border border-primary/40 bg-canvas px-2.5 py-1 text-micro font-bold text-primary hover:border-primary"
            onclick={() => (justIssuedKey = null)}
          >
            {tr('trainers.keyBanner.dismiss')}
          </button>
        </div>
      </div>
    {/if}

    {#if route.view === 'leaderboard'}
      <main class="w-full px-4 py-6 sm:px-10">
        {#if board}
          <TrainerLeaderboard {board} onselectitem={selectItemIndex} />
        {:else}
          <div class="border border-line bg-surface px-6 py-10 text-center text-ui text-muted">
            {tr('trainers.refusal.board_closed')}
          </div>
        {/if}
      </main>
    {:else}
      <!-- Tasks View (T1, T2, T4) -->
      {#if !viewData.mine?.joined && viewData.accepting !== 'draft'}
        <div class="border-b border-line bg-surface px-4 py-4 sm:px-10">
          <form
            class="flex flex-wrap items-center justify-between gap-4"
            onsubmit={handleJoin}
          >
            <div class="flex flex-col gap-0.5">
              <span class="text-ui font-bold text-ink">{tr('trainers.join.title')}</span>
              {#if !me?.entrant}
                <button type="button" class="text-left text-2xs font-semibold text-accent-text underline underline-offset-4"
                  aria-expanded={showKeyModal} onclick={() => (showKeyModal = !showKeyModal)}>
                  {tr('trainers.join.hint')}
                </button>
              {/if}
            </div>
            <div class="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                bind:value={joinName}
                aria-label={tr('trainers.join.placeholder')}
                placeholder={tr('trainers.join.placeholder')}
                class="h-11 w-64 max-w-full border border-line bg-canvas px-3 font-mono text-ui text-ink focus:border-primary focus:outline-none"
                required
              />
              <button
                type="submit"
                disabled={joinBusy}
                class="min-h-11 bg-brand px-5 text-ui font-bold text-white disabled:opacity-50"
              >
                {tr('trainers.join.submit')}
              </button>
            </div>
          </form>
        </div>
      {/if}

      {#if viewData.lockedBeforeStart}
        <main class="mx-auto flex w-full max-w-[640px] flex-col gap-4 px-4 py-12">
          <div class="flex flex-col gap-4 border border-line bg-surface p-6">
            <h2 class="text-title font-black text-ink">
              {tr('trainers.start.title', {
                minutes: viewData.trainer.scoring.durationMinutes ?? 20,
              })}
            </h2>
            {#if viewData.trainer.description}
              <p class="text-ui text-ink">{viewData.trainer.description}</p>
            {/if}
            <p class="text-2xs text-muted">{tr('trainers.start.note')}</p>
            {#if actionError}
              <p class="text-2xs font-bold text-danger">{actionError}</p>
            {/if}
            {#if viewData.mine?.joined}
              <div>
                <button
                  type="button"
                  disabled={startBusy}
                  class="min-h-11 bg-brand px-6 text-ui font-bold text-white disabled:opacity-50"
                  onclick={handleStartTimer}
                >
                  {tr('trainers.start.button')}
                </button>
              </div>
            {/if}
          </div>
        </main>
      {:else}
        <!-- Mobile Horizontal Task Pills (T4) -->
        <div class="flex gap-1.5 overflow-x-auto border-b border-line bg-surface px-4 py-2.5 lg:hidden">
          {#each displayedItems as it (it.id)}
            {@const active = it.position === selectedIndex}
            <button
              type="button"
              class="shrink-0 border min-h-10 min-w-10 px-2.5 py-1 font-mono text-2xs font-bold {active
                ? 'border-primary bg-brand text-white'
                : it.mine?.solved
                  ? 'border-positive/40 bg-positive/10 text-positive'
                  : 'border-line bg-canvas text-ink'}"
              aria-current={active ? 'step' : undefined}
              onclick={() => selectItemIndex(it.position)}
            >
              {it.ordinalLabel}
            </button>
          {/each}
        </div>

        <div class="flex w-full flex-1 items-stretch">
          <!-- Left Chapter & Task Rail (Desktop T1 / T2) -->
          <aside class="sticky top-0 hidden max-h-dvh task-list self-start shrink-0 flex-col border-r border-line bg-surface lg:flex">
            {#if viewData.mine?.joined && (reviewItems.length > 0 || railFilter === 'review')}
              <div class="filters flex border-b border-line bg-canvas p-1.5 text-micro font-bold">
                <button
                  type="button"
                  class="flex-1 py-1.5 text-center {railFilter === 'all'
                    ? 'bg-brand text-white'
                    : 'text-muted hover:text-ink'}"
                  onclick={() => (railFilter = 'all')}
                >
                  {tr('trainers.fluency.allFilter', { count: viewData.items.length })}
                </button>
                <button
                  type="button"
                  class="flex-1 py-1.5 text-center {railFilter === 'review'
                    ? 'bg-brand text-white'
                    : 'text-muted hover:text-ink'}"
                  onclick={() => (railFilter = 'review')}
                >
                  {tr('trainers.fluency.reviewFilter', { count: reviewItems.length })}
                </button>
              </div>
            {/if}

            {#if displayedItems.length === 0}
              <div class="px-4 py-6 text-2xs text-muted">
                {tr('trainers.fluency.emptyReview')}
              </div>
            {:else if viewData.chapters.length > 1}
              <div class="flex min-h-0 flex-auto flex-col overflow-y-auto">
                {#each viewData.chapters as ch (ch.id)}
                  {@const chapterItems = displayedItems.filter((x) => x.chapterId === ch.id)}
                  {#if chapterItems.length > 0}
                    <div class="border-b border-line bg-raised/60 px-4 py-2 text-micro font-black uppercase tracking-caps text-ink">
                      {ch.title}
                    </div>
                    {#each chapterItems as it (it.id)}
                      {@const active = it.position === selectedIndex}
                      <button
                        type="button"
                        class="flex shrink-0 items-start gap-2.5 border-b border-line border-l-[3px] px-3.5 py-2.5 text-left {active
                          ? 'border-l-primary bg-canvas'
                          : 'border-l-transparent hover:bg-canvas/60'}"
                        aria-current={active ? 'step' : undefined}
                        onclick={() => selectItemIndex(it.position)}
                      >
                        <span
                          class="w-6 shrink-0 font-mono text-2xs font-bold {it.mine?.solved
                            ? 'text-positive'
                            : active
                              ? 'text-primary'
                              : 'text-muted'}"
                        >
                          {it.ordinalLabel}
                        </span>
                        <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span class="line-clamp-2 text-2xs {active ? 'font-bold text-ink' : 'text-ink'}">
                            {it.title}
                          </span>
                          <span class="text-micro text-muted">
                            {tr(`trainers.kind.${it.kind}`)}{it.forbidLoops ? ' · AST' : ''}
                            {#if it.mine?.bestSolveMs}
                              {' · '}{formatSec(it.mine.bestSolveMs)}s
                            {/if}
                          </span>
                        </span>
                        <span
                          class="shrink-0 font-mono text-micro {it.mine?.solved
                            ? 'font-bold text-positive'
                            : 'text-muted'}"
                        >
                          {it.mine?.solved ? `${it.mine.earnedPoints}` : `${it.points}`} {tr('trainers.unit.ptsShort')}
                        </span>
                      </button>
                    {/each}
                  {/if}
                {/each}
              </div>
            {:else}
              <div class="flex min-h-0 flex-auto flex-col overflow-y-auto">
                {#each displayedItems as it (it.id)}
                  {@const active = it.position === selectedIndex}
                  <button
                    type="button"
                    class="flex shrink-0 items-start gap-2.5 border-b border-line border-l-[3px] px-3.5 py-2.5 text-left {active
                      ? 'border-l-primary bg-canvas'
                      : 'border-l-transparent hover:bg-canvas/60'}"
                    aria-current={active ? 'step' : undefined}
                    onclick={() => selectItemIndex(it.position)}
                  >
                    <span
                      class="w-6 shrink-0 font-mono text-2xs font-bold {it.mine?.solved
                        ? 'text-positive'
                        : active
                          ? 'text-primary'
                          : 'text-muted'}"
                    >
                      {it.ordinalLabel}
                    </span>
                    <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span class="line-clamp-2 text-2xs {active ? 'font-bold text-ink' : 'text-ink'}">
                        {it.title}
                      </span>
                      <span class="text-micro text-muted">{tr(`trainers.kind.${it.kind}`)}</span>
                    </span>
                    <span
                      class="shrink-0 font-mono text-micro {it.mine?.solved
                        ? 'font-bold text-positive'
                        : 'text-muted'}"
                    >
                      {it.mine?.solved ? `${it.mine.earnedPoints}` : `${it.points}`} {tr('trainers.unit.ptsShort')}
                    </span>
                  </button>
                {/each}
              </div>
            {/if}
          </aside>

          <!-- Center Active Item Workspace -->
          <main class="flex min-w-0 flex-1 flex-col gap-5 px-4 py-6 sm:px-8">
            {#if itemLoading && itemDetail?.id !== selectedSummary?.id}
              <div class="py-10 text-ui text-muted">{tr('common.loading')}</div>
            {:else if actionError && itemDetail?.id !== selectedSummary?.id}
              <p role="alert" class="text-ui text-danger">{actionError}</p>
            {:else if itemDetail && itemDetail.id === selectedSummary?.id}
              <!-- Item Title & AST / Fluency Badges -->
              <div class="flex flex-col gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-mono text-micro font-bold uppercase text-muted">
                    #{itemDetail.ordinalLabel} · {tr(`trainers.kind.${itemDetail.kind}`)} · {'★'.repeat(itemDetail.difficulty)}
                  </span>
                  {#if isExecutableItemKind(itemDetail.kind) && itemDetail.config.ast.forbidLoops}
                    <span class="border border-primary bg-raised px-2 py-0.5 text-micro font-black uppercase tracking-caps text-primary">
                      {tr('trainers.ast.noLoops')}
                    </span>
                  {/if}
                  {#if isExecutableItemKind(itemDetail.kind) && itemDetail.config.ast.forbidComprehensions}
                    <span class="border border-primary bg-raised px-2 py-0.5 text-micro font-black uppercase tracking-caps text-primary">
                      {tr('trainers.ast.noComp')}
                    </span>
                  {/if}
                  {#if isExecutableItemKind(itemDetail.kind) && itemDetail.config.ast.forbidImports.length > 0}
                    <span class="border border-line bg-surface px-2 py-0.5 font-mono text-micro text-muted">
                      {tr('trainers.ast.bannedImports', {
                        list: itemDetail.config.ast.forbidImports.join(', '),
                      })}
                    </span>
                  {/if}
                  {@render fluencyBadge(itemDetail)}
                </div>
                <h2 class="text-head font-black text-ink">
                  {itemDetail.title}
                </h2>
              </div>

              <!-- Prompt & Media -->
              <div class="flex flex-col gap-3 border border-line bg-surface p-4">
                {#if promptHtml}
                  <div class="prose-colloq text-ui leading-relaxed text-ink">
                    {@html promptHtml}
                  </div>
                {:else}
                  <p class="whitespace-pre-wrap text-ui leading-relaxed text-ink">
                    {itemDetail.prompt}
                  </p>
                {/if}

                {#if itemDetail.media}
                  {@render itemMediaView(itemDetail.media)}
                {/if}

                {#if itemDetail.hasHint}
                  <div class="pt-1">
                    {#if itemDetail.hintText}
                      <div class="border border-warning/40 bg-warning/5 px-3.5 py-2.5 text-2xs text-ink">
                        <span class="mr-2 font-black uppercase tracking-caps text-warning">
                          {tr('trainers.points.hintTitle')}:
                        </span>
                        {itemDetail.hintText}
                      </div>
                    {:else if viewData.mine?.joined}
                      <button
                        type="button"
                        disabled={hintBusy}
                        class="border border-line bg-canvas px-3 py-1.5 text-micro font-bold text-accent-text hover:border-accent-text"
                        onclick={handleRevealHint}
                      >
                        {viewData.trainer.scoring.hintPenaltyPct > 0 && !itemDetail.mine?.solved
                          ? tr('trainers.points.hintButton', {
                              pct: viewData.trainer.scoring.hintPenaltyPct,
                            })
                          : tr('trainers.points.hintFree')}
                      </button>
                    {/if}
                  </div>
                {/if}
              </div>

              {#if actionError}
                <div role="alert" class="border border-danger/40 bg-danger/5 px-4 py-2.5 text-2xs font-bold text-danger">
                  {actionError}
                </div>
              {/if}

              <!-- Input Area: 1-Line Expression (`expr`), Full Python (`code`), or Question -->
              {#if itemDetail.kind === 'expr'}
                {#if itemDetail.config.setupCode.trim()}
                  <div class="flex flex-col border border-line bg-surface">
                    <div class="border-b border-line px-3.5 py-1.5 text-micro font-black uppercase tracking-caps text-muted">
                      {tr('trainers.expr.fixtureLabel')}
                    </div>
                    <pre class="overflow-x-auto p-3 font-mono text-2xs text-ink">{itemDetail.config.setupCode.trim()}</pre>
                  </div>
                {/if}

                <div class="flex flex-col border border-primary/50 bg-canvas">
                  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-3.5 py-2">
                    <span class="text-2xs font-semibold text-primary">
                      {tr('trainers.expr.inputLabel')}
                    </span>
                    <button
                      type="button"
                      class="text-micro text-accent-text hover:underline"
                      onclick={() => handleCodeChange(itemDetail?.config.starterCode ?? '')}
                    >
                      {tr('trainers.action.resetStarter')}
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={currentCode}
                    placeholder={tr('trainers.expr.placeholder')}
                    aria-label={itemDetail.title}
                    class="w-full resize-y bg-canvas px-3.5 py-3 font-mono text-ui text-ink focus:outline-none"
                    oninput={(e) => handleCodeChange((e.currentTarget as HTMLTextAreaElement).value)}
                    onkeydown={handleExprKeydown}
                  ></textarea>
                </div>
              {:else if itemDetail.kind === 'code'}
                <div class="flex flex-col border border-line bg-canvas">
                  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-3.5 py-2">
                    <span class="font-mono text-micro font-bold text-ink">
                      Python 3 · {itemDetail.config.entryName || 'solution.py'}
                    </span>
                    <button
                      type="button"
                      class="text-micro text-accent-text hover:underline"
                      onclick={() => handleCodeChange(itemDetail?.config.starterCode ?? '')}
                    >
                      {tr('trainers.action.resetStarter')}
                    </button>
                  </div>
                  {#key itemDetail.id}
                    <CodeEditor
                      initial={currentCode}
                      language="python3"
                      label={itemDetail.title}
                      height="260px"
                      revealLine={astRevealLine}
                      onchange={handleCodeChange}
                      onsubmit={handleSubmitCode}
                    />
                  {/key}
                </div>
              {/if}

              {#if isExecutableItemKind(itemDetail.kind)}
                <!-- Transparent Live Points Strip + Dual Run / Submit Bar (T1) -->
                <div class="flex flex-wrap items-center justify-between gap-4 border border-line bg-surface px-4 py-3">
                  <div class="flex flex-col gap-0.5">
                    {#if itemDetail.mine?.solved}
                      <span class="font-mono text-2xs font-bold text-positive">
                        {tr('trainers.points.locked', {
                          points: itemDetail.mine.earnedPoints,
                          base: itemDetail.points,
                        })}
                      </span>
                    {:else}
                      <span class="font-mono text-2xs font-bold text-primary">
                        {tr('trainers.points.potential', {
                          points: itemDetail.mine?.points.potentialPoints ?? itemDetail.points,
                          base: itemDetail.points,
                        })}
                      </span>
                    {/if}
                    <span class="text-micro text-muted">
                      {#if itemDetail.mine?.points.freeRunsLeft !== null && itemDetail.mine?.points.freeRunsLeft !== undefined && viewData.trainer.scoring.freeRuns !== null}
                        {tr('trainers.points.freeRunsLeft', {
                          left: itemDetail.mine.points.freeRunsLeft,
                          free: viewData.trainer.scoring.freeRuns,
                        })}
                      {:else}
                        {tr('trainers.points.freeRunsUnlimited')}
                      {/if}
                      {#if !itemDetail.mine?.solved && itemDetail.mine?.submitsLeft !== null && itemDetail.mine?.submitsLeft !== undefined}
                        {' · '}{tr('trainers.points.submitsLeft', { left: itemDetail.mine.submitsLeft })}
                      {/if}
                    </span>
                  </div>

                  <div class="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={runBusy || submitBusy || !viewData.mine?.joined}
                      class="min-h-11 border border-primary bg-canvas px-4 text-ui font-bold text-primary hover:bg-raised disabled:opacity-50"
                      onclick={handleRunCode}
                    >
                      {runBusy ? tr('trainers.action.running') : tr('trainers.action.run')}
                    </button>
                    <button
                      type="button"
                      disabled={submitBusy || runBusy || !viewData.mine?.joined || (!itemDetail.mine?.solved && itemDetail.mine?.submitsLeft === 0)}
                      class="min-h-11 bg-brand px-5 text-ui font-bold text-white disabled:opacity-50"
                      onclick={handleSubmitCode}
                    >
                      {submitBusy
                        ? tr('trainers.action.submitting')
                        : itemDetail.mine?.solved && viewData.trainer.preset === 'trainer'
                          ? tr('trainers.fluency.repracticeBtn')
                          : tr('trainers.action.submit')}
                    </button>
                  </div>
                </div>

                <!-- Latest Run / Submit Rich Output Preview -->
                {#if latestAttempt}
                  <TrainerPreviewBox attempt={latestAttempt} />
                {/if}

                <!-- Open Examples Reference -->
                {#if itemDetail.config.openExamples.length > 0}
                  <details class="border border-line bg-canvas">
                    <summary class="cursor-pointer bg-surface px-3.5 py-2 text-micro font-black uppercase tracking-caps text-muted">
                      {tr('trainers.output.openExamples')} ({itemDetail.config.openExamples.length})
                    </summary>
                    <div class="flex flex-col divide-y divide-line">
                      {#each itemDetail.config.openExamples as ex (ex.id)}
                        <div class="flex flex-col gap-1 p-3">
                          <span class="text-micro font-bold text-ink">{ex.label}</span>
                          <pre class="overflow-x-auto font-mono text-2xs text-ink">{ex.code}</pre>
                        </div>
                      {/each}
                    </div>
                  </details>
                {/if}
              {:else}
                <!-- Question Controls (T2) -->
                <div class="flex flex-col gap-2.5">
                  {#if itemDetail.kind === 'single'}
                    {#each itemDetail.config.options as opt, idx (opt.id)}
                      <button
                        type="button"
                        aria-pressed={singlePick === opt.id}
                        class="flex items-center gap-3 border px-4 py-3 text-left {singlePick === opt.id
                          ? 'border-primary bg-raised'
                          : 'border-line bg-canvas hover:bg-surface'}"
                        onclick={() => (singlePick = opt.id)}
                      >
                        <span
                          class="flex size-6 shrink-0 items-center justify-center border font-mono text-2xs font-bold {singlePick === opt.id
                            ? 'border-primary bg-brand text-white'
                            : 'border-line text-muted'}"
                        >
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span class="text-ui text-ink">{opt.text}</span>
                      </button>
                    {/each}
                  {:else if itemDetail.kind === 'multiple'}
                    {#each itemDetail.config.options as opt, idx (opt.id)}
                      {@const checked = multiPicks.includes(opt.id)}
                      <button
                        type="button"
                        aria-pressed={checked}
                        class="flex items-center gap-3 border px-4 py-3 text-left {checked
                          ? 'border-primary bg-raised'
                          : 'border-line bg-canvas hover:bg-surface'}"
                        onclick={() => toggleMultiOption(opt.id)}
                      >
                        <span
                          class="flex size-6 shrink-0 items-center justify-center border font-mono text-2xs font-bold {checked
                            ? 'border-primary bg-brand text-white'
                            : 'border-line text-muted'}"
                        >
                          {checked ? '✓' : String.fromCharCode(65 + idx)}
                        </span>
                        <span class="text-ui text-ink">{opt.text}</span>
                      </button>
                    {/each}
                  {:else if itemDetail.kind === 'number'}
                    <div class="flex items-center gap-3">
                      <input
                        type="text"
                        inputmode="decimal"
                        aria-label={itemDetail.title}
                        bind:value={numberInput}
                        placeholder="0.0"
                        class="h-11 w-56 min-w-0 border border-line bg-canvas px-3.5 font-mono text-ui text-ink focus:border-primary focus:outline-none"
                      />
                      {#if itemDetail.config.unit}
                        <span class="font-mono text-ui text-muted">{itemDetail.config.unit}</span>
                      {/if}
                    </div>
                  {:else if itemDetail.kind === 'text'}
                    <input
                      type="text"
                      aria-label={itemDetail.title}
                      bind:value={textInput}
                      placeholder={tr('trainers.question.textPlaceholder')}
                      class="h-11 w-full answer-field border border-line bg-canvas px-3.5 font-mono text-ui text-ink focus:border-primary focus:outline-none"
                    />
                  {:else if itemDetail.kind === 'order'}
                    <div class="flex flex-col gap-2">
                      {#each orderItems as step, idx (step.id)}
                        <div class="flex items-center justify-between gap-3 border border-line bg-canvas px-3.5 py-2.5">
                          <div class="flex items-center gap-3">
                            <span class="font-mono text-2xs font-bold text-primary">{idx + 1}</span>
                            <span class="text-ui text-ink">{step.text}</span>
                          </div>
                          <div class="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              class="border border-line px-2 py-1 font-mono text-micro text-ink disabled:opacity-30"
                              onclick={() => moveOrderItem(idx, -1)}
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              disabled={idx === orderItems.length - 1}
                              class="border border-line px-2 py-1 font-mono text-micro text-ink disabled:opacity-30"
                              onclick={() => moveOrderItem(idx, 1)}
                            >
                              ↓
                            </button>
                          </div>
                        </div>
                      {/each}
                    </div>
                  {/if}
                </div>

                <!-- Points & Submit Bar for Question -->
                <div class="flex flex-wrap items-center justify-between gap-4 border border-line bg-surface px-4 py-3">
                  <div class="flex flex-col gap-0.5">
                    {#if itemDetail.mine?.solved}
                      <span class="font-mono text-2xs font-bold text-positive">
                        {tr('trainers.points.locked', {
                          points: itemDetail.mine.earnedPoints,
                          base: itemDetail.points,
                        })}
                      </span>
                    {:else}
                      <span class="font-mono text-2xs font-bold text-primary">
                        {tr('trainers.points.potential', {
                          points: itemDetail.mine?.points.potentialPoints ?? itemDetail.points,
                          base: itemDetail.points,
                        })}
                      </span>
                    {/if}
                    {#if !itemDetail.mine?.solved && itemDetail.mine?.submitsLeft !== null && itemDetail.mine?.submitsLeft !== undefined}
                      <span class="text-micro text-muted">
                        {tr('trainers.points.submitsLeft', { left: itemDetail.mine.submitsLeft })}
                      </span>
                    {/if}
                  </div>
                  <button
                    type="button"
                    disabled={submitBusy || !viewData.mine?.joined || (!itemDetail.mine?.solved && itemDetail.mine?.submitsLeft === 0)}
                    class="min-h-11 bg-brand px-6 text-ui font-bold text-white disabled:opacity-50"
                    onclick={handleSubmitQuestion}
                  >
                    {submitBusy
                      ? tr('trainers.action.submitting')
                      : itemDetail.mine?.solved && viewData.trainer.preset === 'trainer'
                        ? tr('trainers.fluency.repracticeBtn')
                        : tr('trainers.action.submit')}
                  </button>
                </div>

                {#if latestAttempt}
                  <div
                    class="border px-4 py-2.5 text-2xs font-bold {latestAttempt.verdict === 'OK'
                      ? 'border-positive/40 bg-positive/10 text-positive'
                      : latestAttempt.verdict === 'PARTIAL'
                        ? 'border-warning/40 bg-warning/10 text-warning'
                        : 'border-danger/40 bg-danger/10 text-danger'}"
                  >
                    {tr(`trainers.verdict.${latestAttempt.verdict ?? 'WA'}`)}
                    {#if latestAttempt.pointsDelta && latestAttempt.pointsDelta > 0}
                      {' · '}{tr('trainers.output.pointsDelta', { pts: latestAttempt.pointsDelta })}
                    {/if}
                  </div>
                {/if}
              {/if}

              <!-- Explanation after solve -->
              {#if itemDetail.explanationText}
                <div class="border border-positive/40 bg-positive/5 px-4 py-3 text-2xs text-ink">
                  <div class="mb-1 text-micro font-black uppercase tracking-caps text-positive">
                    {tr('trainers.points.explanationTitle')}
                  </div>
                  {itemDetail.explanationText}
                </div>
              {/if}

              <!-- Past Attempts List -->
              {#if itemDetail.attempts.length > 1}
                <div class="flex flex-col gap-1.5 pt-2">
                  <span class="text-micro font-black uppercase tracking-caps text-muted">
                    {tr('trainers.output.attemptsHistory')} ({itemDetail.attempts.length})
                  </span>
                  <div class="flex flex-col divide-y divide-line border border-line bg-canvas">
                    {#each itemDetail.attempts.slice(0, 6) as att (att.id)}
                      <div class="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2 text-2xs">
                        <div class="flex flex-wrap items-center gap-2.5">
                          <span class="font-mono text-muted">#{att.number}</span>
                          <span class="text-micro uppercase text-muted">
                            {att.kind === 'run'
                              ? tr('trainers.attempt.runWord')
                              : tr('trainers.attempt.submitWord')}
                          </span>
                          <span
                            class="font-mono font-bold {att.verdict === 'OK'
                              ? 'text-positive'
                              : att.verdict === 'STYLE' || att.verdict === 'CE'
                                ? 'text-warning'
                                : 'text-danger'}"
                          >
                            {att.verdict ? tr(`trainers.verdict.${att.verdict}`) : att.state}
                          </span>
                        </div>
                        <span class="font-mono text-micro text-muted">
                          {att.pointsDelta && att.pointsDelta > 0
                            ? tr('trainers.output.pointsDelta', { pts: att.pointsDelta })
                            : ''}
                          {att.timeMs !== null
                            ? ` · ${tr('trainers.unit.ms', { ms: att.timeMs })}`
                            : ''}
                        </span>
                      </div>
                    {/each}
                  </div>
                </div>
              {/if}
            {/if}
          </main>

          <!-- Right Topic Mastery Map, Scoring Formula & Mini-Leaderboard Rail (T2) -->
          <aside class="hidden progress-panel shrink-0 flex-col gap-5 border-l border-line bg-canvas p-5 xl:flex">
            {#if chapterMastery.length > 0}
              <div class="flex flex-col gap-2.5 border border-line bg-surface p-3.5">
                <span class="text-micro font-black uppercase tracking-caps text-ink">
                  {tr('trainers.fluency.mapTitle')}
                </span>
                <div class="flex flex-col gap-2.5">
                  {#each chapterMastery as ch (ch.id)}
                    <button
                      type="button"
                      class="topic flex flex-col gap-1 text-left hover:opacity-85"
                      onclick={() => selectItemIndex(ch.firstPosition)}
                    >
                      <div class="flex items-center justify-between gap-2 text-micro">
                        <span class="font-bold text-ink">{ch.title}</span>
                        <span class="shrink-0 font-mono text-muted">
                          {ch.solved}/{ch.total}
                        </span>
                      </div>
                      <div class="h-1.5 w-full bg-line">
                        <div
                          class="h-full bg-positive transition-all"
                          style="width: {ch.pct}%"
                        ></div>
                      </div>
                      {#if ch.avgSec !== null || ch.firstTryPct !== null}
                        <div class="speed flex items-center justify-between font-mono text-micro text-muted">
                          <span>
                            {ch.firstTryPct !== null
                              ? tr('trainers.fluency.firstTryPct', { pct: ch.firstTryPct })
                              : ''}
                          </span>
                          <span>
                            {ch.avgSec !== null
                              ? tr('trainers.fluency.chapterAvgSec', { sec: ch.avgSec })
                              : ''}
                          </span>
                        </div>
                      {/if}
                    </button>
                  {/each}
                </div>
              </div>
            {/if}

            <div class="flex flex-col gap-2.5 border border-line bg-surface p-3.5">
              <span class="text-micro font-black uppercase tracking-caps text-ink">
                {tr('trainers.rules.cardTitle')}
              </span>
              <div class="flex items-center justify-between gap-3 text-2xs metric">
                <span class="text-muted">{tr('trainers.rules.wrongPenalty')}</span>
                <span class="font-mono font-bold text-danger">
                  −{viewData.trainer.scoring.wrongSubmitPenaltyPct} %
                </span>
              </div>
              <div class="flex items-center justify-between gap-3 text-2xs metric">
                <span class="text-muted">{tr('trainers.rules.freeRuns')}</span>
                <span class="font-mono font-bold text-ink">
                  {viewData.trainer.scoring.freeRuns === null
                    ? tr('trainers.rules.freeUnlimited')
                    : tr('trainers.rules.freeWithPenalty', {
                        free: viewData.trainer.scoring.freeRuns,
                        pct: viewData.trainer.scoring.extraRunPenaltyPct,
                      })}
                </span>
              </div>
              <div class="flex items-center justify-between gap-3 text-2xs metric">
                <span class="text-muted">{tr('trainers.rules.hintCost')}</span>
                <span class="font-mono font-bold text-warning">
                  −{viewData.trainer.scoring.hintPenaltyPct} %
                </span>
              </div>
              <div class="flex items-center justify-between gap-3 text-2xs metric">
                <span class="text-muted">{tr('trainers.rules.floor')}</span>
                <span class="font-mono font-bold text-positive">
                  {viewData.trainer.scoring.floorPct} %
                </span>
              </div>
            </div>

            {#if board && board.rows.length > 0}
              <div class="flex flex-col gap-2 border border-line bg-canvas p-3.5">
                <div class="flex items-center justify-between">
                  <span class="text-micro font-black uppercase tracking-caps text-ink">
                    {tr('trainers.nav.leaderboard')}
                  </span>
                  <button
                    type="button"
                    class="text-micro font-bold text-accent-text hover:underline"
                    onclick={() =>
                      onnavigate(
                        trainerRoutePath({ slug: route.slug, view: 'leaderboard', ordinal: null }),
                      )}
                  >
                    {tr('trainers.board.allCount', { count: board.rows.length })}
                  </button>
                </div>
                <div class="flex flex-col divide-y divide-line">
                  {#each board.rows.slice(0, 6) as r (r.entrantId)}
                    <div
                      class="flex items-center justify-between gap-2 py-1.5 text-2xs {r.isMe
                        ? 'font-bold text-primary'
                        : 'text-ink'}"
                    >
                      <span class="truncate">
                        <span class="mr-1.5 font-mono text-muted">{r.place}</span>
                        {r.name}
                      </span>
                      <span class="shrink-0 font-mono font-bold">{r.totalPoints}</span>
                    </div>
                  {/each}
                </div>
              </div>
            {/if}
          </aside>
        </div>
      {/if}
    {/if}
  {/if}
</div>

<style>
  .trainer-screen > *, .metric > span:last-child { flex-shrink: 0; }
  .task-list { width: clamp(17rem, 20vw, 26rem); }
  .progress-panel { width: clamp(19rem, 21vw, 27rem); }
  .filters { gap: 0.375rem; }
  .filters button { flex: 1 0 auto; padding-inline: 0.25rem; overflow-wrap: normal; }
  .topic { width: 100%; }
  .topic > div { width: 100%; align-items: baseline; }
  .speed { flex-wrap: wrap; gap: 0.25rem 0.75rem; }
  .speed span { white-space: nowrap; }
  .metric > span:last-child { white-space: nowrap; }
  @media (max-width: 639px) {
    .trainer-screen > header { padding-top: 1rem; }
    .trainer-screen > header > div > div { gap: 0.75rem; }
    nav > div { width: 100%; justify-content: space-between; }
    nav > div:last-child > button { flex: 1; min-height: 2.5rem; }
  }
  .answer-field { max-width: 460px; }
  @media (min-width: 640px) {
    .trainer-title { font-size: 26px; line-height: 2rem; }
  }
</style>
