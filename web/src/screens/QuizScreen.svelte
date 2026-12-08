<!--
  The player's quiz: `/q` and `/q/<PIN>` (docs/architecture/quizzes.md · §7,
  Paper «22 · Квизы» S1–S7).

  Two halves. Without a seat it is the PIN-and-name form; with one it is the
  game, which is whatever view the server last sent this phone. A seat is the
  token the server gave on join, kept per run (lib/quiz-api.ts), so a reload, a
  locked phone or a dropped Wi-Fi comes back into the same game under the same
  name without a word — the only thing the player sees is a thin
  «Переподключаемся…» line over the last view, never an empty screen.

  A seat ends four ways: the host removed the player (a calm screen; the seat
  is kept, marked, and never resumed — its token goes with a later join to the
  same run, which the server refuses), the run is gone (a calm screen, with the
  PIN boxes one tap away), the run reached its final (the seat is marked, and
  a bare `/q` later is the PIN form, not the old podium), or the token stopped
  being one (the form comes back with the name already in it).

  A kept seat is resumed only after its PIN is looked up and still names its
  run, not finished: PINs are given out again once a run ends, and `/q/<PIN>`
  of a new game must not open last week's seat.
-->
<script lang="ts">
  // The quiz screens' utilities live in their own sheet, not in every room's (tailwind.config.js · quizSources).
  import '@/quizzes.css'
  import { tr } from '@shared/i18n'
  import type { QuizAnswer } from '@shared/quizzes'
  import type { QuizJoined, QuizRunEntry } from '@shared/quizzes-api'
  import { untrack } from 'svelte'
  import Board from '@/components/quizzes/player/Board.svelte'
  import Final from '@/components/quizzes/player/Final.svelte'
  import Lobby from '@/components/quizzes/player/Lobby.svelte'
  import Notice from '@/components/quizzes/player/Notice.svelte'
  import PinForm from '@/components/quizzes/player/PinForm.svelte'
  import Question from '@/components/quizzes/player/Question.svelte'
  import Reveal from '@/components/quizzes/player/Reveal.svelte'
  import TopStrip from '@/components/quizzes/player/TopStrip.svelte'
  import { firstScreenReady } from '@/lib/boot'
  import {
    forgetQuizSession,
    lastQuizPin,
    loadQuizSession,
    patchQuizSession,
    QuizApiError,
    quizEntry,
    quizMediaUrl,
    resumeVerdict,
    saveQuizSession,
    type QuizSession,
  } from '@/lib/quiz-api'
  import { EMPTY_MEMORY, QuizLive, serverClock } from '@/lib/quiz-live.svelte'
  import { quizPlayPath, type QuizRoute } from '@/lib/routes'
  import { keepAwake } from '@/lib/wakelock'

  interface Props {
    route: QuizRoute
    /** The same screen under another address, without a history entry. */
    onreplace: (next: string) => void
  }

  let { route, onreplace }: Props = $props()

  const routePin = untrack(() => (route.view === 'play' ? route.pin : null))

  /**
   * The seat this phone already holds for the PIN it came with — or, on a bare
   * `/q`, for the last PIN it joined. A PIN that differs from the last one is a
   * new game: its seat, if any, is found by the form once the PIN is looked up.
   * Removed, finished and old seats are not held (lib/quiz-api.ts · resumable).
   */
  function heldSeat(): QuizSession | null {
    const last = lastQuizPin()
    if (!last || (routePin !== null && routePin !== last.pin)) return null
    return loadQuizSession(last.runId)
  }

  const held = heldSeat()
  let session = $state.raw<QuizSession | null>(null)
  /** A held seat, waiting for its PIN's lookup to say it is still this game. */
  let verifying = $state(held !== null)
  /** The seat came from this phone's memory, not from a join a second ago. */
  let restored = $state(held !== null)
  let ended = $state<'kicked' | 'gone' | null>(null)
  let formPin = $state<string | null>(routePin)
  let formName = $state('')
  /** A new form for a new start: the PIN boxes do not keep a dead run's digits. */
  let formKey = $state(0)
  let live = $state.raw<QuizLive | null>(null)

  // The held seat goes back in once the PIN still names its run, unfinished.
  // A failed lookup (no network) resumes it: the socket will say if it is gone.
  $effect(() => {
    const seat = held
    if (!seat) return
    let current = true
    quizEntry(seat.pin).then(
      (entry) => settle(seat, { entry }),
      (cause: unknown) => settle(seat, { failure: cause instanceof QuizApiError ? cause.reason : 'failed' }),
    )
    function settle(seat: QuizSession, found: Parameters<typeof resumeVerdict>[1]): void {
      if (!current) return
      verifying = false
      if (resumeVerdict(seat, found) === 'resume') {
        session = seat
        return
      }
      // Finished, or another run under a PIN given out again: never this seat.
      patchQuizSession(seat.runId, { ended: true })
      restored = false
    }
    return () => {
      current = false
    }
  })

  // One socket per seat, and the address says which game this is: a reload
  // of `/q` after joining lands on `/q/<PIN>`, and the seat is found at once.
  $effect(() => {
    const seat = session
    if (!seat) return
    const next = untrack(
      () =>
        new QuizLive({
          runId: seat.runId,
          token: seat.token,
          memory: { ...EMPTY_MEMORY, prompts: seat.prompts ?? {} },
        }),
    )
    live = next
    /*
     * The address changes after this flush, not inside it. Written while
     * App's `{#await}` is still committing this screen (a reload straight into
     * the game), the new path makes Svelte run that block again, and the game
     * is built twice — its first socket closed before it opened. Seen in a
     * live check, not in the types.
     */
    const path = quizPlayPath(seat.pin)
    let current = true
    if (location.pathname !== path) {
      queueMicrotask(() => {
        if (current) onreplace(path)
      })
    }
    return () => {
      current = false
      next.dispose()
      live = null
    }
  })

  // The end of a seat, by what the socket was told.
  $effect(() => {
    const stopped = live?.stopped
    if (!stopped) return
    untrack(() => {
      const seat = session
      if (!seat) return
      session = null
      if (stopped === 'kicked') {
        // Kept and marked, not forgotten: a join to this run from this phone
        // carries the token as `previous`, and the server says «removed».
        patchQuizSession(seat.runId, { removed: true })
        ended = 'kicked'
        return
      }
      forgetQuizSession(seat.runId)
      if (stopped === 'forbidden') {
        // The token is no longer one (a restored server, a deleted player):
        // ask again, with the name already typed.
        formPin = seat.pin
        formName = seat.name
        formKey += 1
      } else {
        ended = 'gone'
      }
    })
  })

  // The prompts the phone has seen go into the stored seat, for the final's
  // history after a reload. Into storage only: a new `session` object would
  // read as a new seat to the effect above and reopen the socket.
  let savedPrompts: Record<number, string> | null = null
  $effect(() => {
    const prompts = live?.memory.prompts
    if (!prompts || prompts === savedPrompts || Object.keys(prompts).length === 0) return
    savedPrompts = prompts
    untrack(() => {
      if (session) patchQuizSession(session.runId, { prompts })
    })
  })

  const view = $derived(live?.view ?? null)

  // The final is the end of this seat: the podium stays on screen while the
  // tab lives, but a later `/q` is a new game, not this final again.
  let endedRun: string | null = null
  $effect(() => {
    if (view?.phase !== 'final') return
    untrack(() => {
      if (!session || session.runId === endedRun) return
      endedRun = session.runId
      patchQuizSession(session.runId, { ended: true })
    })
  })

  // The phone stays awake from the lobby to the final: a screen that locks
  // mid-question costs the answer, and a lock screen's socket dies quietly.
  const awake = $derived(session !== null && !ended && view?.phase !== 'final')
  $effect(() => {
    if (awake) return keepAwake(() => {})
  })
  const timed = $derived(view?.phase === 'reading' || view?.phase === 'open')
  const clock = serverClock({ serverNow: () => live?.serverNow() ?? Date.now() }, () => timed, 200)

  // The splash comes down once there is something true to show.
  $effect(() => {
    if ((!session && !verifying) || ended || view || live?.stopped) firstScreenReady()
  })

  function onentry(entry: QuizRunEntry, pin: string): boolean {
    // By the run the PIN names now, never by the PIN alone.
    const seat = loadQuizSession(entry.runId)
    if (!seat || seat.pin !== pin) return false
    if (resumeVerdict(seat, { entry }) === 'stale') {
      // Its run reached the final while the phone was away: the form says so.
      patchQuizSession(seat.runId, { ended: true })
      return false
    }
    restored = true
    session = seat
    return true
  }

  function onjoined(joined: QuizJoined, pin: string): void {
    const seat: QuizSession = { ...joined, pin, savedAt: Date.now(), prompts: {} }
    saveQuizSession(seat)
    restored = false
    session = seat
  }

  function answer(question: number, given: QuizAnswer): void {
    live?.submit(question, given)
  }

  /** A new game: the PIN form, empty, under a bare `/q`. */
  function again(): void {
    ended = null
    session = null
    restored = false
    formPin = null
    formName = ''
    formKey += 1
    onreplace('/q')
  }

  const name = $derived(live?.me?.name ?? session?.name ?? '')
  const total = $derived(live?.header?.total ?? 0)
  const mediaUrl = (file: string) => quizMediaUrl(live?.runId ?? '', file)
