<script lang="ts">
  import Avatar from "#lib/components/Avatar.svelte";
  import { nameOf, type Person } from "#lib/people.ts";

  /** Someone in a list, who leads to their page in the dashboard. */
  let { person }: { person: Person } = $props();
</script>

<Avatar {person} size={40} />
<div class="min-w-0 flex-1">
  <a class="quiet-link block truncate text-white" href="/admin/users/{person.username}">
    {nameOf(person)}
  </a>
  {#if person.display_name}
    <p class="truncate text-caption text-smoke">@{person.username}</p>
  {/if}
</div>
