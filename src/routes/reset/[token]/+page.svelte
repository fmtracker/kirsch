<script lang="ts">
  import { enhance } from "$app/forms";
  import Button from "#lib/components/Button.svelte";
  import Field from "#lib/components/Field.svelte";
  import Notice from "#lib/components/Notice.svelte";

  let { data, form } = $props();

  let busy = $state(false);
</script>

<!-- Without `Head`, which would write this secret address into the page. -->
<svelte:head>
  <title>Set a new password · {data.site.name}</title>
  <meta name="robots" content="noindex" />
  <!-- With `no-referrer` a form sent without JavaScript has no origin, and is refused. -->
  <noscript><meta name="referrer" content="same-origin" /></noscript>
</svelte:head>

<div class="mx-auto flex max-w-sm flex-col gap-6 py-10">
  <h1>Set a new password</h1>
  <form
    method="POST"
    class="flex flex-col gap-4"
    {@attach enhance(() => {
      busy = true;
      return async ({ update }) => {
        await update();
        busy = false;
      };
    })}
  >
    {#if form}
      <Notice tone="error">{form.message}</Notice>
    {/if}
    <Field
      label="New password"
      name="new"
      type="password"
      hint="8 to 128 characters"
      autocomplete="new-password"
      minlength={8}
      maxlength={128}
      required
    />
    <Field
      label="New password again"
      name="again"
      type="password"
      autocomplete="new-password"
      minlength={8}
      maxlength={128}
      required
    />
    <Button type="submit" variant="primary" {busy}>Set password</Button>
    <p class="text-small text-cloud">This signs you out everywhere.</p>
  </form>
</div>
