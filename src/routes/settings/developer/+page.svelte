<script lang="ts">
  import { enhance } from "$app/forms";
  import { PUBLIC_API_URL } from "$app/env/public";
  import Button from "#lib/components/Button.svelte";
  import Copy from "#lib/components/Copy.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";

  let { data, form } = $props();

  const failed = $derived(form && "message" in form ? form : null);
  const kept = $derived(failed && "redirects" in failed ? failed : null);
</script>

<Head title="Developer" description="Register apps that use {data.site.name}." />

<h1>Developer</h1>
<p>
  Apps need no secret keys. They ask for access with OAuth, and their client id raises the read
  limit.
  <a class="link" href="{PUBLIC_API_URL}/openapi.yaml">Read the API description</a>.
</p>

{#if data.site.features.apps}
  <form
    method="POST"
    action="?/create"
    class="card flex flex-col items-start gap-3"
    {@attach enhance()}
  >
    <h2>Register an app</h2>
    <Field label="Name" name="name" value={kept?.name ?? ""} maxlength={100} required />
    <label class="flex w-full flex-col gap-1 text-small font-medium text-white">
      Redirect addresses
      <textarea name="redirect_uris" class="input font-mono" rows="3">{
        kept?.redirects ?? ""
      }</textarea>
      <span class="text-caption font-normal text-smoke">
        One per line, up to 5: https, http://127.0.0.1 or a reverse-domain scheme. None for the
        device flow.
      </span>
    </label>
    {#if failed}
      <Notice tone="error">{failed.message}</Notice>
    {/if}
    <Button type="submit">Register</Button>
  </form>
{:else}
  <p class="text-cloud">New apps are turned off for now. You can still delete yours.</p>
  {#if failed}
    <Notice tone="error">{failed.message}</Notice>
  {/if}
{/if}

{#each data.apps as app (app.id)}
  <section class="card flex flex-col items-start gap-3">
    <h2>{app.name}</h2>
    <div class="flex flex-col gap-1">
      <span class="text-caption text-smoke">Client id</span>
      <Copy value={app.client_id} label="the client id of {app.name}" />
    </div>
    {#if app.redirect_uris.length > 0}
      <ul class="font-mono text-small text-cloud">
        {#each app.redirect_uris as uri (uri)}
          <li>{uri}</li>
        {/each}
      </ul>
    {/if}
    <form method="POST" action="?/delete" {@attach enhance()}>
      <input type="hidden" name="id" value={app.id} />
      <Button type="submit" variant="danger" small>Delete {app.name}</Button>
    </form>
  </section>
{/each}
