<script lang="ts">
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import People from "#lib/components/People.svelte";
  import Recommended from "#lib/components/Recommended.svelte";

  let { data } = $props();

  const lists = $derived([
    { kind: "artists" as const, title: "Artists you have not played", found: data.artists },
    { kind: "tracks" as const, title: "Tracks you have not played", found: data.tracks },
  ]);
</script>

<Head title="Discover" description="Music and people close to what you play." />

<div class="sections">
  <h1>Discover</h1>
  {#if data.artists.status === "not_enough_data"}
    <Empty>Recommendations start at about 20 plays. They are refreshed every so often.</Empty>
  {:else}
    {#each lists as list (list.kind)}
      <section class="flex flex-col gap-3">
        <h2>{list.title}</h2>
        {#if list.found.items.length > 0}
          <Recommended kind={list.kind} items={list.found.items} />
        {:else}
          <p class="text-cloud">Nothing new to suggest yet.</p>
        {/if}
      </section>
    {/each}
  {/if}

  <section class="flex flex-col gap-3">
    <h2>People with shared taste</h2>
    {#if data.people === null}
      <p class="text-cloud">
        People are off while your profile is private.
        <a class="link" href="/settings/account">Change it</a>
      </p>
    {:else if data.people.length === 0}
      <p class="text-cloud">Nobody yet. This needs public profiles with music in common.</p>
    {:else}
      <People people={data.people} />
    {/if}
  </section>
</div>
