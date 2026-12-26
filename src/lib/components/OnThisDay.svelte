<script lang="ts">
  import { bucketLabel, plural } from "#lib/format.ts";
  import type { TopItem } from "#lib/server/femme/schemas.ts";
  import Art from "./Art.svelte";

  type Day = {
    years: number;
    date: string;
    plays: number;
    artist: TopItem | undefined;
    track: TopItem | undefined;
  };
  let { username, days }: { username: string; days: Day[] } = $props();
</script>

<ul class="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
  {#each days as day (day.date)}
    <li class="card flex items-center gap-4">
      <Art kind="artists" id={day.artist?.id} size={72} />
      <div class="min-w-0">
        <p class="font-medium text-white">
          <a class="quiet-link" href="/user/{username}/library?from={day.date}&to={day.date}">
            {plural(day.years, "year")} ago
          </a>
        </p>
        <p class="text-caption text-smoke">
          {bucketLabel(day.date, "day")}, {plural(day.plays, "play")}
        </p>
        {#if day.artist}
          <p class="mt-1 truncate text-small text-cloud">
            Mostly
            <a class="quiet-link text-silver" href="/artist/{day.artist.id}">
              {day.artist.name}
            </a>
          </p>
        {/if}
        {#if day.track}
          <p class="truncate text-small text-cloud">
            Top track:
            <a class="quiet-link text-silver" href="/track/{day.track.id}">
              {day.track.name}
            </a>
          </p>
        {/if}
      </div>
    </li>
  {/each}
</ul>
