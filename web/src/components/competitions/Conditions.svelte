<script lang="ts">
  /**
   * "CHECK CONDITIONS" — the right column of P2.
   *
   * Six pairs, and each answers a question that would otherwise be asked of
   * the teacher in the course chat: how much time, how much memory, is there
   * internet, where the data is, what to call the predictions file. The
   * numbers are the same ones the container is started with
   * (`competition.limits`), not copied into the mockup by hand. A notebook
   * with a video card gets one more pair: the share it runs in, which the
   * server holds (Paper 15 · G4).
   */
  import { tr } from '@shared/i18n'
  import {
    competitionAnswerFile,
    isFileCompetition,
    LIMITS,
    type CompetitionPublic,
  } from '@shared/competitions'
  import type { EntrantSealedFile } from '@shared/competitions-entrant'
  import EnvironmentLink from '@/components/ui/EnvironmentLink.svelte'
  import { rowsWords, sealedTarget } from '@/lib/competition-words'

  interface Props {
    competition: CompetitionPublic
    /** The hidden test, as names and rows: each gets a row of its own, and the note explains it. */
    sealedFiles?: EntrantSealedFile[]
    /**
     * The «Видеокарта» row's value (competition-words.ts · gpuCondition):
     * «срез ≈ 6 ГБ · cuda:0». `null` — the notebook runs on the CPU, and the
     * column keeps its usual rows.
     */
    gpu?: string | null
  }

  const { competition, sealedFiles = [], gpu = null }: Props = $props()

  /** The competition's door for its environment: the window's list, and the pip freeze under it. */
  const environmentDoor = $derived(`/api/k/competitions/${encodeURIComponent(competition.slug)}/environment`)
  /*
   * The window offers the image's pip freeze, as the panel's does, in this
   * page's words: the image the submissions are checked in, not the panel's
   * rooms and builds, whose catalog this page does not load. What the image
   * is here (built, the release catalog's) the page does not know; the window
   * learns it with its list, which the door answers with it (`?freeze`).
   * A reason with no list above it speaks for the missing list too.
   */
  const freezeWords = {
    hint: () => tr('competitions.p.freezeHint'),
    unbuilt: (alone: boolean) => (alone ? tr('competitions.p.freezeMissingNoList') : tr('competitions.p.freezeMissing')),
    managed: (alone: boolean) => (alone ? tr('competitions.p.freezeManagedNoList') : tr('competitions.p.freezeManaged')),
  }

  /*
   * With a hidden test the column answers two more questions before they are
   * asked (C1, C3): which file is swapped and how big it is, and what a
   * failure on it will show. `brief` is the default policy: absent means it.
   */
  const brief = $derived((competition.outputPolicy ?? 'brief') !== 'full')
  const target = $derived(sealedTarget({ files: [], sealedFiles }))
  const sealedRows = $derived([
    ...sealedFiles.map((file) => ({
      label: `data/${file.name}`,
      value: file.rows === null ? tr('competitions.p.condSealedBare') : tr('competitions.p.condSealed', { rows: rowsWords(file.rows) }),
      sealed: true,
    })),
    ...(sealedFiles.length > 0
      ? [
          {
            label: tr('competitions.p.condOutput'),
            value: tr(brief ? 'competitions.p.condOutputBrief' : 'competitions.p.condOutputFull'),
          },
        ]
      : []),
  ])
  /*
   * The note under the column, only with a hidden test: where the test goes
   * and, under the brief policy, why a failure shows only a cell and a type.
   * Without one the six rows say it all (the owner took out the general
   * reminders on 4 Oct 2026).
   */
  const fileMode = $derived(isFileCompetition(competition))
  const answerFile = $derived(competitionAnswerFile(competition))
  const maxFileMb = Math.round(LIMITS.submissionBytes / (1024 * 1024))
  const scoringWords = $derived(
    tr(
      competition.scoring === 'bestPublic'
        ? 'competitions.p.condScoringBest'
        : competition.scoring === 'last'
          ? 'competitions.p.condScoringLast'
          : 'competitions.p.condScoringChosen',
    ),
  )

  const note = $derived(
    !fileMode && target
      ? [
          tr(target.replaces ? 'competitions.p.conditionsSealedSwap' : 'competitions.p.conditionsSealedAdd', {
            file: target.file,
          }),
          brief ? tr('competitions.p.conditionsSealedBrief') : '',
        ]
          .filter(Boolean)
          .join(' ')
      : '',
  )

  const rows: { label: string; value: string; environment?: boolean; sealed?: boolean; gpu?: boolean }[] = $derived(
    fileMode
      ? [
          { label: tr('competitions.p.condFormat'), value: answerFile },
          { label: tr('competitions.p.condFileSize'), value: tr('competitions.p.condFileSizeValue', { mb: maxFileMb }) },
          { label: tr('competitions.p.condScoring'), value: scoringWords },
          {
            label: tr('competitions.p.condPublicShare'),
            value: tr('competitions.p.condPublicShareValue', { percent: competition.publicPercent }),
          },
          ...(competition.limits.perDay > 0
            ? [{ label: tr('competitions.p.condPerDay'), value: String(competition.limits.perDay) }]
            : []),
        ]
      : [
          {
            label: tr('competitions.p.condTime'),
            value: tr('competitions.p.condTimeValue', {
              count: Math.max(1, Math.round(competition.limits.wallSeconds / 60)),
            }),
          },
          {
            label: tr('competitions.p.condMachine'),
            value: tr('competitions.p.condMachineValue', {
              memory: tr('competitions.p.gigabytes', {
                count: Math.round((competition.limits.memoryMb / 1024) * 10) / 10,
              }),
              cores: tr('competitions.p.cores', { count: competition.limits.cpus }),
            }),
          },
          // Under the machine it shares the check with (Paper 15 · G4): the card is
          // the one condition a GPU notebook is written for.
          ...(gpu ? [{ label: tr('competitions.p.condGpu'), value: gpu, gpu: true }] : []),
          { label: tr('competitions.p.condInternet'), value: tr('competitions.p.condNo') },
          { label: tr('competitions.p.condEnvironment'), value: competition.environment, environment: true },
          { label: tr('competitions.p.condData'), value: tr('competitions.p.condDataValue') },
          ...sealedRows,
          { label: tr('competitions.p.condAnswer'), value: answerFile },
          ...(competition.limits.perDay > 0
            ? [{ label: tr('competitions.p.condPerDay'), value: String(competition.limits.perDay) }]
            : []),
        ],
  )
</script>

<section class="flex flex-col gap-3">
  <h2 class="text-micro font-black uppercase leading-5 tracking-label text-muted">
    {tr('competitions.p.conditions')}
  </h2>
  <dl class="flex flex-col border-t border-line">
    {#each rows as row (row.label)}
      <div class="flex justify-between gap-3 border-b border-line py-[9px]">
        <dt class="min-w-0 truncate text-2xs leading-4 text-muted">{row.label}</dt>
        <dd
          class="min-w-0 truncate text-right font-mono text-micro leading-4 {row.sealed
            ? 'font-bold text-brand-2 dark:text-accent'
            : row.gpu
              ? 'font-bold text-accent-text'
              : 'text-ink'}"
        >
          {#if row.environment}
            <EnvironmentLink
              name={competition.environment}
              endpoint={`${environmentDoor}?freeze`}
              freeze={{ endpoint: `${environmentDoor}/freeze`, listed: true, words: freezeWords }}
            />
          {:else}
            {row.value}
          {/if}
        </dd>
      </div>
    {/each}
  </dl>
  {#if note}
    <p class="text-ui leading-5 text-muted">{note}</p>
  {/if}
</section>
