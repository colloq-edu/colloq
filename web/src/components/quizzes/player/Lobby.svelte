<!--
  S2 · waiting for the start: the player's name large, so the person can find
  themselves on the projector, and the promise that the questions come to the
  phone by themselves — nobody has to keep looking up.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import { pinSpaced } from '@shared/quizzes'

  interface Props {
    title: string
    pin: string | null
    name: string
    players: number
  }

  let { title, pin, name, players }: Props = $props()
</script>

<div class="flex grow flex-col">
  <header class="flex items-baseline justify-between gap-4 px-6 pt-5">
    <p class="min-w-0 text-[14px] font-black uppercase leading-4 tracking-section text-muted">{title}</p>
    {#if pin}<p class="shrink-0 font-mono text-[14px] font-bold leading-4 text-ink">{pinSpaced(pin)}</p>{/if}
  </header>

  <section class="flex flex-col my-auto px-6 py-14">
    <p class="flex items-center gap-2 text-[14px] font-black uppercase leading-4 tracking-section text-accent-text">
      <span class="size-[10px] shrink-0 bg-accent" aria-hidden="true"></span>
      {tr('quiz.lobby.inGame')}
    </p>
    <h1 class="pt-3 text-[48px] font-black name leading-[58px] tracking-[-0.04em] text-ink [overflow-wrap:anywhere]">{name}</h1>
    <p class="max-w-[44ch] pt-8 text-[17px] waiting leading-[26px] text-muted">{tr('quiz.lobby.wait')}</p>
  </section>

  <footer class="mx-6 flex flex-wrap items-baseline justify-between gap-4 border-t border-line py-5">
    <p class="text-[16px] leading-6 text-muted">{tr('quiz.lobby.soon')}</p>
    <p class="flex shrink-0 items-baseline gap-2">
      <span class="font-mono text-[22px] font-bold leading-7 text-ink">{players}</span>
      <span class="text-[14px] leading-4 text-muted">{tr('quiz.lobby.playing')}</span>
    </p>
  </footer>
</div>

<style>
  @media (min-width: 1024px) {
    .name { font-size: 88px; line-height: 1; }
    .waiting { font-size: 22px; line-height: 2rem; }
  }
</style>
