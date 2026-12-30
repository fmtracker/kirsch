<script lang="ts">
  import Download from "phosphor-svelte/lib/DownloadSimpleIcon";
  import Button from "#lib/components/Button.svelte";
  import Head from "#lib/components/Head.svelte";
  import { count, date, plural } from "#lib/format.ts";

  let { data } = $props();

  const name = $derived(data.profile.username);
  const plays = $derived(data.profile.plays);
</script>

<Head title="{name}'s milestones" description="The plays of {name} that were round numbers." />

<div class="flex flex-col gap-8">
  <section class="card flex flex-col gap-3">
    <h2>
      {data.next === 1 ? "The first play is still to come" : `Next: ${count(data.next)} plays`}
    </h2>
    <progress
      class="w-full"
      max={data.next}
      value={plays}
      aria-label="Plays until the next one"
    ></progress>
    <p class="text-small text-cloud">
      {count(plays)} so far, {plural(Math.max(1, data.next - plays), "play")} to go
    </p>
  </section>

  {#if data.milestones.length > 0}
    <ul class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Milestones">
      {#each data.milestones as { plays, track, artist, listened_at } (plays)}
        {const image = $derived(`/user/${name}/milestones/${plays}/image.png`)}
        {const title = $derived(plays === 1 ? "First play" : `${count(plays)} plays`)}
        <li class="flex min-w-0 flex-col gap-3">
          <a href={image} data-sveltekit-reload aria-label="{title}, the whole picture">
            <img
              src="{image}?small"
              alt="{title}, reached with {track.title} by {artist.name}"
              width="540"
              height="675"
              loading="lazy"
              class="aspect-4/5 h-auto w-full rounded-xl bg-carbon object-cover"
            />
          </a>
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0">
              <h3 class="truncate font-medium text-white">
                <a class="quiet-link" href="/track/{track.id}">{track.title}</a>
              </h3>
              <p class="truncate text-small text-cloud">
                {artist.name} · {date(listened_at, data.timeZone)}
              </p>
            </div>
            <Button small href={image} download="{name}-{plays}.png" aria-label="Download {title}">
              <Download size={16} aria-hidden="true" />
            </Button>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</div>
