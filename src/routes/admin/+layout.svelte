<script lang="ts">
  import Dashboard from "phosphor-svelte/lib/SquaresFourIcon";
  import Users from "phosphor-svelte/lib/UsersIcon";
  import Messages from "phosphor-svelte/lib/ChatsIcon";
  import Disc from "phosphor-svelte/lib/VinylRecordIcon";
  import Settings from "phosphor-svelte/lib/GearSixIcon";
  import Shield from "phosphor-svelte/lib/ShieldIcon";
  import Log from "phosphor-svelte/lib/ClipboardTextIcon";
  import { page } from "$app/state";
  import Tabs from "#lib/components/Tabs.svelte";

  let { data, children } = $props();

  const pages = [
    { path: "", name: "Overview", icon: Dashboard },
    { path: "/users", name: "Users", icon: Users },
    { path: "/content", name: "Content", icon: Messages },
    { path: "/music", name: "Music", icon: Disc, owner: true },
    {
      path: "/settings",
      name: "Settings",
      icon: Settings,
      owner: true,
    },
    {
      path: "/admins",
      name: "Admins",
      icon: Shield,
      owner: true,
    },
    { path: "/log", name: "Log", icon: Log, owner: true },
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
