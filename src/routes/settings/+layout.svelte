<script lang="ts">
  import User from "phosphor-svelte/lib/UserIcon";
  import Books from "phosphor-svelte/lib/BooksIcon";
  import Layout from "phosphor-svelte/lib/LayoutIcon";
  import Palette from "phosphor-svelte/lib/PaletteIcon";
  import Person from "phosphor-svelte/lib/PersonSimpleCircleIcon";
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
  import type { Icon } from "#lib/icon.ts";
  import { settings, type SettingsPage } from "#lib/places.ts";

  let { children } = $props();

  const sectionIcons = {
    Profile: User,
    Appearance: Palette,
    Music: Headphones,
    Accessibility: Person,
    Account: Lock,
  };
  const icons: Record<SettingsPage, Icon> = {
    profile: User,
    shelf: Books,
    eras: Hourglass,
    emblem: Seal,
    theme: Palette,
    layout: Layout,
    "now-playing": Disc,
    players: Headphones,
    connections: Link,
    import: File,
    corrections: Replace,
    accessibility: Person,
    account: Lock,
    apps: Apps,
    developer: CodeCircle,
  };
  const isCurrent = ({ path }: { path: string }) => page.url.pathname === `/settings/${path}`;
  const section = $derived(settings.find(({ pages }) => pages.some(isCurrent)));
</script>

<div class="grid gap-x-8 gap-y-5 md:grid-cols-[13rem_minmax(0,1fr)]">
  <Tabs
    label="Settings"
    class="md:flex-col"
    tabs={settings.map(({ name, pages }) => ({
      href: `/settings/${pages[0].path}`,
      name,
      icon: sectionIcons[name],
      current: name === section?.name,
    }))}
  />
  <div class="flex min-w-0 flex-col gap-5">
    {#if section && section.pages.length > 1}
      <Tabs
        label="Pages of {section.name}"
        tabs={section.pages.map((one) => ({
          href: `/settings/${one.path}`,
          name: one.name,
          icon: icons[one.path],
          current: isCurrent(one),
        }))}
      />
    {/if}
    {@render children()}
  </div>
</div>
