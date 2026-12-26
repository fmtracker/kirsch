<script lang="ts">
  import { afterNavigate } from "$app/navigation";
  import { page } from "$app/state";
  import Menu from "@lucide/svelte/icons/menu";
  import Search from "@lucide/svelte/icons/search";
  import X from "@lucide/svelte/icons/x";
  import Button from "./Button.svelte";
  import QuickSearch from "./QuickSearch.svelte";

  let { username }: { username: string | null } = $props();

  let search: QuickSearch;
  let menu: HTMLDialogElement;
  let scrollY = $state(0);

  const links = $derived(
    username
      ? [
          { href: "/home", name: "Home" },
          { href: "/discover", name: "Discover" },
          { href: "/charts", name: "Charts" },
          { href: "/genres", name: "Genres" },
        ]
      : [
          { href: "/charts", name: "Charts" },
          { href: "/genres", name: "Genres" },
        ],
  );
  const current = (href: string) =>
    page.url.pathname === href || page.url.pathname.startsWith(`${href}/`) ? "page" : undefined;
  const linkClass = (href: string) => [
    "rounded-full px-3 py-2 text-small font-medium",
    current(href) ? "text-accent" : "text-white hover:bg-graphite",
  ];

  afterNavigate(() => menu.close());
</script>

<svelte:window bind:scrollY />

<!-- Clear at the top of a page, where a blurred cover may reach behind it. -->
<header
  class={[
    "sticky top-0 z-20 transition-colors motion-reduce:transition-none",
    scrollY > 8 && "bg-void/90 backdrop-blur-lg",
  ]}
>
  <div class="page flex items-center gap-2 py-2">
    <a href={username ? "/home" : "/"} class="mr-2 flex min-h-11 items-center">
      <img src="/logo.png" alt="fmtracker" width="51" height="24" />
    </a>
    <nav aria-label="Site" class="hidden items-center gap-1 md:flex">
      {#each links as link (link.href)}
        <a href={link.href} aria-current={current(link.href)} class={linkClass(link.href)}>
          {link.name}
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
      {#if username}
        <a
          href="/user/{username}"
          aria-current={current(`/user/${username}`)}
          class={linkClass(`/user/${username}`)}
        >
          {username}
        </a>
        <a href="/settings" aria-current={current("/settings")} class={linkClass("/settings")}>
          Settings
        </a>
        <form method="POST" action="/logout">
          <Button type="submit" variant="ghost">Sign out</Button>
        </form>
      {:else}
        <Button href="/login" variant="ghost">Sign in</Button>
        <Button href="/register" variant="white">Sign up</Button>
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
      <a
        href={link.href}
        aria-current={current(link.href)}
        class="rounded-lg px-3 py-3 text-white hover:bg-graphite"
      >
        {link.name}
      </a>
    {/each}
    {#if username}
      <a href="/user/{username}" class="rounded-lg px-3 py-3 text-white hover:bg-graphite">
        {username}
      </a>
      <a href="/settings" class="rounded-lg px-3 py-3 text-white hover:bg-graphite">Settings</a>
      <form method="POST" action="/logout">
        <button
          type="submit"
          class="w-full rounded-lg px-3 py-3 text-left text-white hover:bg-graphite"
        >
          Sign out
        </button>
      </form>
    {:else}
      <a href="/login" class="rounded-lg px-3 py-3 text-white hover:bg-graphite">Sign in</a>
      <a href="/register" class="rounded-lg px-3 py-3 text-white hover:bg-graphite">Sign up</a>
    {/if}
  </nav>
</dialog>

<QuickSearch bind:this={search} />
