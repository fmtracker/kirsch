<script lang="ts">
  import type { Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();
</script>

<div class="rounded-xl bg-obsidian px-5 py-10 text-center text-cloud">
  {@render children()}
</div>
