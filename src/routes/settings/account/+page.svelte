<script lang="ts">
  import { enhance } from "$app/forms";
  import Button from "#lib/components/Button.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import SaveBar from "#lib/components/SaveBar.svelte";
  import { Draft } from "#lib/draft.svelte.ts";

  let { data, form } = $props();

  const draft = new Draft(() => ({ private: data.user.is_private }));

  const failed = (of: string) =>
    form && "message" in form && "of" in form && form.of === of ? form.message : null;
</script>

<Head title="Account" description="Your {data.site.name} account." />

<h1>Account</h1>

<form
  method="POST"
  action="?/privacy"
  class="card flex flex-col items-start gap-3"
  {@attach enhance(draft.submit)}
>
  <h2>Privacy</h2>
  <label class="flex items-center gap-3 text-white">
    <input
      type="checkbox"
      name="private"
      bind:checked={() => draft.now.private, (value) => (draft.changes.private = value)}
    />
    Private profile
  </label>
  <p class="text-small text-cloud">
    A private profile looks like a missing one to everyone else. You are left out of charts of
    listeners and of people with shared taste. Totals still count your plays, without your name.
  </p>
  <SaveBar {draft} />
</form>

<form
  method="POST"
  action="?/password"
  class="card flex flex-col items-start gap-3"
  {@attach enhance()}
>
  <h2>Change password</h2>
  <p class="text-small text-cloud">This signs you out everywhere else.</p>
  <input
    type="text"
    name="username"
    value={data.user.username}
    autocomplete="username"
    class="hidden"
    readonly
  />
  <Field
    label="Current password"
    type="password"
    name="current"
    autocomplete="current-password"
    required
  />
  <Field
    label="New password"
    type="password"
    name="new"
    hint="8 to 128 characters"
    autocomplete="new-password"
    minlength={8}
    maxlength={128}
    required
  />
  {#if failed("password")}
    <Notice tone="error">{failed("password")}</Notice>
  {:else if form && "saved" in form && form.saved === "password"}
    <Notice>Password changed</Notice>
  {/if}
  <Button type="submit">Change password</Button>
</form>

<form
  method="POST"
  action="?/delete"
  class="card flex flex-col items-start gap-3"
  {@attach enhance()}
>
  <h2>Delete account</h2>
  <p class="text-small text-cloud">
    Your profile, plays, loves, corrections, covers, shouts, playlists and apps are removed for
    good. There is no way back.
    <a class="link" href="/settings/import">Export them first</a>.
  </p>
  <Field
    label="Type {data.user.username} to confirm"
    name="username"
    autocomplete="off"
    autocapitalize="off"
    required
  />
  <Field
    label="Password"
    type="password"
    name="password"
    autocomplete="current-password"
    required
  />
  {#if failed("delete")}
    <Notice tone="error">{failed("delete")}</Notice>
  {/if}
  <Button type="submit" variant="danger">Delete my account</Button>
</form>
