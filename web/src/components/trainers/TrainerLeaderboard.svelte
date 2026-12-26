<script lang="ts">
  import { tr } from '@shared/i18n'
  import type { EntrantTrainerBoard } from '@shared/trainers-entrant'

  type EntrantTrainerBoardRow = EntrantTrainerBoard['rows'][number]

  interface Props {
    board: EntrantTrainerBoard
    projector?: boolean
    onselectitem?: (index: number) => void
  }

  const { board, projector = false, onselectitem }: Props = $props()

  // For large packs (`NumPy 100`, `Pandas 100`) with > 16 items and multiple chapters,
  // default to per-chapter summary columns so the leaderboard never becomes a 100-column scroll wall,
  // while letting participants drill into any specific chapter's tasks!
  const hasChaptersMode = $derived(
    board.items.length > 16 && board.trainer.chapters.length > 1,
  )

  let columnMode = $state<string>('auto')

  const activeMode = $derived.by(() => {
    if (columnMode === 'auto') {
      return hasChaptersMode ? 'chapters' : 'all'
    }
    if (
      columnMode !== 'chapters' &&
      columnMode !== 'all' &&
      !board.trainer.chapters.some((c) => c.id === columnMode)
    ) {
      return hasChaptersMode ? 'chapters' : 'all'
    }
    return columnMode
  })

  const chapterColumns = $derived.by(() => {
    return board.trainer.chapters
      .map((ch, idx) => {
        const indices: number[] = []
        let maxPoints = 0
        board.items.forEach((it, itemIdx) => {
          if (it.chapterId === ch.id) {
            indices.push(itemIdx)
            maxPoints += it.points
          }
        })
        const shortLabel = ch.title.length > 16 ? `${ch.title.slice(0, 15)}…` : ch.title
        return {
          id: ch.id,
          ordinal: idx + 1,
          title: ch.title,
          shortLabel,
          indices,
          maxPoints,
        }
      })
      .filter((c) => c.indices.length > 0)
  })

  const visibleItems = $derived.by(() => {
    if (activeMode === 'chapters') return []
    if (activeMode === 'all') {
      return projector && board.items.length > 24
        ? []
        : board.items.map((item, idx) => ({ item, idx }))
    }
    return board.items
      .map((item, idx) => ({ item, idx }))
      .filter((entry) => entry.item.chapterId === activeMode)
  })

  function summarizeChapterForRow(
    row: EntrantTrainerBoardRow,
    indices: number[],
  ): { earned: number; solved: number; pending: boolean } {
    let earned = 0
    let solved = 0
    let pending = false
    for (const i of indices) {
      const cell = row.cells[i]
      if (!cell) continue
      earned += cell.earnedPoints
      if (cell.solved) solved++
      if (cell.pending) pending = true
    }
    return { earned, solved, pending }
  }

  function formatElapsed(ms: number): string {
    if (!ms || ms <= 0) return '—'
    const totalSec = Math.floor(ms / 1000)
    const min = Math.floor(totalSec / 60)
    const sec = totalSec % 60
    const pad = (n: number) => (n < 10 ? `0${n}` : String(n))
    if (min >= 60) {
      const hr = Math.floor(min / 60)
      return `${hr}:${pad(min % 60)}:${pad(sec)}`
    }
    return `${pad(min)}:${pad(sec)}`
  }
</script>

