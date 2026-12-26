<script lang="ts" generics="T">
  import { type Snippet, untrack } from "svelte";
  import { page } from "$app/state";
  import type { Settled } from "#lib/server/settled.ts";
  import Notice from "./Notice.svelte";

  type Props = { of: Promise<Settled<T>>; height?: string; children: Snippet<[T]> };
  /**
   * Content that arrives after its page. What a new period replaces stays until the new content is
   * there, so that charts change in place; another page never shows what the last one had.
   */
  let { of, height = "h-40", children }: Props = $props();

  let last = $state.raw<{ result: Settled<T>; from: Promise<Settled<T>>; path: string } | null>(
    null,
  );
  const shown = $derived(last?.path === page.url.pathname ? last : null);

  $effect(() => {
    const from = of;
    const path = untrack(() => page.url.pathname);
    let current = true;
    void from.then((result) => {
      if (current) last = { result, from, path };
    });
    return () => (current = false);
  });
</script>

{#if !shown}
  <div class={["rounded-xl bg-obsidian", height]} role="status">
    <span class="sr-only">Loading</span>
  </div>
{:else if shown.result.error !== null}
  <Notice tone="error">{shown.result.error}</Notice>
{:else}
  <div class="contents" aria-busy={shown.from !== of}>
    {@render children(shown.result.value)}
  </div>
{/if}
