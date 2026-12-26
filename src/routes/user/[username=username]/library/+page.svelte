<script lang="ts">
  import { enhance } from "$app/forms";
  import { page } from "$app/state";
  import ChevronDown from "@tabler/icons-svelte-runes/icons/chevron-down";
  import Button from "#lib/components/Button.svelte";
  import DateField from "#lib/components/DateField.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import PlayRow from "#lib/components/PlayRow.svelte";
  import { withQuery } from "#lib/page.ts";
  import { calendarDate } from "#lib/period.ts";

  let { data, form } = $props();

  const today = $derived(calendarDate(data.now, data.timeZone).toISOString().slice(0, 10));
  const filtered = $derived(data.from !== "" || data.to !== "");
  const failed = $derived(form && "message" in form ? form : null);
</script>

<Head
  title="{data.profile.username}: library"
  description="Every play of {data.profile.username}."
/>

<div class="flex flex-col gap-5">
  <form class="flex flex-wrap items-end gap-3">
    <DateField label="From" name="from" value={data.from} max={today} />
    <DateField label="To" name="to" value={data.to} max={today} />
    <Button type="submit">Show these days</Button>
    {#if filtered}
      <Button href={page.url.pathname} variant="ghost">Show all</Button>
    {/if}
  </form>

  {#if data.own}
    <details class="group card" open={failed !== null}>
      <summary class="flex items-center justify-between gap-3 font-medium text-white">
        Add a play by hand
        <ChevronDown
          size={20}
          aria-hidden="true"
          class="text-cloud transition-transform group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <form method="POST" action="?/add" class="mt-4 grid gap-3 md:grid-cols-2" {@attach enhance()}>
        <Field label="Artist" name="artist" value={failed?.artist ?? ""} required />
        <Field label="Track" name="title" value={failed?.title ?? ""} required />
        <Field label="Album" name="album" value={failed?.album ?? ""} />
        <DateField
          label="When"
          time
          max={today}
          name="at"
          value={failed?.at ?? ""}
          hint="Empty for now"
        />
        <div class="flex flex-col items-start gap-3 md:col-span-2">
          {#if failed}
            <Notice tone="error">{failed.message}</Notice>
          {:else if form && "added" in form}
            <Notice>Added</Notice>
          {/if}
          <Button type="submit">Add play</Button>
        </div>
      </form>
    </details>
  {/if}

  {#if data.scrobbles.length === 0}
    <Empty>
      {#if filtered}
        No plays on these days.
      {:else if data.own}
        No plays yet. <a class="link" href="/settings/players">Connect a player</a>.
      {:else}
        No plays yet.
      {/if}
    </Empty>
  {:else}
    <ul class="card">
      {#each data.scrobbles as play (play.id)}
        <PlayRow {play} now={data.now} timeZone={data.timeZone} owner={data.own} />
      {/each}
    </ul>
  {/if}

  <div class="flex justify-center gap-3">
    {#if page.url.searchParams.has("before")}
      <Button href={withQuery(page.url, { before: null })} variant="ghost">Newest</Button>
    {/if}
    {#if data.next}
      <Button href={withQuery(page.url, { before: data.next })}>Older plays</Button>
    {/if}
  </div>
</div>
