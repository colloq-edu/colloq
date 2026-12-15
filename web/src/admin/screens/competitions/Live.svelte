<!--
  The console of a live competition (A3).

  Four tabs, and the first of them is the submission feed: this is the screen
  open on the projector or on a second monitor while the class sends in
  solutions. Three things here are seen ONLY by the teacher, and all three are
  about the teacher's own work: the private column, the "METRIC FAILED" badge
  with its traceback, and the queue block with "Kill". None of it reaches an
  entrant.

  After the deadline, with «Поздние посылки» on, late submissions keep
  arriving: they are drawn in the same feed with a "LATE" mark and under a
  rule that says where the deadline was, counted apart in the summary, and
  filtered with one switch — never mixed into a number about the standings.

  The header names the PHASE (Paper 07 · D3): past its deadline the
  competition is finished, «Завершить сейчас» is gone — there is nothing left
  to finish — and its place is taken by what can still be done: open the
  private board by hand, and close or reopen late intake.

  The live state arrives as a stream (SSE), like the environments' build log:
  one direction, the browser reconnects by itself, and no second protocol for
  the sake of five numbers. The feed is re-read by server revision, including
  rescoring and choices.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import { onMount, untrack } from 'svelte'
  import AdminPage from '@/admin/ui/AdminPage.svelte'
  import Choice from '@/admin/ui/Choice.svelte'
  import EmptyState from '@/admin/ui/EmptyState.svelte'
  import Badge from '@/admin/screens/competitions/Badge.svelte'
  import Editor from '@/admin/screens/competitions/Editor.svelte'
  import RowsSkeleton from '@/components/ui/RowsSkeleton.svelte'
  import Skeleton from '@/components/ui/Skeleton.svelte'
  import Icon from '@/components/ui/Icon.svelte'
  import { adminAuth } from '@/admin/auth.svelte'
  import { materialsUrl } from '@/admin/competition-materials'
  import { AdminApiError, adminApi } from '@/lib/adminApi'
  import { copyText } from '@/lib/clipboard'
  import { cn, formatBytes } from '@/lib/utils'
  import {
    competitionPath,
    competitionPhase,
    entrantHandle,
    EXECUTED_NOTEBOOK_FILE,
    isBlind,
    isFileCompetition,
    LIMITS,
    metricFailedNote,
    phaseWord,
    placeShift,
    privateBoardOpen,
    submissionsOpen,
    teacherBadge,
  } from '@shared/competitions'
  import type {
    CompetitionLive,
    CompetitionLeaderboard,
    CompetitionView,
    EntrantRow,
    RunningNow,
    SubmissionDetail,
    SubmissionFeed,
  } from '@shared/competitions-api'
  import {
    clock,
    count,
    deadlineDividerAt,
    etaWords,
    feedWhen,
    hiddenNote,
    lastResultWords,
    lateQuery,
    limitNote,
    metricImageGone,
    metricNumber,
    moment,
    moveMetricOutcome,
    moveMetricQuestion,
    noPlaceOnCards,
    outcomeLine,
    sealedErrorBox,
    phaseTone,
    spanWords,
    statusNote,
    waitingWords,
    waitsForCard,
    withNewKey,
    worstCell,
    type LateFilter,
  } from '@/admin/competitions'
  import { cardWord } from '@/admin/running-kernels'
  import {
    GROUP_CELLS,
    cardlessWarning,
    cellPhaseWord,
    consoleGroups,
    consoleLoad,
    fleetWords,
    freePlaces,
    groupChip,
    groupLine,
    machinePagePath,
    machinesListPath,
    metricLaneHead,
    returnedFrom,
    stoppableOnMachine,
    waitingLine,
    type LineTone,
  } from '@/admin/runners'

  export type LiveTab = 'submissions' | 'board' | 'entrants' | 'settings'

  interface Props {
    view: CompetitionView
    tab?: LiveTab
    navigate: (path: string) => void
    onview: (view: CompetitionView) => void
  }

  let { view, tab = 'submissions', navigate, onview }: Props = $props()

  const c = $derived(view.competition)
  const fileMode = $derived(isFileCompetition(c))

  let live = $state<CompetitionLive | null>(null)
  let feed = $state<SubmissionFeed | null>(null)
  let board = $state<CompetitionLeaderboard | null>(null)
  let feedRequest = 0
  let boardRequest = 0
  let generation = 0
  $effect(() => {
    c.id
    generation += 1
    live = null
    feed = null
    board = null
    entrants = null
    detail = null
    adding = false
    added = null
    renaming = null
    removing = null
    lateFilter = 'all'
    copyRefusal = null
  })
  let entrants = $state<EntrantRow[] | null>(null)
  /** The feed's late switch: all, the standings only, or the late ones only (`?late=`). */
  let lateFilter = $state<LateFilter>('all')
  let detail = $state<SubmissionDetail | null>(null)
  let busy = $state(false)
  let errorText = $state<(() => string) | null>(null)
  const error = $derived(errorText?.() ?? null)
  /**
   * A copy the clipboard refused, with the link or key in words — kept apart
   * from `error`. That slot is cleared by every successful reload of the
   * feed, that is by every push of the stream (every 5 s when polling), and
   * its one button reloads the feed, which copies nothing: the link a
   * teacher was told to copy by hand went away as soon as anything happened
   * in the competition. This one stays until the next press of a "copy", as
   * a course's refusal stays until the next thing done there.
   */
  let copyRefusal = $state<(() => string) | null>(null)
  const copyRefused = $derived(copyRefusal?.() ?? null)
  let openMenu = $state<string | null>(null)
  let copied = $state<string | null>(null)
  let finishing = $state(false)
  /** The «Снять с публикации» confirmation is open. */
  let unpublishing = $state(false)
  let now = $state(Date.now())

  /** How many feed rows are fetched at a time and how many in total. */
  const PAGE = 200

  const explain = (cause: unknown): string =>
    cause instanceof AdminApiError ? cause.message : tr('admin.competitions.requestFailed')

  function lost(cause: unknown): void {
    if (cause instanceof AdminApiError && cause.reason === 'unauthenticated') {
      void adminAuth.refresh('revoked')
    }
  }

  async function act<T>(what: () => Promise<T>): Promise<T | null> {
    if (busy) return null
    busy = true
    errorText = null
    metricMoved = null
    try {
      return await what()
    } catch (cause) {
      lost(cause)
      errorText = () => explain(cause)
      return null
    } finally {
      busy = false
    }
  }

  /* ------------------------------------------------------------- live state */

  /*
   * A stream, and if it did not come up — polling.
   *
   * `EventSource` reconnects by itself, but only as long as the server
   * answers; behind a proxy that cuts `text/event-stream` it will reconnect
   * forever and silently. The stopwatch of the running submission will
   * freeze, and that is the only thing a person could guess from. So on the
   * very first error the stream is closed and polling switches on — less
   * often, but honestly.
   */
  let streaming = $state(true)

  $effect(() => {
    const id = c.id
    if (!streaming) return
    const active = generation
    const source = new EventSource(adminApi.competitionStreamUrl(id))
    source.addEventListener('state', (event) => {
      if (active === generation && id === c.id) live = JSON.parse((event as MessageEvent<string>).data) as CompetitionLive
    })
    source.onerror = () => {
      source.close()
      streaming = false
    }
    return () => source.close()
  })

  $effect(() => {
    if (streaming) return
    const id = c.id
    const active = generation
    const pull = () => {
      void adminApi
        .competitionLive(id)
        .then((fresh) => { if (active === generation && id === c.id) live = fresh })
        .catch(() => undefined)
    }
    pull()
    const tick = window.setInterval(pull, 5000)
    return () => window.clearInterval(tick)
  })

  // A server mutation revision includes all terminal outcomes, score changes
  // and manual choices, even when the summary counts stay the same. The late
  // switch asks the server again rather than hiding rows of the page it has:
  // a page of 200 is not the feed, and "late · 9" must show all nine.
  $effect(() => {
    c.id
    live?.revision
    lateFilter
    untrack(() => void loadFeed())
  })

  async function loadFeed(more = false): Promise<void> {
    const id = c.id
    const active = generation
    const request = ++feedRequest
    const previous = more ? feed?.rows ?? [] : []
    try {
      const next = await adminApi.competitionSubmissions(id, {
        limit: PAGE,
        offset: previous.length,
        late: lateQuery(lateFilter),
      })
      if (id !== c.id || active !== generation || request !== feedRequest) return
      feed = { rows: [...previous, ...next.rows], total: next.total }
      errorText = null
    } catch (cause) {
      if (id !== c.id || active !== generation || request !== feedRequest) return
      lost(cause)
      errorText = () => explain(cause)
    }
  }

  async function loadBoard(): Promise<void> {
    const id = c.id
    const active = generation
    const request = ++boardRequest
    try {
      const fresh = await adminApi.competitionLeaderboard(id)
      if (id === c.id && active === generation && request === boardRequest) board = fresh
    } catch (cause) {
      if (id !== c.id || active !== generation || request !== boardRequest) return
      lost(cause)
      errorText = () => explain(cause)
    }
  }

  $effect(() => {
    c.id
    live?.revision
    if (tab === 'board') untrack(() => void loadBoard())
  })

  $effect(() => {
    const id = c.id
    if (tab !== 'entrants' || untrack(() => entrants) !== null) return
    const active = generation
    untrack(() => {
      void adminApi
        .competitionEntrants(id)
        /*
         * The service entrant the sample notebook is recorded under is not in
         * the list of people: it has a name, a place and even a sign-in key,
         * but there is no person behind it — and a key shown next to living
         * people will get dictated out loud by someone one day.
         */
        .then((list) => { if (active === generation && id === c.id) entrants = list.entrants.filter((row) => !row.baseline) })
        .catch((cause: unknown) => {
          if (active !== generation || id !== c.id) return
          lost(cause)
          errorText = () => explain(cause)
        })
    })
  })

  onMount(() => {
    // A second: a stopwatch stands under the running submission, and it has
    // to tick.
    const tick = window.setInterval(() => (now = Date.now()), 1000)
    const close = () => (openMenu = null)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        openMenu = null
        detail = null
        renaming = null
        adding = false
        if (!busy) removing = null
      }
    }
    window.addEventListener('click', close)
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearInterval(tick)
      window.removeEventListener('click', close)
      window.removeEventListener('keydown', onKey)
    }
  })

  /* ---------------------------------------------------------------- actions */

  async function togglePause(): Promise<void> {
    const queue = await act(() => adminApi.pauseCompetitionQueue(!(live?.queue.paused ?? false)))
    if (queue && live) live = { ...live, queue }
  }

  /**
   * A cell's ×. On a machine's cell it is a stop of the run THERE
   * (`onMachine`): the cell is up to five seconds old, and a run whose
   * notebook finished meanwhile — its answer on its way here, or waiting for
   * its metric — is refused in words instead of cancelled.
   */
  async function kill(run: Pick<RunningNow, 'submissionId' | 'machine'>): Promise<void> {
    await act(() => adminApi.killCompetitionRun(run.submissionId, { onMachine: !!run.machine }))
  }

  async function finish(): Promise<void> {
    const id = c.id
    const fresh = await act(() => adminApi.finishCompetition(id))
    if (fresh) {
      onview(fresh)
      finishing = false
    }
  }

  /*
   * «Снять с публикации» asks first (the dialog says what happens);
   * «Опубликовать снова» does not: it only puts back what was there.
   */
  async function unpublish(): Promise<void> {
    const id = c.id
    const fresh = await act(() => adminApi.unpublishCompetition(id))
    if (fresh) {
      onview(fresh)
      unpublishing = false
    }
  }

  async function republish(): Promise<void> {
    const id = c.id
    const fresh = await act(() => adminApi.republishCompetition(id))
    if (fresh) onview(fresh)
  }

  async function toggleLate(): Promise<void> {
    const id = c.id
    const fresh = await act(() => adminApi.updateCompetition(id, { lateSubmissions: !c.lateSubmissions }))
    if (fresh) onview(fresh)
  }

  async function openPrivate(): Promise<void> {
    const id = c.id
    const fresh = await act(() => adminApi.openPrivateBoard(id))
    if (fresh) onview(fresh)
  }

  async function rerun(submissionId: string): Promise<void> {
    const id = c.id
    if (await act(() => adminApi.rerunSubmission(id, submissionId))) await loadFeed()
  }

  async function rescoreOne(submissionId: string): Promise<void> {
    const id = c.id
    if (await act(() => adminApi.rescoreSubmission(id, submissionId))) await loadFeed()
  }

  async function rescoreAll(): Promise<void> {
    const id = c.id
    if (await act(() => adminApi.rescoreCompetition(id))) await loadFeed()
  }

  /** What the move of the metric's image came to, under the tabs; gone with the next action. */
  let metricMoved = $state<string | null>(null)

  /**
   * The metric's pinned image is gone from this server (admin/competitions.ts
   * · metricImageGone): every metric of the competition fails the same way
   * and a rescore repeats it, so the way out is the move to the current
   * kaggle-base (POST …/metric/image) — asked first, since it scores every
   * submission again. A refusal (no kaggle-base here, a competition on the
   * CPU) comes back in the server's words, like any other.
   */
  async function moveMetric(): Promise<void> {
    const id = c.id
    if (busy || !window.confirm(moveMetricQuestion(c.title))) return
    const moved = await act(() => adminApi.moveCompetitionMetricImage(id))
    if (!moved) return
    metricMoved = moveMetricOutcome(moved)
    await loadFeed()
  }

  async function drop(submissionId: string): Promise<void> {
    const id = c.id
    if (await act(() => adminApi.dropSubmission(id, submissionId))) await loadFeed()
  }

  async function showDetail(submissionId: string): Promise<void> {
    const found = await act(() => adminApi.competitionSubmission(c.id, submissionId))
    if (found) detail = found
  }

  async function rotate(entrantId: string): Promise<void> {
    const made = await act(() => adminApi.rotateEntrantKey(entrantId))
    if (made && entrants) {
      // The place and the submission count stay: the answer has neither for
      // this competition (admin/competitions.ts · withNewKey).
      entrants = entrants.map((row) => (row.id === entrantId ? withNewKey(row, made) : row))
    }
  }

  /* ------------------------------------------- entrants: add and rename */

  /*
   * A name the teacher types obeys the rule of the join door: a Telegram
   * username or an email (shared/competitions.ts · entrantHandle). It is
   * checked here before the request and again by the server, which is the
   * judge. Refusals land in the form they belong to, not in the banner above
   * the tabs: that one offers "Try again" for the submission feed.
   */
  let adding = $state(false)
  let draft = $state('')
  /** Left the field or pressed the button with a name that will not do: the rule turns from a hint into a refusal. */
  let draftTouched = $state(false)
  let draftRefusal = $state<string | null>(null)
  /**
   * The key of the person just added, shown once, here: the list below is
   * this competition's, and they are not in it until they sign in with the
   * key and join (store · listCompetitionEntrants).
   */
  let added = $state<{ name: string; key: string } | null>(null)
  let renaming = $state<{ id: string; name: string; touched: boolean; refusal: string | null } | null>(null)

  const draftInvalid = $derived(draft.trim() !== '' && entrantHandle(draft) === null)

  /** The name as it stands in the list, which an untouched rename field still shows. */
  function currentName(id: string): string | undefined {
    return entrants?.find((row) => row.id === id)?.name
  }

  /*
   * Saving the name it already has is not a rename: nothing is sent, so a
   * name from before the rule is not refused for merely being looked at.
   */
  const renameInvalid = $derived(
    !!renaming &&
      renaming.name.trim() !== '' &&
      renaming.name.trim() !== currentName(renaming.id) &&
      entrantHandle(renaming.name) === null,
  )

  /** Focus lands where the typing goes, as in the teachers' composer. */
  function takeFocus(node: HTMLElement): void {
    node.focus()
  }

  function openAdd(): void {
    adding = true
    draft = ''
    draftTouched = false
    draftRefusal = null
  }

  async function addEntrant(): Promise<void> {
    if (busy || !draft.trim()) return
    if (draftInvalid) {
      draftTouched = true
      return
    }
    busy = true
    draftRefusal = null
    try {
      const made = await adminApi.createEntrant(c.id, draft.trim())
      added = { name: made.entrant.name, key: made.key }
      // Joined on creation, so the row belongs in the list right away.
      if (entrants && !entrants.some((row) => row.id === made.entrant.id)) entrants = [...entrants, made.entrant]
      adding = false
      draft = ''
    } catch (cause) {
      lost(cause)
      draftRefusal = explain(cause)
    } finally {
      busy = false
    }
  }

  function startRename(row: EntrantRow): void {
    renaming = { id: row.id, name: row.name, touched: false, refusal: null }
  }

  async function saveRename(): Promise<void> {
    const edit = renaming
    if (!edit || busy || !edit.name.trim()) return
    const was = currentName(edit.id)
    const name = entrantHandle(edit.name)
    if (edit.name.trim() === was || (name !== null && name === was)) {
      renaming = null
      return
    }
    if (name === null) {
      edit.touched = true
      return
    }
    busy = true
    edit.refusal = null
    try {
      const made = await adminApi.updateEntrant(edit.id, { name: edit.name.trim() })
      // Only the name is taken from the answer: the door returns the
      // instance-wide row, which has no place or submission count for THIS
      // competition, and spreading it would zero both.
      if (entrants) {
        entrants = entrants.map((row) => (row.id === edit.id ? { ...row, name: made.entrant.name } : row))
      }
      if (renaming === edit) renaming = null
    } catch (cause) {
      lost(cause)
      if (renaming === edit) edit.refusal = explain(cause)
    } finally {
      busy = false
    }
  }

  /* ----------------------------------------------- entrants: remove */

  /*
   * Removing a person takes their submissions and every file of theirs with
   * them, and cannot be undone, so it goes through a confirmation that names
   * the person and the count (server/src/competitions/erase.ts). The refusal
   * lands in the dialog, not in the banner above the tabs.
   */
  let removing = $state<EntrantRow | null>(null)
  let removeRefusal = $state<string | null>(null)

  function askRemove(row: EntrantRow): void {
    removing = row
    removeRefusal = null
  }

  async function confirmRemove(): Promise<void> {
    const row = removing
    const id = c.id
    if (!row || busy) return
    busy = true
    removeRefusal = null
    try {
      await adminApi.deleteCompetitionEntrant(id, row.id)
      if (id !== c.id) return
      if (entrants) entrants = entrants.filter((one) => one.id !== row.id)
      // Places below the person closed up: the board tab reads them anew.
      board = null
      if (removing === row) removing = null
    } catch (cause) {
      lost(cause)
      if (removing === row) removeRefusal = explain(cause)
    } finally {
      busy = false
    }
  }

  async function copy(
    text: string,
    key: string,
    refusal: () => string = () => tr('admin.competitions.copyFailed', { link: text }),
  ): Promise<void> {
    const id = c.id
    copyRefusal = null
    try {
      await copyText(text)
    } catch {
      if (id === c.id) copyRefusal = refusal
      return
    }
    copied = key
    setTimeout(() => (copied = copied === key ? null : copied), 1600)
  }

  /**
   * The header's "copy": the participants' whole address. Where the
   * clipboard is closed (the panel over http on another host) the link is
   * said in the course screen's own words, so both headers fail alike
   * (Courses.svelte · copy).
   */
  function copyAddress(): void {
    const link = `${location.origin}${competitionPath(c.slug)}`
    void copy(link, 'link', () => tr('admin.could.not.copy.the.link.copy.it.manually', { p0: link }))
  }

  /* ----------------------------------------------------------------- output */

  const counts = $derived(live?.counts ?? view.counts)
  const queue = $derived(live?.queue ?? null)
  const waiting = $derived(live?.waiting ?? [])
  /** Runs in progress: the queue is shared, so others' are named by their address. */
  const running = $derived(queue?.running ?? [])
  /**
   * The grid by where a run is (Paper 16 · M4): this server, then each
   * machine. `null` — no machine was ever connected, and the grid stays one
   * block, exactly as before machines.
   */
  const machineGroups = $derived(queue?.groups && queue.groups.length > 0 ? queue.groups : null)
  const grouped = $derived(machineGroups ? consoleGroups(machineGroups, running) : null)
  /**
   * The server's own release for an outdated machine's «на ней 0.23.0, на
   * сервере 0.24.0»: what the server's group says, never this bundle's
   * __COLLOQ_VERSION__, which a browser holding an old panel would name.
   * `null` — not said, and the line names no versions.
   */
  const homeVersion = $derived(machineGroups?.find((group) => group.machineId === null)?.version ?? null)
  /** Machine groups opened past their first cells («ещё N на этой машине»), by key. */
  let expandedGroups = $state<Record<string, boolean>>({})
  /**
   * How many submissions the queue takes at once — the Resources tab's
   * setting in effect, and with machines this server's notebook places plus
   * every live machine's. The console's executors are these places
   * (decision 9), wherever they are. The queue's own number, not a sum over
   * the groups: the forecast and the participant's estimate are counted by
   * it, and the groups also list machines that only finish what they hold.
   */
  const slots = $derived(queue?.slots ?? running.length)
  /** How a wait reason's line is painted (admin/runners.ts · LineTone). */
  const REASON_TONE: Record<LineTone, string> = {
    positive: 'text-positive',
    warning: 'text-warning',
    danger: 'text-danger',
    accent: 'text-accent-text',
    muted: 'text-muted',
    ink: 'text-ink',
  }
  /**
   * The header's busy places and the metric lane beside them
   * (admin/runners.ts · consoleLoad): a metric runs under «Оценок
   * одновременно», not in a notebook place, and counted against the places
   * a single server read «3 ИЗ 1» and drew no free cell over a free place.
   */
  const load = $derived(consoleLoad(running, machineGroups))
  const metricHead = $derived(metricLaneHead(load))
  /** This server as its group says it, for the wait reason that depends on whether it runs notebooks (admin/runners.ts · waitReason). */
  const homeGroup = $derived(machineGroups?.find((group) => group.machineId === null) ?? null)
  const homeWord = $derived(homeGroup ? { notebooks: homeGroup.metricsOnly !== true } : null)
  /** Notebook places with nothing in them: drawn as dashed outlines, never negative; a metric run here takes none. */
  const freeSlots = $derived(Math.max(0, slots - load.homeNotebooks))
  /** When the last queued submission of this competition should have its result. */
  const lastEtaMs = $derived.by(() => {
    const known = waiting.map((row) => row.etaMs).filter((ms): ms is number => ms !== null)
    return known.length > 0 ? Math.max(...known) : null
  })
  /**
   * This competition's jobs that wait for a place on a runner card, not for
   * a slot (Paper 15 · G3): they are passed over while CPU work goes by.
   */
  const onCards = $derived(waiting.filter((row) => waitsForCard(row, queue)).length)
  /**
   * Those jobs have no share on any card to wait for — none is given to
   * submissions, or a class holds every one — so nothing frees one by
   * itself: the list under «ЖДУТ» says why, and whose tab changes it.
   */
  const cardless = $derived(noPlaceOnCards(waiting, queue))
  /**
   * "4 waiting, one of them for a GPU · the last result in ≈ 2 min · median
   * 0:52" — only the parts that are known.
   */
  const statusLine = $derived(
    [
      machineGroups ? fleetWords(machineGroups) : null,
      waitingWords(queue?.waiting ?? waiting.length, onCards),
      lastEtaMs !== null ? lastResultWords(lastEtaMs) : null,
      live?.medianMs != null ? tr('admin.competitions.medianShort', { span: spanWords(live.medianMs) }) : null,
    ]
      .filter(Boolean)
      .join(' · '),
  )
  const rows = $derived(feed?.rows ?? [])
  /** Late submissions so far: counted apart from every number about the standings. */
  const lateCount = $derived(counts.late ?? 0)
  /** The late vocabulary appears once it means something: the switch is on, or late rows exist. */
  const lateShown = $derived(c.lateSubmissions === true || lateCount > 0)
  const accepting = $derived(submissionsOpen(c, now))
  /** The phase the header names: past the deadline it is over whatever the stored state says. */
  const phase = $derived(competitionPhase(c, now))
  /** Where the "DEADLINE" rule goes; only in the whole feed, where both sides of it are drawn. */
  const divider = $derived(lateFilter === 'all' ? deadlineDividerAt(rows, c.deadlineAt) : -1)
  /** Results the automatic release still waits for: the board opens once the queue has them. */
  const privatePending = $derived(live?.privatePending ?? view.privatePending ?? 0)
  const privateOpen = $derived(privateBoardOpen(c, now, privatePending))
  const worst = $derived(worstCell(rows))
  const boardBaseline = $derived(board?.baseline ?? null)
  const publicBoard = $derived(board?.public ?? [])
  const privateBoard = $derived(board?.private ?? [])
  const nameOf = $derived(
    new Map(publicBoard.map((row) => [row.entrantId, row.entrantName] as const)),
  )

  function goTab(next: LiveTab): void {
    navigate(`/admin/competitions/${c.id}${next === 'submissions' ? '' : `/${next}`}`)
  }

  const HEAD = 'admin-label'
  const TABS: { id: LiveTab; label: string }[] = [
    { id: 'submissions', label: tr('admin.competitions.tab.submissions') },
    { id: 'board', label: tr('admin.competitions.tab.board') },
    { id: 'entrants', label: tr('admin.competitions.tab.entrants') },
    { id: 'settings', label: tr('admin.competitions.tab.settings') },
  ]
