<script lang="ts">
  import Home from "@tabler/icons-svelte-runes/icons/home";
  import HomeFilled from "@tabler/icons-svelte-runes/icons/home-filled";
  import Compass from "@tabler/icons-svelte-runes/icons/compass";
  import CompassFilled from "@tabler/icons-svelte-runes/icons/compass-filled";
  import Trophy from "@tabler/icons-svelte-runes/icons/trophy";
  import TrophyFilled from "@tabler/icons-svelte-runes/icons/trophy-filled";
  import Tags from "@tabler/icons-svelte-runes/icons/tags";
  import TagsFilled from "@tabler/icons-svelte-runes/icons/tags-filled";
  import Playlists from "@tabler/icons-svelte-runes/icons/playlist";
  import Settings from "@tabler/icons-svelte-runes/icons/settings";
  import Shield from "@tabler/icons-svelte-runes/icons/shield";
  import LogOut from "@tabler/icons-svelte-runes/icons/logout";
  import LogIn from "@tabler/icons-svelte-runes/icons/login";
  import UserPlus from "@tabler/icons-svelte-runes/icons/user-plus";
  import { afterNavigate } from "$app/navigation";
  import { page } from "$app/state";
  import Menu from "@tabler/icons-svelte-runes/icons/menu-2";
  import Search from "@tabler/icons-svelte-runes/icons/search";
  import X from "@tabler/icons-svelte-runes/icons/x";
  import { nameOf, type Person } from "#lib/people.ts";
  import Avatar from "./Avatar.svelte";
  import Button from "./Button.svelte";
  import QuickSearch from "./QuickSearch.svelte";
  import UserMenu from "./UserMenu.svelte";

  let { user }: { user: (Person & { is_admin: boolean }) | null } = $props();

  let search: QuickSearch;
  let menu: HTMLDialogElement;
  let scrollY = $state(0);

  const site = $derived(page.data.site);
  const links = $derived(
    user
      ? [
          { href: "/home", name: "Home", icon: { outline: Home, filled: HomeFilled } },
          {
            href: "/discover",
            name: "Discover",
            icon: { outline: Compass, filled: CompassFilled },
          },
          { href: "/charts", name: "Charts", icon: { outline: Trophy, filled: TrophyFilled } },
          { href: "/genres", name: "Genres", icon: { outline: Tags, filled: TagsFilled } },
        ]
      : [
          { href: "/charts", name: "Charts", icon: { outline: Trophy, filled: TrophyFilled } },
          { href: "/genres", name: "Genres", icon: { outline: Tags, filled: TagsFilled } },
        ],
  );
  const current = (href: string) =>
    page.url.pathname === href || page.url.pathname.startsWith(`${href}/`) ? "page" : undefined;
  const linkClass = (href: string) => [
    "flex items-center gap-2 rounded-full px-3 py-2 text-small font-medium",
    current(href) ? "text-accent" : "text-white hover:bg-graphite",
  ];

  afterNavigate(() => menu.close());
</script>

<svelte:window bind:scrollY />

<!-- Clear at the top of a page, where a blurred cover may reach behind it. -->
<header
  class={[
    "sticky top-0 z-20 transition-colors motion-reduce:transition-none",
    scrollY > 8 && "bg-void/80 backdrop-blur-lg",
  ]}
