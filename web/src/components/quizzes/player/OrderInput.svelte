<!--
  S7 · putting items in order: drag a row by its handle, or tap a row and move
  it with the arrows that take the handle's place.

  Two ways because one hand on a phone is not always a steady hand: a drag in
  a hall where the phone is held over a notebook misses, and a tap and two
  arrow presses never do. The arrow buttons are full-height squares, as large
  as the rest of the phone's targets; the keyboard's ↑ and ↓ move a focused row.

  The drag listens on the window, not on the handle: a row the list reorders
  under the finger is moved in the DOM, and a pointer capture held by a node
  that moved is a capture the browser may silently drop.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import type { QuizOption } from '@shared/quizzes'
  import QuizText from '../QuizText.svelte'
  import { moveItem } from './answer'

  interface Props {
    options: QuizOption[]
    /** The ids in the player's current order. */
    order: string[]
    onchange: (order: string[]) => void
    disabled?: boolean
  }

  let { options, order, onchange, disabled = false }: Props = $props()

  const byId = $derived(new Map(options.map((option) => [option.id, option])))
  let picked = $state<string | null>(null)
  let list: HTMLOListElement | undefined = $state()
  let drag = $state<{ id: string; origin: number; offset: number } | null>(null)

  const GAP = 8

  function move(id: string, by: number): void {
    const from = order.indexOf(id)
    if (from < 0) return
    onchange(moveItem(order, from, from + by))
  }

  function onRowKey(event: KeyboardEvent, id: string): void {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    move(id, event.key === 'ArrowUp' ? -1 : 1)
  }

  function startDrag(event: PointerEvent, id: string): void {
    if (disabled || (event.pointerType === 'mouse' && event.button !== 0)) return
    event.preventDefault()
    picked = null
    drag = { id, origin: event.clientY, offset: 0 }
    // The order as this drag has made it, kept here rather than read back from
    // the prop between two pointer events.
    let current = order
    const onMove = (moved: PointerEvent) => {
      if (!drag || moved.pointerId !== event.pointerId || !list) return
      const rows = [...list.children] as HTMLElement[]
      let at = current.indexOf(drag.id)
      let origin = drag.origin
      let dy = moved.clientY - origin
      // Past half of a neighbour's height, the row takes its place; the origin
      // moves by that neighbour so the row stays under the finger.
      while (dy > 0 && at < rows.length - 1) {
        const next = rows[at + 1].getBoundingClientRect().height + GAP
        if (dy < next / 2) break
        current = moveItem(current, at, at + 1)
        onchange(current)
        origin += next
        at += 1
        dy = moved.clientY - origin
      }
      while (dy < 0 && at > 0) {
        const prev = rows[at - 1].getBoundingClientRect().height + GAP
        if (-dy < prev / 2) break
        current = moveItem(current, at, at - 1)
        onchange(current)
        origin -= prev
        at -= 1
        dy = moved.clientY - origin
      }
      drag = { id: drag.id, origin, offset: dy }
    }
    const onEnd = (ended: PointerEvent) => {
      if (ended.pointerId !== event.pointerId) return
      drag = null
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
  }
</script>

<ol class="flex flex-col gap-2" bind:this={list}>
  {#each order as id, i (id)}
    {@const option = byId.get(id)}
    {@const lifted = drag?.id === id}
    {@const chosen = picked === id}
    {#if option}
      <li
        class="relative flex min-h-[60px] items-stretch bg-canvas
          {lifted || chosen ? 'z-10 border-2 border-primary shadow-[4px_4px_0_rgb(var(--accent))]' : 'border border-line'}"
        style:transform={lifted && drag ? `translateY(${drag.offset}px)` : undefined}
      >
        <button
          type="button"
          class="flex min-w-0 grow items-center text-left"
          aria-pressed={chosen}
          {disabled}
          onclick={() => (picked = chosen ? null : id)}
          onkeydown={(event) => onRowKey(event, id)}
        >
          <span class="w-11 shrink-0 text-center font-mono text-[22px] font-bold leading-[22px] text-primary">{i + 1}</span>
          <span class="min-w-0 py-2 pr-2 text-[18px] font-bold leading-[22px] text-ink [overflow-wrap:anywhere]">
            <QuizText text={option.text} />
          </span>
        </button>
        {#if chosen}
          <button
            type="button"
            class="flex w-14 shrink-0 items-center justify-center border-l border-line text-[22px] text-ink disabled:text-faint"
            aria-label={tr('quiz.answer.moveUp', { text: option.text })}
            disabled={disabled || i === 0}
            onclick={() => move(id, -1)}>↑</button
          >
          <button
            type="button"
            class="flex w-14 shrink-0 items-center justify-center border-l border-line text-[22px] text-ink disabled:text-faint"
            aria-label={tr('quiz.answer.moveDown', { text: option.text })}
            disabled={disabled || i === order.length - 1}
            onclick={() => move(id, 1)}>↓</button
          >
        {:else}
          <span
            class="flex w-14 shrink-0 cursor-grab touch-none select-none items-center justify-center active:cursor-grabbing"
            role="button"
            tabindex="-1"
            aria-label={tr('quiz.answer.drag', { text: option.text })}
            onpointerdown={(event) => startDrag(event, id)}
          >
            <svg class="size-4 text-faint" viewBox="0 0 16 16" aria-hidden="true">
              <g fill="currentColor">
                <rect x="3" y="3" width="3" height="3" /><rect x="10" y="3" width="3" height="3" />
                <rect x="3" y="7" width="3" height="3" /><rect x="10" y="7" width="3" height="3" />
                <rect x="3" y="11" width="3" height="3" /><rect x="10" y="11" width="3" height="3" />
              </g>
            </svg>
          </span>
        {/if}
      </li>
    {/if}
  {/each}
</ol>