</script>

{#if ended}
  <Notice kind={ended} onagain={ended === 'gone' ? again : undefined} />
{:else if !session && !verifying}
  {#key formKey}
    <PinForm pin={formPin} fromQr={routePin !== null && formPin === routePin} name={formName} {onentry} {onjoined} />
  {/key}
{:else if !session || !live || !view}
  <main class="flex min-h-full items-center justify-center bg-canvas px-6">
    <p class="text-[17px] leading-6 text-muted" role="status">
      {live?.header && !live.connected ? tr('quiz.reconnecting') : restored ? tr('quiz.join.rejoining') : tr('quiz.connecting')}
    </p>
  </main>
{:else}
  <main class="mx-auto flex min-h-full w-full max-w-[520px] flex-col bg-canvas">
    {#if !live.connected}
      <p class="sticky top-0 z-20 bg-warning/15 px-5 py-1.5 text-[13px] font-bold leading-4 text-warning" role="status">
        {tr('quiz.reconnecting')}
      </p>
    {/if}

    {#if view.phase === 'lobby'}
      <Lobby
        title={live.header?.title ?? ''}
        pin={live.header?.pin ?? session.pin}
        {name}
        players={live.players}
      />
    {:else if view.phase === 'reading' || view.phase === 'open'}
      <TopStrip
        index={view.index}
        {total}
        {name}
        score={live.memory.score}
        window={view.phase === 'open' ? { opensAt: view.opensAt, closesAt: view.closesAt } : null}
        now={clock.now}
      />
      {#key view.index}
        <Question
          question={view.question}
          index={view.index}
          phase={view.phase}
          opensAt={view.opensAt}
          answered={view.phase === 'open' ? view.answered : 0}
          players={view.phase === 'open' ? view.players : live.players}
          answer={live.answer}
          now={clock.now}
          {mediaUrl}
          onanswer={(given) => answer(view.index, given)}
        />
      {/key}
      <div class="h-10 shrink-0"></div>
    {:else if view.phase === 'reveal'}
      <Reveal {view} {total} streakBefore={live.memory.streakBefore} />
    {:else if view.phase === 'board'}
      <TopStrip index={view.index} {total} {name} score={live.memory.score} window={null} now={clock.now} />
      <Board {view} {total} playerId={live.me?.playerId ?? session.playerId} />
    {:else if view.phase === 'final'}
      <Final {view} title={live.header?.title ?? ''} prompts={live.memory.prompts} onagain={again} />
    {/if}
  </main>
{/if}
