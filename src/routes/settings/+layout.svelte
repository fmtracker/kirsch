<script lang="ts">
  import Code from "@tabler/icons-svelte-runes/icons/code";
  import Replace from "@tabler/icons-svelte-runes/icons/replace";
  import FileImport from "@tabler/icons-svelte-runes/icons/file-import";
  import Apps from "@tabler/icons-svelte-runes/icons/apps";
  import Headphones from "@tabler/icons-svelte-runes/icons/headphones";
  import Lock from "@tabler/icons-svelte-runes/icons/lock";
  import UserCircle from "@tabler/icons-svelte-runes/icons/user-circle";
  import { page } from "$app/state";
  import Tabs from "#lib/components/Tabs.svelte";

  let { children } = $props();

  const pages = [
    { path: "profile", name: "Profile", icon: UserCircle },
    { path: "account", name: "Account", icon: Lock },
    { path: "players", name: "Players", icon: Headphones },
    { path: "apps", name: "Apps with access", icon: Apps },
    { path: "import", name: "Import and export", icon: FileImport },
    { path: "corrections", name: "Corrections", icon: Replace },
    { path: "developer", name: "Developer", icon: Code },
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
