<!--
  The projector's controls, at the right of its bottom line: the next step as
  the mockups draw it (a key in its box and what it does — «ПРОБЕЛ начать
  квиз»), and the rest quieter beside it. Every action is a button as well as a
  key: a teacher at a lectern with a mouse and none of the shortcuts in mind
  must be able to drive the whole game.

  A button gives its focus back after the click: Space is the «next» key, and a
  focused «закрыть вход» would otherwise take the next Space for itself.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import type { QuizPhase } from '@shared/quiz-protocol'
  import { afterReveal } from './host'

  export type ControlAction = 'next' | 'close' | 'fullscreen' | 'lock' | 'unlock' | 'end'

  interface Props {
    phase: QuizPhase
    /** 0-based question; null in the lobby and the final. */
    index: number | null
    total: number
    locked: boolean
    /** The quiz's setting (QuizRunHeader.board): a board after every question, or only at the end. */
    board: 'every' | 'end'
    canFullscreen: boolean
    onaction: (action: ControlAction) => void
  }

  let { phase, index, total, locked, board, canFullscreen, onaction }: Props = $props()

  const primary = $derived.by((): { key: string; label: string; action: ControlAction } | null => {
    const space = tr('quiz.host.keySpace')
    switch (phase) {
      case 'lobby':
        return { key: space, label: tr('quiz.host.start'), action: 'next' }
      case 'reading':
        return { key: space, label: tr('quiz.host.showOptions'), action: 'next' }
      case 'open':
        return { key: tr('quiz.host.keyEnter'), label: tr('quiz.host.close'), action: 'close' }
      case 'reveal':
        return {
          key: space,
          label:
            index === null || afterReveal(index, total, board) === 'board'
              ? tr('quiz.host.toBoard')
              : tr('quiz.host.nextQuestion', { n: index + 2 }),
          action: 'next',
        }
      case 'board':
        return {
          key: space,
          label: index !== null && index + 1 < total ? tr('quiz.host.toQuestion', { n: index + 2 }) : tr('quiz.host.toFinal'),
          action: 'next',
        }
      case 'final':
        return null
    }
  })

  function act(event: MouseEvent, action: ControlAction): void {
    ;(event.currentTarget as HTMLElement).blur()
    onaction(action)
  }
</script>

<nav class="flex shrink-0 items-center gap-6" aria-label={tr('quiz.host.controls')}>
  {#if phase === 'lobby'}
    <button type="button" class="text-[15px] leading-[18px] text-faint transition-colors duration-quick hover:text-ink" onclick={(e) => act(e, locked ? 'unlock' : 'lock')}>
      {locked ? tr('quiz.host.unlock') : tr('quiz.host.lock')}
    </button>
  {/if}
  {#if canFullscreen}
    <button type="button" class="flex items-center gap-2 text-[15px] leading-[18px] text-faint transition-colors duration-quick hover:text-ink" onclick={(e) => act(e, 'fullscreen')}>
      <span class="border border-brand-2/40 px-[6px] py-[2px] font-mono text-[13px] font-bold leading-4">{tr('quiz.host.keyF')}</span>
      {tr('quiz.host.fullscreen')}
    </button>
  {/if}
  {#if phase !== 'final'}
    <button type="button" class="text-[15px] leading-[18px] text-faint transition-colors duration-quick hover:text-danger" onclick={(e) => act(e, 'end')}>
      {tr('quiz.host.end')}
    </button>
  {/if}
  {#if primary}
    {@const step = primary}
    <button type="button" class="group flex items-center gap-[10px]" onclick={(e) => act(e, step.action)}>
      <span class="border border-brand-2/60 px-[9px] py-1 font-mono text-[14px] font-bold uppercase leading-[18px] text-ink transition-colors duration-quick group-hover:border-accent">
        {step.key}
      </span>
      <span class="text-[15px] leading-[18px] text-muted transition-colors duration-quick group-hover:text-ink">{step.label}</span>
    </button>
  {/if}
</nav>
