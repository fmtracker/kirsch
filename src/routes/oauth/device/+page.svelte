<script lang="ts">
  import Button from "#lib/components/Button.svelte";
  import Consent from "#lib/components/Consent.svelte";
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";

  let { data, form } = $props();

  const decided = $derived(form && "decided" in form ? form.decided : null);
</script>

<Head title="Connect an app" description="Enter the code an app showed you." />

<div class="mx-auto flex max-w-md flex-col gap-5 py-6">
  {#if decided}
    <h1>{decided === "approve" ? "Connected" : "Request denied"}</h1>
    <p>
      {decided === "approve"
        ? "You can close this tab. The app finishes signing in within a few seconds."
        : "Nothing was shared. You can close this tab."}
    </p>
  {:else if data.request}
    <h1>Connect {data.request.name}?</h1>
    <Consent username={data.username} scope={data.request.scope} message={form?.message}>
      <p>
        <span class="text-white">{data.request.name}</span>, an app by
        <span class="text-white">{data.request.owner}</span>, showed the code
        <code class="font-mono text-white">{data.code}</code>. Only approve if you started this
        yourself.
      </p>
    </Consent>
  {:else}
    <h1>Connect an app</h1>
    <form class="card flex flex-col gap-4">
      <label class="flex flex-col gap-1 text-small font-medium text-white">
        Code the app showed you
        <input
          class="input font-mono uppercase"
          name="user_code"
          value={data.code}
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          required
        />
      </label>
      {#if data.problem}
        <Notice tone="error">{data.problem}</Notice>
      {/if}
      <Button type="submit" variant="primary">Continue</Button>
    </form>
  {/if}
</div>