>
  <div class="page flex items-center gap-2 py-2">
    <a href={user ? "/home" : "/"} class="mr-2 flex min-h-11 items-center">
      <img src="/logo.png" alt={site.name} width="51" height="24" />
    </a>
    <nav aria-label="Site" class="hidden items-center gap-1 md:flex">
      {#each links as link (link.href)}
        {const Shown = $derived(current(link.href) ? link.icon.filled : link.icon.outline)}
        <a href={link.href} aria-current={current(link.href)} class={linkClass(link.href)}>
          <Shown size={18} aria-hidden="true" />{link.name}
        </a>
      {/each}
    </nav>
    <span class="flex-1"></span>
    <a
      href="/search"
      aria-label="Search"
      aria-keyshortcuts="/ Control+K"
      class="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full text-cloud hover:bg-graphite hover:text-white"
      onclick={(event) => {
        event.preventDefault();
        search.open();
      }}
    >
      <Search size={18} aria-hidden="true" />
    </a>
    <div class="hidden items-center gap-1 md:flex">
      {#if user}
        <UserMenu {user} />
      {:else}
        <Button href="/login" variant="ghost">Sign in</Button>
        {#if site.features.sign_ups}
          <Button href="/register" variant="white">Sign up</Button>
        {/if}
      {/if}
    </div>
    <a
      href="#site-footer"
      aria-label="Menu"
      class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-white hover:bg-graphite md:hidden"
      onclick={(event) => {
        event.preventDefault();
        menu.showModal();
      }}
    >
      <Menu size={20} aria-hidden="true" />
    </a>
  </div>
</header>

<dialog
  bind:this={menu}
  aria-label="Menu"
  class="m-0 h-dvh max-h-none w-screen max-w-none bg-void p-4"
>
  <div class="flex justify-end">
    <button
      type="button"
      aria-label="Close menu"
      class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-white hover:bg-graphite"
      onclick={() => menu.close()}
    >
      <X size={20} aria-hidden="true" />
    </button>
  </div>
  <nav aria-label="Menu" class="flex flex-col gap-1 text-sub">
    {#each links as link (link.href)}
      {const Shown = $derived(current(link.href) ? link.icon.filled : link.icon.outline)}
      <a
        href={link.href}
        aria-current={current(link.href)}
        class="flex items-center gap-3 rounded-lg px-3 py-3 text-white hover:bg-graphite"
      >
        <Shown
          size={22}
          class={current(link.href) ? "text-accent" : "text-smoke"}
          aria-hidden="true"
        />{link.name}
      </a>
    {/each}
    {#if user}
      <a
        href="/user/{user.username}"
        class="flex items-center gap-3 rounded-lg px-3 py-3 text-white hover:bg-graphite"
      >
        <Avatar person={user} size={32} />
        <span class="truncate">{nameOf(user)}</span>
      </a>
      <a
        href="/user/{user.username}/playlists"
        class="flex items-center gap-3 rounded-lg px-3 py-3 text-white hover:bg-graphite"
      >
        <Playlists size={22} class="shrink-0 text-smoke" aria-hidden="true" />Your playlists
      </a>
      <a
        href="/settings"
        class="flex items-center gap-3 rounded-lg px-3 py-3 text-white hover:bg-graphite"
      >
        <Settings size={22} class="shrink-0 text-smoke" aria-hidden="true" />Settings
      </a>
      {#if user.is_admin}
        <a
          href="/admin"
          class="flex items-center gap-3 rounded-lg px-3 py-3 text-white hover:bg-graphite"
        >
          <Shield size={22} class="shrink-0 text-smoke" aria-hidden="true" />Admin
        </a>
      {/if}
      <form method="POST" action="/logout">
        <button
          type="submit"
          class="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-white hover:bg-graphite"
        >
          <LogOut size={22} class="shrink-0 text-smoke" aria-hidden="true" />Sign out
        </button>
      </form>
    {:else}
      <a
        href="/login"
        class="flex items-center gap-3 rounded-lg px-3 py-3 text-white hover:bg-graphite"
      >
        <LogIn size={22} class="shrink-0 text-smoke" aria-hidden="true" />Sign in
      </a>
      {#if site.features.sign_ups}
        <a
          href="/register"
          class="flex items-center gap-3 rounded-lg px-3 py-3 text-white hover:bg-graphite"
        >
          <UserPlus size={22} class="shrink-0 text-smoke" aria-hidden="true" />Sign up
        </a>
      {/if}
    {/if}
  </nav>
</dialog>

<QuickSearch bind:this={search} />
