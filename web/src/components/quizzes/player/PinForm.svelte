<!--
  S1 · the PIN and the name (Paper «22 · Квизы»).

  The six boxes are ONE input under six drawn cells, not six inputs. A pasted
  «482 913», a PIN the keyboard offers from a message, a backspace across the
  groups — one field does all of them natively, and six fields each had to be
  taught it (and still lost the paste on half the phones). The cells only show
  what the field holds and where the next digit goes.

  The PIN is looked up as soon as it has six digits: a wrong one is said before
  the name is typed, and a right one shows the quiz's title — the person knows
  they are in the right room before they write their name into it.
-->
<script lang="ts">
  import { tr } from '@shared/i18n'
  import { PIN_PATTERN, QUIZ_LIMITS, readPin, readPlayerName } from '@shared/quizzes'
  import type { QuizJoined, QuizRunEntry } from '@shared/quizzes-api'
  import { untrack } from 'svelte'
  import Wordmark from '@/components/ui/Wordmark.svelte'
  import { QuizApiError, previousQuizToken, quizEntry, quizJoin, type QuizApiReason } from '@/lib/quiz-api'
  import { dropLookup, suggestName } from './answer'

  interface Props {
    /** The PIN from the address (the QR code) or from an earlier visit. */
    pin: string | null
    /** The PIN came in the address: say so under the button. */
    fromQr: boolean
    /** A name to start from (a seat that stopped working keeps its name). */
    name?: string
    /** The run was found. `true` — the screen resumes a seat it already has here. */
    onentry: (entry: QuizRunEntry, pin: string) => boolean
    onjoined: (joined: QuizJoined, pin: string) => void
  }

  let { pin: givenPin, fromQr, name: givenName = '', onentry, onjoined }: Props = $props()

  let pin = $state(untrack(() => readPin(givenPin ?? '')))
  let name = $state(untrack(() => givenName))
  let entry = $state.raw<QuizRunEntry | null>(null)
  let checking = $state(false)
  let joining = $state(false)
  let focused = $state(false)
  let problem = $state.raw<{ reason: QuizApiReason; text: string; suggestion: string | null } | null>(null)
  let pinField: HTMLInputElement | undefined = $state()
  let nameField: HTMLInputElement | undefined = $state()
  /** The PIN whose lookup is in flight or done: a lookup per PIN, not per keystroke. */
  let asked = ''

  const cursor = $derived(Math.min(pin.length, 5))
  const pinOk = $derived(PIN_PATTERN.test(pin))
  /** The run refuses newcomers before anyone types a name. */
  const closed = $derived(
    entry === null ? null : entry.phase === 'final' ? ('ended' as const) : entry.locked ? ('locked' as const) : null,
  )

  function describe(cause: unknown, tried: string | null): NonNullable<typeof problem> {
    const reason: QuizApiReason = cause instanceof QuizApiError ? cause.reason : 'failed'
    if (reason === 'network') return { reason, text: tr('common.networkError'), suggestion: null }
    if (reason === 'name_taken' && tried) {
      return { reason, text: tr('quiz.refusal.name_taken', { name: tried }), suggestion: suggestName(tried) }
    }
    return { reason, text: tr(`quiz.refusal.${reason}`), suggestion: null }
  }

  async function lookup(value: string): Promise<void> {
    if (!PIN_PATTERN.test(value) || value === asked) return
    asked = value
    checking = true
    problem = null
    entry = null
    let found: QuizRunEntry | null = null
    let failure: unknown = null
    try {
      found = await quizEntry(value)
    } catch (cause) {
      failure = cause
    }
    if (pin !== value) {
      // The digits changed while this was asked: the answer is for a PIN no
      // longer in the field.
      const dropped = dropLookup({ asked, checking }, value)
      asked = dropped.asked
      checking = dropped.checking
      return
    }
    checking = false
    if (found) {
      entry = found
      if (onentry(found, value)) return
      // The PIN was the hard part; the name is next, without a tap to get there.
      if (!readPlayerName(name)) nameField?.focus()
      return
    }
    // A failed lookup may be asked again (the Wi-Fi came back); the same
    // wrong PIN is not re-asked until it changes.
    if (!(failure instanceof QuizApiError && failure.reason === 'no_run')) asked = ''
    problem = describe(failure, null)
  }

  // Six digits — look them up. Untracked: the lookup writes the state it would read.
  $effect(() => {
    const value = pin
    if (value.length === 6) untrack(() => void lookup(value))
    else untrack(() => {
      entry = null
      if (problem?.reason === 'no_run') problem = null
    })
  })

  function onPinInput(event: Event): void {
    const field = event.currentTarget as HTMLInputElement
    const next = readPin(field.value)
    // The field holds digits only, whatever was typed or pasted into it.
    if (field.value !== next) field.value = next
    pin = next
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault()
    if (joining) return
    if (!pinOk) {
      pinField?.focus()
      return
    }
    const clean = readPlayerName(name)
    if (!clean) {
      problem = { reason: 'name_bad', text: tr('quiz.refusal.name_bad'), suggestion: null }
      nameField?.focus()
      return
    }
    joining = true
    problem = null
    try {
      if (entry === null || asked !== pin) {
        asked = pin
        entry = await quizEntry(pin)
        if (onentry(entry, pin)) return
      }
      // An earlier seat of this run on this phone goes along: a player the
      // host removed is told so, not let back in under a new name.
      onjoined(await quizJoin(pin, clean, previousQuizToken(entry.runId)), pin)
    } catch (cause) {
      problem = describe(cause, clean)
    } finally {
      joining = false
    }
  }

  function takeSuggestion(suggestion: string): void {
    name = suggestion
    problem = null
    nameField?.focus()
  }