<div class="flex flex-col {projector ? 'px-8 py-6' : ''}">
  {#if board.rows.length === 0}
    <div class="border border-line bg-surface px-6 py-10 text-center text-ui text-muted">
      {tr('trainers.board.empty')}
    </div>
  {:else}
    {#if hasChaptersMode && !projector}
      <div class="mb-3 flex flex-wrap items-center justify-between gap-3 border border-line bg-surface px-3.5 py-2">
        <span class="text-micro font-black uppercase tracking-caps text-muted">
          {tr('trainers.board.viewLabel')}
        </span>
        <select
          class="min-h-11 max-w-full border border-line bg-canvas px-2.5 text-2xs font-bold text-ink focus:border-primary focus:outline-none"
          value={activeMode}
          onchange={(e) => (columnMode = (e.currentTarget as HTMLSelectElement).value)}
        >
          <option value="chapters">
            {tr('trainers.board.allChaptersOption', { count: chapterColumns.length })}
          </option>
          {#each chapterColumns as ch (ch.id)}
            <option value={ch.id}>
              {tr('trainers.board.chapterTasksOption', { title: ch.title })}
            </option>
          {/each}
          <option value="all">
            {tr('trainers.board.allTasksOption', { count: board.items.length })}
          </option>
        </select>
      </div>
    {/if}

    <div class="overflow-x-auto border border-line bg-canvas">
      <table class="w-full border-collapse text-left">
        <thead>
          <tr class="border-b border-ink bg-surface text-micro font-black uppercase tracking-caps text-muted">
            <th class="w-16 px-4 py-3">{tr('trainers.board.place')}</th>
            <th class="min-w-[200px] px-4 py-3">{tr('trainers.board.participant')}</th>
            <th class="w-24 px-3 py-3 text-right">{tr('trainers.board.solved')}</th>
            <th class="w-24 px-3 py-3 text-right">{tr('trainers.board.time')}</th>
            <th class="w-28 px-3 py-3 text-right">{tr('trainers.board.attempts')}</th>
            {#if activeMode === 'chapters'}
              {#each chapterColumns as ch (ch.id)}
                <th class="min-w-[96px] px-2 py-2 text-center" title={ch.title}>
                  {#if !projector}
                    <button
                      type="button"
                      class="truncate font-mono text-2xs font-bold text-primary hover:underline"
                      onclick={() => (columnMode = ch.id)}
                    >
                      {ch.shortLabel}
                    </button>
                  {:else}
                    <div class="truncate font-mono text-2xs font-bold text-ink">
                      {ch.shortLabel}
                    </div>
                  {/if}
                  <div class="font-mono text-micro font-normal text-muted">/{ch.maxPoints}</div>
                </th>
              {/each}
            {:else}
              {#each visibleItems as { item, idx } (item.itemId)}
                <th class="w-14 px-1.5 py-2 text-center">
                  {#if onselectitem && !projector}
                    <button
                      type="button"
                      class="font-mono text-2xs font-bold text-primary hover:underline"
                      onclick={() => onselectitem(idx)}
                    >
                      {item.ordinalLabel}
                    </button>
                  {:else}
                    <div class="font-mono text-2xs font-bold text-ink">{item.ordinalLabel}</div>
                  {/if}
                  <div class="font-mono text-micro font-normal text-muted">/{item.points}</div>
                </th>
              {/each}
            {/if}
            <th class="w-28 px-4 py-3 text-right">{tr('trainers.board.points')}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          {#each board.rows as row (row.entrantId)}
            <tr class={row.isMe ? 'bg-[#DDF3FB]/45' : 'hover:bg-surface/60'}>
              <td class="px-4 py-3 font-mono text-title font-bold text-ink">{row.place}</td>
              <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                  <span class="text-ui font-bold text-ink">{row.name}</span>
                  {#if row.isMe}
                    <span class="bg-primary px-1.5 py-0.5 text-micro font-black uppercase tracking-caps text-white">
                      {tr('trainers.board.you')}
                    </span>
                  {/if}
                </div>
              </td>
              <td class="px-3 py-3 text-right font-mono text-ui text-ink">
                {row.solvedCount}/{board.items.length}
              </td>
              <td class="px-3 py-3 text-right font-mono text-ui text-muted">
                {formatElapsed(row.effectiveTimeMs)}
              </td>
              <td class="whitespace-nowrap px-3 py-3 text-right font-mono text-2xs text-muted">
                {tr('trainers.board.errRunsCell', {
                  err: row.wrongSubmits,
                  runs: row.runsUsed,
                })}
              </td>

              {#if activeMode === 'chapters'}
                {#each chapterColumns as ch (ch.id)}
                  {@const sum = summarizeChapterForRow(row, ch.indices)}
                  <td class="px-1.5 py-2 text-center">
                    {#if sum.pending}
                      <div class="mx-auto flex min-h-12 min-w-[72px] items-center justify-center border border-accent bg-[#DDF3FB] px-2 font-mono text-2xs font-bold text-accent-text">
                        •••
                      </div>
                    {:else if sum.earned > 0 || sum.solved > 0}
                      <div class="mx-auto flex min-h-12 min-w-[72px] flex-col items-center justify-center bg-positive/10 px-2">
                        <span class="font-mono text-2xs font-bold text-positive">{sum.earned}</span>
                        <span class="font-mono text-micro leading-none text-muted">
                          {sum.solved}/{ch.indices.length}
                        </span>
                      </div>
                    {:else}
                      <div class="mx-auto flex min-h-12 min-w-[72px] items-center justify-center font-mono text-2xs text-muted">
                        —
                      </div>
                    {/if}
                  </td>
                {/each}
              {:else}
                {#each visibleItems as { idx } (board.items[idx]?.itemId)}
                  {@const cell = row.cells[idx]}
                  <td class="px-1 py-2 text-center">
                    {#if cell?.pending}
                      <div class="mx-auto flex min-h-12 w-12 items-center justify-center border border-accent bg-[#DDF3FB] font-mono text-2xs font-bold text-accent-text">
                        •••
                      </div>
                    {:else if cell && (cell.solved || cell.earnedPoints > 0)}
                      <div class="mx-auto flex min-h-12 w-12 flex-col items-center justify-center bg-positive/10">
                        <span class="font-mono text-2xs font-bold text-positive">{cell.earnedPoints}</span>
                        {#if cell.wrongSubmits > 0 || cell.extraRunsUsed > 0 || cell.hintOpened}
                          <span class="font-mono text-micro leading-none text-muted">
                            {cell.wrongSubmits > 0
                              ? `−${cell.wrongSubmits}`
                              : cell.hintOpened
                                ? tr('trainers.board.hintShort')
                                : tr('trainers.board.extraRunsShort', { count: cell.extraRunsUsed })}
                          </span>
                        {/if}
                      </div>
                    {:else if cell && cell.wrongSubmits > 0}
                      <div class="mx-auto flex min-h-12 w-12 items-center justify-center bg-danger/10 font-mono text-2xs font-bold text-danger">
                        −{cell.wrongSubmits}
                      </div>
                    {:else}
                      <div class="mx-auto flex min-h-12 w-12 items-center justify-center font-mono text-2xs text-muted">
                        —
                      </div>
                    {/if}
                  </td>
                {/each}
              {/if}

              <td class="whitespace-nowrap px-4 py-3 text-right font-mono text-title font-bold text-ink">
                {row.totalPoints}
                <span class="text-micro font-normal text-muted">/ {board.maxPoints}</span>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="mt-3 text-2xs text-muted">
      {tr('trainers.rules.tieBreak')}
    </p>
  {/if}
</div>
