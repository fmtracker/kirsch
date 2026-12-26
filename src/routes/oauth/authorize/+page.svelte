<script lang="ts">
  import Consent from "#lib/components/Consent.svelte";
  import Head from "#lib/components/Head.svelte";

  let { data, form } = $props();
</script>

<Head title="Allow {data.app.name}" description="Decide what this app may do with your account." />

<div class="mx-auto flex max-w-md flex-col gap-5 py-6">
  <h1>Allow {data.app.name}?</h1>
  <Consent username={data.username} scope={data.scope} message={form?.message}>
    <p>
      <span class="text-white">{data.app.name}</span>, an app by
      <span class="text-white">{data.app.owner}</span>, asks to use your account. After your answer
      you return to <span class="font-medium text-white">{data.returnTo}</span>.
    </p>
  </Consent>
</div>
