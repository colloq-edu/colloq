<script lang="ts">
  /**
   * Teacher MCP connection dialog:
   * - Streamable HTTP (`/api/mcp`) ready-to-paste JSON & CLI snippets
   * - Local stdio (`colloq mcp`) ready-to-paste JSON & CLI snippets with
   *   local filesystem `localPath` / `saveToPath` support
   * Keeps the live `cmcp_...` token masked on screen by default so opening
   * the dialog on a classroom projector never exposes credentials, while Copy
   * always places the real configuration onto the clipboard.
   */
  import { onMount } from 'svelte'
  import { tr } from '@shared/i18n'
  import type { AdminMcpConfigResponse } from '@shared/mcp'
  import Icon from '@/components/ui/Icon.svelte'
  import { adminAuth } from '@/admin/auth.svelte'
  import { AdminApiError, adminApi } from '@/lib/adminApi'
  import { copyText } from '@/lib/clipboard'

  interface Props {
    onclose: () => void
  }

  let { onclose }: Props = $props()

  let mode = $state<'http' | 'stdio'>('http')
  let config = $state<AdminMcpConfigResponse | null>(null)
  let loading = $state(true)
  let revealSecret = $state(false)
  let errorText = $state<(() => string) | null>(null)
  const error = $derived(errorText?.() ?? null)
  let copied = $state<string | null>(null)
  let copyFailed = $state(false)

  onMount(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onclose()
    }
    window.addEventListener('keydown', onKey)
    void loadConfig()
    return () => window.removeEventListener('keydown', onKey)
  })

  async function loadConfig(): Promise<void> {
    loading = true
    errorText = null
    try {
      config = await adminApi.mcpConfig()
    } catch (cause: unknown) {
      if (cause instanceof AdminApiError && cause.reason === 'unauthenticated') {
        void adminAuth.refresh('revoked')
      }
      errorText = () =>
        cause instanceof Error && cause.message ? cause.message : tr('admin.the.server.did.not.answer')
    } finally {
      loading = false
    }
  }

  async function copy(text: string, key: string): Promise<void> {
    try {
      await copyText(text)
    } catch {
      copyFailed = true
      return
    }
    copyFailed = false
    copied = key
    setTimeout(() => {
      if (copied === key) copied = null
    }, 1600)
  }

  function buildHttpJson(cfg: AdminMcpConfigResponse, tokenValue: string): string {
    return JSON.stringify(
      {
        mcpServers: {
          colloq: {
            url: cfg.endpointUrl,
            headers: {
              Authorization: `Bearer ${tokenValue}`,
            },
          },
        },
      },
      null,
      2,
    )
  }

  function buildHttpClaudeCli(cfg: AdminMcpConfigResponse, tokenValue: string): string {
    return `claude mcp add --transport http colloq "${cfg.endpointUrl}" --header "Authorization: Bearer ${tokenValue}"`
  }

  function buildStdioJson(cfg: AdminMcpConfigResponse, tokenValue: string): string {
    return JSON.stringify(
      {
        mcpServers: {
          colloq: {
            command: 'colloq',
            args: ['mcp'],
            env: {
              COLLOQ_URL: cfg.serverUrl,
              COLLOQ_KEY: tokenValue,
            },
          },
        },
      },
      null,
      2,
    )
  }

  function buildStdioClaudeCli(cfg: AdminMcpConfigResponse, tokenValue: string): string {
    return `claude mcp add colloq -e COLLOQ_URL="${cfg.serverUrl}" -e COLLOQ_KEY="${tokenValue}" -- colloq mcp`
  }

  const displayToken = $derived(
    config ? (revealSecret ? config.token : config.maskedToken) : '',
  )

  const snippets = $derived.by(() => {
    if (!config) return []
    if (mode === 'http') {
      return [
        {
          key: 'http-json',
          label: tr('admin.mcp.label.json'),
          shown: buildHttpJson(config, displayToken),
          real: buildHttpJson(config, config.token),
        },
        {
          key: 'http-cli',
          label: tr('admin.mcp.label.claudeCli'),
          shown: buildHttpClaudeCli(config, displayToken),
          real: buildHttpClaudeCli(config, config.token),
        },
        {
          key: 'http-token',
          label: tr('admin.mcp.label.token'),
          shown: displayToken,
          real: config.token,
        },
      ]
    }
    return [
      {
        key: 'stdio-json',
        label: tr('admin.mcp.label.stdioJson'),
        shown: buildStdioJson(config, displayToken),
        real: buildStdioJson(config, config.token),
      },
      {
        key: 'stdio-cli',
        label: tr('admin.mcp.label.claudeCli'),
        shown: buildStdioClaudeCli(config, displayToken),
        real: buildStdioClaudeCli(config, config.token),
      },
    ]
  })
</script>

<div
  role="dialog"
  aria-modal="true"
  aria-labelledby="connect-mcp-title"
  class="dialog-veil fixed inset-0 z-50 flex items-center justify-center bg-brand/40 p-6"
