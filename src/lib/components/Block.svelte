<script lang="ts" generics="T">
  import type { Snippet } from "svelte";
  import type { Settled } from "#lib/server/settled.ts";
  import Notice from "./Notice.svelte";

  type Props = { of: Promise<Settled<T>>; height?: string; children: Snippet<[T]> };
  let { of, height = "h-40", children }: Props = $props();
</script>

{#await of}
  <div class={["rounded-xl bg-obsidian", height]} role="status">
    <span class="sr-only">Loading</span>
  </div>
{:then result}
  {#if result.error !== null}
    <Notice tone="error">{result.error}</Notice>
  {:else}
    {@render children(result.value)}
  {/if}
{/await}
