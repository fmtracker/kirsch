<script lang="ts">
  import { enhance } from "$app/forms";
  import Avatar from "#lib/components/Avatar.svelte";
  import Button from "#lib/components/Button.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import Stat from "#lib/components/Stat.svelte";
  import { nameOf } from "#lib/people.ts";

  let { data, form } = $props();

  const stats = $derived([
    { label: "Users", value: data.overview.users },
    { label: "New users", value: data.overview.new_users, note: "In 7 days" },
    { label: "Active users", value: data.overview.active_users, note: "With a play in 7 days" },
    { label: "Listening now", value: data.overview.listening_now },
    { label: "Plays today", value: data.overview.plays_day, note: "In 24 hours" },
    { label: "Plays this week", value: data.overview.plays_week, note: "In 7 days" },
    { label: "Tracks to look up", value: data.overview.lookups_waiting, note: "At MusicBrainz" },
    { label: "Imports to finish", value: data.overview.imports_waiting },
  ]);
</script>

<Head title="Admin" description="Numbers about this server, and who runs it." />

<div class="flex flex-col gap-8">
  <h1>Admin</h1>

  <dl class="card grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
    {#each stats as stat (stat.label)}<Stat {...stat} />{/each}
  </dl>

  <section class="card flex flex-col gap-5" aria-labelledby="admins-title">
    <div>
      <h2 id="admins-title">Admins</h2>
      <p class="text-small text-cloud">They see this page, and add and remove each other.</p>
    </div>
    {#if form && "message" in form}
      <Notice tone="error">{form.message}</Notice>
    {/if}
    <ul class="flex flex-col gap-3">
      {#each data.admins as admin (admin.username)}
        <li class="flex items-center gap-3">
          <Avatar person={admin} size={40} />
          <div class="min-w-0 flex-1">
            <a class="quiet-link block truncate text-white" href="/user/{admin.username}">
              {nameOf(admin)}
            </a>
            {#if admin.display_name}
              <p class="truncate text-caption text-smoke">@{admin.username}</p>
            {/if}
          </div>
          <form method="POST" action="?/remove" {@attach enhance()}>
            <input type="hidden" name="username" value={admin.username} />
            <Button type="submit" variant="danger" small aria-label="Remove {admin.username}">
              Remove
            </Button>
          </form>
        </li>
      {/each}
    </ul>
    <form
      method="POST"
      action="?/add"
      class="flex max-w-md flex-col items-start gap-3"
      {@attach enhance()}
    >
      <Field
        class="w-full"
        label="Username"
        name="username"
        hint="They become an admin at once"
        unfit="2 to 32 letters, numbers, _ or -"
        pattern={"[A-Za-z0-9_\\-]{2,32}"}
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        required
      />
      <Button type="submit" variant="primary">Add admin</Button>
    </form>
  </section>
</div>
