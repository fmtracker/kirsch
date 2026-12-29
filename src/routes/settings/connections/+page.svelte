<script lang="ts">
  import { enhance } from "$app/forms";
  import Button from "#lib/components/Button.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import SaveBar from "#lib/components/SaveBar.svelte";
  import Time from "#lib/components/Time.svelte";
  import { Draft } from "#lib/draft.svelte.ts";
  import { serviceOf } from "#lib/services.ts";

  let { data, form } = $props();

  // By the name of the box and the service, as one bar saves them all.
  const draft = new Draft(() =>
    Object.fromEntries(
      data.services.flatMap(({ service, connection }) => [
        [`shown ${service}`, connection?.shown ?? false],
        [`scrobbles ${service}`, connection?.scrobbles ?? false],
      ]),
    ),
  );

  const busy = (service: string) =>
    `${serviceOf(service).name} is not taking requests from your app right now. Try again later.`;
  const problem = $derived.by(() => {
    if (form && "busy" in form && form.busy) return busy(form.busy);
    if (form || !data.back.service || !data.back.result || data.back.result === "connected")
      return null;
    const { name } = serviceOf(data.back.service);
    if (data.back.result === "denied")
      return `${name} was not connected, because it was not allowed there.`;
    if (data.back.result === "refused")
      return `${name} does not let this account use the app. The owner of the app needs Premium, and has to add anyone else under User Management.`;
    if (data.back.result === "stale") return "That took too long. Connect again.";
    return busy(data.back.service);
  });
</script>

<Head title="Connections" description="Your accounts at other services." />

{#snippet box(name: string, service: string, label: string)}
  {const key = $derived(`${name} ${service}`)}
  <label class="flex items-center gap-3 text-white">
    <input
      type="checkbox"
      {name}
      value={service}
      form="connections"
      bind:checked={() => draft.now[key] ?? false, (value) => (draft.changes[key] = value)}
    />
    {label}
  </label>
{/snippet}

<h1>Connections</h1>
{#if form && "message" in form && !("of" in form)}
  <Notice tone="error">{form.message}</Notice>
{:else if problem}
  <Notice tone="error">{problem}</Notice>
{/if}

{#if !data.site.features.connections}
  <p class="text-cloud">
    New connections are turned off for now. You can still change or remove the ones you have.
  </p>
{/if}
{#if data.services.length === 0}
  <Empty>No service can be connected yet.</Empty>
{/if}
{#each data.services as { service, available, redirect_uri, can_scrobble, connection } (service)}
  {const { name, icon: Mark, steps: Steps } = $derived(serviceOf(service))}
  <section class="card flex flex-col items-start gap-4" aria-labelledby="{service}-title">
    <div class="flex w-full flex-wrap items-center gap-3">
      <Mark size={28} weight="fill" aria-hidden="true" class="shrink-0 text-white" />
      <div class="min-w-0 flex-1">
        <h2 id="{service}-title">{name}</h2>
        {#if connection}
          <p class="truncate text-small text-smoke">
            Connected as
            {#if connection.account_url}
              <a class="link" href={connection.account_url} rel="noreferrer">
                {connection.account_name}
              </a>
            {:else}
              {connection.account_name}
            {/if}
          </p>
        {/if}
      </div>
      {#if connection}
        <form method="POST" action="?/disconnect" {@attach enhance()}>
          <input type="hidden" name="service" value={service} />
          <Button type="submit" variant="danger" small aria-label="Disconnect {name}">
            Disconnect
          </Button>
        </form>
      {/if}
    </div>

    {#if !connection || connection.expired}
      {#if connection}
        <Notice tone="error">{name} no longer lets us in. Connect again to go on.</Notice>
      {:else if Steps && redirect_uri && data.site.features.connections}
        <Steps redirectUri={redirect_uri} />
      {/if}
      {#if available && data.site.features.connections}
        <form
          method="POST"
          action="?/connect"
          class="flex w-full max-w-md flex-col items-start gap-4"
          {@attach enhance(
            () =>
              ({ update }) =>
                update({ reset: false }),
          )}
        >
          <input type="hidden" name="service" value={service} />
          <Field
            class="w-full font-mono"
            label="Client ID"
            name="client_id"
            value={connection?.client_id ?? ""}
            required
            pattern="[0-9a-fA-F]{'{32}'}"
            unfit="It has 32 characters, from 0 to 9 and a to f"
            hint="If {name} shows an error instead of asking you, check this and the redirect URI."
            autocomplete="off"
            spellcheck="false"
          />
          <Button type="submit" variant="primary">
            {connection ? "Connect again" : `Connect ${name}`}
          </Button>
        </form>
      {/if}
    {/if}

    {#if connection}
      <div class="flex flex-col items-start gap-3">
        <input type="hidden" name="service" value={service} form="connections" />
        {#if can_scrobble}
          <input type="hidden" name="can_scrobble" value={service} form="connections" />
          {@render box("scrobbles", service, "Count what I play there")}
        {/if}
        {@render box("shown", service, "Show it on my profile")}
      </div>
      {#if can_scrobble && connection.scrobbles && !connection.expired}
        <p class="text-small text-smoke">
          {#if connection.checked_at}
            Last checked
            <Time at={connection.checked_at} now={data.now} timeZone={data.timeZone} />.
          {/if}
          Plays appear a few minutes after they end, up to a quarter of an hour after a break.
        </p>
      {/if}
    {/if}
  </section>
{/each}

{#if data.services.some(({ connection }) => connection)}
  <form id="connections" method="POST" action="?/save" {@attach enhance(draft.submit)}>
    <SaveBar {draft} />
  </form>
{/if}
