<script lang="ts">
  import { nameOf } from "#lib/people.ts";
  import type { FollowedActivity } from "#lib/server/femme/schemas.ts";
  import Avatar from "./Avatar.svelte";
  import Meter from "./Meter.svelte";
  import Time from "./Time.svelte";

  type Props = { people: FollowedActivity[]; now: number; timeZone: string };
  let { people, now, timeZone }: Props = $props();
</script>

<ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
  {#each people as person (person.username)}
    {const play = $derived(person.now_playing ?? person.last_play)}
    <li class="flex min-w-0 items-center gap-3 rounded-xl bg-obsidian p-4">
      <Avatar {person} size={44} />
      <div class="min-w-0 flex-1">
        <p class="flex items-center justify-between gap-3">
          <a class="quiet-link truncate font-medium text-white" href="/user/{person.username}">
            {nameOf(person)}
          </a>
          <span class="flex shrink-0 items-center gap-2 text-caption text-smoke">
            {#if person.now_playing}
              <Meter />Now
            {:else if person.last_play}
              <Time at={person.last_play.listened_at} {now} {timeZone} />
            {/if}
          </span>
        </p>
        <p class="truncate text-small text-cloud">
          {#if play}
            <a class="quiet-link text-silver" href="/track/{play.track.id}">{play.track.title}</a>
            by <a class="quiet-link" href="/artist/{play.artist.id}">{play.artist.name}</a>
          {:else}
            Nothing played yet
          {/if}
        </p>
      </div>
    </li>
  {/each}
</ul>
