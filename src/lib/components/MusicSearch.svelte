<script lang="ts">
  import { toast } from "#lib/toast.ts";
  import Plus from "phosphor-svelte/lib/PlusIcon";
  import { call, messageOf } from "#lib/api.ts";
  import Art from "./Art.svelte";
  import Button from "./Button.svelte";

  /** Finds albums or tracks to put somewhere. */
  type Found = { id: number; name: string; artist?: { id: number; name: string } };
  type Props = {
    kind: "albums" | "tracks";
    has: Set<number>;
    /** Nothing more fits. */
    full?: boolean;
    onadd: (found: Found) => Promise<void> | void;
  };
  let { kind, has, full = false, onadd }: Props = $props();

  let q = $state("");
  let found = $state<Found[] | null>(null);

  $effect(() => {
    const text = q.trim();
    if (!text) {
      found = null;
      return;
    }
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const answer = (await call(
          "GET",
          `/api/search/${kind}?${new URLSearchParams({ q: text })}`,
        )) as Found[];
        if (current) found = answer;
      } catch (cause) {
        if (current) toast(messageOf(cause), "error");
      }
    }, 200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  });

  async function add(item: Found) {
    try {
      await onadd(item);
    } catch (cause) {
      toast(messageOf(cause), "error");
    }
  }
</script>

<div class="flex flex-col gap-3">
  <input
    class="input max-w-md"
    type="search"
    bind:value={q}
    onkeydown={(event) => {
      // It finds while someone types, and may stand in a form.
      if (event.key === "Enter") event.preventDefault();
    }}
    aria-label="Find {kind} to add"
    placeholder="Find {kind} to add"
    autocomplete="off"
  />
  {#if found}
    <ul class="card" aria-label="Found {kind}">
      {#each found as item (item.id)}
        <li class="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-graphite">
          <Art {kind} id={item.id} size={40} />
          <span class="min-w-0 flex-1 truncate text-white">
            {item.name}
            <span class="block truncate text-small text-cloud">{item.artist?.name}</span>
          </span>
          {#if has.has(item.id)}
            <span class="px-3 text-small text-smoke">Added</span>
          {:else}
            <Button small disabled={full} onclick={() => add(item)} aria-label="Add {item.name}">
              <Plus weight="bold" size={16} aria-hidden="true" />Add
            </Button>
          {/if}
        </li>
      {:else}
        <li class="text-small text-cloud">Nothing found. Only music somebody played is here.</li>
      {/each}
    </ul>
  {/if}
</div>
