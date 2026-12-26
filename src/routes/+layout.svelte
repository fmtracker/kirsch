<script lang="ts">
  import "../app.css";
  import { invalidate, onNavigate } from "$app/navigation";
  import { onMount } from "svelte";
  import Footer from "#lib/components/Footer.svelte";
  import Header from "#lib/components/Header.svelte";
  import Notice from "#lib/components/Notice.svelte";

  let { data, children } = $props();

  onMount(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!zone || document.cookie.split("; ").includes(`tz=${zone}`)) return;
    document.cookie = `tz=${zone}; path=/; max-age=31536000; samesite=lax`;
    void invalidate("app:tz");
  });

  onNavigate((navigation) => {
    if (!document.startViewTransition) return;
    return new Promise((resolve) => {
      document.startViewTransition(async () => {
        resolve();
        await navigation.complete;
      });
    });
  });
</script>

{#if data.hasNoPlays}
  <Notice tone="bar">
    <a class="underline" href="/settings/players">Connect a player to start counting</a>
  </Notice>
{/if}
<Header username={data.username} />
<main class="page min-h-[60vh] py-6">
  {@render children()}
</main>
<Footer username={data.username} />
