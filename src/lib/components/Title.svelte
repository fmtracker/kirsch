<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Icon } from "#lib/icon.ts";

  /** The heading of a part of a page. */
  type Props = { icon: Icon; children: Snippet };
  let { icon: Mark, children }: Props = $props();
</script>

<h2 class="flex items-baseline gap-2">
  <Mark size={20} class="shrink-0 self-center text-smoke" aria-hidden="true" />
  <span class="min-w-0">{@render children()}</span>
</h2>
