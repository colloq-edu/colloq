<script lang="ts">
  /**
   * An option's letter, A–F, in its square: the one way options are told
   * apart — by letter, never by a coloured shape (docs/architecture/quizzes.md
   * §0). Colour comes only with the outcome: green right, red wrong.
   */
  import { cn } from '@/lib/utils'

  export type LetterState = 'idle' | 'picked' | 'correct' | 'wrong' | 'muted'

  interface Props {
    letter: string
    state?: LetterState
    /** sm — the editor's rows; md — the phone; lg — the projector. */
    size?: 'sm' | 'md' | 'lg'
    class?: string
  }

  let { letter, state = 'idle', size = 'md', class: className = '' }: Props = $props()
</script>

<span
  aria-hidden="true"
  class={cn(
    'flex shrink-0 select-none items-center justify-center self-stretch font-mono font-bold',
    size === 'sm' && 'w-9 text-[14px]',
    size === 'md' && 'w-12 text-[18px]',
    size === 'lg' && 'w-[72px] text-[28px]',
    state === 'idle' && 'bg-raised text-ink',
    state === 'picked' && 'bg-primary text-primary-ink',
    state === 'correct' && 'bg-positive text-white',
    state === 'wrong' && 'bg-danger text-white',
    state === 'muted' && 'bg-raised/60 text-faint',
    className,
  )}>{letter}</span
>
