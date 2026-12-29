<script lang="ts">
  import Button from "#lib/components/Button.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
  import Toast from "#lib/components/Toast.svelte";
  import PeriodPicker from "#lib/components/PeriodPicker.svelte";
  import RankList from "#lib/components/RankList.svelte";
  import SharedArtists from "#lib/components/SharedArtists.svelte";
  import { plural } from "#lib/format.ts";
  import { ranked } from "#lib/ranked.ts";

  let { data } = $props();

  const name = $derived(data.profile.username);
  // Of its own, as a field forgets what was filled in when the data its value reads is loaded again.
  const asked = $derived(data.asked);
  const people = $derived([name, data.other ?? ""] as const);
</script>

<Head
  title={data.other ? `${name} and ${data.other}` : `Compare ${name}`}
  description={
    data.other
      ? `The artists ${name} and ${data.other} both play.`
      : `The artists ${name} and someone else both play.`
  }
/>

<div class="sections">
  <div class="flex flex-col gap-5">
    <h2>{data.other ? `${name} and ${data.other}` : `Compare ${name} with someone`}</h2>
    <form class="flex flex-wrap items-end gap-3">
      <input type="hidden" name="period" value={data.period} />
      {#key asked}
        <Field
          label="Username"
          name="with"
          value={asked}
          maxlength={32}
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          required
        />
      {/key}
      <Button type="submit">Compare</Button>
    </form>
    {#if data.problem}<Toast text={data.problem} />{/if}
    {#if data.other}<PeriodPicker current={data.period} />{/if}
  </div>

  {#if data.result}
    {const { common, shared, only, empty } = $derived(data.result)}
    {#if empty[0] || empty[1]}
      <Empty>
        {empty[0] && empty[1] ? "Neither has" : `${empty[0] ? people[0] : people[1]} has not`}
        played anything here. <a class="link" href="?period=all&with={data.other}">See all time</a>
      </Empty>
    {:else}
      <section class="flex flex-col gap-3">
        <h2>{common === 0 ? "No artists in common" : `${plural(common, "artist")} in common`}</h2>
        {#if common > 0}
          <SharedArtists {people} artists={shared} />
        {/if}
        <p class="text-caption text-smoke">
          Out of the {data.depth} artists each of them plays most.{#if common > shared.length}
            {" "}The first {shared.length} are shown.
          {/if}
        </p>
      </section>

      <div class="grid gap-5 lg:grid-cols-2">
        {#each only as items, side (side)}
          {#if items.length > 0}
            <section class="flex min-w-0 flex-col gap-3">
              <h2>Only on {people[side]}'s list</h2>
              <div class="card"><RankList items={ranked("artists", items)} /></div>
            </section>
          {/if}
        {/each}
      </div>
    {/if}
  {/if}
</div>
