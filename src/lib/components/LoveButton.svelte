<script lang="ts">
  import { toast } from "#lib/toast.ts";
  import { tip } from "#lib/tip.ts";
  import Heart from "phosphor-svelte/lib/HeartIcon";
  import Button from "./Button.svelte";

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

  async function toggle() {
    const next = !shown;
    shown = next;
    const response = await fetch(`/api/loves/${kind}/${id}`, {
      method: next ? "PUT" : "DELETE",
    }).catch(() => null);
    if (response?.ok) return;
    shown = !next;
    const body: { message?: string } | null = await response?.json().catch(() => null);
    toast(body?.message ?? "Could not reach the site", "error");
  }
</script>

{#if label}
  <Button small onclick={toggle} aria-pressed={shown} aria-label="Love {name}">
    <Heart
      size={16}
      weight={shown ? "fill" : undefined}
      class={shown ? "text-accent" : undefined}
      aria-hidden="true"
    />
    {shown ? "Loved" : "Love"}
  </Button>
{:else}
  <span class="inline-flex items-center gap-2">
    <button
      type="button"
      onclick={toggle}
      aria-pressed={shown}
      aria-label="Love {name}"
      {@attach tip(shown ? "Loved" : "Love")}
      class={[
        "inline-flex min-h-9 min-w-9 items-center justify-center gap-2 rounded-button hover:bg-graphite",
        shown ? "text-accent" : "text-smoke hover:text-white",
      ]}
    >
      <Heart size={18} weight={shown ? "fill" : undefined} aria-hidden="true" />
    </button>
  </span>
{/if}
