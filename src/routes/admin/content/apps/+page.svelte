<script lang="ts">
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import Time from "#lib/components/Time.svelte";
  import { plural } from "#lib/format.ts";
  import { nameOf } from "#lib/people.ts";
  import Ask from "../../Ask.svelte";
  import Older from "../../Older.svelte";
  import Result from "../../Result.svelte";

  let { data } = $props();
</script>

<Head title="Apps" description="Apps that people registered." />

<Result of="remove" />
{#if data.apps.items.length === 0}
  <Empty>No apps found.</Empty>
{:else}
  <ul class="card flex flex-col gap-5" aria-label="Apps">
    {#each data.apps.items as app (app.id)}
      <li class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <p class="text-white">{app.name}</p>
          <p class="text-small text-smoke">
            By
            <a class="quiet-link text-silver" href="/admin/users/{app.owner.username}">
              {nameOf(app.owner)}
            </a>, {plural(app.users, "user")},
            <Time at={app.created_at} now={data.now} timeZone={data.timeZone} />
          </p>
        </div>
        <Ask
          action="remove"
          fields={{ id: app.id }}
          button="Remove"
          label="Remove {app.name}"
          title="Remove {app.name}?"
          confirm="Remove app"
        >
          Everyone who uses it is signed out of it. Its owner can register it again, with a new
          client id.
        </Ask>
      </li>
    {/each}
  </ul>
{/if}
<Older next={data.apps.next} />
