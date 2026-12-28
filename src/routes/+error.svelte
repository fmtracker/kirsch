<script lang="ts">
  import { page } from "$app/state";
  import Button from "#lib/components/Button.svelte";
  import Head from "#lib/components/Head.svelte";
</script>

<Head
  title={page.error?.message ?? "Error"}
  description="{page.data.site.name} could not show this page."
/>

<div class="mx-auto flex max-w-md flex-col items-center gap-5 py-20 text-center">
  <p class="text-display font-light text-white tabular-nums">{page.status}</p>
  <h1 class="text-title font-medium">{page.error?.message ?? "Something broke on our side"}</h1>
  <div class="flex gap-3">
    <Button href="/">Go home</Button>
    <Button href="/search" variant="ghost">Search</Button>
  </div>
</div>
