<script lang="ts">
  import HeartFilled from "@tabler/icons-svelte-runes/icons/heart-filled";
  import { tip } from "#lib/tip.ts";
  import Heart from "@tabler/icons-svelte-runes/icons/heart";

  type Props = {
    kind: "artists" | "albums" | "tracks";
    id: number;
    loved: boolean;
    name: string;
    label?: boolean;
  };
  let { kind, id, loved, name, label = false }: Props = $props();

  // What the server said, until this button says otherwise.
  let shown = $derived(loved);
  let error = $state("");

  async function toggle() {
    const next = !shown;
    shown = next;
    error = "";
    const response = await fetch(`/api/loves/${kind}/${id}`, {
      method: next ? "PUT" : "DELETE",
    }).catch(() => null);
    if (response?.ok) return;
    shown = !next;
    const body: { message?: string } | null = await response?.json().catch(() => null);
    error = body?.message ?? "Could not reach fmtracker";
  }
</script>

<span class="inline-flex items-center gap-2">
  <button
    type="button"
    onclick={toggle}
    aria-pressed={shown}
    aria-label="Love {name}"
    {@attach tip(shown ? "Loved" : "Love")}
    class={[
      "inline-flex min-h-9 min-w-9 items-center justify-center gap-2 rounded-full hover:bg-graphite",
      label && "bg-graphite px-4 text-small font-medium shadow-hairline",
      shown ? "text-accent" : "text-smoke hover:text-white",
    ]}
  >
    {#if shown}
      <HeartFilled size={18} aria-hidden="true" />
    {:else}
      <Heart size={18} aria-hidden="true" />
    {/if}
    {#if label}{shown ? "Loved" : "Love"}{/if}
  </button>
  {#if error}
    <span class="text-caption text-fault" role="alert">{error}</span>
  {/if}
</span>
