<script lang="ts">
  import { page } from "$app/state";
  import Empty from "#lib/components/Empty.svelte";
  import Filter from "#lib/components/Filter.svelte";
  import Head from "#lib/components/Head.svelte";
  import { date } from "#lib/format.ts";
  import { withQuery } from "#lib/page.ts";
  import Older from "../Older.svelte";
  import Person from "../Person.svelte";
  import SearchBox from "../SearchBox.svelte";

  let { data } = $props();

  const filters = [
    { value: "all", name: "All" },
    { value: "suspended", name: "Suspended" },
    { value: "staff", name: "Admins" },
  ] as const;
</script>

<Head title="Users" description="Everyone with an account on this server." />

<h1>Users</h1>

<SearchBox
  label="Search by username or name"
  q={data.q}
  keep={{ filter: data.filter === "all" ? null : data.filter }}
/>
<Filter
  label="Which users"
  options={filters.map(({ value, name }) => ({
    href: withQuery(page.url, { filter: value === "all" ? null : value, before: null }),
    name,
    current: value === data.filter,
  }))}
/>

{#if data.users.items.length === 0}
  <Empty>No users found.</Empty>
{:else}
  <ul class="card flex flex-col gap-4" aria-label="Users">
    {#each data.users.items as user (user.id)}
      <li class="flex flex-wrap items-center gap-3">
        <Person person={user} />
        <div class="flex flex-wrap items-center gap-2 max-sm:w-full">
          {#if user.role}
            <span class="chip">{user.role === "owner" ? "Owner" : "Moderator"}</span>
          {/if}
          {#if user.suspended_at !== null}<span class="chip">Suspended</span>{/if}
          {#if user.is_private}<span class="chip">Private</span>{/if}
          <span class="text-caption text-smoke">Since {date(user.created_at, data.timeZone)}</span>
        </div>
      </li>
    {/each}
  </ul>
{/if}
<Older next={data.users.next} />
