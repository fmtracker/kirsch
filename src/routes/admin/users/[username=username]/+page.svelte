<script lang="ts">
  import { enhance } from "$app/forms";
  import { afterNavigate } from "$app/navigation";
  import { defaultAccent } from "#lib/accent.ts";
  import Avatar from "#lib/components/Avatar.svelte";
  import Button from "#lib/components/Button.svelte";
  import ColorPicker from "#lib/components/ColorPicker.svelte";
  import Copy from "#lib/components/Copy.svelte";
  import Field from "#lib/components/Field.svelte";
  import Flag from "#lib/components/Flag.svelte";
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import SaveBar from "#lib/components/SaveBar.svelte";
  import Select from "#lib/components/Select.svelte";
  import Stat from "#lib/components/Stat.svelte";
  import Time from "#lib/components/Time.svelte";
  import { Draft } from "#lib/draft.svelte.ts";
  import { date } from "#lib/format.ts";
  import { nameOf, ownImage } from "#lib/people.ts";
  import { bannerShape } from "#lib/picture.ts";
  import Ask from "../../Ask.svelte";
  import RoleForm from "../../RoleForm.svelte";

  let { data, form } = $props();

  const person = $derived(data.person);
  const name = $derived(nameOf(person));
  const owner = $derived(data.role === "owner");
  const suspended = $derived(person.suspended_at !== null);

  const stored = $derived({
    display_name: person.display_name ?? "",
    username: person.username,
    country: person.country ?? "",
    accent: person.accent ?? "default",
    about: person.about ?? "",
  });
  const draft = new Draft(() => stored);
  const accent = $derived(draft.now.accent);
  const ownColor = $derived(!["default", "banner", "cover", "week"].includes(accent));
  // A new username is another page, which this one becomes.
  afterNavigate(draft.reset);

  const counts = $derived([
    { label: "Plays", value: person.plays },
    { label: "Followers", value: person.followers },
    { label: "Following", value: person.following },
    { label: "Shouts", value: person.shouts },
    { label: "Playlists", value: person.playlists },
    { label: "Players", value: person.players },
    { label: "Sessions", value: person.sessions },
    { label: "Apps", value: person.apps },
    { label: "Connections", value: person.connections },
  ]);
</script>

<Head title="{person.username}: admin" description="The account of {person.username}." />

