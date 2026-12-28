<script lang="ts">
  import Dashboard from "@tabler/icons-svelte-runes/icons/layout-dashboard";
  import DashboardFilled from "@tabler/icons-svelte-runes/icons/layout-dashboard-filled";
  import Users from "@tabler/icons-svelte-runes/icons/users";
  import Messages from "@tabler/icons-svelte-runes/icons/messages";
  import MessagesFilled from "@tabler/icons-svelte-runes/icons/messages-filled";
  import Disc from "@tabler/icons-svelte-runes/icons/disc";
  import DiscFilled from "@tabler/icons-svelte-runes/icons/disc-filled";
  import Settings from "@tabler/icons-svelte-runes/icons/settings";
  import SettingsFilled from "@tabler/icons-svelte-runes/icons/settings-filled";
  import Shield from "@tabler/icons-svelte-runes/icons/shield";
  import ShieldFilled from "@tabler/icons-svelte-runes/icons/shield-filled";
  import Log from "@tabler/icons-svelte-runes/icons/clipboard-list";
  import LogFilled from "@tabler/icons-svelte-runes/icons/clipboard-list-filled";
  import { page } from "$app/state";
  import Tabs from "#lib/components/Tabs.svelte";

  let { data, children } = $props();

  const pages = [
    { path: "", name: "Overview", icon: { outline: Dashboard, filled: DashboardFilled } },
    { path: "/users", name: "Users", icon: { outline: Users, filled: Users } },
    { path: "/content", name: "Content", icon: { outline: Messages, filled: MessagesFilled } },
    { path: "/music", name: "Music", icon: { outline: Disc, filled: DiscFilled }, owner: true },
    {
      path: "/settings",
      name: "Settings",
      icon: { outline: Settings, filled: SettingsFilled },
      owner: true,
    },
    {
      path: "/admins",
      name: "Admins",
      icon: { outline: Shield, filled: ShieldFilled },
      owner: true,
    },
    { path: "/log", name: "Log", icon: { outline: Log, filled: LogFilled }, owner: true },
  ];
  const at = $derived(page.url.pathname.slice("/admin".length));
</script>

<div class="grid gap-8 md:grid-cols-[13rem_minmax(0,1fr)]">
  <Tabs
    label="Admin"
    class="md:flex-col"
    tabs={pages
      .filter(({ owner }) => !owner || data.role === "owner")
      .map(({ path, name, icon }) => ({
        href: `/admin${path}`,
        name,
        icon,
        current: path ? at === path || at.startsWith(`${path}/`) : at === "",
      }))}
  />
  <div class="flex min-w-0 flex-col gap-5">
    {@render children()}
  </div>
</div>
