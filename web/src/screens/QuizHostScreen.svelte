<!--
  The quiz on the projector: `/q/host/<runId>` (docs/architecture/quizzes.md
  §7, Paper «22 · Квизы» P1–P5). Opened by the teacher from the panel, on the
  laptop plugged into the projector, with the staff cookie.

  Night colours whatever the laptop's theme, borrowed for the screen's life as
  the contests' board does (lib/theme.svelte.ts · borrowTheme): a white wall
  in a dark hall is what everyone looks at for half an hour. Every screen is
  laid out at the mockups' 1600×900 and scaled to the window
  (components/quizzes/host/Stage.svelte), so the sizes the back row reads are
  the sizes that were designed.

  Driven from the keyboard — Space, → or a clicker's PageDown for «next»,
  Enter to close an open question, F for full screen — and from a control
  strip at the bottom that does the same with a mouse. The screen is kept
  awake while it is open: a screensaver over the question is the whole hall
  waiting.
-->
<script lang="ts">
  // The quiz screens' utilities live in their own sheet, not in every room's (tailwind.config.js · quizSources).
  import '@/quizzes.css'
  import { tr } from '@shared/i18n'
  import type { QuizClientFrame } from '@shared/quiz-protocol'
  import { untrack } from 'svelte'
  import Board from '@/components/quizzes/host/Board.svelte'
  import Confirm from '@/components/quizzes/host/Confirm.svelte'
  import Controls, { type ControlAction } from '@/components/quizzes/host/Controls.svelte'
  import Final from '@/components/quizzes/host/Final.svelte'
  import Lobby from '@/components/quizzes/host/Lobby.svelte'
  import Question from '@/components/quizzes/host/Question.svelte'
  import Reveal from '@/components/quizzes/host/Reveal.svelte'
  import Stage from '@/components/quizzes/host/Stage.svelte'
  import { forwardFrame, hostKeyAction } from '@/components/quizzes/host/host'
  import { firstScreenReady } from '@/lib/boot'
  import { fullscreenNow, fullscreenPossible, goFullscreen, leaveFullscreen } from '@/lib/fullscreen'
  import { quizMediaUrl } from '@/lib/quiz-api'
  import { QuizLive, serverClock } from '@/lib/quiz-live.svelte'
  import type { QuizRoute } from '@/lib/routes'
  import { borrowTheme } from '@/lib/theme.svelte'
  import { keepAwake } from '@/lib/wakelock'

  interface Props {
    route: QuizRoute
    /** Unused here; the player's screen takes the same props. */
    onreplace?: (next: string) => void
  }

  let { route }: Props = $props()

  const runId = untrack(() => (route.view === 'host' ? route.runId : ''))

  // Untracked: borrowTheme reads the theme to give it back later and writes
  // the borrowed one (ProjectorView learned this the hard way).
  $effect(() => untrack(() => borrowTheme('dark')))

  const live = new QuizLive({ runId, token: null })
  $effect(() => () => live.dispose())

  $effect(() => keepAwake(() => {}))

  const view = $derived(live.view)
  const header = $derived(live.header)
  const phase = $derived(view?.phase ?? null)
  const timed = $derived(phase === 'reading' || phase === 'open')
  const clock = serverClock(live, () => timed, 100)

  let asking = $state<{ kind: 'kick'; id: string; name: string } | { kind: 'end' } | null>(null)
  const canFullscreen = typeof document !== 'undefined' && fullscreenPossible()

  $effect(() => {
    if (view || live.stopped) firstScreenReady()
  })

  function send(frame: QuizClientFrame): void {
    live.send(frame)
  }

  function toggleFullscreen(): void {
    if (fullscreenNow()) void leaveFullscreen()
    else void goFullscreen(document.documentElement)
  }

  function act(action: ControlAction): void {
    switch (action) {
      case 'next': {
        // Stamped with what the host sees (host.ts · forwardFrame).
        const frame = forwardFrame(view)
        if (frame) send(frame)
        return
      }
      case 'close':
        send({ t: 'close' })
        return
      case 'fullscreen':
        toggleFullscreen()
        return
      case 'lock':
        send({ t: 'lock', on: true })
        return
      case 'unlock':
        send({ t: 'lock', on: false })
        return
      case 'end':
        asking = { kind: 'end' }
        return
    }
  }

  function onkeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null
    if (target?.closest('input, textarea, [contenteditable="true"]')) return
    const action = hostKeyAction(event, phase, asking !== null)
    if (!action) return
    // Ours, not the focused button's: Space on a focused control would click it too.
    event.preventDefault()
    if (event.repeat) return
    act(action)
  }

  function confirm(): void {
    const question = asking
    asking = null
    if (question?.kind === 'kick') send({ t: 'kick', player: question.id })
    else if (question?.kind === 'end') send({ t: 'end' })
  }

  const mediaUrl = (file: string) => quizMediaUrl(runId, file)
  const resultsHref = $derived(header ? `/admin/quizzes/${encodeURIComponent(header.quizId)}/runs/${encodeURIComponent(runId)}` : '/admin/quizzes')
