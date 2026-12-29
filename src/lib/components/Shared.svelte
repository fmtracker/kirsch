<script lang="ts">
  import { plural } from "#lib/format.ts";
  import type { Shared } from "#lib/server/femme/schemas.ts";
  import Art from "./Art.svelte";
  import ShoutMusic from "./ShoutMusic.svelte";

  type Props = {
    shared: Shared;
    /** Whose profile it is. */
    name: string;
    /** Where the two are compared in full. */
    compare: string;
  };
  let { shared, name, compare }: Props = $props();

  const id = $props.id();
  const suggestion = $derived(shared.suggestion);
</script>

<section class="card mb-12 flex flex-wrap items-start gap-x-16 gap-y-5" aria-label="You and {name}">
  {#if shared.artists.length > 0}
    <div class="flex min-w-0 flex-col gap-3">
      <h2 class="text-small font-medium text-cloud" id="{id}-both">
        <a class="quiet-link" href={compare}>You both play {plural(shared.total, "artist")}</a>
      </h2>
      <ul class="flex flex-wrap gap-3" aria-labelledby="{id}-both">
        {#each shared.artists as artist (artist.id)}
          <li class="w-16">
            <a class="quiet-link flex flex-col items-center gap-1" href="/artist/{artist.id}">
              <Art kind="artists" id={artist.id} size={56} />
              <span class="w-full truncate text-center text-caption">{artist.name}</span>
            </a>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
  {#if suggestion}
    <div class="flex min-w-0 flex-col gap-3">
      <h2 class="text-small font-medium text-cloud">You have not heard this here yet</h2>
      <ShoutMusic item={{ kind: "tracks", ...suggestion }} />
      <p class="text-caption text-smoke">{name} played it {plural(suggestion.plays, "time")}</p>
    </div>
  {/if}
</section>
