<script lang="ts">
  import { plural } from "#lib/format.ts";

  let { items }: { items: { username: string; plays: number }[] } = $props();
</script>

<ol class="flex flex-col">
  {#each items as listener, index (listener.username)}
    <li class="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-graphite">
      <span class="w-7 text-right text-small text-smoke tabular-nums">{index + 1}</span>
      <a class="quiet-link min-w-0 flex-1 truncate text-white" href="/user/{listener.username}">
        {listener.username}
      </a>
      <span class="text-small text-cloud tabular-nums">{plural(listener.plays, "play")}</span>
    </li>
  {/each}
</ol>
