<script lang="ts">
  import { plural } from "#lib/format.ts";
  import type { Ranked } from "#lib/items.ts";
  import Art from "./Art.svelte";

  let { items }: { items: Ranked[] } = $props();
</script>

<div class="@container">
  <ol class="grid grid-cols-2 gap-5 @xl:grid-cols-4 @4xl:grid-cols-6">
    {#each items as item, index (item.key)}
      <li class={["min-w-0", index === 0 && "col-span-2 row-span-2"]}>
        {#if item.art}
          <a href={item.href} tabindex="-1" aria-hidden="true">
            <Art kind={item.art.kind} id={item.art.id} size={index === 0 ? 380 : 180} fluid />
          </a>
        {/if}
        <p
          class={["mt-2 truncate font-medium text-white", index === 0 ? "text-sub" : "text-small"]}
        >
          {#if item.href}
            <a class="quiet-link" href={item.href}>{item.name}</a>
          {:else}
            {item.name}
          {/if}
        </p>
        {#if item.sub}
          <p class="truncate text-small text-cloud">{item.sub}</p>
        {/if}
        <p class="text-caption text-smoke tabular-nums">{plural(item.count, "play")}</p>
      </li>
    {/each}
  </ol>
</div>
