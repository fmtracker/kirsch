<script lang="ts">
  import type { ShoutItem } from "#lib/server/femme/schemas.ts";
  import Art from "./Art.svelte";

  /** The album or track that goes with a shout. */
  let { item }: { item: ShoutItem } = $props();
</script>

<div class="flex min-w-0 items-center gap-3">
  <Art kind={item.kind} id={item.id} size={56} />
  <p class="min-w-0">
    <a
      class="quiet-link block truncate font-medium text-white"
      href="/{item.kind === 'albums' ? 'album' : 'track'}/{item.id}"
    >
      {item.title}
    </a>
    <a class="quiet-link block truncate text-small text-cloud" href="/artist/{item.artist.id}">
      {item.artist.name}
    </a>
  </p>
</div>