</script>

<!--
  A column caption that moves into the row once there are no columns left:
  without it "— — 0:00" on a narrow screen is three numbers with no names.
-->
{#snippet caption(label: string)}
  <span class="feed-label admin-label mr-1.5 font-sans">{label}</span>
{/snippet}

<!-- A field's caption in the add and rename forms: a span, since it sits
     inside the <label>, and the same one as the teachers' composer. -->
{#snippet fieldCaption(text: string)}
  <span class="admin-label block">{text}</span>
{/snippet}

{#snippet stat(label: string, value: number, tone: string)}
  <div class="shrink-0">
    <p class="admin-label {tone}">{label}</p>
    <p class="font-mono text-gauge font-bold text-ink">{count(value)}</p>
  </div>
{/snippet}

<!--
  One running submission's cell, wherever it runs: the plain grid and every
  group of the grouped one draw this one copy. On a machine whose container
  has not started yet (or has ended) the stage says so instead of a cell.
-->
{#snippet runCell(run: RunningNow)}
  {@const elapsed = Math.max(0, now - run.startedAt)}
  {@const share = Math.min(1, elapsed / Math.max(1, run.limitMs))}
  {@const late = share > 0.85}
  {@const phase = cellPhaseWord(run)}
  <div class="flex min-w-0 flex-col gap-1.5 border border-line px-3 py-2.5">
    <div class="flex items-center gap-2">
      {#if run.hidden}
        <!-- Another course's run: the slot is shown, whose it is is not. -->
        <span class="min-w-0 flex-1 truncate text-2xs text-muted">
          {tr('admin.competitions.otherCourseRun')}
        </span>
      {:else}
        <span class="min-w-0 flex-1 truncate text-2xs font-semibold text-ink">
          {run.baseline ? tr('competitions.baselineEntrant') : run.entrantName} · #{run.number}
        </span>
      {/if}
      {#if run.late}
        <Badge word={tr('admin.competitions.lateBadge')} tone="brand" form="outline" />
      {/if}
      {#if !run.hidden && run.competitionId !== c.id}
        <!-- One runner per instance: another competition's run takes a slot too. -->
        <span class="shrink-0 font-mono text-micro text-faint">/k/{run.competitionSlug}</span>
      {/if}
      {#if run.gpu}
        <!-- The card the run holds until its attempt ends («GPU 0»;
             the cluster's card has no id of ours: «GPU»). Shown on
             another course's run too: which card is busy is the
             machine's business, not anyone's. -->
        <span class="inline-flex shrink-0" title={run.gpu.device || undefined}>
          <Badge word={cardWord(run.gpu.device)} tone="accent" case="lower" class="font-mono" />
        </span>
      {/if}
      {#if !run.hidden && (!run.machine || stoppableOnMachine(run.remotePhase))}
        <!-- On a machine only while its notebook is there: exporting or
             uploading, it has run, and its answer is on its way to be
             scored (admin/runners.ts · stoppableOnMachine). -->
        <button
          type="button"
          class="grid size-5 shrink-0 place-items-center text-faint hover:text-danger disabled:opacity-40 max-[640px]:size-11"
          title={tr('admin.competitions.kill')}
          aria-label={`${tr('admin.competitions.kill')} #${run.number}`}
          disabled={busy}
          onclick={() => void kill(run)}
        >
          <Icon name="x" size={12} />
        </button>
      {/if}
    </div>
    <div class="h-[3px] w-full bg-raised" aria-hidden="true">
      <div
        class={cn(
          'h-full transition-[width] duration-[var(--speed-quick)] ease-out',
          run.kind === 'metric' ? 'bg-positive' : late ? 'bg-warning' : 'bg-accent',
        )}
        style="width: {(run.kind === 'metric' ? 100 : phase ? 0 : share * 100).toFixed(1)}%"
      ></div>
    </div>
    <div class="flex items-baseline justify-between gap-2">
      <span class={cn('font-mono text-micro', late && run.kind !== 'metric' && !phase ? 'text-warning' : 'text-ink')}>
        {phase ? '—' : clock(elapsed, false)} / {clock(run.limitMs, false)}
      </span>
      <span class="min-w-0 truncate text-micro text-muted">
        {run.kind === 'metric'
          ? tr('admin.competitions.stageMetric')
          : phase
            ? phase
            : run.cellsTotal > 0 && run.cellsDone > 0
              ? tr('admin.competitions.cellOf', { done: run.cellsDone, total: run.cellsTotal })
              : tr('admin.competitions.stageStarting')}
      </span>
    </div>
  </div>
{/snippet}

{#snippet freeCell()}
  <div class="flex min-h-[64px] min-w-0 items-center justify-center border border-dashed border-line px-3">
    <span class="text-center text-micro text-faint">
      {queue?.paused ? tr('admin.competitions.slotPaused') : tr('admin.competitions.slotFree')}
    </span>
  </div>
{/snippet}

<AdminPage title={c.title}>
  {#snippet eyebrow()}
    <button
      type="button"
      class="shrink-0 transition-colors duration-100 hover:text-ink"
      onclick={() => navigate('/admin/competitions')}
    >
      {tr('competitions.title')}
    </button>
    <!-- The section only, as on a course's screen: the address is said once,
         under the title, where it can be opened and copied. -->
    <span aria-hidden="true">/</span>
  {/snippet}

  <!--
    Under the title, two lines.

    The state first: the phase, the late mark and the deadline, under the
    title rather than beside it — a long title with a badge, a late mark and
    the deadline in one line wrapped into a column of words (D3). The badge
    leads the line, so it still reads as the title's own, as the draft's
    badge beside its title does (Editor.svelte). The line is a whole one
    (basis-full): nothing is drawn after the state.

    Then the participants' address, drawn exactly as a course's is
    (Courses.svelte · lede): the host and /k/<name> in mono, "open" in a new
    tab and "copy" the whole link, the two kept together. It is the last line,
    beside the actions, as on a course's screen. It replaced a framed "Link
    for participants" button among the actions, which looked like nothing
    else in the panel and was not needed (the owner, 21 Oct 2026). A course
    goes on after a rule with its tally; the state there instead did not fit
    beside the address at 1280–1440 px, dropped to a line of its own and left
    the rule hanging at the end of the address's line.
  -->
  {#snippet lede()}
    <div class="flex min-w-0 basis-full flex-wrap items-center gap-x-2.5 gap-y-1.5">
      <Badge word={phaseWord(phase)} tone={phaseTone(phase)} />
      {#if c.hiddenAt}
        <!-- Taken off /k: beside the phase, which it does not change; since
             when, on hover. The state line still ends with the status note. -->
        <span class="inline-flex" title={hiddenNote(c, now)}>
          <Badge word={tr('admin.competitions.hiddenBadge')} tone="warning" form="outline" />
        </span>
      {/if}
      {#if accepting === 'late'}
        <!-- Intake is over for the standings, not for uploads: said in the
             header, since the feed keeps moving after the deadline. -->
        <span class="flex items-center gap-1.5 border border-brand-2 px-2 py-0.5 text-micro font-semibold leading-4 text-brand-2 dark:border-accent dark:text-accent">
          <span class="size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true"></span>
          {tr('competitions.p.lateOpen')}
        </span>
      {/if}
      <span class="text-2xs text-muted">{statusNote(c, now, privatePending)}</span>
    </div>
    <span class="font-mono text-2xs text-ink">{location.host}{competitionPath(c.slug)}</span>
    <span class="inline-flex items-baseline gap-x-4 whitespace-nowrap">
      <a class="admin-link" href={competitionPath(c.slug)} target="_blank" rel="noreferrer">
        {tr('admin.course.openPage')}
      </a>
      <button type="button" class="admin-link" onclick={copyAddress}>
        {copied === 'link' ? tr('admin.copied') : tr('admin.course.copyLink')}
      </button>
    </span>
  {/snippet}

  {#snippet actions()}
    <a
      class="btn-outline"
      href={`${competitionPath(c.slug)}/leaderboard/screen`}
      target="_blank"
      rel="noreferrer"
    >
      {tr('admin.competitions.boardOnScreen')}
    </a>
    <!-- The whole competition for a colleague, from every tab, «Настройки»
         among them: the draft editor's header has the same link, as it is
         there — a short word beside the icon, and on a phone the icon alone,
         last, beside the buttons rather than a row of its own. -->
    <a
      class="btn-outline max-[640px]:order-last"
      href={materialsUrl(c.id)}
      download
      aria-label={tr('admin.competitions.materials.download')}
      title={tr('admin.competitions.materials.title')}
    >
      <Icon name="download" size={14} />
      <span class="max-[640px]:hidden">{tr('admin.competitions.materials.button')}</span>
    </a>
    <!-- Off /k and back, for whoever runs the competition: hidden, it keeps
         everything, so the way back sits where the way out was. -->
    {#if c.hiddenAt}
      <button type="button" class="btn-primary" disabled={busy} onclick={() => void republish()}>
        {tr('admin.competitions.republish')}
      </button>
    {:else}
      <button type="button" class="btn-outline" disabled={busy} onclick={() => (unpublishing = true)}>
        {tr('admin.competitions.unpublish')}
      </button>
    {/if}
    {#if phase !== 'over' && c.state === 'live' && adminAuth.isOwner}
      <button
        type="button"
        class="btn-danger"
        onclick={() => (finishing = true)}
      >
        {tr('admin.competitions.finishNow')}
      </button>
    {/if}
    {#if phase === 'over'}
      <!-- Late intake from the header: after the deadline it is the one
           switch a teacher reaches for, and «Настройки» is a tab away. -->
      <button type="button" class="btn-outline" disabled={busy} onclick={() => void toggleLate()}>
        {c.lateSubmissions ? tr('admin.competitions.closeLate') : tr('admin.competitions.openLate')}
      </button>
    {/if}
    {#if phase === 'over' && !privateOpen}
      <!-- "I will open it by hand — at the review": the teacher picks the
           moment, and until that second the private table is visible to
           nobody but them. -->
      <button type="button" class="btn-primary" disabled={busy} onclick={() => void openPrivate()}>
        {tr('admin.competitions.openPrivate')}
      </button>
    {/if}
  {/snippet}

  <!-- Tabs are addresses: "Leaderboard · both" gets linked to a colleague, and
       "Settings" is opened in the middle of a class and returned to. -->
  <div class="admin-tabs">
    {#each TABS as one (one.id)}
      <button
        type="button"
        aria-current={tab === one.id ? 'page' : undefined}
        class="admin-tab"
        onclick={() => goTab(one.id)}
      >
        {one.label}
        {#if one.id === 'submissions' && counts.submissions + lateCount > 0}
          <span class="ml-1.5 font-mono text-micro font-normal text-muted">{counts.submissions + lateCount}</span>
        {/if}
      </button>
    {/each}
  </div>

  <!-- A refused copy on its own line, as on a course's screen: without the
       "try again" below, which reloads the feed and copies nothing. -->
  {#if copyRefused}
    <p class="pt-4 text-ui text-danger" role="alert">{copyRefused}</p>
  {/if}
  {#if error}
    <div class="flex flex-wrap items-center gap-3 pt-4">
      <p class="min-w-0 flex-1 text-ui text-danger" role="alert">{error}</p>
      <button type="button" class="btn-outline shrink-0" onclick={() => void loadFeed()}>
        {tr('admin.try.again')}
      </button>
    </div>
  {:else if metricMoved}
    <p class="pt-4 text-ui text-positive" role="status">{metricMoved}</p>
  {/if}

  {#if tab === 'settings'}
    <Editor {view} {navigate} {onview} embedded />
  {:else if tab === 'entrants'}
    <div class="comp-feed py-5">
      {#if adding}
        <form
          class="mb-5 flex flex-wrap items-end gap-3 border border-line bg-surface px-4 py-3.5"
          onsubmit={(event) => {
            event.preventDefault()
            void addEntrant()
          }}
        >
          <label class="min-w-[220px] flex-1">
            {@render fieldCaption(tr('competitions.handle.label'))}
            <input
              use:takeFocus
              bind:value={draft}
              onblur={() => (draftTouched = draftInvalid)}
              aria-invalid={draftInvalid && draftTouched}
              placeholder={tr('competitions.handle.placeholder')}
              maxlength={LIMITS.entrantName}
              inputmode="email"
              autocapitalize="none"
              autocorrect="off"
              spellcheck="false"
              class="field mt-1.5 font-mono text-2xs"
            />
          </label>
          <button type="submit" class="btn-primary" disabled={busy || !draft.trim()}>
            {tr('admin.competitions.addEntrant')}
          </button>
          <button type="button" class="btn-ghost" onclick={() => (adding = false)}>{tr('admin.cancel')}</button>
          {#if draftInvalid}
            <p class="w-full text-ui {draftTouched ? 'text-danger' : 'text-muted'}">
              {tr('competitions.refusal.nameNotHandle')}
            </p>
          {:else if draftRefusal}
            <p class="w-full text-ui text-danger" role="alert">{draftRefusal}</p>
          {/if}
          <p class="w-full text-2xs text-muted">{tr('admin.competitions.addEntrantNote')}</p>
        </form>
      {:else}
        <div class="mb-3 flex justify-end">
          <button type="button" class="btn-outline" onclick={openAdd}>
            <Icon name="plus" size={13} />
            {tr('admin.competitions.addEntrant')}
          </button>
        </div>
      {/if}
      {#if added}
        {@const fresh = added}
        <div class="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 border border-line px-4 py-3" role="status">
          <p class="min-w-0 flex-1 text-ui text-ink">{tr('admin.competitions.addedKey', { name: fresh.name })}</p>
          <button
            type="button"
            class="shrink-0 font-mono text-2xs text-accent-text hover:brightness-110"
            onclick={() => void copy(fresh.key, 'added')}
          >
            {copied === 'added' ? tr('admin.copied') : fresh.key}
          </button>
          <button
            type="button"
            class="shrink-0 text-faint hover:text-ink"
            aria-label={tr('admin.close')}
            onclick={() => (added = null)}
          >
            <Icon name="x" size={13} />
          </button>
        </div>
      {/if}
      {#if entrants === null}
        <RowsSkeleton label={tr('competitions.loading')} />
      {:else if entrants.length === 0}
        <EmptyState
          title={tr('admin.competitions.noEntrants')}
          hint={tr('admin.competitions.noEntrantsHint')}
        />
      {:else}
        <div class="feed-head admin-list-head">
          <span class="min-w-0 flex-1 {HEAD}">{tr('admin.competitions.col.entrant')}</span>
          <span class="w-[80px] shrink-0 text-right {HEAD}">{tr('admin.competitions.col.place')}</span>
          <span class="w-[88px] shrink-0 text-right {HEAD}">{tr('admin.competitions.col.submissions')}</span>
          <span class="w-[180px] shrink-0 {HEAD}">{tr('admin.competitions.col.key')}</span>
          <span class="w-[150px] shrink-0"></span>
          <span class="w-[72px] shrink-0"></span>
        </div>
        {#each entrants as row (row.id)}
          <div class="feed-row admin-list-row flex-wrap gap-y-1">
            <div class="flex min-w-0 flex-1 basis-[200px] items-start gap-3">
              <div class="min-w-0 flex-1">
                <p class="admin-row-title truncate">{row.name}</p>
                {#if row.disabled}
                  <p class="mt-0.5 text-micro text-warning">{tr('admin.competitions.keyRevoked')}</p>
                {/if}
              </div>
              {#if row.editable !== false}
                <button
                  type="button"
                  class="shrink-0 text-2xs text-muted hover:text-ink disabled:text-faint"
                  disabled={busy}
                  onclick={() => startRename(row)}
                >
                  {tr('admin.rename')}
                </button>
              {/if}
            </div>
            <span class="admin-num w-[80px] shrink-0 text-right">
              {@render caption(tr('admin.competitions.col.place'))}{row.place === null
                ? '—'
                : row.place}
            </span>
            <span class="admin-num w-[88px] shrink-0 text-right">
              {@render caption(tr('admin.competitions.col.submissions'))}{count(row.submissions)}
            </span>
            <!--
              The key is visible here and nowhere else in the product: it is
              dictated out loud and pasted into the course chat; it is the
              only way to bring a person back from another device.
            -->
            <button
              type="button"
              class="w-[180px] shrink-0 text-left font-mono text-2xs text-accent-text hover:brightness-110"
              disabled={row.key === null}
              title={row.keyWithheld ? tr('admin.competitions.keyWithheld') : undefined}
              onclick={() => row.key && void copy(row.key, row.id)}
            >
              {copied === row.id ? tr('admin.copied') : (row.key ?? '—')}
            </button>
            {#if adminAuth.isOwner}
              <button
                type="button"
                class="w-[150px] shrink-0 text-left text-2xs text-muted hover:text-ink disabled:text-faint"
                disabled={busy}
                onclick={() => void rotate(row.id)}
              >
                {tr('admin.competitions.rotateKey')}
              </button>
            {:else}
              <span class="w-[150px] shrink-0"></span>
            {/if}
            <button
              type="button"
              class="w-[72px] shrink-0 text-left text-2xs text-muted hover:text-danger disabled:text-faint"
              disabled={busy}
              aria-label={tr('competitions.entrant.deleteLabel', { name: row.name })}
              onclick={() => askRemove(row)}
            >
              {tr('competitions.entrant.delete')}
            </button>
          </div>
          {#if renaming?.id === row.id}
            <form
              class="flex flex-wrap items-end gap-3 border-b border-line-soft bg-surface px-4 py-4"
              onsubmit={(event) => {
                event.preventDefault()
                void saveRename()
              }}
            >
              <label class="min-w-[220px] flex-1">
                {@render fieldCaption(tr('competitions.handle.label'))}
                <input
                  use:takeFocus
                  bind:value={renaming.name}
                  onblur={() => {
                    if (renaming) renaming.touched = renameInvalid
                  }}
                  aria-invalid={renameInvalid && renaming.touched}
                  placeholder={tr('competitions.handle.placeholder')}
                  maxlength={LIMITS.entrantName}
                  inputmode="email"
                  autocapitalize="none"
                  autocorrect="off"
                  spellcheck="false"
                  class="field mt-1.5 font-mono text-2xs"
                />
              </label>
              <button type="submit" class="btn-primary" disabled={busy || !renaming.name.trim()}>
                {tr('admin.save')}
              </button>
              <button type="button" class="btn-ghost" onclick={() => (renaming = null)}>{tr('admin.cancel')}</button>
              {#if renameInvalid}
                <p class="w-full text-ui {renaming.touched ? 'text-danger' : 'text-muted'}">
                  {tr('competitions.refusal.nameNotHandle')}
                </p>
              {:else if renaming.refusal}
                <p class="w-full text-ui text-danger" role="alert">{renaming.refusal}</p>
              {/if}
              <p class="w-full text-2xs text-muted">{tr('admin.competitions.renameEntrantNote')}</p>
            </form>
          {/if}
        {/each}
        <p class="admin-meta py-3.5">{tr('admin.competitions.keyNote')}</p>
      {/if}
    </div>
  {:else if tab === 'board'}
    <div class="comp-feed py-5">
      <div class="mb-3 flex justify-end">
        <a class="btn-outline" href={adminApi.competitionLeaderboardCsvUrl(c.id)} download>
          <Icon name="download" size={14} />
          {tr('admin.competitions.downloadBoard')}
        </a>
      </div>
      {#if board === null}
        <RowsSkeleton label={tr('competitions.loading')} />
      {:else if publicBoard.length === 0}
        <EmptyState title={tr('admin.competitions.noBoard')} hint={tr('admin.competitions.noBoardHint')} />
      {:else}
        <p class="admin-meta pb-3">
          {privateOpen
            ? tr('admin.competitions.boardBothOpen')
            : tr('admin.competitions.boardBothHidden')}
          {#if !privateOpen && privatePending > 0}
            <span class="text-warning">{tr('competitions.p.resultsCounting', { count: privatePending })}</span>
          {/if}
        </p>
        <div class="feed-head admin-list-head">
          <span class="w-[64px] shrink-0 {HEAD}">{tr('admin.competitions.col.place')}</span>
          <span class="min-w-0 flex-1 {HEAD}">{tr('admin.competitions.col.entrant')}</span>
          <span class="w-[104px] shrink-0 text-right {HEAD}">{tr('admin.competitions.col.public')}</span>
          <span class="admin-label w-[112px] shrink-0 text-right text-primary">
            {tr('admin.competitions.col.private')}
          </span>
          <span class="feed-shift w-[88px] shrink-0 text-right {HEAD}">
            {tr('admin.competitions.col.shift')}
          </span>
        </div>
        {#each publicBoard as row (row.entrantId)}
          {@const mirror = privateBoard.find((one) => one.entrantId === row.entrantId) ?? null}
          {@const shift = placeShift(row.place, mirror?.place ?? null)}
          <div class="feed-row admin-data-row flex-wrap">
            <span class="w-[64px] shrink-0 font-mono text-2xs text-muted">{row.place}</span>
            <span class="min-w-0 flex-1 truncate text-ui text-ink">
              {nameOf.get(row.entrantId) ?? tr('admin.competitions.unknownEntrant')}
            </span>
            <span class="w-[104px] shrink-0 text-right font-mono text-2xs text-ink">
              {@render caption(tr('admin.competitions.col.public'))}{metricNumber(row.score)}
            </span>
            <span class="w-[112px] shrink-0 text-right font-mono text-2xs text-primary">
              {@render caption(tr('admin.competitions.col.private'))}{metricNumber(
                mirror?.score ?? null,
              )}
            </span>
            <span
              class={cn(
                'feed-shift w-[88px] shrink-0 text-right font-mono text-2xs',
                shift === null || shift === 0 ? 'text-faint' : shift > 0 ? 'text-positive' : 'text-danger',
              )}
            >
              {shift === null ? '—' : shift === 0 ? '—' : shift > 0 ? `▲ ${shift}` : `▼ ${-shift}`}
            </span>
          </div>
        {/each}
        {#if boardBaseline?.state === 'scored'}
          <!-- The baseline solution is a row without a place: it is not an
               entrant, and ranking it together with the class would take a
               place away from someone in favour of the teacher. -->
          <div class="feed-row admin-data-row flex-wrap">
            <span class="w-[64px] shrink-0 font-mono text-2xs text-faint">—</span>
            <span class="min-w-0 flex-1 truncate text-ui text-muted">
              {tr('competitions.baselineEntrant')}
            </span>
            <span class="w-[104px] shrink-0 text-right font-mono text-2xs text-muted">
              {@render caption(tr('admin.competitions.col.public'))}{metricNumber(
                boardBaseline.publicScore,
              )}
            </span>
            <span class="w-[112px] shrink-0 text-right font-mono text-2xs text-muted">
              {@render caption(tr('admin.competitions.col.private'))}{metricNumber(
                boardBaseline.privateScore,
              )}
            </span>
            <span class="feed-shift w-[88px] shrink-0"></span>
          </div>
        {/if}
      {/if}
    </div>
  {:else}
    <!-- -------------------------------------------------- submissions (A3) -->
    <div class="flex flex-col gap-5 py-5">
      <!--
        1 · Executors and the queue.

        One card per executor, not one "running now" line: with fifteen
        submissions in flight a single row reads as "one thing is happening",
        and the teacher at the front of the class needs to see at a glance
        which slot is about to hit its time limit and when the last result
        lands. Free slots are drawn too, as dashed outlines, so "3 of 15 busy"
        is a picture and not arithmetic.
      -->
      <div class="flex flex-col border border-line">
        <div class="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-b border-line px-4 py-3">
          <!-- Wraps on a phone: with the metric lane said beside the places,
               the two labels are wider than a 360 px row. -->
          <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span
              class={cn('h-2 w-2 shrink-0', running.length > 0 ? 'bg-accent' : 'bg-faint')}
              aria-hidden="true"
            ></span>
            <!-- With runner cards the header counts both things a GPU run
                 holds: a slot and a place on a card (Paper 15 · G3). The
                 busy places are notebook runs on executors that give places
                 (consoleLoad); the metric lane is said apart, beside them. -->
            {#if live}
              <span class="admin-label text-primary">
                {queue?.gpu
                  ? tr('admin.competitions.slotsHeadGpu', {
                      busy: load.busy,
                      count: slots,
                      gpuBusy: queue.gpu.busy,
                      gpuCount: queue.gpu.slots,
                    })
                  : tr('admin.competitions.slotsHead', { busy: load.busy, count: slots })}
              </span>
              {#if metricHead}
                <span class="admin-label text-positive">{metricHead}</span>
              {/if}
            {:else}
              <!-- Before the first state there is no count to say: "0 of 0" was a claim. -->
              <span class="admin-label" aria-hidden="true"><Skeleton width="13rem" height="0.65rem" /></span>
            {/if}
          </div>
          {#if live}
            <span class="text-2xs text-muted">{statusLine}</span>
          {:else}
            <span class="text-2xs" aria-hidden="true"><Skeleton width="9rem" height="0.65rem" /></span>
          {/if}
          <button
            type="button"
            class="admin-meta ml-auto shrink-0 hover:text-ink"
            onclick={() => navigate(machineGroups && adminAuth.isOwner ? machinesListPath() : '/admin/resources')}
          >
            {machineGroups ? tr('admin.competitions.fleet.setting') : tr('admin.competitions.slotsSetting')}
          </button>
          <!-- One queue for the whole instance: pausing it is the owner's.
               Which of the two it offers is the first state's to say. -->
          {#if adminAuth.isOwner && !live}
            <span class="admin-link shrink-0" aria-hidden="true"><Skeleton width="10.5rem" height="0.65rem" /></span>
          {:else if adminAuth.isOwner}
            <button
              type="button"
              class="admin-link shrink-0"
              disabled={busy}
              onclick={() => void togglePause()}
            >
              {queue?.paused ? tr('admin.competitions.resumeQueue') : tr('admin.competitions.pauseQueue')}
            </button>
          {/if}
        </div>

        <div class="flex flex-wrap items-stretch">
          {#if grouped}
            <!--
              Grouped by where a run is (Paper 16 · M4): this server first,
              then each machine with its state, places and cards, and the
              owner's way to its page. A machine's cells stop at two rows,
              with the rest a press away: sixteen cells of one machine would
              push the waiting list off the screen it is read beside.
            -->
            <div class="flex min-w-0 flex-[2_1_420px] flex-col gap-5 px-4 py-3.5">
              {#each grouped as entry (entry.key)}
                {@const group = entry.group}
                {@const home = group.machineId === null}
                {@const chip = groupChip(group, now)}
                {@const opened = expandedGroups[entry.key] === true}
                {@const shown = home || opened ? entry.runs : entry.runs.slice(0, GROUP_CELLS)}
                {@const free = freePlaces(group, entry.runs)}
                <div class="flex min-w-0 flex-col gap-2.5">
                  <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-line pb-2">
                    {#if home}
                      <span class="admin-label text-ink">{tr('admin.competitions.fleet.home')}</span>
                      <span class="min-w-0 flex-1 text-micro text-muted">{groupLine(group, 0, homeVersion)}</span>
                      {#if grouped.length > 1}
                        <span class="text-micro text-muted">{tr('admin.competitions.fleet.homeScores')}</span>
                      {/if}
                    {:else}
                      <span class="min-w-0 truncate font-mono text-2xs font-bold text-ink">{group.name ?? '—'}</span>
                      {#if chip}
                        <Badge word={chip.word} tone={chip.tone} />
                      {/if}
                      <span class="min-w-0 flex-1 basis-[200px] text-micro text-muted">
                        {groupLine(group, returnedFrom(waiting, group.name), homeVersion)}
                      </span>
                      {#if group.state === 'outdated'}
                        <span class="font-mono text-micro text-muted">{tr('admin.runners.updateCommand')}</span>
                      {/if}
                      {#if adminAuth.isOwner && group.machineId}
                        {@const page = machinePagePath(group.machineId)}
                        <a
                          class="admin-link shrink-0 max-[640px]:min-h-11 max-[640px]:leading-[44px]"
                          href={page}
                          onclick={(event) => {
                            if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
                            event.preventDefault()
                            navigate(page)
                          }}
                        >
                          {tr('admin.competitions.fleet.open')}
                        </a>
                      {/if}
                    {/if}
                  </div>
                  {#if shown.length > 0 || free > 0}
                    <div class="grid content-start gap-2 [grid-template-columns:repeat(auto-fill,minmax(196px,1fr))]">
                      {#each shown as run (run.submissionId)}
                        {@render runCell(run)}
                      {/each}
                      {#if home}
                        {#each { length: free } as _, i (i)}
                          {@render freeCell()}
                        {/each}
                      {:else if free > 0 && (group.state === 'online' || group.state === null)}
                        <!-- A machine's free places in one outline: thirty
                             dashed boxes say nothing a count does not. -->
                        <div class="flex min-h-[64px] min-w-0 items-center justify-center border border-dashed border-line px-3">
                          <span class="text-center text-micro text-faint">
                            {queue?.paused ? tr('admin.competitions.slotPaused') : tr('admin.competitions.fleet.free', { count: free })}
                          </span>
                        </div>
                      {/if}
                    </div>
                  {/if}
                  {#if !home && entry.runs.length > GROUP_CELLS}
                    <button
                      type="button"
                      class="admin-link self-start max-[640px]:min-h-11"
                      onclick={() => (expandedGroups = { ...expandedGroups, [entry.key]: !opened })}
                    >
                      {opened
                        ? tr('admin.competitions.fleet.less')
                        : tr('admin.competitions.fleet.more', { count: entry.runs.length - GROUP_CELLS })}
                    </button>
                  {/if}
                </div>
              {/each}
            </div>
          {:else if !live}
            <!--
              The first state is on its way (the stream's first push, or the
              first poll), and with no state there are no groups: one row of
              places in the grid's own columns, as many as a row holds at this
              width — how many places there are, and whether they are grouped
              by machine, is the answer. The rows after the first are laid out
              at no height and clipped.
            -->
            <div class="min-w-0 flex-[2_1_420px] px-4 py-3.5" role="status" aria-busy="true" aria-label={tr('competitions.loading')}>
              <span class="sr-only">{tr('competitions.loading')}</span>
              <div
                class="grid gap-x-2 overflow-hidden [grid-auto-rows:0] [grid-template-columns:repeat(auto-fill,minmax(196px,1fr))] [grid-template-rows:auto]"
                aria-hidden="true"
              >
                {#each { length: 6 } as _, i (i)}
                  <div class="flex min-h-[64px] min-w-0 items-center justify-center border border-dashed border-line px-3">
                    <Skeleton width="4.5rem" height="0.6rem" />
                  </div>
                {/each}
              </div>
            </div>
          {:else}
            <div class="grid min-w-0 flex-[2_1_420px] content-start gap-2 px-4 py-3.5 [grid-template-columns:repeat(auto-fill,minmax(196px,1fr))]">
              {#each running as run (run.submissionId)}
                {@render runCell(run)}
              {/each}
              {#each { length: freeSlots } as _, i (i)}
                {@render freeCell()}
              {/each}
              {#if slots === 0 && running.length === 0}
                <p class="col-span-full text-2xs text-muted">
                  {queue?.paused ? tr('admin.competitions.queuePausedLong') : tr('admin.competitions.nothingRunning')}
                </p>
              {/if}
            </div>
          {/if}

          <div
            class="flex min-w-0 flex-[1_1_300px] flex-col gap-2 border-l border-line bg-surface px-4 py-3.5
                   max-[900px]:border-l-0 max-[900px]:border-t"
          >
            <div class="flex items-center justify-between gap-3">
              <!-- "WAITING · 0", "The queue is empty" and the note's number of
                   executors are the first state's words, grey until it comes. -->
              {#if live}
                <span class="admin-label text-primary">
                  {tr('admin.competitions.waitingHead', { count: waiting.length })}
                </span>
              {:else}
                <span class="admin-label" aria-hidden="true"><Skeleton width="5.5rem" height="0.65rem" /></span>
              {/if}
              {#if waiting.length > 0}
                <span class="text-micro text-muted">{tr('admin.competitions.resultIn')}</span>
              {/if}
            </div>
            {#if cardless}
              <!-- No share on any card: the rows below will not move however
                   many executors stand free, and the reason is not on this tab.
                   With machines the way out is a machine with cards, not a
                   card this server may not have (admin/runners.ts ·
                   cardlessWarning). -->
              <p class="text-2xs leading-snug text-warning">{cardlessWarning(machineGroups !== null)}</p>
            {/if}
            {#each waiting as row (row.submissionId)}
              {@const line = waitingLine(row, waitsForCard(row, queue), homeWord)}
              <div class="flex items-center gap-2.5">
                <span class="w-4 shrink-0 font-mono text-micro text-muted">{row.place ?? '—'}</span>
                <span class="flex min-w-0 flex-1 flex-col">
                  <span class="truncate text-2xs text-ink">
                    {row.baseline ? tr('competitions.baselineEntrant') : row.entrantName} · #{row.number}
                  </span>
                  {#if line}
                    <!-- Why a machine has not taken it, or that it came back
                         from one, before the card it waits for: passed over for
                         a card while CPU work goes by is said too, so the order
                         of the list does not read as unfair (admin/runners.ts ·
                         waitingLine). -->
                    <span class={cn('text-micro', REASON_TONE[line.tone])}>{line.text}</span>
                  {/if}
                </span>
                {#if row.late}
                  <!-- On-time work goes first (panel.ts · fairOrder): the mark
                       explains why this one waits behind later arrivals. -->
                  <Badge word={tr('admin.competitions.lateBadge')} tone="brand" form="outline" />
                {/if}
                <span class="shrink-0 font-mono text-micro text-ink">
                  {row.resourcePending ? tr('competitions.runtime.retrying') : etaWords(row.etaMs)}
                </span>
              </div>
            {:else}
              {#if live}
                <p class="text-2xs text-muted">{tr('admin.competitions.queueEmpty')}</p>
              {:else}
                <p class="text-2xs" aria-hidden="true"><Skeleton width="9rem" height="0.65rem" /></p>
              {/if}
            {/each}
            {#if queue && queue.waiting > waiting.length}
              <p class="text-micro text-muted">
                {tr('admin.competitions.waitingElsewhere', { count: queue.waiting - waiting.length })}
              </p>
            {/if}
            {#if live}
              <p class="mt-auto border-t border-line pt-2 text-micro leading-snug text-muted">
                {tr('admin.competitions.fairQueueSlots', { count: slots })}
                {#if machineGroups}{tr('admin.competitions.fleet.queueNote')}{/if}
              </p>
            {:else}
              <p class="mt-auto border-t border-line pt-2 text-micro leading-snug" aria-hidden="true">
                {#each ['96%', '92%', '88%', '40%'] as width, i (i)}
                  <span class="block"><Skeleton {width} height="0.6rem" /></span>
                {/each}
              </p>
            {/if}
          </div>
        </div>
      </div>

      <!-- 2 · Summary -->
      <div class="flex flex-wrap items-end gap-x-10 gap-y-4">
        <!-- With late intake the first number is the standings' own: the
             late ones stand apart, next to it, and nowhere inside it. -->
        {@render stat(
          lateShown ? tr('admin.competitions.sum.counted') : tr('admin.competitions.sum.submissions'),
          counts.submissions,
          'text-muted',
        )}
        {#if lateShown}
          {@render stat(tr('admin.competitions.sum.late'), lateCount, 'text-primary')}
        {/if}
        {@render stat(tr('admin.competitions.sum.scored'), counts.scored, 'text-positive')}
        {#if !fileMode || counts.notebookFailed > 0}
          {@render stat(tr('admin.competitions.sum.notebookFailed'), counts.notebookFailed, 'text-danger')}
        {/if}
        {@render stat(tr('admin.competitions.sum.rejected'), counts.rejected, 'text-warning')}
        {#if !fileMode || counts.timedOut > 0}
          {@render stat(tr('admin.competitions.sum.timedOut'), counts.timedOut, 'text-danger')}
        {/if}
        <p class="ml-auto max-w-[330px] text-right text-micro leading-snug text-muted">
          {live?.medianMs != null
            ? tr('admin.competitions.median', { span: spanWords(live.medianMs) })
            : ''}
          {#if worst}
            {tr('admin.competitions.worstCell', {
              cell: worst.cell,
              hits: worst.hits,
              total: worst.total,
            })}
          {/if}
        </p>
      </div>

      <!-- 3 · Submission feed -->
      <div class="comp-feed">
        {#if lateShown}
          <div class="flex flex-wrap items-center gap-x-4 gap-y-2 pb-3" role="group" aria-label={tr('admin.competitions.filterLabel')}>
            <Choice
              options={[
                { value: 'all', label: tr('admin.competitions.filter.all') },
                { value: 'onTime', label: tr('admin.competitions.filter.onTime') },
                { value: 'late', label: tr('admin.competitions.filter.late', { count: lateCount }) },
              ]}
              value={lateFilter}
              onchange={(value) => (lateFilter = value as LateFilter)}
            />
          </div>
        {/if}
        {#if feed === null}
          <RowsSkeleton label={tr('competitions.loading')} />
        {:else if rows.length === 0 && lateFilter === 'late'}
          <EmptyState title={tr('admin.competitions.noLate')} hint={tr('admin.competitions.noLateHint')} />
        {:else if rows.length === 0}
          <EmptyState
            title={tr('admin.competitions.noSubmissions')}
            hint={tr(
              fileMode ? 'admin.competitions.noSubmissionsHintFile' : 'admin.competitions.noSubmissionsHint',
              { link: `/k/${c.slug}` },
            )}
          />
        {:else}
          <div class="feed-head admin-list-head">
            <span class="w-[74px] shrink-0 {HEAD}">{tr('admin.competitions.col.when')}</span>
            <span class="w-[210px] shrink-0 {HEAD}">{tr('admin.competitions.col.entrant')}</span>
            <span class="w-[180px] shrink-0 {HEAD}">{tr('admin.competitions.col.outcome')}</span>
            <span class="min-w-0 flex-1 {HEAD}">{tr('admin.competitions.col.happened')}</span>
            <span class="w-[96px] shrink-0 text-right {HEAD}">{tr('admin.competitions.col.public')}</span>
            <span class="admin-label w-[104px] shrink-0 text-right text-primary">
              {tr('admin.competitions.col.private')}
            </span>
            <span class="w-[72px] shrink-0 text-right {HEAD}">{tr('admin.competitions.col.took')}</span>
            <span class="w-10 shrink-0"></span>
          </div>

          {#each rows as row, index (row.submission.id)}
            {@const s = row.submission}
            {@const badge = teacherBadge(s.state)}
            {@const broken = s.state === 'metricFailed'}
            {@const note = limitNote(row, c.limits.perDay)}
            {@const box = sealedErrorBox(row)}
            {@const blind = isBlind(c, s)}
            {@const blindText = blind && s.briefError && s.briefError !== s.participantError ? s.briefError : null}
            {#if index === divider && c.deadlineAt !== null}
              <!-- Where intake for the standings ended: late rows above it,
                   the standings under it (admin/competitions.ts · deadlineDividerAt). -->
              <div class="flex flex-wrap items-center gap-x-3.5 gap-y-1 border-b-2 border-warning py-3">
                <span class="flex shrink-0 items-center gap-2">
                  <span class="h-2 w-2 shrink-0 bg-warning" aria-hidden="true"></span>
                  <span class="admin-label text-warning">
                    {tr('admin.competitions.deadlineDivider', { when: moment(c.deadlineAt, now) })}
                  </span>
                </span>
                <span class="min-w-0 text-2xs text-muted">{tr('admin.competitions.deadlineDividerNote')}</span>
              </div>
            {/if}
            <div
              class={cn('feed-row admin-list-row flex-wrap items-start gap-y-2', broken && 'bg-danger/5')}
            >
              <span class="w-[74px] shrink-0 font-mono text-micro text-muted">
                {feedWhen(s.acceptedAt, now)}
              </span>
              <span class="w-[210px] shrink-0 truncate text-2xs font-semibold text-ink">
                {row.baseline ? tr('competitions.baselineEntrant') : row.entrantName} · #{s.number}
              </span>
              <span class="flex w-[180px] shrink-0 flex-col items-start gap-1.5">
                {#if badge}
                  <Badge word={badge.word} tone={badge.tone} form={badge.form} />
                {:else}
                  <!-- The running one and the queued ones live in the block at
                       the top: a second badge about the same thing is the
                       same thing twice. -->
                  <span class="text-micro text-muted">
                    {s.state === 'running'
                      ? tr('admin.competitions.stateRunning')
                      : tr('admin.competitions.stateQueued')}
                  </span>
                {/if}
                {#if s.late}
                  <Badge word={tr('admin.competitions.lateBadge')} tone="brand" form="outline" />
                {/if}
              </span>
              <div class="min-w-0 flex-1 basis-[240px]">
                <p class={cn('text-2xs', broken || box ? 'text-ink' : 'text-muted', box && 'font-mono')}>
                  {outcomeLine(row, row.best)}
                </p>
                {#if note}
                  <!-- What it did to the author's day: "limit not spent" is the
                       news, so it is the one said in colour. -->
                  <p class={cn('mt-0.5 text-micro', note.tone === 'positive' ? 'font-semibold text-positive' : 'text-muted')}>
                    {note.text}
                  </p>
                {/if}
              </div>
              <span class="w-[96px] shrink-0 text-right font-mono text-2xs {row.best ? 'font-bold text-ink' : 'text-ink'}">
                {@render caption(tr('admin.competitions.col.public'))}{metricNumber(s.publicScore)}
              </span>
              <span class="w-[104px] shrink-0 text-right font-mono text-2xs text-primary">
                {@render caption(tr('admin.competitions.col.private'))}{metricNumber(s.privateScore)}
              </span>
              <span class="w-[72px] shrink-0 text-right font-mono text-micro text-muted">
                {@render caption(tr('admin.competitions.col.took'))}{s.durationMs === null
                  ? '—'
                  : clock(s.durationMs)}
              </span>

              <div class="relative w-10 shrink-0 text-right">
                <button
                  type="button"
                  class="admin-icon-btn"
                  aria-haspopup="menu"
                  aria-expanded={openMenu === s.id}
                  aria-label={tr('admin.competitions.submissionMenu', { number: s.number })}
                  onclick={(event) => {
                    event.stopPropagation()
                    openMenu = openMenu === s.id ? null : s.id
                  }}
                >
                  <Icon name="more" size={13} />
                </button>
                {#if openMenu === s.id}
                  <!-- svelte-ignore a11y_no_static_element_interactions -->
                  <!-- svelte-ignore a11y_click_events_have_key_events -->
                  <div
                    role="menu"
                    tabindex="-1"
                    class="row-menu admin-menu absolute right-0 top-full z-20 mt-1 w-[260px]"
                    onclick={(event) => event.stopPropagation()}
                  >
                    {#if fileMode}
                      <a
                        role="menuitem"
                        class="admin-menu-item"
                        href={adminApi.submissionAnswerUrl(c.id, s.id)}
                        download
                        onclick={() => (openMenu = null)}
                      >
                        {tr('admin.competitions.menu.downloadSubmission')}
                      </a>
                    {:else}
                      <a
                        role="menuitem"
                        class="admin-menu-item"
                        href={adminApi.submissionFileUrl(c.id, s.id, EXECUTED_NOTEBOOK_FILE)}
                        target="_blank"
                        rel="noreferrer"
                        onclick={() => (openMenu = null)}
                      >
                        {tr('admin.competitions.menu.notebook')}
                      </a>
                    {/if}
                    <button
                      type="button"
                      role="menuitem"
                      class="admin-menu-item"
                      onclick={() => {
                        openMenu = null
                        void showDetail(s.id)
                      }}
                    >
                      {tr('admin.competitions.menu.output')}
                    </button>
                    {#if !fileMode}
                      <button
                        type="button"
                        role="menuitem"
                        class="admin-menu-item"
                        onclick={() => {
                          openMenu = null
                          void rerun(s.id)
                        }}
                      >
                        {tr('admin.competitions.menu.rerun')}
                      </button>
                    {/if}
                    <button
                      type="button"
                      role="menuitem"
                      class="admin-menu-item"
                      onclick={() => {
                        openMenu = null
                        void rescoreOne(s.id)
                      }}
                    >
                      {tr('admin.competitions.menu.rescore')}
                    </button>
                    {#if adminAuth.isOwner}
                      <button
                        type="button"
                        role="menuitem"
                        class="admin-menu-item text-danger"
                        onclick={() => {
                          openMenu = null
                          void drop(s.id)
                        }}
                      >
                        {tr('admin.competitions.menu.drop')}
                      </button>
                    {/if}
                  </div>
                {/if}
              </div>
              {#if box || blindText || broken}
                <!--
                  Texts under the row, as wide as the row allows from the
                  "WHAT HAPPENED" column on: a traceback squeezed into a
                  240-pixel column is a column of single words.
                -->
                <div class="feed-detail flex basis-full flex-col gap-2 pl-[512px] pr-14">
                  {#if box}
                    <!-- The full text of a run on the hidden test: the teacher
                         always reads it, whatever the class is shown. -->
                    <pre class="overflow-x-auto whitespace-pre-wrap border-l-[3px] border-danger bg-danger/5 px-3 py-2.5
                                font-mono text-micro leading-5 text-ink">{box}</pre>
                    {#if !blind}
                      <p class="text-micro text-muted">{tr('admin.competitions.blindNoteFull')}</p>
                    {/if}
                  {/if}
                  {#if blindText}
                    <p class="text-micro text-muted">{tr('admin.competitions.blindNote', { text: blindText })}</p>
                  {/if}
                  {#if broken}
                    <!-- The metric traceback — here and only here: the person
                         looking at it is the one at fault, and only they can
                         fix it. -->
                    <div class="flex flex-wrap items-start gap-4">
                      {#if s.teacherError}
                        <pre class="min-w-0 flex-1 basis-[280px] overflow-x-auto whitespace-pre-wrap
                                    font-mono text-micro leading-5 text-ink">{s.teacherError}</pre>
                      {/if}
                      <div class="flex max-w-full shrink-0 flex-col items-start gap-2">
                        {#if metricImageGone(s.teacherError)}
                          <!-- The pinned image left the server: a rescore
                               repeats the failure, and the text asks for the
                               move this button makes. -->
                          <button
                            type="button"
                            class="btn-primary max-w-full text-left"
                            disabled={busy}
                            onclick={() => void moveMetric()}
                          >
                            {tr('admin.competitions.metricImage.rowMove')}
                          </button>
                        {/if}
                        <!-- Held to the column on a phone: on one line it ran past the row. -->
                        <button
                          type="button"
                          class="btn-outline max-w-full text-left"
                          disabled={busy}
                          onclick={() => void rescoreAll()}
                        >
                          {tr('admin.competitions.fixAndRescore')}
                        </button>
                      </div>
                    </div>
                    <p class="text-micro text-muted">
                      {tr('admin.competitions.entrantSees', { text: metricFailedNote() })}
                    </p>
                  {/if}
                </div>
              {/if}
            </div>
          {/each}

          {#if feed.total > rows.length}
            <div class="flex items-center gap-3 py-3.5">
              <p class="admin-meta min-w-0 flex-1">
                {tr('admin.competitions.moreRows', { count: feed.total - rows.length })}
              </p>
              <button type="button" class="btn-outline shrink-0" onclick={() => void loadFeed(true)}>
                {tr('admin.competitions.showAll')}
              </button>
            </div>
          {/if}

          <p class="admin-meta pt-3.5 {lateShown ? 'pb-1.5' : 'pb-3.5'}">
            {tr(fileMode ? 'admin.competitions.feedNoteFile' : 'admin.competitions.feedNote')}
          </p>
          {#if lateShown}
            <p class="admin-meta pb-3.5">{tr('admin.competitions.lateFeedNote')}</p>
          {/if}
        {/if}
      </div>
    </div>
  {/if}
</AdminPage>

{#if detail}
  {@const shown = detail}
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="submission-detail-title"
    class="dialog-veil fixed inset-0 z-50 flex items-center justify-center bg-brand/40 p-6"
  >
    <div class="dialog-card flex max-h-[80vh] w-full max-w-[720px] flex-col border border-line bg-canvas shadow-pop">
      <div class="flex items-start gap-4 border-b border-line px-5 py-4">
        <div class="min-w-0 flex-1">
          <h2 id="submission-detail-title" class="text-title font-semibold text-ink">
            {shown.entrant.name} · #{shown.submission.number}
          </h2>
          <p class="mt-0.5 truncate font-mono text-micro text-muted">{shown.submission.fileName}</p>
        </div>
        <button
          type="button"
          class="admin-icon-btn -mr-2 -mt-1"
          aria-label={tr('admin.cancel')}
          onclick={() => (detail = null)}
        >
          <Icon name="x" size={15} />
        </button>
      </div>

      <div class="min-h-0 flex-1 overflow-auto px-5 py-4">
        <div class="flex flex-col gap-4">
          {#each shown.runs as run (run.id)}
            <div class="border border-line-soft px-3.5 py-3">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span class={HEAD}>
                  {run.kind === 'metric'
                    ? tr('admin.competitions.runMetric')
                    : tr('admin.competitions.runNotebook')}
                </span>
                <span class="font-mono text-micro text-muted">#{run.seq}</span>
                <span class="font-mono text-micro text-muted">{run.verdict ?? '—'}</span>
                {#if run.container}
                  <span class="truncate font-mono text-micro text-faint">{run.container}</span>
                {/if}
                <span class="ml-auto font-mono text-micro text-muted">
                  {run.finishedAt === null ? '—' : spanWords(run.finishedAt - run.startedAt)}
                </span>
              </div>
              {#if run.teacherError}
                <!-- A run that went through has no error to show: what its
                     teacher's line says then is a note — this server ran it
                     on fewer cores than asked (runner.ts · coresNote) — and
                     reads as one, not in the failure's red. -->
                <pre
                  class={cn(
                    'mt-2 overflow-x-auto whitespace-pre-wrap font-mono text-micro leading-5',
                    run.verdict === 'ok' ? 'text-muted' : 'text-danger',
                  )}>{run.teacherError}</pre>
              {/if}
              {#if run.participantError}
                <p class="mt-2 text-micro text-warning">{run.participantError}</p>
              {/if}
            </div>
          {:else}
            <p class="text-ui text-muted">{tr('admin.competitions.noRuns')}</p>
          {/each}
          {#if isBlind(c, shown.submission) && shown.submission.briefError}
            <p class="text-micro text-muted">
              {tr('admin.competitions.blindNote', { text: shown.submission.briefError })}
            </p>
          {/if}

          {#if shown.artifacts.length > 0}
            <div>
              <p class="pb-1.5 {HEAD}">{tr('admin.competitions.artifacts')}</p>
              {#each shown.artifacts as file (file.name)}
                <div class="flex items-center gap-3 border-b border-line-soft py-2 last:border-b-0">
                  <a
                    class="min-w-0 flex-1 truncate font-mono text-2xs text-accent-text hover:brightness-110"
                    href={adminApi.submissionFileUrl(c.id, shown.submission.id, file.name)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {file.name}
                  </a>
                  <span class="shrink-0 font-mono text-micro text-muted">{formatBytes(file.bytes)}</span>
                </div>
              {/each}
            </div>
          {:else}
            <p class="text-micro text-muted">{tr('admin.competitions.noArtifacts')}</p>
          {/if}
        </div>
      </div>
    </div>
  </div>
{/if}

{#if removing}
  {@const person = removing}
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="remove-entrant-title"
    class="dialog-veil fixed inset-0 z-50 flex items-center justify-center bg-brand/40 p-6"
  >
    <div class="dialog-card w-full max-w-[480px] border border-line bg-canvas p-5 shadow-pop">
      <h2 id="remove-entrant-title" class="break-words text-title font-semibold text-ink">
        {tr('competitions.entrant.deleteHeading', { name: person.name })}
      </h2>
      <p class="mt-2 text-ui leading-relaxed text-muted">
        {person.submissions > 0
          ? tr('competitions.entrant.deleteSubmissions', { count: person.submissions })
          : tr('competitions.entrant.deleteNoSubmissions')}
        {person.keyWithheld
          ? tr('competitions.entrant.deleteKeyElsewhere')
          : (person.otherCompetitions ?? 0) > 0
            ? tr('competitions.entrant.deleteKeyStays', { count: person.otherCompetitions ?? 0 })
            : tr('competitions.entrant.deleteKeyGone')}
        {tr('competitions.entrant.deleteFinal')}
      </p>
      {#if removeRefusal}
        <p class="mt-3 text-ui text-danger" role="alert">{removeRefusal}</p>
      {/if}
      <div class="mt-5 flex justify-end gap-2">
        <button type="button" class="btn-outline" disabled={busy} onclick={() => (removing = null)}>
          {tr('admin.cancel')}
        </button>
        <button type="button" class="btn-danger-solid" disabled={busy} onclick={() => void confirmRemove()}>
          {tr('competitions.entrant.delete')}
        </button>
      </div>
    </div>
  </div>
{/if}

{#if unpublishing}
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="unpublish-competition-title"
    class="dialog-veil fixed inset-0 z-50 flex items-center justify-center bg-brand/40 p-6"
  >
    <div class="dialog-card w-full max-w-[460px] border border-line bg-canvas p-5 shadow-pop">
      <h2 id="unpublish-competition-title" class="text-title font-semibold text-ink">
        {tr('admin.competitions.unpublishHeading', { name: c.title })}
      </h2>
      <p class="mt-2 text-ui leading-relaxed text-muted">{tr('admin.competitions.unpublishBody')}</p>
      {#if error}
        <p class="mt-3 text-ui text-danger" role="alert">{error}</p>
      {/if}
      <div class="mt-5 flex justify-end gap-2">
        <button type="button" class="btn-outline" disabled={busy} onclick={() => (unpublishing = false)}>
          {tr('admin.cancel')}
        </button>
        <button type="button" class="btn-primary" disabled={busy} onclick={() => void unpublish()}>
          {tr('admin.competitions.unpublish')}
        </button>
      </div>
    </div>
  </div>
{/if}

{#if finishing}
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="finish-competition-title"
    class="dialog-veil fixed inset-0 z-50 flex items-center justify-center bg-brand/40 p-6"
  >
    <div class="dialog-card w-full max-w-[460px] border border-line bg-canvas p-5 shadow-pop">
      <h2 id="finish-competition-title" class="text-title font-semibold text-ink">
        {tr('admin.competitions.finishHeading', { name: c.title })}
      </h2>
      <p class="mt-2 text-ui leading-relaxed text-muted">
        {c.privateRelease === 'auto'
          ? tr('admin.competitions.finishBodyAuto')
          : tr('admin.competitions.finishBodyManual')}
      </p>
      {#if error}
        <p class="mt-3 text-ui text-danger" role="alert">{error}</p>
      {/if}
      <div class="mt-5 flex justify-end gap-2">
        <button type="button" class="btn-outline" disabled={busy} onclick={() => (finishing = false)}>
          {tr('admin.cancel')}
        </button>
        <button type="button" class="btn-danger-solid" disabled={busy} onclick={() => void finish()}>
          {tr('admin.competitions.finishNow')}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  /*
   * The feed on a narrow screen: eight columns do not fit into 320 pixels in
   * any form, and column widths there mean eight stacks forty pixels each.
   * The threshold goes by the width of the feed itself, as in the
   * competitions list.
   */
  .comp-feed {
    container-type: inline-size;
  }

  .feed-label {
    display: none;
  }

  @container (max-width: 900px) {
    .feed-head {
      display: none;
    }

    .feed-row > span,
    .feed-row > div {
      width: auto;
      min-width: 0;
      text-align: left;
    }

    .feed-label {
      display: inline;
    }

    /* Stacked rows have no columns to line the texts up with. */
    .feed-detail {
      padding-left: 0;
      padding-right: 0;
    }

    /*
     * "SHIFT" goes first: it is the only leaderboard column read not for the
     * number but for the arrow — and it is also the only one whose absence
     * does not get in the way of understanding the table.
     */
    .feed-shift {
      display: none;
    }
  }
</style>
