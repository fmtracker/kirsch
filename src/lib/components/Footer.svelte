<script lang="ts">
  import { PUBLIC_API_URL } from "$app/env/public";
  import { page } from "$app/state";

  let { username }: { username: string | null } = $props();

  const site = $derived(page.data.site);
</script>

<footer
  id="site-footer"
  class="page mt-20 flex flex-wrap gap-x-6 gap-y-2 border-t border-ash py-8 text-small text-cloud"
>
  <span class="mr-auto wrap-anywhere">
    {site.footer_text || `${site.name} keeps what you play.`}
  </span>
  <nav aria-label="Footer" class="flex flex-wrap gap-x-6 gap-y-2">
    <a class="quiet-link" href="/charts">Charts</a>
    <a class="quiet-link" href="/genres">Genres</a>
    <a class="quiet-link" href="/search">Search</a>
    <a class="quiet-link" href="{PUBLIC_API_URL}/openapi.yaml">API</a>
    <!-- Without JavaScript the menu button lands here. -->
    {#if username}
      <a class="quiet-link" href="/home">Home</a>
      <a class="quiet-link" href="/user/{username}">Your profile</a>
      <a class="quiet-link" href="/settings">Settings</a>
    {:else}
      <a class="quiet-link" href="/login">Sign in</a>
      {#if site.features.sign_ups}<a class="quiet-link" href="/register">Sign up</a>{/if}
    {/if}
  </nav>
</footer>
