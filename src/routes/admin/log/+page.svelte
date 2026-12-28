<script lang="ts">
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import Time from "#lib/components/Time.svelte";
  import Older from "../Older.svelte";

  let { data } = $props();
</script>

<Head title="Log" description="What admins did on this server." />

<h1>Log</h1>

{#if data.entries.length === 0}
  <Empty>No admin did anything yet.</Empty>
{:else}
  <ul class="card flex flex-col gap-4" aria-label="Log">
    {#each data.entries as entry (entry.id)}
      <li>
        <p>
          <a class="quiet-link text-white" href="/admin/users/{entry.admin}">{entry.admin}</a>
          {entry.verb}
          {#if entry.href}
            <a class="quiet-link text-white" href={entry.href}>{entry.target}</a>
          {:else}
            <span class="text-white">{entry.target}</span>
          {/if}
        </p>
        {#if entry.detail}
          <p class="text-small whitespace-pre-line text-cloud" dir="auto">{entry.detail}</p>
        {/if}
        <p class="text-caption text-smoke">
          <Time at={entry.at} now={data.now} timeZone={data.timeZone} />
        </p>
      </li>
    {/each}
  </ul>
{/if}
<Older next={data.next} />