</script>

<main class="reading-ui mx-auto flex min-h-full w-full max-w-[600px] flex-col bg-canvas pb-10 [overflow-wrap:anywhere] lg:grid lg:max-w-[1120px] lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:items-center lg:px-10 lg:pb-20">
  <div class="px-6 pt-5 lg:col-span-2 lg:mx-6 lg:border-b lg:border-line lg:px-0 lg:py-8">
    <Wordmark tone="onLight" />
  </div>

  <header class="flex flex-col gap-2 px-6 pb-8 pt-12 lg:gap-6 lg:py-12">
    <p class="text-[13px] font-black uppercase leading-4 tracking-section text-muted">{tr('quiz.join.kicker')}</p>
    <h1 class="text-[56px] font-black leading-[56px] tracking-[-0.04em] text-ink lg:text-[96px] lg:leading-none">{tr('quiz.title')}</h1>
    <p class="hidden max-w-[34ch] text-[20px] leading-8 text-muted lg:block">
      {tr(fromQr ? 'quiz.join.fromQr' : 'quiz.join.guide')}
    </p>
  </header>

  <form class="flex min-w-0 flex-col lg:border-l lg:border-line lg:py-6 lg:pl-10" onsubmit={submit} novalidate>
    <div class="flex flex-col gap-[10px] px-6 pb-7">
      <span id="quiz-pin-label" class="text-sm font-bold uppercase leading-5 tracking-label text-muted">
        {tr('quiz.join.pin')}
      </span>
      <div class="relative flex gap-[18px]">
        {#each [0, 1] as group (group)}
          <div class="flex min-w-0 flex-1 gap-[6px]" aria-hidden="true">
            {#each [0, 1, 2] as cell (cell)}
              {@const at = group * 3 + cell}
              <span
                class="flex h-16 min-w-0 flex-1 items-center justify-center border bg-surface font-mono text-[32px] font-bold leading-10 text-ink transition-colors duration-quick
                  {focused && at === cursor && pin.length < 6 ? 'border-primary' : 'border-line'}"
              >
                {pin[at] ?? ''}
              </span>
            {/each}
          </div>
        {/each}
        <!--
          16 px type: a smaller field makes iOS zoom the page on focus. The field
          is invisible, not hidden — it must still take the tap, the paste and
          the keyboard's suggestion.
        -->
        <input
          bind:this={pinField}
          class="absolute inset-0 h-full w-full cursor-text bg-transparent text-[16px] text-transparent caret-transparent opacity-0"
          value={pin}
          oninput={onPinInput}
          onfocus={() => (focused = true)}
          onblur={() => (focused = false)}
          inputmode="numeric"
          pattern="[0-9]*"
          autocomplete="off"
          enterkeyhint="next"
          maxlength={12}
          aria-label={tr('quiz.join.pinLabel')}
          aria-describedby="quiz-pin-state"
          aria-invalid={problem?.reason === 'no_run'}
        />
      </div>
      <p id="quiz-pin-state" class="min-h-[18px] text-[14px] leading-[18px] text-muted" aria-live="polite">
        {#if checking}
          {tr('quiz.join.checking')}
        {:else if entry}
          {tr('quiz.join.found', { title: entry.title, count: entry.players })}
        {:else if problem?.reason === 'no_run'}
          <span class="text-danger">{problem.text}</span>
        {/if}
      </p>
    </div>

    <div class="flex flex-col gap-[10px] px-6 pb-7">
      <label for="quiz-name" class="text-sm font-bold uppercase leading-5 tracking-label text-muted">
        {tr('quiz.join.name')}
      </label>
      <input
        id="quiz-name"
        bind:this={nameField}
        bind:value={name}
        class="h-14 w-full border border-primary bg-canvas px-4 text-[20px] font-bold leading-6 text-ink placeholder:font-normal placeholder:text-faint focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        placeholder={tr('quiz.join.namePlaceholder')}
        maxlength={QUIZ_LIMITS.name}
        autocomplete="nickname"
        autocapitalize="words"
        enterkeyhint="go"
        spellcheck="false"
      />
      <p class="text-[14px] leading-[18px] text-muted">{tr('quiz.join.nameHint')}</p>
    </div>

    <div class="flex flex-col gap-[14px] px-6">
      {#if closed}
        <p class="text-[15px] leading-[21px] text-danger" role="alert">{tr(`quiz.refusal.${closed}`)}</p>
      {:else if problem && problem.reason !== 'no_run'}
        <div class="flex flex-col items-start gap-2" role="alert">
          <p class="text-[15px] leading-[21px] text-danger">{problem.text}</p>
          {#if problem.suggestion}
            {@const suggestion = problem.suggestion}
            <button
              type="button"
              class="min-h-14 border border-line px-5 text-[15px] font-bold text-ink"
              onclick={() => takeSuggestion(suggestion)}
            >
              {tr('quiz.refusal.suggest', { name: suggestion })}
            </button>
          {/if}
        </div>
      {/if}
      <button
        type="submit"
        class="flex h-14 items-center justify-center bg-primary text-[15px] font-black uppercase leading-[18px] tracking-label text-primary-ink disabled:opacity-50"
        disabled={joining || closed !== null}
      >
        {joining ? tr('quiz.join.joining') : tr('quiz.join.submit')}
      </button>
      {#if fromQr}
        <p class="flex items-center justify-center gap-2 text-[14px] leading-4 text-muted lg:hidden">
          <svg class="size-[14px] shrink-0" viewBox="0 0 14 14" aria-hidden="true">
            <g fill="none" stroke="currentColor" stroke-width="1.3">
              <rect x="1" y="1" width="4.5" height="4.5" /><rect x="8.5" y="1" width="4.5" height="4.5" />
              <rect x="1" y="8.5" width="4.5" height="4.5" /><path d="M8.5 8.5h2v2M13 8.5v4.5h-4.5" />
            </g>
          </svg>
          {tr('quiz.join.fromQr')}
        </p>
      {/if}
    </div>
  </form>
</main>
