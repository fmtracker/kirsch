<script lang="ts">
  import { afterNavigate } from "$app/navigation";
  import ChevronDown from "@lucide/svelte/icons/chevron-down";
  import { nameOf, type Person } from "#lib/people.ts";
  import Avatar from "./Avatar.svelte";

  let { user }: { user: Person } = $props();

  let menu: HTMLElement;
  let open = $state(false);

  const item = "block w-full rounded-md px-3 py-2 text-left text-small text-silver hover:bg-ash";

  afterNavigate(() => menu.hidePopover());
</script>

<button
  type="button"
  popovertarget="user-menu"
  aria-expanded={open}
  class="flex min-h-11 max-w-60 items-center gap-2 rounded-full py-1 pr-3 pl-1.5 text-small font-medium text-white hover:bg-graphite"
>
  <Avatar person={user} size={32} />
  <span class="sr-only">Your account:</span>
  <span class="truncate">{nameOf(user)}</span>
  <ChevronDown
    size={16}
    aria-hidden="true"
    class={[
      "shrink-0 text-cloud transition-transform motion-reduce:transition-none",
      open && "rotate-180",
    ]}
  />
</button>
<div
  bind:this={menu}
  id="user-menu"
  popover="auto"
  class="popup w-56 [position-area:bottom_span-left]"
  ontoggle={(event) => (open = event.newState === "open")}
>
  <p class="truncate px-3 pt-2 pb-1 text-caption text-smoke">@{user.username}</p>
  <a class={item} href="/user/{user.username}">Your profile</a>
  <a class={item} href="/user/{user.username}/playlists">Your playlists</a>
  <a class={item} href="/settings/profile">Edit profile</a>
  <a class={item} href="/settings">Settings</a>
  <form method="POST" action="/logout" class="mt-1 border-t border-ash pt-1">
    <button type="submit" class={item}>Sign out</button>
  </form>
</div>
