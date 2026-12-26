<script lang="ts">
  import Consent from "#lib/components/Consent.svelte";
  import Head from "#lib/components/Head.svelte";

  let { data, form } = $props();

  const decided = $derived(form && "decided" in form ? form.decided : null);
</script>

<Head title="Connect a Last.fm app" description="Let a Last.fm compatible app use your account." />

<div class="mx-auto flex max-w-md flex-col gap-5 py-6">
  {#if decided}
    <h1>{decided === "approve" ? "Connected" : "Request denied"}</h1>
    <p>
      {decided === "approve"
        ? "Go back to the app. You can close this tab."
        : "Nothing was shared."}
    </p>
  {:else}
    <h1>Allow this app?</h1>
    <Consent
      username={data.username}
      scope="scrobble read:private"
      message={form && "message" in form ? form.message : undefined}
    >
      {#if data.web}
        <p class="text-small text-smoke">You will be sent to</p>
        <p class="text-title text-white">{data.web.host}</p>
        {#if data.web.insecure}
          <p class="text-small text-fault">
            This address is plain http. Someone watching the network could take over the access.
          </p>
        {/if}
      {:else}
        <p>A program on your computer or phone asks to use your account.</p>
      {/if}
      <p>Only continue if you came from this address yourself.</p>
    </Consent>
  {/if}
</div>
