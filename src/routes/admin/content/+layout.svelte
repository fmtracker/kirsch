<script lang="ts">
  import { page } from "$app/state";
  import Filter from "#lib/components/Filter.svelte";
  import SearchBox from "../SearchBox.svelte";

  let { children } = $props();

  const kinds = [
    { path: "shouts", name: "Shouts", label: "Search shouts" },
    { path: "playlists", name: "Playlists", label: "Search public playlists" },
    { path: "apps", name: "Apps", label: "Search apps" },
  ];
  const current = $derived(kinds.find(({ path }) => page.url.pathname.endsWith(`/${path}`)));
</script>

<h1>Content</h1>
<Filter
  label="Kind"
  options={kinds.map((kind) => ({
    href: `/admin/content/${kind.path}`,
    name: kind.name,
    current: kind === current,
  }))}
/>
{#if current}
  <SearchBox label={current.label} q={page.url.searchParams.get("q") ?? ""} />
{/if}
{@render children()}
