<script lang="ts">
  import Title from "#lib/components/Title.svelte";
  import Message from "@tabler/icons-svelte-runes/icons/message";
  import { page } from "$app/state";
  import Button from "#lib/components/Button.svelte";
  import Head from "#lib/components/Head.svelte";
  import Shouts from "#lib/components/Shouts.svelte";
  import { withQuery } from "#lib/page.ts";
  import { nameOf } from "#lib/people.ts";

  let { data, form } = $props();

  const name = $derived(nameOf(data.profile));
</script>

<Head title="{name}: shouts" description="What people wrote on the profile of {name}." />

<div class="flex flex-col gap-5">
  <Title icon={Message}>Shouts</Title>
  <Shouts
    items={data.shouts.items}
    profile={data.profile}
    viewer={data.username}
    message={(form && "message" in form && form.message) || null}
    now={data.now}
    timeZone={data.timeZone}
  />
  <div class="flex justify-center gap-3">
    {#if page.url.searchParams.has("before")}
      <Button href={withQuery(page.url, { before: null })} variant="ghost">Newest</Button>
    {/if}
    {#if data.shouts.next}
      <Button href={withQuery(page.url, { before: data.shouts.next })}>Older</Button>
    {/if}
  </div>
</div>