</script>

<svelte:window {onkeydown} />

<Stage>
  {#snippet children({ height })}
    {#snippet controls()}
      {#if phase}
        <Controls
          {phase}
          index={view && 'index' in view ? view.index : null}
          total={header?.total ?? 0}
          locked={header?.locked ?? false}
          board={header?.board ?? 'every'}
          {canFullscreen}
          onaction={act}
        />
      {/if}
    {/snippet}

    {#if live.stopped === 'forbidden' || live.stopped === 'gone' || live.stopped === 'kicked'}
      <div class="flex h-full flex-col items-center justify-center gap-8 px-16 text-center">
        <p class="text-[44px] font-black leading-[52px] tracking-[-0.02em] text-ink">
          {live.stopped === 'gone' ? tr('quiz.host.gone') : tr('quiz.host.forbidden')}
        </p>
        <a
          href={live.stopped === 'gone' ? '/admin/quizzes' : '/admin'}
          class="border border-brand-2/60 px-8 py-4 text-[18px] font-black uppercase tracking-label text-ink"
        >
          {live.stopped === 'gone' ? tr('quiz.host.toQuizzes') : tr('quiz.host.signIn')}
        </a>
      </div>
    {:else if !view || !header}
      <div class="flex h-full items-center justify-center">
        <p class="text-[28px] text-muted" role="status">{tr('quiz.connecting')}</p>
      </div>
    {:else if view.phase === 'lobby'}
      <Lobby
        title={header.title}
        total={header.total}
        joinUrl={header.joinUrl}
        pin={header.pin}
        locked={header.locked}
        players={view.players}
        names={view.names}
        {height}
        onkick={(player) => (asking = { kind: 'kick', id: player.id, name: player.name })}
        {controls}
      />
    {:else if view.phase === 'reading' || view.phase === 'open'}
      <Question
        phase={view.phase}
        index={view.index}
        question={view.question}
        opensAt={view.opensAt}
        closesAt={view.phase === 'open' ? view.closesAt : null}
        answered={view.phase === 'open' ? view.answered : 0}
        players={view.phase === 'open' ? view.players : live.players}
        total={header.total}
        title={header.title}
        joinUrl={header.joinUrl}
        pin={header.pin}
        now={clock.now}
        {mediaUrl}
        {controls}
      />
    {:else if view.phase === 'reveal'}
      <Reveal
        index={view.index}
        question={view.question}
        quizKey={view.key}
        distribution={view.distribution}
        explanation={view.explanation}
        total={header.total}
        title={header.title}
        joinUrl={header.joinUrl}
        pin={header.pin}
        {controls}
      />
    {:else if view.phase === 'board'}
      <Board
        index={view.index}
        rows={view.rows}
        total={header.total}
        title={header.title}
        joinUrl={header.joinUrl}
        pin={header.pin}
        fastest={view.fastest}
        {controls}
      />
    {:else if view.phase === 'final'}
      <Final
        rows={view.rows}
        facts={view.facts}
        total={header.total}
        title={header.title}
        {resultsHref}
        {controls}
      />
    {/if}

    {#if view && !live.connected && !live.stopped}
      <p class="absolute right-16 top-4 text-[15px] font-bold leading-[18px] text-warning" role="status">{tr('quiz.reconnecting')}</p>
    {/if}

    {#if asking}
      <Confirm
        title={asking.kind === 'kick' ? tr('quiz.host.kickAsk', { name: asking.name }) : tr('quiz.host.endAsk')}
        note={asking.kind === 'kick' ? tr('quiz.host.kickNote') : tr('quiz.host.endNote')}
        confirm={asking.kind === 'kick' ? tr('quiz.host.kick') : tr('quiz.host.end')}
        onconfirm={confirm}
        oncancel={() => (asking = null)}
      />
    {/if}
  {/snippet}
</Stage>
