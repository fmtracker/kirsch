<script lang="ts">
  import User from "@tabler/icons-svelte-runes/icons/user";
  import UserFilled from "@tabler/icons-svelte-runes/icons/user-filled";
  import Lock from "@tabler/icons-svelte-runes/icons/lock";
  import LockFilled from "@tabler/icons-svelte-runes/icons/lock-filled";
  import Headphones from "@tabler/icons-svelte-runes/icons/headphones";
  import HeadphonesFilled from "@tabler/icons-svelte-runes/icons/headphones-filled";
  import Disc from "@tabler/icons-svelte-runes/icons/disc";
  import DiscFilled from "@tabler/icons-svelte-runes/icons/disc-filled";
  import Link from "@tabler/icons-svelte-runes/icons/link";
  import LinkFilled from "@tabler/icons-svelte-runes/icons/link-filled";
  import Apps from "@tabler/icons-svelte-runes/icons/apps";
  import AppsFilled from "@tabler/icons-svelte-runes/icons/apps-filled";
  import File from "@tabler/icons-svelte-runes/icons/file";
  import FileFilled from "@tabler/icons-svelte-runes/icons/file-filled";
  import Replace from "@tabler/icons-svelte-runes/icons/replace";
  import ReplaceFilled from "@tabler/icons-svelte-runes/icons/replace-filled";
  import CodeCircle from "@tabler/icons-svelte-runes/icons/code-circle";
  import CodeCircleFilled from "@tabler/icons-svelte-runes/icons/code-circle-filled";
  import { page } from "$app/state";
  import Tabs from "#lib/components/Tabs.svelte";

  let { children } = $props();

  const pages = [
    { path: "profile", name: "Profile", icon: { outline: User, filled: UserFilled } },
    { path: "now-playing", name: "Now playing", icon: { outline: Disc, filled: DiscFilled } },
    { path: "account", name: "Account", icon: { outline: Lock, filled: LockFilled } },
    { path: "players", name: "Players", icon: { outline: Headphones, filled: HeadphonesFilled } },
    { path: "connections", name: "Connections", icon: { outline: Link, filled: LinkFilled } },
    { path: "apps", name: "Apps with access", icon: { outline: Apps, filled: AppsFilled } },
    { path: "import", name: "Import and export", icon: { outline: File, filled: FileFilled } },
    { path: "corrections", name: "Corrections", icon: { outline: Replace, filled: ReplaceFilled } },
    {
      path: "developer",
      name: "Developer",
      icon: { outline: CodeCircle, filled: CodeCircleFilled },
    },
  ];
</script>

<div class="grid gap-8 md:grid-cols-[13rem_minmax(0,1fr)]">
  <Tabs
    label="Settings"
    class="md:flex-col"
    tabs={pages.map(({ path, name, icon }) => ({
      href: `/settings/${path}`,
      name,
      icon,
      current: page.url.pathname === `/settings/${path}`,
    }))}
  />
  <div class="flex min-w-0 flex-col gap-5">
    {@render children()}
  </div>
</div>
