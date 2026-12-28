<script lang="ts">
  import { enhance } from "$app/forms";
  import Button from "#lib/components/Button.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
  import Ask from "../Ask.svelte";
  import Person from "../Person.svelte";
  import Result from "../Result.svelte";
  import RoleForm from "../RoleForm.svelte";

  let { data } = $props();
</script>

<Head title="Admins" description="Who runs this server." />

<h1>Admins</h1>
<p>Moderators suspend users and remove what they wrote. Owners may do everything here.</p>

<Result of="role" />

<ul class="card flex flex-col gap-4" aria-label="Admins">
  {#each data.admins as admin (admin.username)}
    {const other = $derived(admin.role === "owner" ? "moderator" : "owner")}
    <li class="flex flex-wrap items-center gap-3">
      <Person person={admin} />
      <span class="chip">{admin.role === "owner" ? "Owner" : "Moderator"}</span>
      <div class="flex flex-wrap gap-2 max-sm:w-full">
        <form method="POST" action="?/role" {@attach enhance()}>
          <input type="hidden" name="username" value={admin.username} />
          <input type="hidden" name="role" value={other} />
          <Button type="submit" small aria-label="Make {admin.username} {other}">
            Make {other}
          </Button>
        </form>
        <Ask
          action="role"
          fields={{ username: admin.username, role: "none" }}
          button="Remove"
          label="Remove {admin.username}"
          title="Take the role of {admin.username}?"
          confirm="Take the role"
        >
          They keep their account, and do not see these pages any more.
        </Ask>
      </div>
    </li>
  {/each}
</ul>

<section class="card flex flex-col gap-4" aria-labelledby="add-title">
  <h2 id="add-title">Add an admin</h2>
  <RoleForm role={null} button="Add admin">
    <Field
      label="Username"
      name="username"
      hint="They get the role at once"
      unfit="2 to 32 letters, numbers, _ or -"
      pattern={"[A-Za-z0-9_\\-]{2,32}"}
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      required
    />
  </RoleForm>
</section>
