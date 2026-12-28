<script lang="ts">
  import { page } from "$app/state";
  import AuthForm from "#lib/components/AuthForm.svelte";
  import Head from "#lib/components/Head.svelte";

  let { data, form } = $props();
</script>

{#if data.site.features.sign_ups}
  <AuthForm kind="register" form={form ?? null} />
{:else}
  <Head
    title="Sign-ups are closed"
    description="{data.site.name} takes no new accounts right now."
  />
  <div class="mx-auto flex max-w-sm flex-col gap-6 py-10">
    <h1>Sign-ups are closed</h1>
    <p>{data.site.name} takes no new accounts right now.</p>
    <p class="text-small text-cloud">
      Have an account? <a class="link" href="/login{page.url.search}">Sign in</a>
    </p>
  </div>
{/if}
