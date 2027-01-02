<script lang="ts">
  import Title from "#lib/components/Title.svelte";
  import Microphone from "phosphor-svelte/lib/MicrophoneStageIcon";
  import Disc from "phosphor-svelte/lib/VinylRecordIcon";
  import Music from "phosphor-svelte/lib/MusicNotesIcon";
  import Users from "phosphor-svelte/lib/UsersIcon";
  import { page } from "$app/state";
  import { nameOf } from "#lib/people.ts";
  import Avatar from "#lib/components/Avatar.svelte";
  import Art from "#lib/components/Art.svelte";
  import Button from "#lib/components/Button.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import Filter from "#lib/components/Filter.svelte";
  import { withQuery } from "#lib/page.ts";

  let { data } = $props();

  const kinds = [
    { kind: null, name: "All" },
    { kind: "artists", name: "Artists" },
    { kind: "albums", name: "Albums" },
    { kind: "tracks", name: "Tracks" },
    { kind: "users", name: "Listeners" },
  ];
  const groups = $derived(
    data.found
      ? [
          {
            name: "Artists",
            icon: Microphone,
            rows: data.found.artists.map((a) => ({
              href: `/artist/${a.id}`,
              name: a.name,
              sub: "",
              art: { kind: "artists" as const, id: a.id },
              person: undefined,
            })),
          },
          {
            name: "Albums",
            icon: Disc,
            rows: data.found.albums.map((a) => ({
              href: `/album/${a.id}`,
              name: a.name,
              sub: a.artist?.name ?? "",
              art: { kind: "albums" as const, id: a.id },
              person: undefined,
            })),
          },
          {
            name: "Tracks",
            icon: Music,
            rows: data.found.tracks.map((t) => ({
              href: `/track/${t.id}`,
              name: t.name,
              sub: t.artist?.name ?? "",
              art: { kind: "tracks" as const, id: t.id },
              person: undefined,
            })),
          },
          {
            name: "Listeners",
            icon: Users,
            rows: data.found.users.map((u) => ({
              href: `/user/${u.username}`,
              name: nameOf(u),
              sub: u.display_name ? `@${u.username}` : "",
              art: undefined,
              person: u,
            })),
          },
        ].filter((group) => group.rows.length > 0)
      : [],
  );
</script>

<Head
  title={data.q ? `Search for ${data.q}` : "Search"}
  description="Search artists, albums, tracks and listeners."
/>

<div class="sections">
  <div class="flex flex-col gap-5">
    <h1>Search</h1>
    <form role="search" action="/search" class="flex max-w-xl gap-2">
      <input
        class="input"
        type="search"
        name="q"
        value={data.q}
        aria-label="Search {data.site.name}"
        placeholder="Artists, albums, tracks, listeners"
      />
      {#if data.kind}
        <input type="hidden" name="kind" value={data.kind} />
      {/if}
      <Button type="submit">Search</Button>
    </form>

    {#if data.found}
      <Filter
        label="Kind"
        options={kinds.map(({ kind, name }) => ({
          href: withQuery(page.url, { kind }),
          name,
          current: kind === data.kind,
        }))}
      />
      {#if groups.length === 0}
        <Empty>Nothing found for "{data.q}".</Empty>
      {:else if data.found.similar}
        <p>No music is called "{data.q}". These names are close.</p>
      {/if}
    {/if}
  </div>
  {#each groups as group (group.name)}
    <section class="flex flex-col gap-3">
      <Title icon={group.icon}>{group.name}</Title>
      <ul class="card grid gap-x-5 md:grid-cols-2">
        {#each group.rows as row (row.href)}
          <li class="min-w-0">
            <a
              href={row.href}
              class="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-graphite"
            >
              {#if row.art}
                <Art kind={row.art.kind} id={row.art.id} size={48} />
              {:else if row.person}
                <Avatar person={row.person} size={48} />
              {/if}
              <span class="min-w-0">
                <span class="block truncate text-white">{row.name}</span>
                {#if row.sub}
                  <span class="block truncate text-small text-cloud">{row.sub}</span>
                {/if}
              </span>
            </a>
          </li>
        {/each}
      </ul>
    </section>
  {/each}
</div>
