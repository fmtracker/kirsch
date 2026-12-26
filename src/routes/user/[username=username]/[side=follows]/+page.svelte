<script lang="ts">
  import Title from "#lib/components/Title.svelte";
  import Users from "@tabler/icons-svelte-runes/icons/users";
  import { page } from "$app/state";
  import Avatar from "#lib/components/Avatar.svelte";
  import Button from "#lib/components/Button.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import { withQuery } from "#lib/page.ts";
  import { nameOf } from "#lib/people.ts";

  let { data } = $props();

  const name = $derived(nameOf(data.profile));
  const title = $derived(data.side === "followers" ? "Followers" : "Following");
</script>

<Head
  title="{name}: {title.toLowerCase()}"
  description={data.side === "followers" ? `Who follows ${name}.` : `Whom ${name} follows.`}
/>

<div class="flex flex-col gap-5">
  <Title icon={Users}>{title}</Title>
  {#if data.people.items.length === 0}
    <Empty>
      {data.side === "followers" ? "Nobody follows" : "Nobody is followed by"}
      {data.own ? "you" : name} yet.
      {#if data.own && data.side === "following"}
        <a class="link" href="/discover">Find people with your taste</a>
      {/if}
    </Empty>
  {:else}
    <ul class="card grid gap-x-5 sm:grid-cols-2 lg:grid-cols-3">
      {#each data.people.items as person (person.username)}
        <li class="min-w-0">
          <a
            href="/user/{person.username}"
            class="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-graphite"
          >
            <Avatar {person} size={44} />
            <span class="min-w-0">
              <span class="block truncate text-white">{nameOf(person)}</span>
              {#if person.display_name}
                <span class="block truncate text-small text-cloud">@{person.username}</span>
              {/if}
            </span>
          </a>
        </li>
      {/each}
    </ul>
  {/if}
  <div class="flex justify-center gap-3">
    {#if page.url.searchParams.has("before")}
      <Button href={withQuery(page.url, { before: null })} variant="ghost">Newest</Button>
    {/if}
    {#if data.people.next}
      <Button href={withQuery(page.url, { before: data.people.next })}>Older</Button>
    {/if}
  </div>
</div>
