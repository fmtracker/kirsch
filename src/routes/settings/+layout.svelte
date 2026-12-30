<script lang="ts">
  import User from "phosphor-svelte/lib/UserIcon";
  import Books from "phosphor-svelte/lib/BooksIcon";
  import Layout from "phosphor-svelte/lib/LayoutIcon";
  import Palette from "phosphor-svelte/lib/PaletteIcon";
  import Seal from "phosphor-svelte/lib/SealIcon";
  import Hourglass from "phosphor-svelte/lib/HourglassIcon";
  import Lock from "phosphor-svelte/lib/LockIcon";
  import Headphones from "phosphor-svelte/lib/HeadphonesIcon";
  import Disc from "phosphor-svelte/lib/VinylRecordIcon";
  import Link from "phosphor-svelte/lib/LinkIcon";
  import Apps from "phosphor-svelte/lib/AppWindowIcon";
  import File from "phosphor-svelte/lib/FileIcon";
  import Replace from "phosphor-svelte/lib/SwapIcon";
  import CodeCircle from "phosphor-svelte/lib/CodeBlockIcon";
  import { page } from "$app/state";
  import Tabs from "#lib/components/Tabs.svelte";

  let { children } = $props();

  const sections = [
    {
      name: "Profile",
      icon: User,
      pages: [
        { path: "profile", name: "Profile", icon: User },
        { path: "shelf", name: "Shelf", icon: Books },
        { path: "eras", name: "Eras", icon: Hourglass },
        { path: "emblem", name: "Emblem and badges", icon: Seal },
      ],
    },
    {
      name: "Appearance",
      icon: Palette,
      pages: [
        { path: "theme", name: "Theme", icon: Palette },
        { path: "layout", name: "Layout", icon: Layout },
        { path: "now-playing", name: "Now playing", icon: Disc },
      ],
    },
    {
      name: "Music",
      icon: Headphones,
      pages: [
        { path: "players", name: "Players", icon: Headphones },
        { path: "connections", name: "Connections", icon: Link },
        { path: "import", name: "Import and export", icon: File },
        { path: "corrections", name: "Corrections", icon: Replace },
      ],
    },
    {
      name: "Account",
      icon: Lock,
      pages: [
        { path: "account", name: "Account", icon: Lock },
        { path: "apps", name: "Apps with access", icon: Apps },
        { path: "developer", name: "Developer", icon: CodeCircle },
      ],
    },
  ];
  const isCurrent = ({ path }: { path: string }) => page.url.pathname === `/settings/${path}`;
  const section = $derived(sections.find(({ pages }) => pages.some(isCurrent)));
</script>

<div class="grid gap-x-8 gap-y-5 md:grid-cols-[13rem_minmax(0,1fr)]">
  <Tabs
    label="Settings"
    class="md:flex-col"
    tabs={sections.map(({ name, icon, pages }) => ({
      href: `/settings/${pages[0]!.path}`,
      name,
      icon,
      current: name === section?.name,
    }))}
  />
  <div class="flex min-w-0 flex-col gap-5">
    {#if section}
      <Tabs
        label="Pages of {section.name}"
        tabs={section.pages.map((one) => ({
          href: `/settings/${one.path}`,
          name: one.name,
          icon: one.icon,
          current: isCurrent(one),
        }))}
      />
    {/if}
    {@render children()}
  </div>
</div>
