<script lang="ts" module>
  /** Every love button on the page: one song can have several, such as in the last plays. */
  const buttons = new Set<(item: string, loved: boolean) => void>();
  const showAll = (item: string, loved: boolean) => buttons.forEach((show) => show(item, loved));
</script>

<script lang="ts">
  import { onMount } from "svelte";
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

  // What the server said, until a button for the same says otherwise.
  let shown = $derived(loved);

  onMount(() => {
    const show = (item: string, next: boolean) => {
      if (item === `${kind}/${id}`) shown = next;
    };
    buttons.add(show);
    return () => buttons.delete(show);
  });

  async function toggle() {
    const next = !shown;
    // The row may show something else by the time of the answer.
    const item = `${kind}/${id}`;
    showAll(item, next);
    const response = await fetch(`/api/loves/${item}`, {
      method: next ? "PUT" : "DELETE",
    }).catch(() => null);
    if (response?.ok) return;
    showAll(item, !next);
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
