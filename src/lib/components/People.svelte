<script lang="ts">
  import { nameOf, type Person } from "#lib/people.ts";
  import Avatar from "./Avatar.svelte";

  type Neighbour = Person & {
    shared_taste: number;
    shared_artists: string[];
    shared_genres: string[];
  };
  let { people }: { people: Neighbour[] } = $props();
</script>

<ul class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
  {#each people as person (person.username)}
    <li class="card min-w-0">
      <a
        class="quiet-link flex items-center gap-3 text-sub font-medium text-white"
        href="/user/{person.username}"
      >
        <Avatar {person} size={40} />
        <span class="truncate">{nameOf(person)}</span>
      </a>
      <p class="mt-2 text-small text-accent tabular-nums">
        {Math.round(person.shared_taste)}% shared taste
      </p>
      <a class="link text-small" href="/user/{person.username}/compare">
        Compare<span class="sr-only">with {nameOf(person)}</span>
      </a>
      {#if person.shared_artists.length > 0}
        <p class="mt-2 text-small text-silver">{person.shared_artists.slice(0, 3).join(", ")}</p>
      {/if}
      {#if person.shared_genres.length > 0}
        <p class="text-caption text-smoke">{person.shared_genres.slice(0, 3).join(", ")}</p>
      {/if}
    </li>
  {/each}
</ul>
