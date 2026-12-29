<script lang="ts">
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import ShoutMusic from "#lib/components/ShoutMusic.svelte";
  import Time from "#lib/components/Time.svelte";
  import { nameOf } from "#lib/people.ts";
  import Ask from "../../Ask.svelte";
  import Older from "../../Older.svelte";

  let { data } = $props();
</script>

<Head title="Shouts" description="What people wrote on profiles." />

{#if data.shouts.items.length === 0}
  <Empty>No shouts found.</Empty>
{:else}
  <ul class="card flex flex-col gap-5" aria-label="Shouts">
    {#each data.shouts.items as shout (shout.id)}
      <li class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <p class="text-small text-smoke">
            <a class="quiet-link text-white" href="/admin/users/{shout.author.username}">
              {nameOf(shout.author)}
            </a>
            to
            <a class="quiet-link text-silver" href="/admin/users/{shout.profile.username}">
              {nameOf(shout.profile)}
            </a>,
            <Time at={shout.created_at} now={data.now} timeZone={data.timeZone} />
          </p>
          <!-- As it was typed, so that a link shows where it leads. -->
          {#if shout.body}<p class="whitespace-pre-line" dir="auto">{shout.body}</p>{/if}
          {#if shout.item}
            <div class="mt-2"><ShoutMusic item={shout.item} /></div>
          {/if}
        </div>
        <Ask
          action="remove"
          fields={{ id: shout.id }}
          button="Remove"
          label="Remove the shout by {shout.author.username}"
          title="Remove this shout?"
          confirm="Remove shout"
        >
          What {nameOf(shout.author)} wrote is removed for good.
        </Ask>
      </li>
    {/each}
  </ul>
{/if}
<Older next={data.shouts.next} />
