<script lang="ts">
  import { enhance } from "$app/forms";
  import AccentField from "#lib/components/AccentField.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import ProfilePictures from "#lib/components/ProfilePictures.svelte";
  import SaveBar from "#lib/components/SaveBar.svelte";
  import Select from "#lib/components/Select.svelte";
  import { Draft } from "#lib/draft.svelte.ts";
  import { imageHosts } from "#lib/image-hosts.ts";

  let { data } = $props();

  const draft = new Draft(() => ({
    display_name: data.user.display_name ?? "",
    username: data.user.username,
    accent: data.user.accent ?? "default",
    about: data.about,
    country: data.user.country ?? "",
  }));
  const about = $derived(draft.now.about);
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

<Head title="Profile" description="How your {data.site.name} profile looks." />

<h1>Profile</h1>
<p><a class="link" href="/user/{data.user.username}">See your profile</a></p>

<ProfilePictures user={data.user} />

<form method="POST" class="flex flex-col gap-5" {@attach enhance(draft.submit)}>
  <section class="card flex flex-col items-start gap-3">
    <h2>Names</h2>
    <Field
      label="Display name"
      name="display_name"
      bind:value={() => draft.now.display_name, (value) => (draft.changes.display_name = value)}
      hint="Shown instead of your username. Up to 50 characters, or empty"
      maxlength={50}
      autocomplete="nickname"
    />
    <Field
      label="Username"
      name="username"
      bind:value={() => draft.now.username, (value) => (draft.changes.username = value)}
      hint="In the address of your profile, and what you sign in with"
      unfit="2 to 32 letters, numbers, _ or -"
      pattern={"[A-Za-z0-9_\\-]{2,32}"}
      autocomplete="username"
      autocapitalize="off"
      spellcheck="false"
      required
    />
    <p class="text-small text-cloud">
      A new username breaks links to your old address, and anyone can take the old name. Your
      players stay connected.
    </p>
  </section>

  <section class="card flex flex-col gap-3">
    <h2>Where you are from</h2>
    <Select
      label="Country"
      name="country"
      flags
      options={[{ value: "", name: "Not shown" }, ...data.countries]}
      bind:value={() => draft.now.country, (value) => (draft.changes.country = value)}
    />
    <p class="text-small text-cloud">Its flag shows next to your name, for everyone.</p>
  </section>

  <AccentField
    user={data.user}
    bind:value={() => draft.now.accent, (value) => (draft.changes.accent = value)}
  />

  <section class="card flex flex-col items-start gap-3">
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
      maxlength={data.site.limits.about_length}
      spellcheck="false"
      bind:value={() => about, (value) => (draft.changes.about = value)}
      placeholder={"# Hello\n\n**Shoegaze** and *trip hop*, mostly at night."}
    ></textarea>
    <details class="text-small text-cloud">
      <summary class="link">Where pictures may come from</summary>
      <p class="mt-2">
        {imageHosts.map((host) => host.replace("https://", "")).join(", ")}. A picture from
        elsewhere becomes a link, because its server could record who visits your profile.
      </p>
    </details>
    {#if problem}
      <Notice tone="error">{problem}</Notice>
    {:else if preview}
      <h3 class="mt-3 text-small font-medium">Preview</h3>
      <div class="about w-full rounded-lg bg-void p-4" dir="auto">
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- the server made it safe -->
        {@html preview}
      </div>
    {/if}
  </section>
  <SaveBar {draft} />
</form>