>
  <div class="dialog-card flex max-h-full min-w-0 w-full overflow-y-auto [overflow-wrap:anywhere] flex-col border border-line bg-canvas shadow-pop">
    <div class="flex shrink-0 items-start gap-4 border-b border-line px-6 pb-4 pt-5">
      <div class="min-w-0 flex-1">
        <h2 id="connect-mcp-title" class="text-head font-black text-ink">{tr('admin.mcp.title')}</h2>
        <p class="mt-1 text-2xs text-muted">{tr('admin.mcp.lede')}</p>
      </div>
      <button
        type="button"
        class="admin-icon-btn -mr-2 -mt-1"
        aria-label={tr('admin.close')}
        onclick={onclose}
      >
        <Icon name="x" size={15} />
      </button>
    </div>

    <div class="grid shrink-0 grid-cols-2 border-b border-line px-6" role="tablist" aria-labelledby="connect-mcp-title">
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'http'}
        class="admin-tab min-w-0 whitespace-normal px-1"
        data-active={mode === 'http' ? 'true' : undefined}
        onclick={() => (mode = 'http')}
      >
        {tr('admin.mcp.tab.http')}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'stdio'}
        class="admin-tab min-w-0 whitespace-normal px-1"
        data-active={mode === 'stdio' ? 'true' : undefined}
        onclick={() => (mode = 'stdio')}
      >
        {tr('admin.mcp.tab.stdio')}
      </button>
    </div>

    <div class="mcp-content min-h-0 flex-1 overflow-y-auto px-6 py-5">
      {#if loading}
        <p class="flex items-center gap-2 text-ui text-muted">
          <Icon name="spinner" size={15} class="animate-spin" />
          <span>{tr('admin.mcp.loading')}</span>
        </p>
      {:else if error}
        <p class="text-ui text-danger" role="alert">{error}</p>
      {:else if config}
        <div class="flex flex-col gap-4">
          <p class="text-2xs text-muted">
            {mode === 'http'
              ? tr('admin.mcp.httpNote', { name: config.teacher.name })
              : tr('admin.mcp.stdioNote')}
          </p>

          {#if config.loopback}
            <p
              class="flex items-start gap-2 border-l-[3px] border-warning bg-warning/[0.08] px-3 py-2.5 text-2xs font-semibold text-warning"
              role="status"
            >
              <Icon name="alert" size={14} class="mt-0.5 shrink-0" />
              <span>{tr('admin.mcp.loopbackWarn', { url: config.serverUrl })}</span>
            </p>
          {/if}

          {#each snippets as item (item.key)}
            <div class="flex flex-col gap-1.5">
              <p class="text-2xs font-bold text-ink">{item.label}</p>
              <div class="flex items-start gap-2.5 snippet px-3 py-2.5">
                <pre class="min-w-0 max-w-full flex-1 whitespace-pre-wrap break-all font-mono text-micro leading-5">{item.shown}</pre>
                <button
                  type="button"
                  class="min-h-8 shrink-0 border copy px-2.5 text-2xs transition-colors duration-quick"
                  onclick={() => void copy(item.real, item.key)}
                >
                  {copied === item.key ? tr('admin.copied') : tr('admin.runners.connect.copy')}
                </button>
              </div>
            </div>
          {/each}

          {#if copyFailed}
            <p class="text-2xs text-danger" role="alert">{tr('admin.runners.connect.copyFailed')}</p>
          {/if}
        </div>
      {/if}
    </div>

    <div class="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-3 border-t border-line bg-surface px-6 py-3.5">
      <p class="min-w-0 flex-1 footer-note text-2xs text-muted">
        {tr('admin.mcp.revokeHint')}
      </p>
      <div class="flex w-full flex-wrap gap-2 sm:w-auto">
        {#if config}
          <button
            type="button"
            class="btn-ghost"
            onclick={() => (revealSecret = !revealSecret)}
          >
            {revealSecret ? tr('admin.mcp.hideSecret') : tr('admin.mcp.showSecret')}
          </button>
        {/if}
        <button
          type="button"
          class="btn-outline"
          onclick={onclose}
        >
          {tr('admin.runners.connect.done')}
        </button>
      </div>
    </div>
  </div>
</div>

<style>
  .dialog-card { max-width: 760px; }
  .snippet { background: #0a1330; }
  .snippet pre { color: #e6e7e8; }
  .copy { border-color: #16244b; color: #9ba6be; }
  .footer-note { flex-basis: 240px; }
  @media (hover: hover) and (pointer: fine) {
    .copy:hover { border-color: #5e6b85; color: white; }
  }
  @media (width < 640px) {
    .dialog-veil { padding: 0.75rem; }
    .dialog-card > div { padding-inline: 1rem; }
    .snippet { flex-direction: column; }
    .snippet pre { flex: none; }
    .copy { min-height: 2.75rem; }
    .btn-ghost, .btn-outline { flex: 1; }
  }

  /* Let the entire dialog scroll when fixed controls would crowd out the snippets. */
  @media (max-width: 640px), (max-height: 600px) {
    .mcp-content {
      flex: none;
      overflow: visible;
    }
  }
</style>
