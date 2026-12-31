<script lang="ts">
  import { enhance } from "$app/forms";
  import AboutEditor from "#lib/components/AboutEditor.svelte";
  import AccentField from "#lib/components/AccentField.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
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
    background_blur: data.user.background_blur,
  }));
  const id = $props.id();
</script>

<Head title="Profile" description="How your {data.site.name} profile looks." />

<h1>Profile</h1>
<p><a class="link" href="/user/{data.user.username}">See your profile</a></p>

<ProfilePictures
  user={data.user}
  look={{ ...data.look, accent: draft.now.accent }}
  form="{id}-form"
  bind:blur={() => draft.now.background_blur, (value) => (draft.changes.background_blur = value)}
/>

<form id="{id}-form" method="POST" class="flex flex-col gap-5" {@attach enhance(draft.submit)}>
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
    <h2>About me</h2>
    <AboutEditor
      most={data.site.limits.about_length}
      bind:value={() => draft.now.about, (value) => (draft.changes.about = value)}
    />
    <details class="text-small text-cloud">
      <summary class="link">Where pictures may come from</summary>
      <p class="mt-2">
        {imageHosts.map((host) => host.replace("https://", "")).join(", ")}. A picture from
        elsewhere becomes a link, because its server could record who visits your profile.
      </p>
    </details>
  </section>
  <SaveBar {draft} />
</form>