<div class="flex items-center gap-4">
  <Avatar {person} size={72} />
  <div class="min-w-0">
    <h1>
      {name}{#if person.country}&nbsp;<Flag country={person.country} />{/if}
    </h1>
    <p class="text-small text-smoke">
      <a class="quiet-link" href="/user/{person.username}">@{person.username}</a>, since
      {date(person.created_at, data.timeZone)}
    </p>
  </div>
</div>
{#if person.role || person.is_private}
  <p class="flex flex-wrap gap-2">
    {#if person.role}
      <span class="chip">{person.role === "owner" ? "Owner" : "Moderator"}</span>
    {/if}
    {#if person.is_private}<span class="chip">Private</span>{/if}
  </p>
{/if}
{#if person.suspended_at !== null}
  <Notice>
    Suspended
    <Time
      at={person.suspended_at}
      now={data.now}
      timeZone={data.timeZone}
    />{person.suspended_reason ? `: ${person.suspended_reason}` : ""}
  </Notice>
{/if}

<section class="card flex flex-col gap-6" aria-labelledby="counts-title">
  <h2 id="counts-title">Account</h2>
  <dl class="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
    {#each counts as stat (stat.label)}<Stat {...stat} />{/each}
  </dl>
  <p class="text-small text-cloud">
    {#if person.last_play_at !== null}
      Last play <Time at={person.last_play_at} now={data.now} timeZone={data.timeZone} />
    {:else}
      Nothing played yet
    {/if}
  </p>
</section>

{#if data.mayModerate}
  <section class="card flex flex-col items-start gap-5" aria-labelledby="moderate-title">
    <h2 id="moderate-title">Moderation</h2>
    {#if person.banner}
      <img
        src={ownImage(person.banner)}
        alt="Banner of {name}"
        class={["w-full rounded-xl object-cover", bannerShape]}
      />
    {/if}
    {#if person.background}
      <img
        src={ownImage(person.background)}
        alt="Background of {name}"
        class="aspect-video w-full max-w-sm rounded-xl object-cover"
      />
    {/if}
    <div class="flex flex-wrap gap-2">
      {#if person.avatar}
        <Ask action="avatar" button="Remove avatar" title="Remove the avatar?" confirm="Remove">
          The picture of {name} is removed for good. They can choose a new one.
        </Ask>
      {/if}
      {#if person.banner}
        <Ask action="banner" button="Remove banner" title="Remove the banner?" confirm="Remove">
          The banner of {name} is removed for good. They can choose a new one.
        </Ask>
      {/if}
      {#if person.background}
        <Ask
          action="background"
          button="Remove background"
          title="Remove the background?"
          confirm="Remove"
        >
          The background of {name} is removed for good. They can choose a new one.
        </Ask>
      {/if}
      <Ask action="pins" button="Empty the shelf" title="Empty the shelf?" confirm="Empty it">
        The albums and the track that {name} pinned are removed with their notes. They can pin new
        ones.
      </Ask>
      <Ask action="eras" button="Remove the eras" title="Remove the eras?" confirm="Remove them">
        The names, notes and banners {name} gave to parts of their history are removed for good. The
        plays stay.
      </Ask>
    </div>
    {#if suspended}
      <form method="POST" action="?/unsuspend" {@attach enhance()}>
        <Button type="submit">Lift the suspension</Button>
      </form>
    {:else if data.own}
      <p class="text-small text-cloud">You cannot suspend yourself.</p>
    {:else}
      <form
        method="POST"
        action="?/suspend"
        class="flex w-full max-w-md flex-col items-start gap-3"
        {@attach enhance()}
      >
        <Field
          class="w-full"
          label="Reason for a suspension"
          name="reason"
          hint="They read it when they try to sign in. Up to 200 characters, or empty"
          maxlength={200}
          autocomplete="off"
        />
        <Button type="submit" variant="danger">Suspend {person.username}</Button>
      </form>
    {/if}
  </section>
{/if}

{#if owner}
  <section class="card flex flex-col items-start gap-4" aria-labelledby="access-title">
    <div>
      <h2 id="access-title">Access</h2>
      <p class="text-small text-cloud">
        For someone who forgot their password, make a link and send it to them. It works once,
        within 24 hours, and a new one replaces it.
      </p>
    </div>
    <div class="flex flex-wrap gap-2">
      <form method="POST" action="?/reset" {@attach enhance()}>
        <Button type="submit" small>Make a password reset link</Button>
      </form>
      <Ask
        action="signOut"
        button="Sign out everywhere"
        title="Sign {name} out everywhere?"
        confirm="Sign out"
      >
        Browsers, players and apps lose their access, and have to be connected again.
      </Ask>
    </div>
    {#if form && "link" in form && form.link}
      <div class="flex max-w-full flex-col gap-2" role="status">
        <p class="text-white">Copy the link now, it is not shown again.</p>
        <Copy value={form.link} label="the reset link" />
        <p class="text-small text-cloud">
          It works until
          {date(form.expires_at, data.timeZone)}. Whoever has it can take over the account.
        </p>
      </div>
    {/if}
  </section>

  <form
    method="POST"
    action="?/edit"
    class="card flex flex-col gap-4"
    aria-labelledby="edit-title"
    {@attach enhance(draft.submit)}
  >
    <h2 id="edit-title">Profile</h2>
    {#each Object.entries(stored) as [key, value] (key)}
      <input type="hidden" name="was:{key}" {value} />
    {/each}
    <Field
      label="Display name"
      name="display_name"
      bind:value={() => draft.now.display_name, (value) => (draft.changes.display_name = value)}
      hint="Up to 50 characters, or empty"
      maxlength={50}
      autocomplete="off"
    />
    <Field
      label="Username"
      name="username"
      bind:value={() => draft.now.username, (value) => (draft.changes.username = value)}
      hint="They sign in with it. A new one breaks links to the old address"
      unfit="2 to 32 letters, numbers, _ or -"
      pattern={"[A-Za-z0-9_\\-]{2,32}"}
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      required
    />
    <Select
      label="Country"
      name="country"
      flags
      options={[{ value: "", name: "Not shown" }, ...data.countries]}
      bind:value={() => draft.now.country, (value) => (draft.changes.country = value)}
    />
    <input type="hidden" name="accent" value={accent} />
    <Select
      label="Accent color"
      name="accent_choice"
      options={[
        { value: "default", name: "Default" },
        { value: "banner", name: "From the banner" },
        { value: "cover", name: "From what they play" },
        { value: "week", name: "From their week" },
        { value: "custom", name: "Own color" },
      ]}
      bind:value={
        () => (ownColor ? "custom" : accent),
        (value) => {
          if (value !== "custom") draft.changes.accent = value;
          else if (!ownColor) draft.changes.accent = defaultAccent;
        }
      }
    />
    {#if ownColor}
      <ColorPicker
        name="custom"
        bind:value={() => accent, (value) => (draft.changes.accent = value)}
      />
    {/if}
    <div class="flex flex-col gap-1">
      <label for="about" class="text-small font-medium text-white">About</label>
      <textarea
        id="about"
        name="about"
        class="input font-mono text-small"
        rows="6"
        spellcheck="false"
        bind:value={() => draft.now.about, (value) => (draft.changes.about = value)}
      ></textarea>
    </div>
    <SaveBar {draft} />
  </form>

  <section class="card flex flex-col gap-4" aria-labelledby="role-title">
    <div>
      <h2 id="role-title">Role</h2>
      <p class="text-small text-cloud">
        Moderators suspend users and remove what they wrote. Owners may do everything here.
      </p>
    </div>
    <RoleForm username={person.username} role={person.role} button="Set role" />
  </section>

  <section class="card flex flex-col items-start gap-3" aria-labelledby="delete-title">
    <h2 id="delete-title">Delete account</h2>
    {#if data.own || person.role}
      <p class="text-small text-cloud">
        {data.own
          ? "Your own account is deleted in your settings."
          : "Admins cannot be deleted. Remove the role first."}
      </p>
    {:else}
      <p class="text-small text-cloud">
        The profile, plays, loves, covers, shouts, playlists and apps of {name} are removed for
        good. There is no way back.
      </p>
      <form
        method="POST"
        action="?/delete"
        class="flex flex-col items-start gap-3"
        {@attach enhance()}
      >
        <Field
          label="Type {person.username} to confirm"
          name="username"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          required
        />
        <Button type="submit" variant="danger">Delete {person.username}</Button>
      </form>
    {/if}
  </section>
{/if}
