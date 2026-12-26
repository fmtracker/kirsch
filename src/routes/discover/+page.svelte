<script lang="ts">
  import Music from "@tabler/icons-svelte-runes/icons/music";
  import Microphone from "@tabler/icons-svelte-runes/icons/microphone-2";
  import Title from "#lib/components/Title.svelte";
  import UserHeart from "@tabler/icons-svelte-runes/icons/user-heart";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import People from "#lib/components/People.svelte";
  import Recommended from "#lib/components/Recommended.svelte";

  let { data } = $props();

  const lists = $derived([
    {
      kind: "artists" as const,
      icon: Microphone,
      title: "Artists you have not played",
      found: data.artists,
    },
    {
      kind: "tracks" as const,
      icon: Music,
      title: "Tracks you have not played",
      found: data.tracks,
    },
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
        <Title icon={list.icon}>{list.title}</Title>
        {#if list.found.items.length > 0}
          <Recommended kind={list.kind} items={list.found.items} />
        {:else}
          <p class="text-cloud">Nothing new to suggest yet.</p>
        {/if}
      </section>
    {/each}
  {/if}

  <section class="flex flex-col gap-3">
    <Title icon={UserHeart}>People with shared taste</Title>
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
