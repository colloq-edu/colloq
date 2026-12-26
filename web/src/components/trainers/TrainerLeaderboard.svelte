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
        return {
          id: ch.id,
          ordinal: idx + 1,
          title: ch.title,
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

<div class="standings flex flex-col {projector ? 'px-8 py-6' : ''}">
  {#if board.rows.length === 0}
    <div class="border border-line bg-surface px-6 py-10 text-center text-ui text-muted">
      {tr('trainers.board.empty')}
    </div>
  {:else}
    {#if hasChaptersMode && !projector}
      <div class="view-options">
        <span class="text-micro font-black uppercase tracking-caps text-muted">
          {tr('trainers.board.viewLabel')}
        </span>
        <select
          aria-label={tr('trainers.board.viewLabel')}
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

    <!-- The scrolling region needs keyboard focus even when the projector has no buttons. -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="board-scroll border border-line bg-canvas" role="region" aria-label={tr('trainers.nav.leaderboard')} tabindex="0">
      <table class="w-full text-left">
        <thead>
          <tr class="bg-surface text-micro font-black uppercase tracking-caps text-muted">
            <th class="rank">{tr('trainers.board.place')}</th>
            <th class="participant">{tr('trainers.board.participant')}</th>
            <th class="points text-right">
              {tr('trainers.board.points')}
              <div class="font-mono text-micro font-normal text-muted">/{board.maxPoints}</div>
            </th>
            <th class="stat text-right">{tr('trainers.board.solved')}</th>
            <th class="stat text-right">{tr('trainers.board.time')}</th>
            <th class="stat text-right">{tr('trainers.board.attempts')}</th>
            {#if activeMode === 'chapters'}
              {#each chapterColumns as ch (ch.id)}
                <th class="chapter text-center" title={ch.title}>
                  {#if !projector}
                    <button
                      type="button"
                      class="chapter-name text-primary hover:underline"
                      onclick={() => (columnMode = ch.id)}
                    >
                      {ch.title}
                    </button>
                  {:else}
                    <div class="chapter-name text-ink">
                      {ch.title}
                    </div>
                  {/if}
                  <div class="font-mono text-micro font-normal text-muted">/{ch.maxPoints}</div>
                </th>
              {/each}
            {:else}
              {#each visibleItems as { item, idx } (item.itemId)}
                <th class="exercise text-center">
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
          </tr>
        </thead>
        <tbody>
          {#each board.rows as row (row.entrantId)}
            <tr class:mine={row.isMe}>
              <td class="rank font-mono text-title font-bold text-ink">{row.place}</td>
              <td class="participant">
                <div class="flex items-center gap-2">
                  <span class="name text-ui font-bold text-ink" title={row.name}>{row.name}</span>
                  {#if row.isMe}
                    <span class="bg-primary px-1.5 py-0.5 text-micro font-black uppercase tracking-caps text-white">
                      {tr('trainers.board.you')}
                    </span>
                  {/if}
                </div>
              </td>
              <td class="points text-right font-mono font-bold text-ink">
                {row.totalPoints}
              </td>
              <td class="text-right font-mono text-ui text-ink">
                {row.solvedCount}/{board.items.length}
              </td>
              <td class="text-right font-mono text-ui text-muted">
                {formatElapsed(row.effectiveTimeMs)}
              </td>
              <td class="text-right font-mono text-2xs text-muted">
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
                      <div class="progress mx-auto flex min-h-12 min-w-[72px] flex-col items-center justify-center bg-positive/10 px-2"
                        style:--solved={100 * sum.solved / ch.indices.length + '%'}>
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

<style>
  .standings { min-width: 0; overflow-wrap: normal; }
  .view-options {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 0.75rem;
    margin-bottom: 1rem;
    flex-wrap: wrap;
  }
  .view-options select { min-width: 0; max-width: min(100%, 30rem); padding-block: 0.5rem; }
  .board-scroll {
    overflow: auto;
    max-height: 85dvh;
    isolation: isolate;
    overscroll-behavior-x: contain;
  }
  table {
    border-collapse: separate;
    border-spacing: 0;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  th {
    position: sticky;
    top: 0;
    z-index: 2;
    background: rgb(var(--surface));
    border-bottom: 1px solid rgb(var(--line));
  }
  th, td { padding: 0.5rem 0.75rem; }
  td { background: rgb(var(--canvas)); }
  tbody tr + tr td { border-top: 1px solid rgb(var(--line)); }
  tbody tr:hover td { background: rgb(var(--surface)); }
  tbody tr.mine td { background: rgb(var(--raised)); }
  .mine .participant { box-shadow: inset 3px 0 rgb(var(--primary)); }
  .rank, .stat, .points { width: 1%; }
  .rank { text-align: center; }
  td.points { font-size: 1.125rem; color: rgb(var(--primary)); }
  .progress { position: relative; }
  .progress::after {
    content: '';
    position: absolute;
    inset: auto auto 0 0;
    height: 3px;
    width: var(--solved);
    background: rgb(var(--positive));
  }
  .participant {
    width: 1%;
    position: sticky;
    left: 0;
    z-index: 1;
    box-shadow: 1px 0 rgb(var(--line));
  }
  th.participant { z-index: 3; }
  .participant > div { width: clamp(11rem, 14vw, 20rem); }
  .name {
    min-width: 0;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .chapter {
    min-width: 7rem;
    max-width: 0;
    padding-inline: 0.375rem;
  }
  .chapter-name {
    display: -webkit-box;
    width: 100%;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    white-space: normal;
    overflow-wrap: anywhere;
    text-transform: none;
    letter-spacing: normal;
    font-size: 0.9375rem; font-weight: 700; line-height: 1.25rem;
  }
  .exercise { min-width: 3.5rem; }
  .exercise, td.text-center { padding-inline: 0.25rem; }
  @media (max-width: 767px) {
    .view-options { flex-direction: column; align-items: stretch; gap: 0.375rem; }
    th, td { padding-inline: 0.5rem; }
    .participant > div { width: min(30vw, 10rem); flex-direction: column; align-items: start; gap: 0.125rem; }
    td.points { font-size: 1rem; }
  }
</style>
