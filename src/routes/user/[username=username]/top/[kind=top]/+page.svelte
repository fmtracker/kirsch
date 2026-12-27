<script lang="ts">
  import { page } from "$app/state";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import Pager from "#lib/components/Pager.svelte";
  import PeriodPicker from "#lib/components/PeriodPicker.svelte";
  import RankList from "#lib/components/RankList.svelte";
  import Filter from "#lib/components/Filter.svelte";
  import { ranked } from "#lib/ranked.ts";

  let { data } = $props();

  const kinds = ["artists", "albums", "tracks", "genres", "countries", "years"] as const;
  const title = (kind: string) => kind.charAt(0).toUpperCase() + kind.slice(1);
  // The period stays when the kind changes; the page does not.
  const query = $derived(page.url.searchParams.has("period") ? `?period=${data.period}` : "");
</script>

<Head
  title="{data.profile.username}: top {data.kind}"
  description="The {data.kind} {data.profile.username} plays most."
/>

<div class="flex flex-col gap-5">
  <div class="flex flex-wrap gap-3">
    <Filter
      label="Kind"
      options={kinds.map((kind) => ({
        href: `/user/${data.profile.username}/top/${kind}${query}`,
        name: title(kind),
        current: kind === data.kind,
      }))}
    />
    <PeriodPicker current={data.period} />
    {#if data.items.length > 0}
      <a
        class="link self-center text-small"
        href="/user/{data.profile.username}/report/image?of={data.kind}&period={data.period}"
      >
        Make an image
      </a>
    {/if}
  </div>
  {#if data.items.length === 0}
    <Empty>Nothing to rank here. <a class="link" href="?period=all">See all time</a></Empty>
  {:else}
    <div class="card">
      <RankList items={ranked(data.kind, data.items)} start={(data.page - 1) * 50 + 1} />
    </div>
  {/if}
  <Pager current={data.page} more={data.items.length === 50} />
</div>
