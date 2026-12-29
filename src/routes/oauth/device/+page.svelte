<script lang="ts">
  import Button from "#lib/components/Button.svelte";
  import Consent from "#lib/components/Consent.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
  import Toast from "#lib/components/Toast.svelte";

  let { data, form } = $props();

  // Of its own, as a field forgets what was filled in when the data its value reads is loaded again.
  const code = $derived(data.code);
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
    <Consent username={data.username} scope={data.request.scope}>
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
      <Field
        label="Code the app showed you"
        name="user_code"
        value={code}
        class="font-mono uppercase"
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
        required
      />
      {#if data.problem}
        <Toast text={data.problem} />
      {/if}
      <Button type="submit" variant="primary">Continue</Button>
    </form>
  {/if}
</div>
