<script lang="ts">
  import { tr } from '@shared/i18n'
  import { trainerPhase, type TrainerPhase } from '@shared/trainers'
  import type { EntrantTrainerRow } from '@shared/trainers-entrant'
  import Badge from '@/components/competitions/Badge.svelte'
  import { trainerRoutePath } from '@/lib/routes'

  interface Props {
    rows: EntrantTrainerRow[]
    now: number
    onopen: (path: string) => void
  }

  const { rows, now, onopen }: Props = $props()

  const RANK: Record<TrainerPhase, number> = { open: 0, soon: 1, over: 2, draft: 3 }

  const ordered = $derived(
    [...rows].sort((a, b) => {
      const pa = trainerPhase(a.trainer, now)
      const pb = trainerPhase(b.trainer, now)
      if (pa !== pb) return RANK[pa] - RANK[pb]
      return b.trainer.updatedAt - a.trainer.updatedAt
    }),
  )

  function badgeOf(
    row: EntrantTrainerRow,
    phase: TrainerPhase,
  ): {
    word: string
    tone: 'accent' | 'neutral'
    form: 'strong' | 'filled'
  } {
    if (phase === 'open') {
      return row.trainer.preset === 'check'
        ? { word: tr('trainers.preset.checkLive'), tone: 'accent', form: 'strong' }
        : { word: tr('trainers.preset.trainer'), tone: 'accent', form: 'filled' }
    }
    if (phase === 'soon') return { word: tr('trainers.phase.soon'), tone: 'accent', form: 'filled' }
    return { word: tr('trainers.phase.over'), tone: 'neutral', form: 'filled' }
  }

  function metaOf(row: EntrantTrainerRow): string {
    const parts: string[] = []
    if (row.trainer.scoring.durationMinutes !== null) {
      parts.push(tr('trainers.unit.minShort', { min: row.trainer.scoring.durationMinutes }))
    }
    parts.push(
      tr('trainers.itemsAndPoints', {
        items: tr('trainers.itemsCount', { count: row.items }),
        points: row.maxPoints,
      }),
    )
    parts.push(tr('trainers.header.entrants', { count: row.entrants }))
    return parts.join(' · ')
  }

  function standingOf(row: EntrantTrainerRow): string {
    if (!row.mine?.joined) return tr('trainers.hub.notStarted')
    const base = tr('trainers.header.pointsOf', {
      earned: row.mine.totalPoints,
      max: row.maxPoints,
    })
    return row.mine.place !== null
      ? tr('trainers.hub.place', { points: base, place: row.mine.place })
      : base
  }

  function go(event: MouseEvent, path: string): void {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return
    }
    event.preventDefault()
    onopen(path)
  }
</script>

{#if ordered.length > 0}
  <section class="flex flex-col" aria-labelledby="trainers-list-title">
    <h2
      id="trainers-list-title"
      class="flex items-baseline gap-2.5 border-b-2 border-ink pb-2.5 text-micro font-black uppercase leading-5 tracking-section text-ink"
    >
      {tr('trainers.hub.section')}
      <span class="font-mono text-2xs font-normal tracking-normal text-muted">
        {ordered.length}
      </span>
    </h2>
    {#each ordered as row (row.trainer.id)}
      {@const phase = trainerPhase(row.trainer, now)}
      {@const badge = badgeOf(row, phase)}
      {@const path = trainerRoutePath({ slug: row.trainer.slug, view: 'tasks', ordinal: null })}
      <article
        class="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-line py-5"
        data-trainer={row.trainer.slug}
      >
        <div class="flex min-w-0 flex-[1_1_320px] flex-col gap-1.5">
          <div class="flex flex-wrap items-center gap-2.5">
            <Badge word={badge.word} tone={badge.tone} form={badge.form} />
            <span class="text-micro text-muted">{metaOf(row)}</span>
          </div>
          <h3
            class="{phase === 'over'
              ? 'text-title font-bold leading-[22px]'
              : 'text-head font-black'} text-ink"
          >
            <a
              class="break-words underline-offset-4 hover:text-accent-text hover:underline"
              href={path}
              onclick={(event) => go(event, path)}
            >
              {row.trainer.title}
            </a>
          </h3>
          {#if row.trainer.blurb}
            <p class="text-ui text-muted">{row.trainer.blurb}</p>
          {/if}
        </div>
        <div class="flex min-w-[170px] flex-col gap-0.5">
          <span class="font-mono text-ui font-bold {row.mine?.joined ? 'text-ink' : 'text-muted'}">
            {standingOf(row)}
          </span>
          {#if row.mine?.joined}
            <span class="text-micro text-muted">
              {tr('trainers.header.solvedOf', { solved: row.mine.solved, total: row.items })}
            </span>
          {/if}
        </div>
        <a
          class="min-h-11 shrink-0 whitespace-nowrap border border-primary px-5 py-2.5 text-micro font-bold uppercase tracking-caps text-primary no-underline hover:bg-surface sm:ml-auto"
          href={path}
          onclick={(event) => go(event, path)}
        >
          {tr('trainers.hub.open')}
        </a>
      </article>
    {/each}
  </section>
{/if}
