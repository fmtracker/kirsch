<script lang="ts">
  import { badges } from "#lib/badges.ts";
  import type { Badge } from "#lib/server/femme/schemas.ts";
  import { tip } from "#lib/tip.ts";

  let { items }: { items: Badge[] } = $props();
</script>

<ul class="mt-1 flex flex-wrap gap-2" aria-label="Badges">
  {#each items as badge (badge.kind)}
    {const { icon: Mark, title, feat } = $derived(badges[badge.kind])}
    <li
      class="flex min-w-0 items-center gap-1.5 rounded-full bg-graphite/80 py-1 pr-3 pl-2 text-small text-white"
      {@attach tip(feat, { touch: true, anchored: true })}
    >
      <Mark size={16} class="shrink-0 text-accent" aria-hidden="true" />
      <span class="truncate">{title(badge)}</span>
    </li>
  {/each}
</ul>
