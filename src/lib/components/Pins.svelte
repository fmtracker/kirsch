<script lang="ts">
  import Books from "phosphor-svelte/lib/BooksIcon";
  import Heart from "phosphor-svelte/lib/HeartIcon";
  import { date, plural } from "#lib/format.ts";
  import type { Pins } from "#lib/server/femme/schemas.ts";
  import Art from "./Art.svelte";
  import Title from "./Title.svelte";

  type Props = { pins: Pins; own: boolean; timeZone: string };
  let { pins, own, timeZone }: Props = $props();

  const track = $derived(pins.track);
</script>

{#if track}
  <section class="flex flex-col gap-3">
    <Title icon={Heart}>Song of my life</Title>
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
  </section>
{/if}
{#if pins.albums.length > 0}
  <section class="flex flex-col gap-3">
    <Title icon={Books}>Shelf</Title>
    <ul class="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
      {#each pins.albums as album (album.id)}
        <li class="min-w-0">
          <a href="/album/{album.id}" class="group block" title={album.title}>
            <Art kind="albums" id={album.id} size={180} fluid />
            <span class="mt-2 block truncate font-medium text-white group-hover:underline">
              {album.title}
            </span>
          </a>
          <a
            class="quiet-link block truncate text-small text-cloud"
            href="/artist/{album.artist.id}"
          >
            {album.artist.name}
          </a>
          {#if album.note}
            <p class="mt-1 text-small wrap-anywhere whitespace-pre-line" dir="auto">{album.note}</p>
          {/if}
        </li>
      {/each}
    </ul>
  </section>
{:else if own && !track}
  <p class="text-small text-cloud">
    <a class="link" href="/settings/shelf">Pin the albums and the song</a> that mean the most to
    you. They show here.
  </p>
{/if}
