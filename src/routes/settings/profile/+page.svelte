<script lang="ts">
  import { enhance } from "$app/forms";
  import AccentForm from "#lib/components/AccentForm.svelte";
  import Button from "#lib/components/Button.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import PictureField from "#lib/components/PictureField.svelte";
  import { imageHosts } from "#lib/image-hosts.ts";

  let { data, form } = $props();

  const failed = (of: string) =>
    form && "message" in form && "of" in form && form.of === of ? form.message : null;
  const saved = (of: string) => form && "saved" in form && form.saved === of;

  let about = $derived(data.about);
  let preview = $state("");
  let problem = $state("");

  // The server makes the preview, so it is exactly what others will see.
  $effect(() => {
    const source = about;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/about", {
          method: "POST",
          headers: { "content-type": "application/octet-stream" },
          body: source,
          signal: stop.signal,
        });
        const answer = (await response.json()) as { html?: string; message?: string };
        preview = answer.html ?? "";
        problem = answer.message ?? "";
      } catch {
        if (!stop.signal.aborted) problem = "The preview could not be loaded";
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  });
</script>

<Head title="Profile" description="How your fmtracker profile looks." />

<h1>Profile</h1>
<p><a class="link" href="/user/{data.user.username}">See your profile</a></p>

<section class="card flex flex-col gap-8">
  <h2>Pictures</h2>
  <PictureField
    kind="avatar"
    label="Avatar"
    hint="The middle of the image is used, as a circle."
    user={data.user}
    current={data.user.avatar}
  />
  <PictureField
    kind="banner"
    label="Banner"
    hint="A wide image is best, such as 1600 by 400. The middle of it is used."
    user={data.user}
    current={data.user.banner}
  />
</section>

<AccentForm user={data.user} failed={failed("accent")} saved={saved("accent") === true} />

<form
  method="POST"
  action="?/names"
  class="card flex flex-col items-start gap-3"
  {@attach enhance(
    () =>
      ({ update }) =>
        update({ reset: false }),
  )}
>
  <h2>Names</h2>
  <Field
    label="Display name"
    name="display_name"
    value={data.user.display_name ?? ""}
    hint="Shown instead of your username. Up to 50 characters, or empty"
    maxlength={50}
    autocomplete="nickname"
  />
  <Field
    label="Username"
    name="username"
    value={data.user.username}
    hint="In the address of your profile, and what you sign in with"
    unfit="2 to 32 letters, numbers, _ or -"
    pattern={"[A-Za-z0-9_\\-]{2,32}"}
    autocomplete="username"
    autocapitalize="off"
    spellcheck="false"
    required
  />
  <p class="text-small text-cloud">
    A new username breaks links to your old address, and anyone can take the old name. Your players
    stay connected.
  </p>
  {#if failed("names")}
    <Notice tone="error">{failed("names")}</Notice>
  {:else if saved("names")}
    <Notice>Saved</Notice>
  {/if}
  <Button type="submit">Save names</Button>
</form>

<form
  method="POST"
  action="?/about"
  class="card flex flex-col items-start gap-3"
  {@attach enhance(
    () =>
      ({ update }) =>
        update({ reset: false }),
  )}
>
  <h2><label for="about">About me</label></h2>
  <p class="text-small text-cloud">
    Write in Markdown, with HTML and inline styles where you want more: headings, tables, columns,
    colours, gradients, and hidden parts with <code>&lt;details&gt;</code>. Scripts, forms and
    embedded pages are taken out.
  </p>
  <textarea
    id="about"
    name="about"
    class="input min-h-48 font-mono text-small"
    maxlength={10_000}
    spellcheck="false"
    bind:value={about}
    placeholder={"# Hello\n\n**Shoegaze** and *trip hop*, mostly at night."}
  ></textarea>
  <details class="text-small text-cloud">
    <summary class="link">Where pictures may come from</summary>
    <p class="mt-2">
      {imageHosts.map((host) => host.replace("https://", "")).join(", ")}. A picture from elsewhere
      becomes a link, because its server could record who visits your profile.
    </p>
  </details>
  {#if failed("about")}
    <Notice tone="error">{failed("about")}</Notice>
  {:else if saved("about")}
    <Notice>Saved</Notice>
  {/if}
  <Button type="submit">Save about me</Button>
  {#if problem}
    <Notice tone="error">{problem}</Notice>
  {:else if preview}
    <h3 class="mt-3 text-small font-medium">Preview</h3>
    <div class="about w-full rounded-lg bg-void p-4" dir="auto">
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- the server made it safe -->
      {@html preview}
    </div>
  {/if}
</form>
