<script lang="ts">
  import { date, plural } from "#lib/format.ts";
  import type { Pins } from "#lib/server/femme/schemas.ts";
  import Art from "./Art.svelte";

  let { track, timeZone }: { track: NonNullable<Pins["track"]>; timeZone: string } = $props();
</script>

<div class="card flex flex-wrap items-center gap-5">
  <Art kind="tracks" id={track.id} size={112} />
  <div class="min-w-0 flex-1 basis-60">
    <p class="text-white">
      <a class="quiet-link font-medium" href="/track/{track.id}">{track.title}</a>
    </p>
    <p class="text-small text-cloud">
      <a class="quiet-link" href="/artist/{track.artist.id}">{track.artist.name}</a>
    </p>
    {#if track.note}
      <p class="mt-3 wrap-anywhere whitespace-pre-line" dir="auto">{track.note}</p>
    {/if}
    {#if track.first_at !== null}
      <p class="mt-3 text-small text-smoke">
        {plural(track.plays, "play")} since {date(track.first_at, timeZone)}
      </p>
    {/if}
  </div>
</div>
