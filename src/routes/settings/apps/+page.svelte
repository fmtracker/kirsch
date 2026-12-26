<script lang="ts">
  import { enhance } from "$app/forms";
  import Button from "#lib/components/Button.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import { date } from "#lib/format.ts";
  import { permissions } from "#lib/scopes.ts";

  let { data, form } = $props();
</script>

<Head title="Apps with access" description="Apps you allowed to use your account." />

<h1>Apps with access</h1>
{#if form && "message" in form}
  <Notice tone="error">{form.message}</Notice>
{/if}
{#if data.authorizations.length === 0}
  <Empty>No app has access to your account.</Empty>
{:else}
  <ul class="flex flex-col gap-5">
    {#each data.authorizations as app (app.client_id)}
      <li class="card flex flex-wrap items-start justify-between gap-4">
        <div class="min-w-0">
          <h2>{app.name}</h2>
          <p class="text-small text-smoke">
            By {app.owner}, approved {date(app.created_at, data.timeZone)}
          </p>
          <ul class="mt-2 list-disc pl-5 text-small">
            {#each permissions(app.scope) as permission (permission)}
              <li>{permission}</li>
            {/each}
          </ul>
        </div>
        <form method="POST" action="?/revoke" {@attach enhance()}>
          <input type="hidden" name="client_id" value={app.client_id} />
          <Button type="submit" variant="danger" small aria-label="Revoke access of {app.name}">
            Revoke access
          </Button>
        </form>
      </li>
    {/each}
  </ul>
{/if}
