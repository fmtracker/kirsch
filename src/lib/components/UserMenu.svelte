<script lang="ts">
  import User from "@tabler/icons-svelte-runes/icons/user";
  import Playlists from "@tabler/icons-svelte-runes/icons/playlist";
  import Pencil from "@tabler/icons-svelte-runes/icons/pencil";
  import Settings from "@tabler/icons-svelte-runes/icons/settings";
  import LogOut from "@tabler/icons-svelte-runes/icons/logout";
  import { beforeNavigate } from "$app/navigation";
  import ChevronDown from "@tabler/icons-svelte-runes/icons/chevron-down";
  import { nameOf, type Person } from "#lib/people.ts";
  import Avatar from "./Avatar.svelte";

  let { user }: { user: Person } = $props();

  let menu: HTMLElement;
  let open = $state(false);

  const item =
    "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-small text-silver hover:bg-ash";

  beforeNavigate(() => menu.hidePopover());
</script>

<button
  type="button"
  popovertarget="user-menu"
  style:anchor-name="--user-menu"
  aria-expanded={open}
  class="flex min-h-11 max-w-60 items-center gap-2 rounded-full py-1 pr-3 pl-1.5 text-small font-medium text-white hover:bg-graphite"
>
  <Avatar person={user} size={32} />
  <span class="sr-only">Your account:</span>
  <span class="truncate">{nameOf(user)}</span>
  <ChevronDown
    size={16}
    aria-hidden="true"
    class="shrink-0 text-cloud transition-transform motion-reduce:transition-none {open
      ? 'rotate-180'
      : ''}"
  />
</button>
<div
  bind:this={menu}
  id="user-menu"
  popover="auto"
  class="popup menu w-56 [position-area:bottom_span-left]"
  ontoggle={(event) => (open = event.newState === "open")}
>
  <p class="truncate px-3 pt-2 pb-1 text-caption text-smoke">@{user.username}</p>
  <a class={item} href="/user/{user.username}">
    <User size={18} class="shrink-0 text-smoke" aria-hidden="true" />Your profile
  </a>
  <a class={item} href="/user/{user.username}/playlists">
    <Playlists size={18} class="shrink-0 text-smoke" aria-hidden="true" />Your playlists
  </a>
  <a class={item} href="/settings/profile">
    <Pencil size={18} class="shrink-0 text-smoke" aria-hidden="true" />Edit profile
  </a>
  <a class={item} href="/settings">
    <Settings size={18} class="shrink-0 text-smoke" aria-hidden="true" />Settings
  </a>
  <form method="POST" action="/logout" class="mt-1 border-t border-ash pt-1">
    <button type="submit" class={item}>
      <LogOut size={18} class="shrink-0 text-smoke" aria-hidden="true" />Sign out
    </button>
  </form>
</div>

<style>
  .menu {
    --inset: 6px;
    padding: var(--inset);
    /* The corners of the items plus the space around them, so that both curves share a centre. */
    border-radius: calc(var(--radius-lg) + var(--inset));
  }
  @media (prefers-reduced-motion: no-preference) {
    .menu {
      /* Out of the arrow of the button, and back into it. */
      transform-origin: calc(100% - 20px) 0;
      /* Firefox cannot delay `display: none`, so the closed menu is there and not visible. It is no
         longer a popover then, and needs to be told what it hangs from. */
      display: block;
      visibility: hidden;
      position-anchor: --user-menu;
      position-try-fallbacks: none;
      opacity: 0;
      scale: 0.9;
      transition:
        opacity 160ms ease-in,
        scale 160ms ease-in,
        visibility 160ms,
        overlay 160ms allow-discrete;
    }
    .menu:popover-open {
      visibility: visible;
      opacity: 1;
      scale: 1;
      transition-duration: 220ms;
      transition-timing-function: cubic-bezier(0.2, 0.9, 0.3, 1);
    }
  }
</style>
