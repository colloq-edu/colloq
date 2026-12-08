<!--
  P1 · the lobby on the projector: where to go and what to type, huge — the
  address, the PIN in 150 px mono, the QR code with the PIN already in it (a
  click on it copies that link, for a chat with the group) — and
  the names arriving, the newest first and outlined, so a student can see
  «I'm in» without asking. A click on a name asks, then removes it: the hall
  reads every name, and the teacher is the one who keeps it decent.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import { pinSpaced } from '@shared/quizzes'
  import type { Snippet } from 'svelte'
  import { copyText } from '@/lib/clipboard'
  import QrCode from '../QrCode.svelte'
  import { lobbyChips, qrTarget, shortUrl } from './host'

  interface Props {
    title: string
    total: number
    joinUrl: string
    pin: string | null
    locked: boolean
    players: number
    names: { id: string; name: string }[] | null
    /** The stage's design height: how many rows of names fit. */
    height: number
    onkick: (player: { id: string; name: string }) => void
    controls: Snippet
  }

  let { title, total, joinUrl, pin, locked, players, names, height, onkick, controls }: Props = $props()

  /*
   * Six chips to a 1472 px row at 20 px bold, counted low (names run long);
   * the rows that fit under the join block (≈ 560 px of the 900) at 54 px a
   * row. One place is left for «и ещё N», which must never be the one clipped.
   */
  const limit = $derived(Math.max(6, Math.floor((height - 560) / 54) * 6 - 1))
  const chips = $derived(lobbyChips(names ?? [], limit))

  /** The link in the QR code: the address with the PIN, so whoever opens it skips typing the PIN. */
  const link = $derived(pin ? qrTarget(joinUrl, pin) : '')
  /** What the last click on the code did; the caption under it says so for a while. */
  let copied = $state<'yes' | 'no' | null>(null)
  let copiedTimer: ReturnType<typeof setTimeout> | undefined
  $effect(() => () => clearTimeout(copiedTimer))

  async function copyLink(event: MouseEvent): Promise<void> {
    // Space drives the quiz: a focused button would take the press as a click too.
    ;(event.currentTarget as HTMLElement).blur()
    clearTimeout(copiedTimer)
    try {
      await copyText(link)
      copied = 'yes'
    } catch {
      // A closed clipboard (plain http on another host): the caption shows the link to copy by hand.
      copied = 'no'
    }
    copiedTimer = setTimeout(() => (copied = null), copied === 'yes' ? 2000 : 10000)
  }
</script>

<div class="flex h-full flex-col px-16 pb-10 pt-12">
  <header class="flex items-center justify-between gap-10 pb-12">
    <p class="truncate text-[15px] font-black uppercase leading-[18px] tracking-section text-muted">
      {title} · {tr('quiz.host.questions', { count: total })}
    </p>
    <p class="shrink-0 text-[15px] leading-[18px] {locked ? 'text-warning' : 'text-muted'}">
      {locked ? tr('quiz.host.closedJoin') : tr('quiz.host.waiting')}
    </p>
  </header>

  <section class="flex items-end justify-between gap-16 border-b border-line pb-11">
    <div class="flex min-w-0 flex-col gap-[18px]">
      <p class="flex items-baseline gap-[18px]">
        <span class="w-[126px] shrink-0 text-[15px] font-black uppercase leading-[18px] tracking-section text-muted">{tr('quiz.host.open')}</span>
        <span class="truncate text-[56px] font-black leading-[60px] tracking-[-0.03em] text-ink">{shortUrl(joinUrl)}</span>
      </p>
      {#if pin}
        <p class="flex items-baseline gap-[18px]">
          <span class="w-[126px] shrink-0 text-[15px] font-black uppercase leading-[18px] tracking-section text-muted">{tr('quiz.host.enter')}</span>
          <span class="whitespace-pre font-mono text-[150px] font-extrabold leading-[150px] tracking-[0.02em] text-ink">{pinSpaced(pin)}</span>
        </p>
      {/if}
    </div>
    {#if pin}
      <div class="flex w-[290px] shrink-0 flex-col items-center gap-[14px]">
        <button
          type="button"
          class="block cursor-copy focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/50"
          title={tr('quiz.host.copyLink')}
          aria-label={tr('quiz.host.copyLinkLabel', { url: link })}
          onclick={(event) => void copyLink(event)}
        >
          <QrCode text={link} label={tr('quiz.host.qrLabel', { url: link })} class="block size-[290px]" />
        </button>
        <span
          class="break-all text-center text-[15px] leading-[18px] {copied === 'yes' ? 'font-bold text-positive' : copied === 'no' ? 'select-all text-ink' : 'text-muted'}"
          role="status"
        >
          {copied === 'yes' ? tr('quiz.host.linkCopied') : copied === 'no' ? tr('quiz.host.copyByHand', { url: link }) : tr('quiz.host.camera')}
        </span>
      </div>
    {/if}
  </section>

  <section class="flex items-baseline justify-between gap-8 pb-[18px] pt-7">
    <p class="flex items-baseline gap-[14px]">
      <span class="font-mono text-[40px] font-bold leading-[48px] text-ink">{players}</span>
      <span class="text-[15px] font-black uppercase leading-[18px] tracking-section text-muted">{tr('quiz.host.playing')}</span>
    </p>
    <p class="text-[15px] leading-[18px] text-faint">{tr('quiz.host.lobbyHint')}</p>
  </section>

  <ul class="flex min-h-0 grow flex-wrap content-start gap-[10px] overflow-hidden">
    {#each chips.shown as player, i (player.id)}
      <li>
        <button
          type="button"
          class="border px-4 py-[9px] text-[20px] font-bold leading-6 text-ink transition-colors duration-quick hover:border-danger hover:text-danger
            {i === 0 ? 'border-accent' : 'border-brand-2/60'}"
          aria-label={tr('quiz.host.kickName', { name: player.name })}
          onclick={(event) => {
            ;(event.currentTarget as HTMLElement).blur()
            onkick(player)
          }}
        >
          {player.name}
        </button>
      </li>
    {:else}
      <li class="py-[9px] text-[20px] leading-6 text-faint">{tr('quiz.host.nobody')}</li>
    {/each}
    {#if chips.more > 0}
      <li class="px-4 py-[9px] text-[20px] leading-6 text-muted">{tr('quiz.host.more', { count: chips.more })}</li>
    {/if}
  </ul>

  <footer class="flex items-center justify-between gap-8 pt-6">
    <p class="text-[15px] leading-[18px] text-faint">{tr('quiz.host.namesNote')}</p>
    {@render controls()}
  </footer>
</div>
