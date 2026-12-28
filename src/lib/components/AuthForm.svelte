<script lang="ts">
  import { enhance } from "$app/forms";
  import { page } from "$app/state";
  import Button from "./Button.svelte";
  import Field from "./Field.svelte";
  import Head from "./Head.svelte";
  import Notice from "./Notice.svelte";

  type Props = { kind: "login" | "register"; form: { username: string; message: string } | null };
  let { kind, form }: Props = $props();

  const title = $derived(kind === "login" ? "Sign in" : "Create an account");
  // Where the visitor was going survives a change between the two forms.
  const other = $derived(`${kind === "login" ? "/register" : "/login"}${page.url.search}`);
  let busy = $state(false);
</script>

<Head {title} description="{title} to keep what you play." />

<div class="mx-auto flex max-w-sm flex-col gap-6 py-10">
  <h1>{title}</h1>
  <form
    method="POST"
    class="flex flex-col gap-4"
    {@attach enhance(() => {
      busy = true;
      return async ({ update, formElement }) => {
        await update();
        busy = false;
        const password = formElement.elements.namedItem("password");
        if (password instanceof HTMLInputElement) password.value = "";
      };
    })}
  >
    {#if form}
      <Notice tone="error">{form.message}</Notice>
    {:else if page.url.searchParams.has("reset")}
      <Notice>Your new password is set. Sign in with it.</Notice>
    {/if}
    <Field
      label="Username"
      name="username"
      value={form?.username ?? ""}
      hint={kind === "register" ? "2 to 32 letters, numbers, _ or -" : undefined}
      unfit="2 to 32 letters, numbers, _ or -"
      autocomplete="username"
      autocapitalize="off"
      spellcheck="false"
      pattern={"[A-Za-z0-9_\\-]{2,32}"}
      required
    />
    <Field
      label="Password"
      name="password"
      type="password"
      hint={kind === "register" ? "8 to 128 characters" : undefined}
      autocomplete={kind === "login" ? "current-password" : "new-password"}
      minlength={8}
      maxlength={128}
      required
    />
    <Button type="submit" variant="primary" {busy}>{title}</Button>
    {#if kind === "register"}
      <p class="text-small text-cloud">
        Keep it in a password manager. If you lose it, only an admin can give you a link to set a
        new one.
      </p>
    {/if}
  </form>
  {#if kind === "register" || page.data.site.features.sign_ups}
    <p class="text-small text-cloud">
      {kind === "login" ? "New here?" : "Have an account?"}
      <a class="link" href={other}>{kind === "login" ? "Create an account" : "Sign in"}</a>
    </p>
  {/if}
</div>
